// Content-Security-Policy (v4.20.0): confirma que a política declarada em
// <meta> não bloqueia nada que a app precise de facto — em especial os 3
// scripts de CDN (xlsx.js, jsPDF, autotable), a única coisa que script-src
// permite fora de 'self'. Corre com bytes idênticos aos da CDN (ver
// e2e/fixtures/README.md), por isso testa o comportamento real das
// bibliotecas sob esta política, não uma cópia simplificada.
//
// Os outros ficheiros e2e/*.e2e.js já cobrem, sem o saberem, que o CSP não
// bloqueia os <script>/<style> inline (autorizados por hash desde a
// v4.35.0/v4.36.0), os ~490 data-estilo, as ações data-acao nem os downloads via
// <a download>: usam abrirApp() normal (sem servirFixturesCDN) e todos
// fazem assert.deepEqual(erros, []), e erros inclui agora violações de CSP
// (ver helpers.js). Este ficheiro cobre só o que só existe com a CDN.

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const { iniciarServidor, abrirApp, REFERENCIAS, FIXTURES_DIR, extrairURLsCDNLibs, chromium } = require('./helpers');

let browser, servidor, url;
before(async () => {
    ({ servidor, url } = await iniciarServidor());
    browser = await chromium.launch();
});
after(async () => {
    await browser?.close();
    servidor?.close();
});

describe('Content-Security-Policy', () => {
    test('a política está declarada e cobre os 3 domínios de CDN usados', async () => {
        const { context, page, erros } = await abrirApp(browser, url);
        try {
            const conteudo = await page.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content');
            assert.ok(conteudo, 'meta CSP presente');
            for (const diretiva of ["default-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'"]) {
                assert.ok(conteudo.includes(diretiva), `falta "${diretiva}"`);
            }
            // As 3 URLs de CDN_LIBS têm de estar cobertas por script-src
            const scriptSrc = /script-src([^;]*)/.exec(conteudo)[1];
            for (const urlCDN of extrairURLsCDNLibs()) {
                const origem = new URL(urlCDN).origin;
                assert.ok(scriptSrc.includes(origem), `script-src não cobre ${origem}`);
            }
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    // v4.35.0: script-src sem 'unsafe-inline'. Um XSS que escape ao
    // escapeHTML() (ex.: um valor de um backup manipulado) já não corre.
    test("script-src não tem 'unsafe-inline' e um handler injetado não corre", async () => {
        const { context, page, erros } = await abrirApp(browser, url);
        try {
            const conteudo = await page.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content');
            const scriptSrc = /script-src([^;]*)/.exec(conteudo)[1];
            assert.ok(!scriptSrc.includes("'unsafe-inline'"), scriptSrc);

            // A app arrancou: os 3 <script> inline correram (hash certo)
            assert.equal(await page.evaluate(() => typeof executarAcao), 'function');

            await page.evaluate(() => {
                document.body.insertAdjacentHTML('beforeend', '<img id="xss" src="x" onerror="window.__xss = 1">');
            });
            await page.waitForTimeout(300);
            assert.equal(await page.evaluate(() => window.__xss), undefined, 'onerror injetado não correu');
            // O browser bloqueou-o e reportou-o: é a única violação esperada aqui
            assert.ok(erros.some(e => /script-src|inline/i.test(e)), `esperava a violação do onerror: ${erros}`);
        } finally {
            await context.close();
        }
    });

    test('não há handlers inline e cada data-acao / data-ao-mudar aponta para uma função', async () => {
        // Fonte inteira (inclui os templates de JS que geram HTML): nenhum
        // atributo on*="…" — o CSP recusava-os e o botão deixava de funcionar
        const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
        const semComentarios = html.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*(\/\/|\*).*$/gm, '');
        const handlers = semComentarios.match(/\son[a-z]+="[^"]/g) || [];
        assert.deepEqual(handlers, [], 'handlers inline em index.html');

        const nomes = [...new Set([...semComentarios.matchAll(/data-(?:acao|ao-mudar)="([A-Za-z_$][\w$]*)"/g)].map(m => m[1]))];
        assert.ok(nomes.length > 30, `poucas ações encontradas (${nomes.length})`);
        const { context, page, erros } = await abrirApp(browser, url);
        try {
            const emFalta = await page.evaluate(ns => ns.filter(n => typeof window[n] !== 'function'), nomes);
            assert.deepEqual(emFalta, [], 'data-acao sem função global');
            // v4.36.1: funções do browser não são ações (um data-acao injetado
            // abria um site externo com data-acao="open")
            await page.evaluate(() => document.body.insertAdjacentHTML('beforeend',
                '<button id="nativa" data-acao="open" data-arg="https://exemplo.invalid/">x</button>'));
            const abriu = context.waitForEvent('page', { timeout: 1500 }).then(() => true, () => false);
            await page.click('#nativa');
            assert.equal(await abriu, false, 'data-acao="open" não abre janela');
            assert.deepEqual(erros, ['console.error: ❌ Ação desconhecida: open']);
            erros.length = 0;
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    // v4.36.0: style-src sem 'unsafe-inline'. Os estilos inline vêm de
    // data-estilo (aplicado por JS, sem url()); style="" e <style> injetados
    // são recusados pelo browser.
    test("style-src não tem 'unsafe-inline': style=\"\" e <style> injetados não pegam, data-estilo sim (sem url())", async () => {
        const { context, page, erros } = await abrirApp(browser, url);
        try {
            const conteudo = await page.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content');
            const styleSrc = /style-src([^;]*)/.exec(conteudo)[1];
            assert.ok(!styleSrc.includes("'unsafe-inline'"), styleSrc);

            // O <style> da página (hash) e os data-estilo do HTML inicial aplicam-se
            assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.hidden')).display), 'none',
                '<style> da página aplicado (hash certo)');
            assert.equal(await page.evaluate(() => {
                const el = document.querySelector('body [data-estilo]');
                return el.style.cssText.length > 0;
            }), true, 'data-estilo do HTML inicial aplicado');

            const r = await page.evaluate(() => {
                document.body.insertAdjacentHTML('beforeend',
                    '<div id="t1" style="color: rgb(1, 2, 3)">a</div>' +
                    '<div id="t2" data-estilo="color: rgb(4, 5, 6)">b</div>' +
                    '<div id="t3" data-estilo="background: url(https://exemplo.invalid/x.png)">c</div>' +
                    '<style>#t4 { color: rgb(7, 8, 9) }</style><div id="t4">d</div>');
                // Aplicado na própria chamada, como o style="" fazia: um ajuste
                // por JS logo a seguir continua a ganhar
                const t2 = document.getElementById('t2');
                const imediato = getComputedStyle(t2).color;
                const cor = id => getComputedStyle(document.getElementById(id)).color;
                return { imediato, t1: cor('t1'), t4: cor('t4'), t3bg: document.getElementById('t3').style.background };
            });
            await page.waitForTimeout(100);
            assert.equal(r.imediato, 'rgb(4, 5, 6)', 'data-estilo aplicado na hora');
            assert.notEqual(r.t1, 'rgb(1, 2, 3)', 'style="" injetado recusado pelo CSP');
            assert.notEqual(r.t4, 'rgb(7, 8, 9)', '<style> injetado recusado pelo CSP');
            assert.equal(r.t3bg, '', 'data-estilo com url() recusado');
            // As únicas violações são as dos dois injetados
            assert.ok(erros.length > 0 && erros.every(e => /style-src|inline style|stylesheet/i.test(e)), `violações inesperadas: ${erros}`);
        } finally {
            await context.close();
        }
    });

    test('não há style="" no código (só data-estilo)', async () => {
        const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
        const semComentarios = html.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*(\/\/|\*).*$/gm, '');
        assert.deepEqual(semComentarios.match(/(^|[^-\w])style="/gm) || [], [], 'style="" em index.html (usar data-estilo)');
    });

    test('Importar Referências: xlsx.js lê o ficheiro real sob CSP, sem violações', async () => {
        const { context, page, erros } = await abrirApp(browser, url, { servirFixturesCDN: true });
        try {
            await page.setInputFiles('#fileReferencia', path.join(FIXTURES_DIR, 'referencias-exemplo.xlsx'));
            await page.waitForFunction(() => typeof XLSX !== 'undefined' && tArtigo.length === 2);

            const estado = await page.evaluate(() => ({
                artigo: tArtigo[0].DESCRICAO_CODIGO,
                servico: tServicos[0].Servico,
                utilizador: tUtilizadores[0].Nome,
                erro: tErros[1].Descricao,
            }));
            assert.equal(estado.artigo, 'Luvas Nitrilo M');
            assert.equal(estado.servico, 'Urgência');
            assert.equal(estado.utilizador, 'Ana Silva');
            assert.equal(estado.erro, 'Kanban danificado');
            assert.deepEqual(erros, [], 'sem violações de CSP nem erros ao ler o Excel real');
        } finally {
            await context.close();
        }
    });

    test('Exportar Dados: XLSX.write gera o ficheiro sob CSP, sem violações', async () => {
        const { criarRegisto } = require('./helpers');
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: [criarRegisto(1)] },
            servirFixturesCDN: true,
        });
        try {
            await page.click('#mainTabGestao');
            const [download] = await Promise.all([
                page.waitForEvent('download'),
                page.click('#btnExportar'),
            ]);
            assert.match(download.suggestedFilename(), /\.xlsx$/);
            const bytes = require('fs').statSync(await download.path()).size;
            assert.ok(bytes > 1000, 'ficheiro .xlsx gerado tem conteúdo real, não está vazio');
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('Relatório PDF mensal: jsPDF + autotable geram o ficheiro sob CSP, sem violações', async () => {
        const { criarRegisto } = require('./helpers');
        const registos = Array.from({ length: 5 }, (_, i) => criarRegisto(i, { data: '2026-09-1' + i }));
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: registos },
            servirFixturesCDN: true,
        });
        try {
            await page.click('#mainTabRelatorios');
            await page.click('button[data-acao="selecionarPeriodoMensal"][data-arg="atual"]');
            await page.waitForFunction(() => !document.getElementById('btnGerarMensal').disabled);

            const [download] = await Promise.all([
                page.waitForEvent('download'),
                page.click('#btnGerarMensal'),
            ]);
            assert.match(download.suggestedFilename(), /\.pdf$/);
            const bytes = require('fs').statSync(await download.path()).size;
            assert.ok(bytes > 1000, 'PDF gerado tem conteúdo real, não está vazio');
            assert.deepEqual(erros, [], 'jsPDF/autotable não violam o CSP (ex.: eval interno)');
        } finally {
            await context.close();
        }
    });
});
