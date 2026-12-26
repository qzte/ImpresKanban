// Backup automático na pasta partilhada (v4.32.0): com a pasta escolhida, cada alteração é gravada
// em impreskanban_backup.json; se outra pessoa gravou entretanto, a gravação automática pára e a
// versão da pasta abre-se pela importação normal. A pasta é de mentira, em memória.

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { iniciarServidor, abrirApp, criarRegisto, pastaFalsa, REFERENCIAS, chromium } = require('./helpers');

let browser, servidor, url;
before(async () => {
    ({ servidor, url } = await iniciarServidor());
    browser = await chromium.launch();
});
after(async () => {
    await browser?.close();
    servidor?.close();
});

const FICHEIRO = 'impreskanban_backup.json';

const lerBackup = page => page.evaluate(n => { const t = window.__PASTA.raiz[n]; return t ? JSON.parse(t) : null; }, FICHEIRO);
const avisoVisivel = page => page.evaluate(() => !document.getElementById('backupPastaAviso').classList.contains('hidden'));
const hoje = '2026-09-23';   // DATA_PADRAO dos helpers

describe('Backup na pasta partilhada', () => {
    test('sem ficheiro na pasta: escolher grava logo; uma alteração volta a gravar sozinha', async () => {
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: [criarRegisto(1, { data: hoje })] },
        });
        try {
            await pastaFalsa(page);
            assert.match(await page.locator('#backupPastaEstado').textContent(), /Nenhuma pasta/);
            await page.evaluate(() => document.getElementById('btnBackupPasta').click());
            await page.waitForFunction(n => !!window.__PASTA.raiz[n], FICHEIRO);
            const a = await lerBackup(page);
            assert.equal(a.registos.length, 1);
            assert.equal(a.updatedAt, a.dataBackup);
            assert.equal(a.totalRegistos, 1);

            await page.evaluate(async d => {
                registos.push({ uuid: 'novo-1', data: d, qtdKanbans: 4, tipoErro: 'KB Danificado', servico: 'UCIP' });
                await salvarDados();
            }, hoje);
            await page.waitForFunction(n => { const t = window.__PASTA.raiz[n]; return t && JSON.parse(t).registos.length === 2; }, FICHEIRO, { timeout: 15000 });
            const b = await lerBackup(page);
            assert.match(await page.locator('#backupPastaEstado').textContent(), /A gravar impreskanban_backup\.json/);
            assert.equal(await avisoVisivel(page), false);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('outra pessoa gravou: pára e avisa, sem gravar por cima; «Abrir a versão da pasta» junta e volta a gravar', async () => {
        const deOutra = JSON.stringify({
            versao: '4.31.0', dataBackup: '2026-09-22T10:00:00.000Z', updatedAt: '2026-09-22T10:00:00.000Z',
            registos: [criarRegisto(50, { data: hoje, uuid: 'da-outra-pessoa' })],
            totalRegistos: 1, totalKanbans: 1,
        });
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: [criarRegisto(1, { data: hoje })] },
        });
        try {
            page.on('dialog', d => d.accept());   // «Importar?» e «Concatenar?» → OK
            await pastaFalsa(page, { [FICHEIRO]: deOutra });
            await page.evaluate(() => document.getElementById('btnBackupPasta').click());
            await page.waitForFunction(() => !document.getElementById('backupPastaAviso').classList.contains('hidden'));
            assert.match(await page.locator('#backupPastaAvisoTxt').textContent(), /gravado .* \(1 registos\)/);
            await page.waitForTimeout(500);
            // Uma alteração com a pasta em conflito não grava por cima.
            await page.evaluate(async d => {
                registos.push({ uuid: 'local-1', data: d, qtdKanbans: 1, tipoErro: 'KB Perdido', servico: 'UCIP' });
                await salvarDados();
            }, hoje);
            await page.waitForTimeout(6000);
            assert.equal((await lerBackup(page)).registos.length, 1);
            assert.equal(await page.evaluate(() => window.__PASTA.escritas), 0);

            await page.evaluate(() => document.getElementById('btnBackupPastaAbrir').click());
            // Junta (concatenar) e, como há alterações por gravar, grava o resultado.
            await page.waitForFunction(n => { const t = window.__PASTA.raiz[n]; return t && JSON.parse(t).registos.length === 3; }, FICHEIRO, { timeout: 15000 });
            const f = await lerBackup(page);
            const uuids = f.registos.map(r => r.uuid);
            assert.ok(uuids.includes('da-outra-pessoa') && uuids.includes('local-1'));
            assert.notEqual(f.updatedAt, '2026-09-22T10:00:00.000Z');
            // A versão da outra pessoa ficou guardada antes de ser substituída.
            const copias = await page.evaluate(() => Object.keys(window.__PASTA.copias));
            assert.equal(copias.length, 1);
            assert.match(copias[0], /^impreskanban_backup_2026-09-22_\d\d-\d\d-\d\d\.json$/);
            assert.equal(await avisoVisivel(page), false);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    // v4.33.2: pergunta antes, como a Auditoria 5S, e limpa o estado da pasta esquecida.
    test('«Deixar de usar a pasta» pergunta; recusar mantém a pasta, aceitar larga-a e limpa o estado', async () => {
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: [criarRegisto(1, { data: hoje })] },
        });
        try {
            await pastaFalsa(page);
            await page.evaluate(() => document.getElementById('btnBackupPasta').click());
            await page.waitForFunction(n => !!window.__PASTA.raiz[n], FICHEIRO);
            await page.waitForFunction(() => backupPasta.estado().gravadoEm !== null);
            let resposta = false, perguntas = 0;
            page.on('dialog', d => { perguntas++; assert.match(d.message(), /não é apagado/); resposta ? d.accept() : d.dismiss(); });
            await page.evaluate(() => document.getElementById('btnBackupPastaOff').click());
            await page.waitForTimeout(300);
            assert.equal(perguntas, 1);
            assert.equal(await page.evaluate(() => backupPasta.estado().estado), 'ok');
            resposta = true;
            await page.evaluate(() => document.getElementById('btnBackupPastaOff').click());
            await page.waitForFunction(() => backupPasta.estado().estado === 'sem');
            assert.equal(perguntas, 2);
            const e = await page.evaluate(() => { const x = backupPasta.estado(); return { gravadoEm: x.gravadoEm, erro: x.erro, mudou: x.mudou }; });
            assert.deepEqual(e, { gravadoEm: null, erro: '', mudou: null });
            assert.match(await page.locator('#backupPastaEstado').textContent(), /Nenhuma pasta/);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    test('«Gravar por cima…» pergunta; se se recusa, a pasta não muda', async () => {
        const deOutra = JSON.stringify({ versao: '4.31.0', dataBackup: '2026-09-22T10:00:00.000Z', updatedAt: '2026-09-22T10:00:00.000Z', registos: [], totalRegistos: 0, totalKanbans: 0 });
        const { context, page } = await abrirApp(browser, url, { storage: { ...REFERENCIAS, kanban_registos: [criarRegisto(1, { data: hoje })] } });
        try {
            let perguntas = 0;
            page.on('dialog', d => { perguntas++; d.dismiss(); });
            await pastaFalsa(page, { [FICHEIRO]: deOutra });
            await page.evaluate(() => document.getElementById('btnBackupPasta').click());
            await page.waitForFunction(() => !document.getElementById('backupPastaAviso').classList.contains('hidden'));
            await page.evaluate(() => document.getElementById('btnBackupPastaPorCima').click());
            await page.waitForFunction(() => document.getElementById('btnBackupPastaAgora').disabled === false);
            await page.waitForTimeout(300);
            assert.equal(perguntas, 1);
            assert.equal((await lerBackup(page)).updatedAt, '2026-09-22T10:00:00.000Z');
            assert.equal(await avisoVisivel(page), true);
        } finally {
            await context.close();
        }
    });
});

// v4.38.3: limpar os dados com a pasta ligada (o mesmo na v5: e2e/v5-auditoria.e2e.js)
describe('Limpar os dados não estraga o backup da pasta', () => {
    const naPasta = async page => (await lerBackup(page))?.registos.length;
    const acrescentar = (page, reg) => page.evaluate(async reg => { registos.push(reg); await salvarDados(); }, reg);
    // A gravação automática espera 4 s; não há sinal que se possa esperar em vez do tempo
    const passarAPausa = page => page.evaluate(() => new Promise(ok => setTimeout(ok, PASTA_PAUSA_MS + 1000)));

    const caso = (nome, fn) => test(nome, async () => {
        const { context, page, erros } = await abrirApp(browser, url, {
            storage: { ...REFERENCIAS, kanban_registos: [criarRegisto(1), criarRegisto(2)] },
        });
        try {
            page.on('dialog', d => d.accept());
            await pastaFalsa(page);
            await page.evaluate(() => document.getElementById('btnBackupPasta').click());
            await page.waitForFunction(n => !!window.__PASTA.raiz[n] && !backupPasta.estado().aGravar, FICHEIRO);
            assert.equal(await naPasta(page), 2);
            await fn(page, context);
            assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });

    caso('com uma gravação pendente', async page => {
        // A página recarrega 2 s depois de limpar, e a pasta falsa perdia-se antes de a gravação pendente correr
        await page.evaluate(() => {
            const original = window.setTimeout;
            window.setTimeout = (f, ms, ...a) => /location\.reload/.test(String(f)) ? 0 : original(f, ms, ...a);
        });
        await acrescentar(page, criarRegisto(3));
        await page.evaluate(() => limparTodosDados());
        await passarAPausa(page);
        assert.equal(await naPasta(page), 2);
        assert.deepEqual(await page.evaluate(() => [localStorage.getItem(PASTA_CHAVE_BASE), localStorage.getItem(PASTA_CHAVE_PENDENTE)]), [null, null],
            'depois de recarregar também não grava por cima');
    });

    caso('limpos noutra aba: esta avisa, em vez de gravar por cima', async (page, context) => {
        const outra = await context.newPage();
        outra.on('dialog', d => d.accept());
        await outra.goto(url);
        await outra.waitForFunction(() => window.__appPronta === true);
        await outra.evaluate(() => limparTodosDados());
        await page.waitForFunction(() => registos.length === 0);
        await acrescentar(page, criarRegisto(9));
        await passarAPausa(page);
        assert.equal(await naPasta(page), 2);
        assert.equal(await avisoVisivel(page), true);
    });

    caso('um backup vazio só substitui um com registos depois de uma cópia', async page => {
        // Primeira cópia feita agora: as versões da própria página só voltam a ser copiadas daqui a uma hora
        await page.evaluate(async n => {
            window.__PASTA.raiz[n] = JSON.stringify({ updatedAt: '2026-01-01T00:00:00.000Z', registos: [{}] });
            await backupPasta.gravarAgora();
            registos = [];
            await salvarDados();
            await backupPasta.gravarAgora();
        }, FICHEIRO);
        assert.equal(await naPasta(page), 0);
        const copias = await page.evaluate(() => Object.values(window.__PASTA.copias).map(t => JSON.parse(t).registos.length));
        assert.ok(copias.includes(2), `cópias: ${copias}`);
    });
});
