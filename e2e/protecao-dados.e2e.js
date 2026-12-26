// Proteção dos dados (v4.38.0): duas abas, gravação que falha no fim,
// dados danificados e Concatenar com edições mais recentes.

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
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

const comRegistos = (...n) => ({ storage: { ...REFERENCIAS, kanban_registos: n.map(i => criarRegisto(i)) } });
const acrescentar = (page, r) => page.evaluate(async r => { registos.push(r); return salvarDados(); }, r);
const uuids = async page => (await lerStorageJSON(page, 'kanban_registos')).map(r => r.uuid).sort();

async function comApp(opcoes, fn) {
    const app = await abrirApp(browser, url, opcoes);
    try { await fn(app); } finally { await app.context.close(); }
}
async function outraAba(context, { semCanal = false } = {}) {
    const page = await context.newPage();
    // Sem aviso entre abas: a gravação tem de se proteger sozinha
    if (semCanal) await page.addInitScript(() => { delete window.BroadcastChannel; });
    await page.goto(url);
    await page.waitForFunction(() => window.__appPronta === true);
    return page;
}

describe('Duas abas abertas', () => {
    test('gravar numa não apaga o que a outra gravou, mesmo sem aviso entre elas', () => comApp(comRegistos(1, 2), async ({ context, page, erros }) => {
        const outra = await outraAba(context, { semCanal: true });
        await acrescentar(page, criarRegisto(3));
        await page.evaluate(async () => { registos = registos.filter(r => r.uuid !== 'seed-1'); await salvarDados(); });
        await acrescentar(outra, criarRegisto(4));
        assert.deepEqual(await uuids(page), ['seed-2', 'seed-3', 'seed-4']);
        assert.deepEqual(await outra.evaluate(() => registos.map(r => r.uuid).sort()), ['seed-2', 'seed-3', 'seed-4']);
        assert.deepEqual(erros, []);
    }));

    test('gravar nas duas ao mesmo tempo guarda tudo', () => comApp(comRegistos(1), async ({ context, page }) => {
        const outra = await outraAba(context);
        await Promise.all([2, 3, 4, 5, 6, 7].map(i => acrescentar(i % 2 ? page : outra, criarRegisto(i))));
        assert.deepEqual(await uuids(page), [1, 2, 3, 4, 5, 6, 7].map(i => `seed-${i}`));
    }));

    test('a outra aba mostra o registo novo e fica vazia ao limpar tudo', () => comApp(comRegistos(1), async ({ context, page }) => {
        const outra = await outraAba(context);
        await acrescentar(page, criarRegisto(2));
        await outra.waitForFunction(() => document.getElementById('totalRegistos').textContent === '2');
        page.on('dialog', d => d.accept());
        await page.evaluate(() => limparTodosDados());
        await outra.waitForFunction(() => registos.length === 0);
        await acrescentar(outra, criarRegisto(3));
        assert.deepEqual(await uuids(outra), ['seed-3']);
    }));

    test('Substituir por um backup não volta a juntar o que lá estava', () => comApp(comRegistos(1), async ({ context, page }) => {
        const outra = await outraAba(context, { semCanal: true });
        await acrescentar(outra, criarRegisto(2));
        const respostas = [true, false]; // importar? OK; concatenar? Cancelar = substituir
        page.on('dialog', d => (respostas.shift() ? d.accept() : d.dismiss()));
        assert.equal(await page.evaluate(t => importarBackupTexto(t), JSON.stringify({ registos: [criarRegisto(9)] })), true);
        assert.deepEqual(await uuids(page), ['seed-9']);
    }));
});

test('uma transação anulada no fim não é dada como gravada', () => comApp(comRegistos(1), async ({ page }) => {
    const r = await page.evaluate(async novo => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (...a) {
            const pedido = put.apply(this, a);
            pedido.addEventListener('success', () => this.transaction.abort());
            return pedido;
        };
        registos.push(novo);
        const registosOk = await salvarDados();
        const outraChave = await storageSet('teste', 'x');
        IDBObjectStore.prototype.put = put;
        return { registosOk, outraChaveOk: outraChave.ok, ls: localStorage.getItem('teste'), alerta: document.getElementById('importAlert').textContent };
    }, criarRegisto(2));
    assert.equal(r.registosOk, false);
    assert.equal(r.outraChaveOk, false);
    assert.equal(r.ls, null, 'não fica no localStorage, onde não seria lido');
    assert.match(r.alerta, /Erro ao salvar/);
    assert.deepEqual(await uuids(page), ['seed-1']);
}));

test('sem IndexedDB, os dados antigos em localStorage não são apagados e gravam-se novos', async () => {
    const context = await browser.newContext();
    try {
        const page = await context.newPage();
        await page.addInitScript(r => {
            Object.defineProperty(window, 'indexedDB', { value: undefined });
            if (!sessionStorage.getItem('semeado')) {
                sessionStorage.setItem('semeado', '1');
                localStorage.setItem('kanban_registos', JSON.stringify([r]));
            }
        }, criarRegisto(1));
        await page.goto(url);
        await page.waitForFunction(() => window.__appPronta === true);
        assert.equal(await acrescentar(page, criarRegisto(2)), true);
        await page.reload();
        await page.waitForFunction(() => window.__appPronta === true);
        assert.deepEqual(await page.evaluate(() => registos.map(r => r.uuid)), ['seed-1', 'seed-2']);
    } finally {
        await context.close();
    }
});

test('dados danificados: o original fica guardado e descarrega-se', () => {
    const original = '[{"uuid":"a","data":"2026-01-01"';
    return comApp({ storage: { ...REFERENCIAS, kanban_registos: original } }, async ({ page }) => {
        assert.match(await page.textContent('#importAlert'), /cópia do original/);
        assert.equal(await acrescentar(page, criarRegisto(1)), true);
        assert.deepEqual(await uuids(page), ['seed-1']);
        const copias = await lerStorageJSON(page, 'kanban_registos_danificados');
        assert.deepEqual(copias.map(c => c.texto), [original], 'uma só cópia, igual ao original');

        await page.reload();
        await page.waitForFunction(() => window.__appPronta === true);
        const [download] = await Promise.all([
            page.waitForEvent('download'),
            page.evaluate(() => document.querySelector('#dadosDanificados:not(.hidden) button').click()),
        ]);
        assert.equal(JSON.parse(fs.readFileSync(await download.path(), 'utf8'))[0].texto, original);
    });
});

test('Concatenar fica com a edição mais recente de cada registo', () => comApp({ ...comRegistos(1, 2), aceitarDialogos: true }, async ({ page }) => {
    const backup = { registos: [
        criarRegisto(1, { obs: 'nova', dataModificacao: '2026-09-20T10:00:00.000Z' }),
        criarRegisto(2, { obs: 'antiga', dataModificacao: '2026-08-01T10:00:00.000Z' }),
    ] };
    await page.evaluate(t => importarBackupTexto(t), JSON.stringify(backup));
    const obs = (await lerStorageJSON(page, 'kanban_registos')).map(r => [r.uuid, r.obs ?? null]);
    assert.deepEqual(obs, [['seed-1', 'nova'], ['seed-2', null]]);
    assert.match(await page.textContent('#importAlert'), /no backup\): 1/);
}));
