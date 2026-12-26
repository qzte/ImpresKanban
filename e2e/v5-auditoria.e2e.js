// v5.6.1: correções da auditoria de segurança — limpar os dados sem estragar o backup da
// pasta partilhada, e ficheiros importados com valores estragados.

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { iniciarServidor, abrirApp, criarRegisto, pastaFalsa, REFERENCIAS, DATA_PADRAO, chromium } = require('./helpers');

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

const FICHEIRO = 'impreskanban-v5_backup.json';
const semente = registos => ({
    ...Object.fromEntries(Object.entries(REFERENCIAS).map(([k, v]) => [k.replace('kanban_', 'kanban_v5_'), v])),
    kanban_v5_registos: registos,
});
async function caso(registos, fn, extra = {}) {
    const { context, page, erros } = await abrirApp(browser, url, { storage: { ...semente(registos), ...extra } });
    page.on('dialog', d => d.accept());
    try {
        await fn(page, context);
        assert.deepEqual(erros, []);
    } finally {
        await context.close();
    }
}
const naPasta = page => page.evaluate(f => JSON.parse(window.__PASTA.raiz[f] || '{"registos":[]}').registos.length, FICHEIRO);
const acrescentar = (page, reg) => page.evaluate(async reg => { registos.push(reg); return salvarDados(); }, reg);
// A gravação automática espera 4 s; aqui não há sinal nenhum que se possa esperar em vez do tempo
const passarAPausa = page => page.evaluate(() => new Promise(ok => setTimeout(ok, PASTA_PAUSA_MS + 1000)));
async function ligarPasta(page, n) {
    await pastaFalsa(page);
    await page.evaluate(() => mudarTabPrincipal('gestao'));
    await page.click('#btnBackupPasta');
    await page.waitForFunction(([f, n]) => JSON.parse(window.__PASTA.raiz[f] || '{"registos":[]}').registos.length === n, [FICHEIRO, n]);
    await page.waitForFunction(() => !backupPasta.estado().aGravar);
}
// A página recarrega 2 s depois de limpar; sem isto perdia-se a pasta falsa antes de a gravação pendente correr
const semRecarregar = page => page.evaluate(() => {
    const original = window.setTimeout;
    window.setTimeout = (f, ms, ...a) => /location\.reload/.test(String(f)) ? 0 : original(f, ms, ...a);
});
const importar = (page, backup) => page.evaluate(t => importarBackupTexto(t), typeof backup === 'string' ? backup : JSON.stringify(backup));

test('limpar os dados com uma gravação pendente não esvazia o backup da pasta', () => caso([criarRegisto(1), criarRegisto(2)], async page => {
    await ligarPasta(page, 2);
    await semRecarregar(page);
    await acrescentar(page, criarRegisto(3));
    await page.evaluate(() => limparTodosDados());
    await passarAPausa(page);
    assert.equal(await naPasta(page), 2);
}));

test('limpar numa aba: a outra não grava por cima do backup da pasta', () => caso([criarRegisto(1), criarRegisto(2)], async (page, context) => {
    await ligarPasta(page, 2);
    const outra = await context.newPage();
    outra.on('dialog', d => d.accept());
    await outra.goto(url);
    await outra.waitForFunction(() => window.__appPronta === true);
    await outra.evaluate(() => limparTodosDados());
    await page.waitForFunction(() => registos.length === 0);
    await acrescentar(page, criarRegisto(9));
    await passarAPausa(page);
    assert.equal(await naPasta(page), 2);
    assert.ok(await page.isVisible('#backupPastaAviso'), 'avisa, em vez de gravar');
}));

test('um backup vazio nunca substitui um com registos sem ficar uma cópia', () => caso([criarRegisto(1), criarRegisto(2)], async page => {
    await ligarPasta(page, 2);
    // Primeira cópia feita agora: as versões da própria página só voltam a ser copiadas daqui a uma hora
    await page.evaluate(async f => { window.__PASTA.raiz[f] = JSON.stringify({ updatedAt: '2026-01-01T00:00:00.000Z', registos: [{}] }); await backupPasta.gravarAgora(); }, FICHEIRO);
    await page.evaluate(async () => { registos = []; await salvarDados(); await backupPasta.gravarAgora(); });
    assert.equal(await naPasta(page), 0);
    const copias = await page.evaluate(() => Object.values(window.__PASTA.copias).map(t => JSON.parse(t).registos.length));
    assert.ok(copias.includes(2), `cópias: ${copias}`);
}));

const MAU = { toString: 1, valueOf: 1 };
const referenciasMas = {
    tArtigo: [{ CODIGO: MAU, DESCRICAO: MAU, ARMAZEM: MAU }], tServicos: [{ ID_Servico: MAU, Servico: MAU, Local: MAU }],
    tUtilizadores: [{ UUID: 'mau', Nome: MAU }], tErros: [{ Codigo: MAU, Descricao: MAU }], tOrigem: [{ Nome: MAU, Ativo: true }],
};
const abreBem = async page => {
    await page.reload();
    await page.waitForFunction(() => window.__appPronta === true, null, { timeout: 10000 });
    assert.ok(await page.locator('#opFolha tbody .folha-codigo').count() > 0, 'a folha tem linhas');
};

test('referências estragadas num backup importado não impedem a app de abrir', () => caso([criarRegisto(1)], async page => {
    assert.equal(await importar(page, { registos: [], ...referenciasMas }), true);
    await abreBem(page);
}));

test('referências estragadas que já estejam gravadas não impedem a app de abrir', () => caso([criarRegisto(1)], abreBem,
    { kanban_v5_ref_utilizadores: [{ UUID: 'mau', Nome: MAU }], kanban_v5_ref_artigo: referenciasMas.tArtigo, kanban_v5_ref_erros: referenciasMas.tErros }));

test('ao juntar, uma data de modificação no futuro não ganha à versão local', () => caso([criarRegisto(1, { obs: 'local' }), criarRegisto(2, { obs: 'local' })], async page => {
    const mais = h => new Date(DATA_PADRAO.getTime() + h * 3600e3).toISOString();
    await importar(page, { registos: [
        criarRegisto(1, { obs: 'futuro', dataModificacao: '9999-01-01T00:00:00.000Z' }),
        criarRegisto(2, { obs: 'relógio adiantado', dataModificacao: mais(1) }),
        criarRegisto(3, { timestamp: '9999-01-01T00:00:00.000Z', dataModificacao: '9999-01-01T00:00:00.000Z' }),
    ] });
    const lidos = await page.evaluate(() => registos.map(r => ({ obs: r.obs, ano: r.dataModificacao.slice(0, 4) })));
    assert.equal(lidos.length, 3);
    assert.equal(lidos[0].obs, 'local');
    assert.equal(lidos[1].obs, 'relógio adiantado', 'uma diferença pequena entre relógios continua a contar');
    assert.notEqual(lidos[2].ano, '9999');
}));

test('uma quantidade absurda não chega aos totais', () => caso([criarRegisto(1, { qtdKanbans: 2 })], async page => {
    await importar(page, { registos: [criarRegisto(2, { qtdKanbans: '9'.repeat(400) }), criarRegisto(3, { qtdKanbans: '9'.repeat(20) })] });
    assert.deepEqual(await page.evaluate(() => registos.map(r => r.qtdKanbans)), [2, 1, 1]);
    const linha = page.locator('#opFolha tbody:not(.hidden):not(#folhaHoje) tr').last();
    const erros = await linha.evaluate(l => { l.querySelector('.folha-qtd').value = '9'.repeat(20); return lerLinhaFolha(l).erros.map(e => e[0]); });
    assert.ok(erros.includes('.folha-qtd'));
}));

test('nomes como __proto__ contam nos indicadores e não alteram os objetos da página', () => caso([], async page => {
    const p = { servico: '__proto__', origem: '__proto__', artigoDescricao: '__proto__', tipoErro: '__proto__', ultimoEstadoRFID: '__proto__', qtdKanbans: 3 };
    await importar(page, { registos: [criarRegisto(1, p), criarRegisto(2, p)] });
    await page.evaluate(() => {
        // Sem filtro de origem nem de datas: conta tudo
        mudarTabPrincipal('dashboards');
        gestaoDataInicio = opDataInicio = qualDataInicio = '2026-01-01';
        gestaoDataFim = opDataFim = qualDataFim = '2026-12-31';
        gestaoOrigensAtivas.add('__proto__'); qualidadeOrigensAtivas.add('__proto__');
        for (const d of ['operacional', 'gestao', 'qualidade', 'perdas']) mudarDashboard(d);
        atualizarDashboardOperacional(); atualizarDashboardGestao(); atualizarDashboardQualidade();
    });
    assert.deepEqual(await page.evaluate(() => Object.keys(Object.prototype)), []);
    for (const id of ['gestaoTopServicos', 'gestaoTopArtigos', 'gestaoDistribuicaoOrigem', 'qualAnaliseErros']) {
        assert.match(await page.textContent('#' + id), /__proto__/, id);
    }
    assert.match(await page.textContent('#gestaoTopServicos'), /6 \(100\.0%\)/);
}));
