// v4.38.1: Excel com números e datas, Excel de referências inválido, data
// local depois da meia-noite e edição de registos fora das referências.

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { iniciarServidor, abrirApp, lerStorageJSON, criarRegisto, REFERENCIAS, chromium } = require('./helpers');

let browser, servidor, url;
before(async () => {
    ({ servidor, url } = await iniciarServidor());
    browser = await chromium.launch();
});
after(async () => {
    await browser?.close();
    servidor?.close();
});

async function comApp(opcoes, fn) {
    const app = await abrirApp(browser, url, opcoes);
    try { await fn(app); } finally { await app.context.close(); }
}
// { folha: linhas } → ficheiro .xlsx para setInputFiles
async function excel(page, folhas) {
    const bytes = await page.evaluate(async folhas => {
        await verificarBibliotecaExcel();
        const wb = XLSX.utils.book_new();
        for (const [nome, linhas] of Object.entries(folhas)) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(linhas), nome);
        return Array.from(new Uint8Array(XLSX.write(wb, { bookType: 'xlsx', type: 'array' })));
    }, folhas);
    return { name: 'f.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(bytes) };
}
const pesquisar = (page, filtros) => page.evaluate(f => {
    atualizarHistorico();
    for (const [id, v] of Object.entries(f)) document.getElementById(id).value = v;
    aplicarFiltrosHistorico();
    return document.getElementById('histTotalRegistos').textContent;
}, filtros);

test('importar Excel com números e datas do Excel', () => comApp({ storage: REFERENCIAS, aceitarDialogos: true }, async ({ page, erros }) => {
    const linha = { 'Serviço ID': 101, 'Serviço': 'Urgência', Artigo: 12345, 'Armazém': 1, Origem: 'Armazém', 'Quantidade Kanbans': 2, 'Tipo Erro': 5 };
    await page.setInputFiles('#fileImport', await excel(page, { Registos: [
        { ...linha, Data: 46266, Timestamp: 46266.5 }, { ...linha, Data: '02/09/2026' }, { ...linha, Data: 'ontem', Artigo: 777 },
    ] }));
    await page.waitForFunction(() => /Importação concluída/.test(document.getElementById('importAlert').textContent));
    assert.match(await page.textContent('#importAlert'), /1 linhas sem data válida/);
    const r = await lerStorageJSON(page, 'kanban_registos');
    assert.deepEqual(r.map(x => x.data), ['2026-09-01', '2026-09-02', '']);
    assert.deepEqual([r[0].servicoId, r[0].artigo, r[0].armazem, r[0].tipoErro, r[2].artigo], ['101', '0000012345', '01', '5', '0000000777']);
    assert.equal(await pesquisar(page, { histServico: '101', histDataInicio: '2026-09-01', histDataFim: '2026-09-30' }), '2');
    assert.deepEqual(erros, []);
}));

test('registos já gravados com números são corrigidos ao abrir', () => comApp({
    storage: { ...REFERENCIAS, kanban_registos: [criarRegisto(1, { data: 46266, servicoId: 101, artigo: 12345 })] },
}, async ({ page, erros }) => {
    assert.equal(await pesquisar(page, { histServico: '101', histArtigo: '123', histDataInicio: '2026-09-01', histDataFim: '2026-09-01' }), '1');
    assert.deepEqual(erros, []);
}));

test('um Excel de referências inválido ou que não se grava deixa as tabelas como estavam', () => comApp({ storage: REFERENCIAS }, async ({ page }) => {
    const tamanhos = () => page.evaluate(async () => [tArtigo.length, tServicos.length, tUtilizadores.length, tErros.length,
        (await storageGetJSON('kanban_ref_artigo')).length]);
    const folhas = {
        T_Artigo: [{ CODIGO: 1, ARMAZEM: 1, DESCRICAO: 'x' }], 'T_Serviços': [], T_Utilizadores: [], T_Erros: [],
    };
    await page.setInputFiles('#fileReferencia', await excel(page, folhas));
    await page.waitForFunction(() => /T_Serviços está vazia/.test(document.getElementById('referenciaAlert').textContent));
    assert.deepEqual(await tamanhos(), [2, 2, 1, 2, 2]);

    const validas = { ...folhas,
        'T_Serviços': [{ ID_SERVICO: 1, DESCRICAO_SERVICO: 's', LOCAL_SERVICO: 'l', SERVICO_ATIVO: true }],
        T_Utilizadores: [{ UUID_UTILIZADOR: 'u', DESCRICAO_UTILIZADOR: 'u', UTILIZADOR_ATIVO: true }],
        T_Erros: [{ CODIGO_ERRO: 1, DESCRICAO_ERRO: 'e', ERRO_ATIVO: true }] };
    const ficheiro = await excel(page, validas);
    await page.evaluate(() => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (v, k) {
            const p = put.call(this, v, k);
            if (k === 'kanban_ref_origem') p.addEventListener('success', () => this.transaction.abort());
            return p;
        };
    });
    await page.setInputFiles('#fileReferencia', ficheiro);
    await page.waitForFunction(() => /Erro ao salvar referências/.test(document.getElementById('referenciaAlert').textContent));
    assert.deepEqual(await tamanhos(), [2, 2, 1, 2, 2]);
}));

test('às 00:30 de verão o formulário propõe o próprio dia', () => comApp({
    storage: REFERENCIAS, agora: new Date('2026-07-10T00:30:00+01:00'),
}, async ({ page }) => {
    assert.equal(await page.inputValue('#data'), '2026-07-10');
    await page.evaluate(() => limparFormulario());
    assert.equal(await page.inputValue('#data'), '2026-07-10');
}));

test('editar um registo antigo cujos valores saíram das referências', () => {
    const antigo = criarRegisto(1, {
        servicoId: '999', servico: 'Fechado', local: 'Piso 9', artigo: '0000000999', artigoDescricao: 'Descontinuado', armazem: 'Z9',
        utilizadorUUID: 'user-9', utilizadorNome: 'Rui', origem: 'Extinta', tipoErro: '88', ultimoEstadoRFID: 'Lido',
    });
    return comApp({ storage: { ...REFERENCIAS, kanban_registos: [antigo] } }, async ({ page, erros }) => {
        const editar = async () => {
            await page.evaluate(() => editarRegisto('seed-1'));
            await page.waitForFunction(() => document.getElementById('servicoId').value === '999' &&
                !document.getElementById('btnCancelarEdicao').classList.contains('hidden'));
        };
        await editar();
        await page.fill('#obs', 'corrigido');
        await page.click('#kanbanForm button[type=submit]');
        await page.waitForFunction(() => /atualizado com sucesso/.test(document.getElementById('importAlert').textContent));
        const { dataModificacao: _a, obs, utilizadorEmail: _b, idTag: _c, ...resto } = (await lerStorageJSON(page, 'kanban_registos'))[0];
        const { dataModificacao: _d, ...esperado } = antigo;
        assert.equal(obs, 'corrigido');
        assert.deepEqual(resto, esperado, 'nada mais mudou');
        assert.equal(await page.locator('#kanbanForm option[data-inativo]').count(), 0);

        // Um valor novo continua a ter de existir nas referências
        await editar();
        await page.fill('#servicoId', '998');
        await page.click('#kanbanForm button[type=submit]');
        await page.waitForFunction(() => /ID de Serviço não existe/.test(document.getElementById('importAlert').textContent));
        assert.deepEqual(erros, []);
    });
});
