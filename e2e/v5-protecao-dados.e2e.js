// v5.4.1: as correções das v4.38.0 e v4.38.1 da app publicada, na v5.

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { iniciarServidor, abrirApp, criarRegisto, REFERENCIAS, chromium } = require('./helpers');

let browser, servidor, url;
before(async () => {
    ({ servidor, url } = await iniciarServidor());
    url = url.replace('/index.html', '/v5/index.html');
    browser = await chromium.launch();
});
after(async () => {
    await browser?.close();
    servidor?.close();
});

const semente = registos => ({
    ...Object.fromEntries(Object.entries(REFERENCIAS).map(([k, v]) => [k.replace('kanban_', 'kanban_v5_'), v])),
    ...(registos ? { kanban_v5_registos: registos } : {}),
});
const r = (i, extra) => criarRegisto(i, { local: '', idTag: '', obs: '', ultimoEstadoRFID: '', utilizadorEmail: '', ...extra });
const acrescentar = (page, reg) => page.evaluate(async reg => { registos.push(reg); return salvarDados(); }, reg);
const gravados = page => page.evaluate(() => armazemLer('kanban_v5_registos').then(t => JSON.parse(t) || []));
const uuids = async page => (await gravados(page)).map(x => x.uuid).sort();
const alerta = (page, texto, id = 'importAlert') => page.waitForFunction(([t, id]) => document.getElementById(id).textContent.includes(t), [texto, id]);

async function comApp(opcoes, fn) {
    const app = await abrirApp(browser, url, opcoes);
    try { await fn(app); } finally { await app.context.close(); }
}
async function outraAba(context, { semCanal = false } = {}) {
    const page = await context.newPage();
    if (semCanal) await page.addInitScript(() => { delete window.BroadcastChannel; });
    await page.goto(url);
    await page.waitForFunction(() => window.__appPronta === true);
    return page;
}
async function excel(page, folhas) {
    const bytes = await page.evaluate(folhas => {
        garantirBibliotecaExcel();
        const wb = XLSX.utils.book_new();
        for (const [nome, linhas] of Object.entries(folhas)) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(linhas), nome);
        return Array.from(new Uint8Array(XLSX.write(wb, { bookType: 'xlsx', type: 'array' })));
    }, folhas);
    return { name: 'f.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(bytes) };
}

test('duas abas: nenhuma apaga o que a outra gravou, mesmo sem aviso entre elas', () => comApp({ storage: semente([r(1), r(2)]) }, async ({ context, page, erros }) => {
    const outra = await outraAba(context, { semCanal: true });
    await acrescentar(page, r(3));
    await page.evaluate(async () => { registos = registos.filter(x => x.uuid !== 'seed-1'); await salvarDados(); });
    await acrescentar(outra, r(4));
    assert.deepEqual(await uuids(page), ['seed-2', 'seed-3', 'seed-4']);
    assert.deepEqual(await outra.evaluate(() => registos.map(x => x.uuid).sort()), ['seed-2', 'seed-3', 'seed-4']);
    assert.deepEqual(erros, []);
}));

test('duas abas: gravam ao mesmo tempo, atualizam-se e ficam vazias ao limpar tudo', () => comApp({ storage: semente([r(1)]) }, async ({ context, page }) => {
    const outra = await outraAba(context);
    await Promise.all([2, 3, 4, 5].map(i => acrescentar(i % 2 ? page : outra, r(i))));
    assert.deepEqual(await uuids(page), [1, 2, 3, 4, 5].map(i => `seed-${i}`));
    for (const p of [page, outra]) await p.waitForFunction(() => registos.length === 5);
    await acrescentar(page, r(7));
    await outra.waitForFunction(() => document.getElementById('totalRegistos').textContent === '6');
    page.on('dialog', d => d.accept());
    await page.evaluate(() => { limparTodosDados(); });
    await outra.waitForFunction(() => registos.length === 0);
    await acrescentar(outra, r(6));
    assert.deepEqual(await uuids(outra), ['seed-6']);
}));

test('uma gravação anulada no fim não é dada como feita, e a seguinte não perde nada', () => comApp({ storage: semente([r(1)]) }, async ({ context, page }) => {
    const outra = await outraAba(context, { semCanal: true });
    await acrescentar(outra, r(2));
    const ok = await page.evaluate(async novo => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (...a) {
            const p = put.apply(this, a);
            p.addEventListener('success', () => this.transaction.abort());
            return p;
        };
        const antes = registos.slice();
        registos.push(novo);
        const ok = await salvarDados();
        IDBObjectStore.prototype.put = put;
        registos = antes;
        return ok;
    }, r(3));
    assert.equal(ok, false);
    await acrescentar(page, r(4));
    assert.deepEqual(await uuids(page), ['seed-1', 'seed-2', 'seed-4']);
}));

test('dados danificados: o original fica guardado, mesmo depois de importar um backup', () => {
    const original = '[{"uuid":"a","data":"2026-01-01"';
    return comApp({ storage: { ...semente(), kanban_v5_registos: original }, aceitarDialogos: true }, async ({ page }) => {
        await alerta(page, 'Não foi possível abrir os dados');
        assert.equal(await page.evaluate(() => salvarDados()), false);
        await page.evaluate(t => importarBackupTexto(t), JSON.stringify({ registos: [r(1)] }));
        assert.deepEqual(await uuids(page), ['seed-1']);
        const [download] = await Promise.all([
            page.waitForEvent('download'),
            page.evaluate(() => document.querySelector('#dadosDanificados:not(.hidden) button').click()),
        ]);
        assert.deepEqual(JSON.parse(fs.readFileSync(await download.path(), 'utf8')).map(c => c.texto), [original]);
    });
});

test('Juntar um backup fica com a edição mais recente de cada registo', () => comApp({ storage: semente([r(1), r(2)]), aceitarDialogos: true }, async ({ page }) => {
    await page.evaluate(t => importarBackupTexto(t), JSON.stringify({ registos: [
        r(1, { obs: 'nova', dataModificacao: '2026-09-20T10:00:00.000Z' }),
        r(2, { obs: 'antiga', dataModificacao: '2026-08-01T10:00:00.000Z' }),
    ] }));
    assert.deepEqual((await gravados(page)).map(x => x.obs), ['nova', '']);
}));

test('Excel com números e datas, pelo botão do backup; registos já gravados assim são corrigidos', () => comApp({
    storage: semente([r(1, { data: 46266, servicoId: 101 })]), aceitarDialogos: true,
}, async ({ page, erros }) => {
    const linha = { 'Serviço ID': 101, 'Serviço': 'Urgência', Artigo: 12345, 'Armazém': 1, Origem: 'Armazém', 'Quantidade Kanbans': 2, 'Tipo Erro': 5 };
    await page.setInputFiles('#fileBackup', await excel(page, { Registos: [
        { ...linha, Data: 46266, Timestamp: 46266.5 }, { ...linha, Data: '02/09/2026' }, { ...linha, Data: 'ontem', Artigo: 777 },
    ] }));
    await alerta(page, '1 linhas sem data válida');
    const g = await gravados(page);
    assert.deepEqual(g.map(x => x.data), ['2026-09-01', '2026-09-01', '2026-09-02', '']);
    assert.deepEqual([g[1].servicoId, g[1].artigo, g[1].armazem, g[1].tipoErro, g[3].artigo], ['101', '0000012345', '01', '5', '0000000777']);
    const total = await page.evaluate(() => {
        atualizarHistorico();
        document.getElementById('histServico').value = '101';
        document.getElementById('histDataInicio').value = '2026-09-01';
        aplicarFiltrosHistorico();
        return document.getElementById('histTotalRegistos').textContent;
    });
    assert.equal(total, '3');
    assert.deepEqual(erros, []);
}));

test('um Excel de referências inválido ou que não se grava deixa as tabelas como estavam', () => comApp({ storage: semente() }, async ({ page }) => {
    const tamanhos = () => page.evaluate(async () => [tArtigo.length, tServicos.length, tUtilizadores.length, tErros.length,
        JSON.parse(await armazemLer('kanban_v5_ref_artigo')).length]);
    const folhas = { T_Artigo: [{ CODIGO: 1, ARMAZEM: 1, DESCRICAO: 'x' }], 'T_Serviços': [], T_Utilizadores: [], T_Erros: [] };
    await page.setInputFiles('#fileReferencia', await excel(page, folhas));
    await alerta(page, 'T_Serviços está vazia', 'referenciaAlert');
    assert.deepEqual(await tamanhos(), [2, 2, 1, 2, 2]);

    const ficheiro = await excel(page, { ...folhas,
        'T_Serviços': [{ ID_SERVICO: 1, DESCRICAO_SERVICO: 's', LOCAL_SERVICO: 'l', SERVICO_ATIVO: true }],
        T_Utilizadores: [{ UUID_UTILIZADOR: 'u', DESCRICAO_UTILIZADOR: 'u', UTILIZADOR_ATIVO: true }],
        T_Erros: [{ CODIGO_ERRO: 1, DESCRICAO_ERRO: 'e', ERRO_ATIVO: true }] });
    await page.evaluate(() => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (v, k) {
            const p = put.call(this, v, k);
            if (k === 'kanban_v5_ref_origem') p.addEventListener('success', () => this.transaction.abort());
            return p;
        };
    });
    await page.setInputFiles('#fileReferencia', ficheiro);
    await alerta(page, 'Erro ao salvar referências', 'referenciaAlert');
    assert.deepEqual(await tamanhos(), [2, 2, 1, 2, 2]);
}));

test('às 00:30 de verão o formulário propõe o próprio dia', () => comApp({
    storage: semente(), agora: new Date('2026-07-10T00:30:00+01:00'),
}, async ({ page }) => {
    assert.equal(await page.inputValue('#data'), '2026-07-10');
    await page.evaluate(() => limparFormulario());
    assert.equal(await page.inputValue('#data'), '2026-07-10');
}));

test('editar um registo cujos valores saíram das referências só muda o que se editou', () => {
    const antigo = r(1, {
        servicoId: '999', servico: 'Fechado', local: 'Piso 9', artigo: '0000000999', artigoDescricao: 'Descontinuado', armazem: 'Z9',
        utilizadorUUID: 'user-9', utilizadorNome: 'Rui', origem: 'Extinta', tipoErro: '88', ultimoEstadoRFID: 'Lido',
    });
    return comApp({ storage: semente([antigo]) }, async ({ page, erros }) => {
        await page.evaluate(() => editarRegisto('seed-1'));
        await page.waitForFunction(() => !document.getElementById('btnCancelarEdicao').classList.contains('hidden'));
        await page.fill('#obs', 'corrigido');
        await page.click('#kanbanForm button[type=submit]');
        await alerta(page, 'atualizado com sucesso');
        const [{ dataModificacao: _a, ...agora }] = await gravados(page);
        const { dataModificacao: _b, ...antes } = antigo;
        assert.deepEqual(agora, { ...antes, obs: 'corrigido' });
        assert.equal(await page.locator('#kanbanForm option[data-inativo]').count(), 0);
        assert.deepEqual(erros, []);
    });
});
