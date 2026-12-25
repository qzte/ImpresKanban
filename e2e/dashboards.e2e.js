// Filtros dos 3 dashboards (Operacional, Gestão, Qualidade) — todos passam
// por criarFiltroDashboard()/ligarFiltroDashboard() (v4.22.0). Antes disso
// não havia nenhum teste de interface nesta área; o Operacional tinha a
// sua própria cópia de filtroRapido/aplicarFiltro/limparFiltro em vez de
// usar a fábrica partilhada com Gestão e Qualidade.

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { iniciarServidor, abrirApp, criarRegisto, REFERENCIAS, chromium } = require('./helpers');

let browser, servidor, url;
before(async () => {
    ({ servidor, url } = await iniciarServidor());
    browser = await chromium.launch();
});
after(async () => {
    await browser?.close();
    servidor?.close();
});

// 3 registos em anos diferentes (2 no ano atual, 1 no anterior) e 2 origens
// distintas do que a app usa por omissão quando não há T_Origem carregada
// (Armazém/Externo A/Externo B — ver carregarReferencias())
function seed() {
    return [
        criarRegisto(1, { data: '2026-09-23', origem: 'Armazém' }),
        criarRegisto(2, { data: '2026-09-01', origem: 'Externo A' }),
        criarRegisto(3, { data: '2025-01-01', origem: 'Armazém' }),
    ];
}

describe('Dashboard Operacional', () => {
    test('filtroRapido + limparFiltroOperacional filtram por data', async () => {
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: seed() },
        });
        try {
            await page.click('#mainTabDashboards');
            assert.equal(await page.textContent('#opRegistosHoje'), '1', 'por omissão mostra "hoje"');

            await page.click(`button[data-acao="filtroRapido"][data-arg="anoAtual"]`);
            assert.equal(await page.inputValue('#opDataInicio'), '2026-01-01');
            assert.equal(await page.textContent('#opRegistosHoje'), '2', 'só os 2 registos de 2026');

            await page.click('button[data-acao="limparFiltroOperacional"]');
            assert.equal(await page.inputValue('#opDataInicio'), '');
            assert.equal(await page.textContent('#opRegistosHoje'), '1', 'volta a "hoje"');
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});

describe('Dashboard Operacional — segurança (v4.34.1)', () => {
    test('uma data com HTML (backup/Excel manipulado) não corre script nos gráficos por dia/mês', async () => {
        // A data começa por 2026-09-22 para cair dentro do filtro «ano atual»
        // (comparação de strings) e chegar aos gráficos, como antes da correção
        const payload = '2026-09-22"><img src=x onerror="window.__xss=1">';
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: [...seed(), criarRegisto(9, { data: payload })] },
        });
        try {
            await page.click('#mainTabDashboards');
            await page.click(`button[data-acao="filtroRapido"][data-arg="anoAtual"]`);
            assert.equal(await page.evaluate(() => window.__xss), undefined, 'o onerror injetado não correu');
            assert.equal(await page.locator('#opAtividadeDia img, #opAtividadeMes img').count(), 0);
            // Os registos com data válida continuam nos gráficos
            assert.equal(await page.locator('#opAtividadeDia [data-acao="abrirDetalheDia"]').count(), 4, '2 dias válidos × (registos + kanbans)');
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});

describe('qtdKanbans com HTML num backup (v4.36.1)', () => {
    test('não entra no Histórico nem nos totais: conta como 1', async () => {
        const payload = '<a id="inj" href="https://exemplo.invalid/">Sessão expirada</a>';
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: [criarRegisto(1, { data: '2026-09-23', qtdKanbans: payload }), criarRegisto(2, { data: '2026-09-23', qtdKanbans: 2 })] },
        });
        try {
            await page.click('[data-acao="mudarOpTab"][data-arg="historico"]');
            await page.click('#mainTabDashboards');
            assert.equal(await page.locator('#inj').count(), 0, 'link injetado não aparece');
            assert.equal(await page.textContent('#opKanbansHoje'), '3', '1 (normalizado) + 2');
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});

describe('Dashboard Gestão', () => {
    test('filtro de origem + filtroRapidoGestao/limparFiltroGestao', async () => {
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: seed() },
        });
        try {
            await page.click('#mainTabDashboards');
            await page.click('#dashTabGestao');
            assert.equal(await page.textContent('#gestaoTotalRegistos'), '3');

            // Clicar "Todas" com tudo ativo desativa tudo (toggleOrigem('todas'));
            // clicar de seguida "Externo A" ativa só essa — isola-a
            await page.locator('#containerBotoesOrigemGestao button').filter({ hasText: 'Todas' }).click();
            await page.locator('#containerBotoesOrigemGestao button').filter({ hasText: 'Externo A' }).click();
            assert.equal(await page.textContent('#gestaoTotalRegistos'), '1', 'só o registo de Externo A');

            await page.click('button[data-acao="limparFiltroGestao"]');
            assert.equal(await page.textContent('#gestaoTotalRegistos'), '3', 'origem reposta a todas');

            await page.click(`button[data-acao="filtroRapidoGestao"][data-arg="anoAtual"]`);
            assert.equal(await page.inputValue('#gestaoDataInicio'), '2026-01-01');
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});

describe('Dashboard Qualidade', () => {
    test('filtroRapidoQualidade/limparFiltroQualidade e alternar dashboard não perde os botões de origem', async () => {
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: seed() },
        });
        try {
            await page.click('#mainTabDashboards');
            await page.click('#dashTabQualidade');
            await page.click(`button[data-acao="filtroRapidoQualidade"][data-arg="anoAtual"]`);
            assert.equal(await page.inputValue('#qualDataInicio'), '2026-01-01');

            await page.click('button[data-acao="limparFiltroQualidade"]');
            assert.equal(await page.inputValue('#qualDataInicio'), '');

            // atualizarBotoesOrigem() global (Gestão) é chamada por
            // mudarDashboard() ao reabrir a tab — confirma que continua
            // ligada ao objeto certo depois do refactor dos wrappers
            await page.click('#dashTabGestao');
            await page.waitForTimeout(100);
            await expectOrigemBotoesVisiveis(page);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});

async function expectOrigemBotoesVisiveis(page) {
    const n = await page.locator('#containerBotoesOrigemGestao button').count();
    assert.ok(n > 0, 'botões de origem da Gestão continuam a ser desenhados');
}

describe('Só o dashboard à vista é desenhado (v4.37.0)', () => {
    test('escondidos não são refeitos; ao abrir mostram os dados atuais', async () => {
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: seed() },
        });
        const contar = () => page.evaluate(() => ({ ...window.__desenhos }));
        const acrescentar = i => page.evaluate(async r => { registos.push(r); await atualizarInterface(); },
            criarRegisto(i, { data: '2026-09-23' }));
        try {
            await page.evaluate(() => {
                window.__desenhos = { Operacional: 0, Gestao: 0, Qualidade: 0 };
                for (const nome of Object.keys(window.__desenhos)) {
                    const original = window['atualizarDashboard' + nome];
                    window['atualizarDashboard' + nome] = () => { window.__desenhos[nome]++; original(); };
                }
            });
            await acrescentar(10); // no separador Registos
            assert.deepEqual(await contar(), { Operacional: 0, Gestao: 0, Qualidade: 0 });

            await page.click('#mainTabDashboards');
            assert.deepEqual(await contar(), { Operacional: 1, Gestao: 0, Qualidade: 0 });
            assert.equal(await page.textContent('#opRegistosHoje'), '2');

            await page.click('#dashTabGestao');
            assert.equal(await page.textContent('#gestaoTotalRegistos'), '4');
            await page.click('#dashTabQualidade');
            assert.equal(await page.textContent('#qualRegistosPeriodo'), '4');
            await page.click('#dashTabGestao');
            assert.deepEqual(await contar(), { Operacional: 1, Gestao: 1, Qualidade: 1 }, 'sem alterações não se refaz');

            await acrescentar(11); // com o de Gestão aberto
            assert.equal(await page.textContent('#gestaoTotalRegistos'), '5', 'o que está à vista atualiza logo');
            await page.click('#dashTabOperacional');
            assert.equal(await page.textContent('#opRegistosHoje'), '3');
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});

describe('Gráficos com o teclado (v4.37.0)', () => {
    test('Tab chega às barras com dados, Enter/Espaço abre o detalhe, Esc fecha e devolve o foco', async () => {
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: seed() },
        });
        const aberto = () => page.evaluate(() => !document.getElementById('modalDetalheGrafico').classList.contains('hidden'));
        const foco = () => page.evaluate(() => document.activeElement.getAttribute('title'));
        try {
            await page.click('#mainTabDashboards');
            const comDados = page.locator('#dashOperacional .barra-hover[role="button"][tabindex="0"]');
            assert.ok(await comDados.count() >= 4);
            assert.equal(await page.locator('#dashOperacional .barra-hover[title^="8h: 0 registos"]').getAttribute('tabindex'), '-1', 'barra vazia fora do Tab');

            await comDados.first().focus();
            const titulo = await foco();
            await page.keyboard.press('Enter');
            assert.equal(await aberto(), true);
            assert.equal(await foco(), 'Fechar', 'o foco entra no detalhe');
            await page.keyboard.press('Tab');
            assert.equal(await page.evaluate(() => !!document.activeElement.closest('#modalDetalheGrafico')), true, 'o Tab não sai do detalhe');
            await page.keyboard.press('Escape');
            assert.equal(await aberto(), false);
            assert.equal(await foco(), titulo, 'o foco volta à barra');
            await page.keyboard.press('Space');
            assert.equal(await aberto(), true);
            await page.click('#modalDetalheGrafico [title="Fechar"]');
            assert.equal(await foco(), titulo);

            await page.click('#dashTabQualidade');
            await page.locator('.erro-cartao').first().focus();
            await page.keyboard.press('Enter');
            assert.match(await page.textContent('#modalDetalheTitle'), /^Erro — /);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});

describe('Filtros do Histórico (v4.37.0)', () => {
    test('cada campo tem a sua etiqueta', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { storage: { ...REFERENCIAS } });
        try {
            for (const [nome, id] of [['Data Início', 'histDataInicio'], ['Data Fim', 'histDataFim'], ['Origem', 'histOrigem'],
                ['Serviço', 'histServico'], ['Artigo', 'histArtigo'], ['Tipo de Erro', 'histTipoErro']]) {
                assert.equal(await page.locator(`label[for="${id}"]`).textContent(), nome);
            }
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});
