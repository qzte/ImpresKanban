// Testes da v5 (v5/index.html): segurança dos dados importados, bibliotecas
// embutidas, armazenamento em IndexedDB e importação de backups (v5.3.0).

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');
const { iniciarServidor, abrirApp, criarRegisto, REFERENCIAS, FIXTURES_DIR, chromium } = require('./helpers');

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

// As mesmas sementes da app publicada, com o prefixo da v5
const semente = (registos, extra = {}) => ({
    ...Object.fromEntries(Object.entries(REFERENCIAS).map(([k, v]) => [k.replace('kanban_', 'kanban_v5_'), v])),
    ...(registos ? { kanban_v5_registos: registos } : {}),
    ...extra,
});
const HOJE = { data: '2026-09-23', timestamp: '2026-09-23T09:00:00.000Z' };
const ficheiro = dados => ({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(dados)) });
// Responde aos confirm() pela ordem dada; devolve os textos mostrados
function responder(page, respostas) {
    const textos = [];
    page.on('dialog', d => { textos.push(d.message()); return respostas.shift() ? d.accept() : d.dismiss(); });
    return textos;
}
const importar = async (page, dados) => {
    await page.setInputFiles('#fileBackup', ficheiro(dados));
};
const alerta = (page, texto) => page.waitForFunction(t => document.getElementById('importAlert').textContent.includes(t), texto);
const lerIDB = (page, chave) => page.evaluate(c => armazemLer(c).then(t => JSON.parse(t)), chave);

describe('v5: um backup manipulado não corre código', () => {
    const HTML = '"><img class="inj" src="x" onerror="window.__xss=1">';
    const JS = "2026-09-23');window.__xss=1;('";
    const CAMPOS = ['uuid', 'id', 'data', 'timestamp', 'dataModificacao', 'utilizadorUUID', 'utilizadorNome', 'servicoId', 'servico', 'local',
        'artigo', 'artigoDescricao', 'idTag', 'armazem', 'origem', 'qtdKanbans', 'tipoErro', 'ultimoEstadoRFID', 'obs'];
    // [nome, valor] — a lista contorna um escape que só trata strings
    for (const [nome, valor] of [['HTML', HTML], ['JavaScript', JS], ['HTML numa lista', [HTML]]]) {
        test(`${nome} em cada campo dos registos e das referências`, async () => {
            const { context, page } = await abrirApp(browser, url, { storage: semente(), aceitarDialogos: true });
            try {
                const registos = CAMPOS.map((c, i) => criarRegisto(i, { ...HOJE, tipoErro: '5', [c]: valor }));
                await importar(page, {
                    registos,
                    tArtigo: [{ CODIGO: valor, DESCRICAO_CODIGO: valor, ARMAZEM: valor }],
                    tServicos: [{ ID_Servico: valor, Servico: valor, Local: valor }],
                    tUtilizadores: [{ UUID: valor, Nome: valor }],
                    tErros: [{ Codigo: '5', Descricao: valor }, { Codigo: valor, Descricao: valor }],
                    tOrigem: [{ Nome: valor, Ativo: true }, { Nome: 'Armazém', Ativo: true }],
                });
                await alerta(page, 'Backup');
                assert.ok(await page.evaluate(() => registos.length) >= CAMPOS.length - 1, 'os registos entraram');

                await page.evaluate(async () => {
                    const pausa = () => new Promise(r => setTimeout(r, 60));
                    // Abrir tudo e clicar em tudo o que tem ação com dados
                    const clicar = async sel => {
                        const n = document.querySelectorAll(sel).length;
                        for (let i = 0; i < n; i++) {
                            try { document.querySelectorAll(sel)[i]?.dispatchEvent(new MouseEvent('click', { bubbles: true })); } catch (e) { /* segue */ }
                            fecharModalDetalhe();
                        }
                        await pausa();
                    };
                    mudarTabPrincipal('dashboards');
                    for (const d of ['operacional', 'gestao', 'qualidade', 'perdas']) {
                        mudarDashboard(d); await pausa();
                        if (d === 'operacional') { filtroRapido('anoAtual'); await pausa(); }
                        await clicar('#dash' + d[0].toUpperCase() + d.slice(1) + ' .grafico-clickable');
                    }
                    mudarTabPrincipal('operacoes'); mudarOpTab('historico'); await pausa();
                    await clicar('#histDataTable button[aria-label^="Editar"]');
                    mudarOpTab('batch'); adicionarLinhaArtigo(); adicionarLinhaServico(); await pausa();
                    mudarTabPrincipal('relatorios'); mudarTabPrincipal('gestao'); await pausa();
                });
                await page.waitForTimeout(200);
                assert.equal(await page.evaluate(() => window.__xss), undefined, 'correu código do backup');
                assert.equal(await page.locator('.inj').count(), 0, 'entrou HTML do backup');
            } finally {
                await context.close();
            }
        });
    }

    test('a quantidade de kanbans é sempre um inteiro: os totais somam', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { aceitarDialogos: true,
            storage: semente([criarRegisto(1, { ...HOJE, qtdKanbans: '<b>9</b>' }), criarRegisto(2, { ...HOJE, qtdKanbans: '4' }), criarRegisto(3, { ...HOJE, qtdKanbans: 2 })]) });
        try {
            assert.deepEqual(await page.evaluate(() => registos.map(r => r.qtdKanbans)), [1, 4, 2]);
            await page.click('#mainTabDashboards');
            assert.equal(await page.textContent('#opKanbansHoje'), '7');
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('clicar numa barra e em Editar continua a funcionar', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { storage: semente([criarRegisto(1, HOJE)]) });
        try {
            await page.click('#mainTabDashboards');
            for (const [sel, titulo] of [['#opAtividadeDia', 'Registos — 23/09/2026'], ['#opAtividadeMes', /Registos — Set\S* 2026/]]) {
                await page.locator(`${sel} .grafico-clickable`).first().click();
                assert.match(await page.textContent('#modalDetalheTitle'), new RegExp(titulo));
                assert.equal(await page.locator('#modalDetalheTabela tr').count(), 1);
                await page.keyboard.press('Escape');
            }
            await page.click('#mainTabOperacoes');
            await page.click('#opTabHistorico');
            await page.locator('#histDataTable button[aria-label^="Editar"]').click();
            await page.waitForFunction(() => document.getElementById('servicoId').value === '101');
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});

describe('v5: Excel e PDF com as bibliotecas embutidas', () => {
    test('por file:// e sem internet: importa e exporta Excel, gera o PDF, sem pedidos à rede', async () => {
        const pedidos = [];
        const { context, page, erros } = await abrirApp(browser, pathToFileURL(path.join(__dirname, '..', 'v5', 'index.html')).href,
            { storage: semente([criarRegisto(1, { ...HOJE, tipoErro: '5' })]) });
        page.on('request', r => { if (/^https?:/.test(r.url())) pedidos.push(r.url()); });
        try {
            assert.equal(await page.locator('script[src^="http"]').count(), 0, 'nenhum script de fora');
            await page.click('#mainTabGestao');
            await page.setInputFiles('#fileReferencia', path.join(FIXTURES_DIR, 'referencias-exemplo.xlsx'));
            await page.waitForFunction(() => /Referências carregadas/.test(document.getElementById('referenciaAlert').textContent));
            const [excel] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => exportarDados())]);
            assert.match(excel.suggestedFilename(), /\.xlsx$/);
            assert.equal(await page.evaluate(() => XLSX.version), '0.20.3');
            const [pdf] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => { exportarRelatorioPDF('mensal', 'atual'); })]);
            assert.match(pdf.suggestedFilename(), /\.pdf$/);
            assert.equal(await page.evaluate(() => jspdf.jsPDF.version), '4.2.1');
            assert.deepEqual(pedidos, []);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});

describe('v5: dados em IndexedDB', () => {
    test('os dados que estavam em localStorage passam para IndexedDB sem se perder nada, e sobrevivem a um reload', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { storage: semente([criarRegisto(1, HOJE), criarRegisto(2, HOJE)]) });
        try {
            assert.equal(await page.evaluate(() => registos.length), 2);
            assert.equal(await page.evaluate(() => localStorage.getItem('kanban_v5_registos')), null, 'liberta o localStorage');
            assert.equal((await lerIDB(page, 'kanban_v5_registos')).length, 2);
            assert.equal((await lerIDB(page, 'kanban_v5_ref_artigo')).length, 2);
            await page.reload();
            await page.waitForFunction(() => window.__appPronta === true);
            assert.deepEqual(await page.evaluate(() => [registos.length, tArtigo.length, tServicos.length, tErros.length]), [2, 2, 2, 2]);
            // A app publicada partilha a origem: a v5 não toca na base de dados dela
            assert.deepEqual((await page.evaluate(() => indexedDB.databases())).map(d => d.name).filter(n => n === 'kanban_kpi_db'), []);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('com o localStorage cheio, a passagem para IndexedDB também funciona', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { storage: semente([criarRegisto(1, HOJE)]) });
        try {
            await page.evaluate(async r => {
                await comBD('readwrite', s => s.clear());
                localStorage.removeItem('kanban_v5_migrado_idb');
                localStorage.setItem('kanban_v5_registos', JSON.stringify([r]));
                window.onbeforeunload = null;
                dadosCarregados = false; // o fecho da página não regrava
                for (let n = 1 << 20; n >= 1; n >>= 1) {
                    try { for (;;) localStorage.setItem('kanban_v5_backup', (localStorage.getItem('kanban_v5_backup') || '') + 'x'.repeat(n)); } catch (e) { /* cheio */ }
                }
            }, criarRegisto(7, HOJE));
            await page.reload();
            await page.waitForFunction(() => window.__appPronta === true);
            assert.deepEqual(await page.evaluate(() => registos.map(r => r.uuid)), ['seed-7']);
            assert.equal(await page.evaluate(() => usaIndexedDB()), true);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('guarda 20 000 registos (acima do limite do localStorage)', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { storage: semente([]) });
        try {
            const ok = await page.evaluate(async modelo => {
                registos = Array.from({ length: 20000 }, (_, i) => ({ ...modelo, uuid: 'g-' + i, obs: 'x'.repeat(100) }));
                return salvarDados();
            }, criarRegisto(1, HOJE));
            assert.equal(ok, true);
            await page.reload();
            await page.waitForFunction(() => window.__appPronta === true);
            assert.equal(await page.evaluate(() => registos.length), 20000);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('sem IndexedDB continua a funcionar em localStorage', async () => {
        const context = await browser.newContext({ serviceWorkers: 'block' });
        const page = await context.newPage();
        try {
            await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', { value: undefined }));
            await page.goto(url);
            await page.waitForFunction(() => window.__appPronta === true);
            assert.equal(await page.evaluate(async r => { registos.push(r); return salvarDados(); }, criarRegisto(1, HOJE)), true);
            await page.reload();
            await page.waitForFunction(() => window.__appPronta === true);
            assert.equal(await page.evaluate(() => registos.length), 1);
        } finally {
            await context.close();
        }
    });

    test('se a gravação falhar, avisa e não fica com o registo a fingir que gravou', async () => {
        const { context, page } = await abrirApp(browser, url, { storage: semente([criarRegisto(1, HOJE)]), aceitarDialogos: true });
        try {
            await page.evaluate(() => {
                const original = IDBObjectStore.prototype.put;
                IDBObjectStore.prototype.put = function (v, k) {
                    if (k === 'kanban_v5_registos') throw new DOMException('cheio', 'QuotaExceededError');
                    return original.call(this, v, k);
                };
            });
            await page.selectOption('#utilizadorUUID', 'user-1');
            await page.fill('#servicoId', '202');
            await page.fill('#artigo', '0000067890');
            await page.selectOption('#origem', 'Armazém');
            await page.selectOption('#tipoErro', '1');
            await page.click('#kanbanForm button[type="submit"]');
            await alerta(page, 'NÃO');
            assert.equal(await page.evaluate(() => registos.length), 1);
            assert.equal(await page.inputValue('#artigo'), '0000067890', 'o formulário fica preenchido');
        } finally {
            await context.close();
        }
    });

    test('se a base de dados não abrir depois de migrada, não grava uma lista vazia por cima', async () => {
        const { context, page } = await abrirApp(browser, url, { storage: semente([criarRegisto(1, HOJE)]) });
        try {
            await page.addInitScript(() => {
                if (sessionStorage.getItem('falhar') === '1') {
                    const abrir = IDBFactory.prototype.open;
                    IDBFactory.prototype.open = function (n, v) { if (n === 'kanban_v5_db') throw new Error('bloqueada'); return abrir.call(this, n, v); };
                }
            });
            await page.evaluate(() => sessionStorage.setItem('falhar', '1'));
            await page.reload();
            await page.waitForFunction(() => window.__appPronta === true);
            await alerta(page, 'Não foi possível abrir os dados');
            assert.equal(await page.evaluate(() => salvarDados()), false, 'recusa gravar');
            await page.evaluate(() => sessionStorage.removeItem('falhar'));
            await page.reload();
            await page.waitForFunction(() => window.__appPronta === true);
            assert.equal(await page.evaluate(() => registos.length), 1, 'os dados continuam lá');
        } finally {
            await context.close();
        }
    });

    test('Limpar todos os dados apaga também o IndexedDB', async () => {
        const { context, page } = await abrirApp(browser, url, { storage: semente([criarRegisto(1, HOJE)]), aceitarDialogos: true });
        try {
            await page.evaluate(() => limparTodosDados());
            await page.waitForTimeout(2500);
            await page.waitForFunction(() => window.__appPronta === true);
            assert.deepEqual(await page.evaluate(() => [registos.length, tArtigo.length]), [0, 0]);
        } finally {
            await context.close();
        }
    });
});

describe('v5: importar um backup', () => {
    const atuais = () => semente([criarRegisto(1, HOJE), criarRegisto(2, HOJE)]);
    const backup = { registos: [criarRegisto(2, HOJE), criarRegisto(3, HOJE), null], tErros: [{ Codigo: '9', Descricao: 'Novo' }] };

    test('Juntar: acrescenta os novos, sem duplicar nem apagar', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { storage: atuais() });
        try {
            const textos = responder(page, [true, true]);
            await importar(page, backup);
            await alerta(page, '1 registo');
            assert.equal(textos.length, 2);
            assert.deepEqual((await lerIDB(page, 'kanban_v5_registos')).map(r => r.uuid), ['seed-1', 'seed-2', 'seed-3']);
            assert.equal(await page.evaluate(() => tErros.length), 3);
            assert.doesNotMatch(await page.textContent('#importAlert'), /<strong>/);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('Substituir precisa de uma confirmação própria; recusar não muda nada', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { storage: atuais() });
        try {
            const respostas = [true, false, false];
            const textos = responder(page, respostas);
            await importar(page, backup);
            await page.waitForTimeout(300);
            assert.equal(textos.length, 3);
            assert.match(textos[2], /apaga/i);
            assert.deepEqual(await page.evaluate(() => registos.map(r => r.uuid)), ['seed-1', 'seed-2']);

            respostas.push(true, false, true);
            await importar(page, backup);
            await alerta(page, 'restaurado');
            assert.deepEqual((await lerIDB(page, 'kanban_v5_registos')).map(r => r.uuid), ['seed-2', 'seed-3']);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('um ficheiro sem lista de registos é recusado', async () => {
        const { context, page } = await abrirApp(browser, url, { storage: atuais() });
        try {
            await importar(page, { registos: 'x' });
            await alerta(page, 'inválido');
            assert.equal(await page.evaluate(() => registos.length), 2);
        } finally {
            await context.close();
        }
    });
});
