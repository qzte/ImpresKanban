// v5.7.0: revisão de design — o que está escolhido fica marcado, as contagens das
// origens, as cores dos erros e o Histórico no telemóvel

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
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

const ERROS = [...REFERENCIAS.kanban_ref_erros, { Codigo: '2', Descricao: 'KB Perdido' }];
const caso = (nome, registos, corpo) => test(nome, async () => {
    const storage = Object.fromEntries(Object.entries({ ...REFERENCIAS, kanban_ref_erros: ERROS, kanban_registos: registos })
        .map(([k, v]) => [k.replace('kanban_', 'kanban_v5_'), v]));
    const { context, page, erros } = await abrirApp(browser, url, { storage });
    try {
        await corpo(page);
        assert.deepEqual(erros, []);
    } finally {
        await context.close();
    }
});
// Botões marcados (aria-pressed) de uma ação
const marcados = (page, acao) => page.$$eval(`button[data-acao="${acao}"][aria-pressed="true"]`, b => b.map(x => x.dataset.arg));
const HOJE = '2026-09-23';
const painel = async (page, nome) => { await page.click('#mainTabDashboards'); await page.click(`#dashTab${nome}`); };

describe('v5.7.0: o que está escolhido fica marcado', () => {
    caso('Relatórios: nada marcado ao abrir, e depois só o período escolhido', [criarRegisto(1)], async page => {
        await page.click('#mainTabRelatorios');
        for (const acao of ['selecionarPeriodoMensal', 'selecionarPeriodoAnual']) {
            assert.deepEqual(await marcados(page, acao), []);
            for (const arg of ['anterior', 'atual']) {
                await page.click(`button[data-acao="${acao}"][data-arg="${arg}"]`);
                assert.deepEqual(await marcados(page, acao), [arg]);
            }
        }
    });
    caso('painéis: o atalho, as datas à mão e Limpar', [criarRegisto(1, { data: HOJE })], async page => {
        await painel(page, 'Operacional');
        assert.deepEqual(await marcados(page, 'filtroRapido'), ['hoje'], 'sem filtro, o Operacional mostra hoje');
        await painel(page, 'Gestao');
        assert.deepEqual(await marcados(page, 'filtroRapidoGestao'), []);
        await page.click('button[data-acao="filtroRapidoGestao"][data-arg="mesAnterior"]');
        assert.deepEqual(await marcados(page, 'filtroRapidoGestao'), ['mesAnterior']);
        await page.fill('#gestaoDataInicio', '2026-08-02');
        await page.click('button[data-acao="aplicarFiltroGestao"]');
        assert.deepEqual(await marcados(page, 'filtroRapidoGestao'), []);
        await page.click('button[data-acao="filtroRapidoGestao"][data-arg="anoAtual"]');
        await page.click('button[data-acao="limparFiltroGestao"]');
        assert.deepEqual(await marcados(page, 'filtroRapidoGestao'), []);
    });
    test('a 1 de janeiro só fica marcado o atalho em que se clicou', async () => {
        const { context, page } = await abrirApp(browser, url, { agora: new Date('2026-01-01T10:00:00Z') });
        try {
            await painel(page, 'Qualidade');
            await page.click('button[data-acao="filtroRapidoQualidade"][data-arg="anoAtual"]');
            assert.deepEqual(await marcados(page, 'filtroRapidoQualidade'), ['anoAtual']);
        } finally {
            await context.close();
        }
    });
});

describe('v5.7.0: números e cores', () => {
    const origens = [
        criarRegisto(1, { data: HOJE, tipoErro: '1', qtdKanbans: 2 }), criarRegisto(2, { data: HOJE, tipoErro: '1' }),
        criarRegisto(3, { data: HOJE, tipoErro: '2', origem: 'Externo A' }), criarRegisto(4, { data: '2026-01-05', tipoErro: '5', origem: 'Externo A' }),
    ];
    for (const [nome, sufixo, acao] of [['Gestao', '', 'filtroRapidoGestao'], ['Qualidade', 'Qual', 'filtroRapidoQualidade']]) {
        caso(`${nome}: desligar uma origem não muda as contagens, mudar o período sim`, origens, async page => {
            await painel(page, nome);
            const contagens = () => page.$$eval(`#dash${nome} .count-badge`, b => b.map(x => Number(x.textContent)));
            assert.deepEqual(await contagens(), [4, 2, 2, 0]);
            await page.locator(`#dash${nome} .btn-origem-toggle`, { hasText: 'Externo A' }).click();
            assert.deepEqual(await contagens(), [4, 2, 2, 0]);
            assert.match(await page.textContent(sufixo ? '#qualPeriodoInfo' : '#gestaoPeriodoInfo'), /2 registos/);
            await page.click(`button[data-acao="${acao}"][data-arg="hoje"]`);
            assert.deepEqual(await contagens(), [3, 2, 1, 0]);
        });
    }
    caso('Qualidade: carmim só para o KB Perdido; as cores não mudam com o período', origens, async page => {
        await painel(page, 'Qualidade');
        const cores = () => page.evaluate(() => Object.fromEntries(window._qualErrosComPercentagem.map(e => [e.descricao, e.cor])));
        const todas = await cores();
        assert.equal(todas['KB Perdido'], '#A8123E');
        assert.equal(todas['Sem erro'], '#5F706A');
        assert.notEqual(todas['Kanban danificado'], '#A8123E');
        assert.equal(new Set(Object.values(todas)).size, 3);
        await page.click('button[data-acao="filtroRapidoQualidade"][data-arg="anoAtual"]');
        assert.deepEqual(await cores(), todas);
    });
    caso('vírgula decimal e Artigos Únicos', origens, async page => {
        await painel(page, 'Gestao');
        assert.equal(await page.textContent('#gestaoMediaDiaria'), '2,0');
        assert.equal(await page.textContent('#gestaoArtigosUnicos'), '1');
        await painel(page, 'Operacional');
        assert.equal(await page.textContent('#opMediaKanbans'), '1,33');
        for (const id of ['#dashOperacional', '#dashGestao', '#dashQualidade']) {
            assert.doesNotMatch(await page.textContent(id), /\d\.\d/);
        }
    });
    caso('Perdas: um serviço com poucos kanbans fica no fim', [
        criarRegisto(1, { data: HOJE, servicoId: '202', servico: 'Pediatria', tipoErro: '2', qtdKanbans: 3 }),
        criarRegisto(2, { data: HOJE, tipoErro: '2', qtdKanbans: 2 }), criarRegisto(3, { data: HOJE, qtdKanbans: 10 }),
    ], async page => {
        await page.click('#mainTabDashboards');
        assert.deepEqual(await page.$$eval('.perdas-servicos tbody td:first-child', t => t.map(x => x.textContent)), ['Urgência', 'Pediatria']);
        assert.match(await page.textContent('.perdas-poucos'), /menos de 10/);
    });
    caso('Atividade por Dia avisa quando corta os dias', Array.from({ length: 45 }, (_, i) =>
        criarRegisto(i, { data: new Date(Date.UTC(2026, 6, 1 + i)).toISOString().slice(0, 10) })), async page => {
        await painel(page, 'Operacional');
        assert.equal(await page.locator('.nota-grafico').count(), 0);
        await page.click('button[data-acao="filtroRapido"][data-arg="anoAtual"]');
        assert.match(await page.textContent('.nota-grafico'), /40 dias com registos, de 45/);
    });
});

describe('v5.7.0: telemóvel', () => {
    caso('Histórico: Editar e Eliminar ficam dentro do ecrã, com 44px', [criarRegisto(1, { tipoErro: '5' })], async page => {
        await page.setViewportSize({ width: 360, height: 740 });
        await page.click('#mainTabHistorico');
        for (const nome of ['Editar', 'Eliminar']) {
            const c = await page.locator(`#histDataTable button[aria-label^="${nome}"]`).boundingBox();
            assert.ok(c.x >= 0 && c.x + c.width <= 360, `${nome} fora do ecrã`);
            assert.ok(c.width >= 44 && c.height >= 44, `${nome} pequeno`);
        }
        await page.click('#mainTabDashboards');
        const q = await page.locator('#dashTabQualidade').boundingBox();
        assert.ok(q.x + q.width <= 360, 'separador Qualidade fora do ecrã');
    });
});
