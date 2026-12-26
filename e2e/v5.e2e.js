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
                    mudarOpTab('folha'); await pausa(); mudarModoFolha('servicos'); await pausa();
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
            await page.click('#dashTabOperacional');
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
            await page.click('#dashTabOperacional');
            for (const [sel, titulo] of [['#opAtividadeDia', 'Registos — 23/09/2026'], ['#opAtividadeMes', /Registos — Set\S* 2026/]]) {
                await page.locator(`${sel} .grafico-clickable`).first().click();
                assert.match(await page.textContent('#modalDetalheTitle'), new RegExp(titulo));
                assert.equal(await page.locator('#modalDetalheTabela tr').count(), 1);
                await page.keyboard.press('Escape');
            }
            await page.click('#mainTabHistorico');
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
            await page.selectOption('#folhaUtilizador', 'user-1');
            await page.fill('#folhaServico', '202');
            await page.locator('.folha-codigo').first().fill('0000067890');
            await page.selectOption('#folhaOrigem', 'Armazém');
            await page.selectOption('#folhaTipoErro', '1');
            await page.click('#folhaGravar');
            await alerta(page, 'NÃO');
            assert.equal(await page.evaluate(() => registos.length), 1);
            assert.equal(await page.locator('.folha-codigo').first().inputValue(), '0000067890', 'a linha fica na folha');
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

describe('v5: Content-Security-Policy (v5.4.0)', () => {
    test('código injetado na página não corre, nem consegue falar com o exterior', async () => {
        const { context, page, erros } = await abrirApp(browser, url);
        try {
            const csp = await page.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content');
            const scriptSrc = /script-src([^;]*)/.exec(csp)[1];
            assert.doesNotMatch(scriptSrc, /unsafe|https?:/);
            assert.deepEqual(erros, [], 'a app arranca sem violações');

            const r = await page.evaluate(async () => {
                document.body.insertAdjacentHTML('beforeend', '<img src="x" onerror="window.__xss=1"><button id="inj" onclick="window.__xss=1">x</button>');
                document.getElementById('inj').click();
                const s = document.createElement('script');
                s.textContent = 'window.__xss=1';
                document.head.appendChild(s);
                const pedido = await fetch('https://exemplo.invalid/').then(() => 'passou', () => 'recusado');
                await new Promise(f => setTimeout(f, 200));
                return { xss: window.__xss, pedido };
            });
            assert.deepEqual(r, { xss: undefined, pedido: 'recusado' });
            assert.ok(erros.some(e => /connect-src/.test(e)), 'o pedido foi travado pelo CSP e não pela rede');

            // Um data-acao injetado também não chama funções do browser
            await page.evaluate(() => document.body.insertAdjacentHTML('beforeend',
                '<button id="nativa" data-acao="open" data-arg="https://exemplo.invalid/">x</button>'));
            const abriu = context.waitForEvent('page', { timeout: 800 }).then(() => true, () => false);
            await page.evaluate(() => document.getElementById('nativa').click());
            assert.equal(await abriu, false);
        } finally {
            await context.close();
        }
    });

    test('nenhum handler inline no código, e cada ação aponta para uma função', async () => {
        const html = require('fs').readFileSync(path.join(__dirname, '..', 'v5', 'index.html'), 'utf8')
            .replace(/^<script type="text\/plain" id="biblioteca-[\s\S]*?<\/script>$/gm, '')
            .replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*(\/\/|\*).*$/gm, '');
        assert.deepEqual(html.match(/\son[a-z]+="[^"]/g) || [], []);
        const nomes = [...new Set([...html.matchAll(/data-(?:acao|ao-mudar)="([A-Za-z_$][\w$]*)"/g)].map(m => m[1]))];
        assert.ok(nomes.length > 35, `poucas ações (${nomes.length})`);
        const { context, page, erros } = await abrirApp(browser, url);
        try {
            assert.deepEqual(await page.evaluate(ns => ns.filter(n => typeof window[n] !== 'function'), nomes), []);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('todos os botões continuam a chamar a função certa com os mesmos argumentos', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { storage: semente([criarRegisto(1, { ...HOJE, tipoErro: '5' })]) });
        try {
            await page.evaluate(() => {
                mudarTabPrincipal('dashboards');
                for (const d of ['gestao', 'qualidade', 'perdas', 'operacional']) mudarDashboard(d);
                mudarTabPrincipal('operacoes'); mudarOpTab('historico');
                mudarModoFolha('servicos'); mudarModoFolha('artigos');
            });
            const falhas = await page.evaluate(() => {
                const falhas = [];
                let chamadas;
                const els = [...document.querySelectorAll('[data-acao]')];
                for (const n of new Set(els.map(e => e.dataset.acao))) window[n] = (...a) => { chamadas.push([n, a]); };
                for (const el of els) {
                    chamadas = [];
                    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
                    const args = el.dataset.args ? JSON.parse(el.dataset.args) : el.dataset.arg !== undefined ? [el.dataset.arg] : [];
                    const bem = chamadas.length === 1 && chamadas[0][0] === el.dataset.acao
                        && (el.hasAttribute('data-com-evento') ? chamadas[0][1][0] instanceof Event : JSON.stringify(chamadas[0][1]) === JSON.stringify(args));
                    if (!bem) falhas.push(el.outerHTML.slice(0, 120));
                }
                return { falhas, n: els.length };
            });
            assert.deepEqual(falhas.falhas, []);
            assert.ok(falhas.n > 90, `só ${falhas.n} elementos`);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('gráficos com o teclado, cartão de referências e escolha de ficheiro', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { storage: semente([criarRegisto(1, { ...HOJE, tipoErro: '5' })]) });
        const titulo = () => page.textContent('#modalDetalheTitle');
        try {
            await page.click('#mainTabDashboards');
            await page.click('#dashTabOperacional');
            for (const [sel, t] of [['#opAtividadeHora', /^(Atividade|Kanbans) às \d+h$/], ['#opAtividadeDiaSemana', /^Registos — Quarta/], ['#opAtividadeDia', /^Registos — 23\/09\/2026$/]]) {
                const barra = sel === '#opAtividadeHora' ? page.locator(`${sel} [title^="10h: 1"]`).first()
                    : sel === '#opAtividadeDiaSemana' ? page.locator(`${sel} [title^="Quarta"]`).first() : page.locator(`${sel} .grafico-clickable`).first();
                await barra.focus();
                await page.keyboard.press('Enter');
                assert.match(await titulo(), t);
                assert.equal(await page.locator('#modalDetalheTabela tr').count(), 1, sel);
                await page.keyboard.press('Escape');
            }
            await page.click('#dashTabQualidade');
            await page.locator('.erro-cartao').first().click();
            assert.equal(await titulo(), 'Erro — Kanban danificado');
            await page.click('#modalDetalheGrafico .modal-detalhe-content h2');
            assert.equal(await page.locator('#modalDetalheGrafico').evaluate(e => e.classList.contains('hidden')), false, 'clicar dentro não fecha');
            await page.mouse.click(5, 5);
            assert.equal(await page.locator('#modalDetalheGrafico').evaluate(e => e.classList.contains('hidden')), true, 'clicar fora fecha');

            await page.click('#mainTabGestao');
            const [seletor] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-acao="clicarElemento"][data-arg="fileBackup"]').click()]);
            assert.ok(seletor);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
});

describe('v5: indicador de backup (v5.4.0)', () => {
    const estado = page => page.evaluate(() => {
        const t = document.getElementById('mainTabGestao');
        return { cor: ['success', 'warning', 'danger'].find(c => t.classList.contains('tab-status-' + c)), texto: document.getElementById('backupTimestamp').textContent };
    });

    test('só fica verde com um backup em ficheiro, e durante 7 dias', async () => {
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: semente([criarRegisto(1, HOJE)], { kanban_v5_backup_timestamp: '2026-09-23T08:59:00.000Z' }),
        });
        try {
            assert.deepEqual(await estado(page), { cor: 'warning', texto: 'Nunca' }, 'a cópia automática antiga não conta');
            await page.evaluate(() => {
                Object.defineProperty(document, 'hidden', { value: true, configurable: true });
                document.dispatchEvent(new Event('visibilitychange'));
            });
            await page.waitForTimeout(200);
            assert.equal((await estado(page)).cor, 'warning', 'mudar de separador não é um backup');

            await page.click('#mainTabGestao');
            const [d] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => fazerBackup())]);
            assert.match(d.suggestedFilename(), /\.json$/);
            await page.waitForFunction(() => document.getElementById('mainTabGestao').classList.contains('tab-status-success'));
            assert.match((await estado(page)).texto, /23\/09\/2026/);

            for (const [dia, cor] of [['2026-09-29T10:00:00+01:00', 'success'], ['2026-10-01T10:00:00+01:00', 'warning']]) {
                await page.clock.setFixedTime(new Date(dia));
                await page.reload();
                await page.waitForFunction(() => window.__appPronta === true);
                assert.equal((await estado(page)).cor, cor, dia);
            }
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('cancelar a escolha do ficheiro não conta como backup', async () => {
        const { context, page } = await abrirApp(browser, url, { storage: semente([criarRegisto(1, HOJE)]) });
        try {
            await page.evaluate(async () => {
                window.showSaveFilePicker = () => Promise.reject(new DOMException('x', 'AbortError'));
                await fazerBackup();
            });
            assert.deepEqual(await estado(page), { cor: 'warning', texto: 'Nunca' });
        } finally {
            await context.close();
        }
    });

    test('o backup semanal conta, também o feito antes desta versão', async () => {
        const { context, page } = await abrirApp(browser, url, {
            storage: semente([criarRegisto(1, HOJE)], { kanban_v5_backup_semanal_timestamp: '2026-09-18T10:00:00.000Z' }),
        });
        try {
            assert.equal((await estado(page)).cor, 'success');
            assert.match((await estado(page)).texto, /18\/09\/2026/);
            const [d] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => executarBackupSemanal())]);
            assert.ok(d);
            await page.waitForFunction(() => /23\/09\/2026/.test(document.getElementById('backupTimestamp').textContent));
        } finally {
            await context.close();
        }
    });

    test('uma segunda janela aberta há mais tempo não apaga os registos gravados na primeira', async () => {
        const { context, page } = await abrirApp(browser, url, { storage: semente([criarRegisto(1, HOJE)]) });
        try {
            const antiga = await context.newPage();
            await antiga.goto(url);
            await antiga.waitForFunction(() => window.__appPronta === true);
            await page.evaluate(r => { registos.push(r); return salvarDados(); }, criarRegisto(2, HOJE));
            await antiga.evaluate(() => {
                Object.defineProperty(document, 'hidden', { value: true, configurable: true });
                document.dispatchEvent(new Event('visibilitychange'));
            });
            await antiga.waitForTimeout(300);
            await antiga.close({ runBeforeUnload: true });
            await page.waitForTimeout(300);
            assert.equal((await lerIDB(page, 'kanban_v5_registos')).length, 2);
        } finally {
            await context.close();
        }
    });
});
