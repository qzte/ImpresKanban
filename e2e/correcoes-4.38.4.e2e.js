// v4.38.4: ficheiros importados com valores estragados (o mesmo na v5: e2e/v5-auditoria.e2e.js).

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { iniciarServidor, abrirApp, criarRegisto, REFERENCIAS, DATA_PADRAO, chromium } = require('./helpers');

let browser, servidor, url;
before(async () => {
    ({ servidor, url } = await iniciarServidor());
    browser = await chromium.launch();
});
after(async () => {
    await browser?.close();
    servidor?.close();
});

async function caso(registos, fn, extra = {}) {
    const { context, page, erros } = await abrirApp(browser, url, { storage: { ...REFERENCIAS, kanban_registos: registos, ...extra } });
    page.on('dialog', d => d.accept());
    try {
        await fn(page);
        assert.deepEqual(erros, []);
    } finally {
        await context.close();
    }
}
const importar = (page, backup) => page.evaluate(t => importarBackupTexto(t), JSON.stringify(backup));
const recarregar = async page => {
    await page.reload();
    await page.waitForFunction(() => window.__appPronta === true, null, { timeout: 10000 });
};
const abrirTudo = page => page.evaluate(() => {
    mudarTabPrincipal('dashboards');
    gestaoDataInicio = opDataInicio = qualDataInicio = '2026-01-01';
    gestaoDataFim = opDataFim = qualDataFim = '2026-12-31';
    for (const s of [gestaoOrigensAtivas, qualidadeOrigensAtivas]) for (const r of registos) s.add(normalizarOrigem(r.origem));
    for (const d of ['operacional', 'gestao', 'qualidade']) mudarDashboard(d);
    atualizarDashboardOperacional(); atualizarDashboardGestao(); atualizarDashboardQualidade();
    mudarTabPrincipal('operacoes'); mudarOpTab('historico'); aplicarFiltrosHistorico();
});

const MAU = { toString: 1, valueOf: 1 };
const REFERENCIAS_MAS = {
    tArtigo: [{ CODIGO: MAU, DESCRICAO: MAU, ARMAZEM: MAU }], tServicos: [{ ID_Servico: MAU, Servico: MAU, Local: MAU }],
    tUtilizadores: [{ UUID: 'mau', Nome: MAU }], tErros: [{ Codigo: MAU, Descricao: MAU }], tOrigem: [{ Nome: MAU, Ativo: true }],
};

test('referências estragadas num backup importado não impedem a app de abrir', () => caso([criarRegisto(1)], async page => {
    assert.equal(await importar(page, { registos: [], ...REFERENCIAS_MAS }), true);
    await recarregar(page);
}));

test('referências estragadas que já estejam gravadas não impedem a app de abrir', () => caso([criarRegisto(1)], recarregar, {
    kanban_ref_artigo: REFERENCIAS_MAS.tArtigo, kanban_ref_servicos: REFERENCIAS_MAS.tServicos, kanban_ref_origem: REFERENCIAS_MAS.tOrigem,
    kanban_ref_utilizadores: REFERENCIAS_MAS.tUtilizadores, kanban_ref_erros: REFERENCIAS_MAS.tErros,
}));

test('campos estragados num registo não bloqueiam o Histórico nem os indicadores', () => caso([criarRegisto(1)], async page => {
    const campos = ['uuid', 'data', 'timestamp', 'dataModificacao', 'utilizadorUUID', 'utilizadorNome', 'utilizadorEmail', 'servicoId', 'servico',
        'local', 'artigo', 'artigoDescricao', 'idTag', 'armazem', 'origem', 'tipoErro', 'ultimoEstadoRFID', 'obs'];
    const maus = campos.flatMap((c, i) => [criarRegisto(100 + i, { [c]: MAU }), criarRegisto(200 + i, { [c]: true })]);
    assert.equal(await importar(page, { registos: maus }), true);
    await abrirTudo(page);
    await recarregar(page);
    await abrirTudo(page);
    assert.equal(await page.evaluate(() => registos.length), 1 + maus.length);
}));

test('ao concatenar, uma data de modificação no futuro não ganha à versão local', () => caso([criarRegisto(1, { obs: 'local' }), criarRegisto(2, { obs: 'local' })], async page => {
    await importar(page, { registos: [
        criarRegisto(1, { obs: 'futuro', dataModificacao: '9999-01-01T00:00:00.000Z' }),
        criarRegisto(2, { obs: 'relógio adiantado', dataModificacao: new Date(DATA_PADRAO.getTime() + 3600e3).toISOString() }),
    ] });
    assert.deepEqual(await page.evaluate(() => registos.map(r => r.obs)), ['local', 'relógio adiantado']);
}));

test('uma quantidade absurda não chega aos totais', () => caso([criarRegisto(1, { qtdKanbans: 2 })], async page => {
    await importar(page, { registos: [criarRegisto(2, { qtdKanbans: '9'.repeat(400) }), criarRegisto(3, { qtdKanbans: 1e30 })] });
    assert.deepEqual(await page.evaluate(() => registos.map(r => r.qtdKanbans)), [2, 1, 1]);
}));

test('nomes como __proto__ contam nos indicadores e no PDF, e não alteram os objetos da página', () => caso([], async page => {
    const p = { servico: '__proto__', origem: '__proto__', artigoDescricao: '__proto__', tipoErro: '__proto__', ultimoEstadoRFID: '__proto__', qtdKanbans: 3, data: '2026-09-10' };
    await importar(page, { registos: [criarRegisto(1, p), criarRegisto(2, p)] });
    await abrirTudo(page);
    await page.click('#mainTabRelatorios');
    await page.click('button[data-acao="selecionarPeriodoMensal"][data-arg="atual"]');
    await page.waitForFunction(() => !document.getElementById('btnGerarMensal').disabled);
    await Promise.all([page.waitForEvent('download'), page.click('#btnGerarMensal')]);
    assert.deepEqual(await page.evaluate(() => Object.keys(Object.prototype)), []);
    for (const id of ['gestaoTopServicos', 'gestaoTopArtigos', 'gestaoDistribuicaoOrigem', 'qualAnaliseErros']) {
        assert.match(await page.textContent('#' + id), /__proto__/, id);
    }
}));
