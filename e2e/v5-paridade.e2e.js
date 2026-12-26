// v5 (v5/index.html): o que veio da app publicada na v5.5.0 — batch, ID Tag,
// Histórico, Excel, referências, backup na pasta partilhada, CSP e telemóvel.

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const XLSX = require('../bibliotecas/xlsx.full.min.js');
const { iniciarServidor, abrirApp, criarRegisto, pastaFalsa, REFERENCIAS, chromium, lerCodigoDaApp } = require('./helpers');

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

const ERROS = [...REFERENCIAS.kanban_ref_erros, { Codigo: '7', Descricao: 'ID Tag ilegível ou em falta' }, { Codigo: '8', Descricao: 'Kanban perdido' }];
const semente = (registos, extra = {}) => ({
    ...Object.fromEntries(Object.entries(REFERENCIAS).map(([k, v]) => [k.replace('kanban_', 'kanban_v5_'), v])),
    kanban_v5_ref_erros: ERROS,
    ...(registos ? { kanban_v5_registos: registos } : {}),
    ...extra,
});
const alerta = (page, re) => page.waitForFunction(
    r => new RegExp(r).test(document.getElementById('importAlert').textContent), re.source);
const gravados = page => page.evaluate(() => armazemLer('kanban_v5_registos').then(t => JSON.parse(t) || []));

// Abre a app, corre o teste e confirma que não houve erros nem violações de CSP
function caso(nome, storage, fn, { semErros = true, ...opcoes } = {}) {
    test(nome, async () => {
        const { context, page, erros } = await abrirApp(browser, url, { storage, ...opcoes });
        try {
            await fn(page, context, erros);
            if (semErros) assert.deepEqual(erros, []);
        } finally {
            await context.close();
        }
    });
}

async function abrirBatchArtigos(page, { servico = '101', erro = '1' } = {}) {
    await page.evaluate(() => mudarOpTab('batch'));
    await page.fill('#batchData', '2026-09-23');
    await page.selectOption('#batchUtilizador', 'user-1');
    await page.fill('#batchServicoId', servico);
    await page.selectOption('#batchOrigem', 'Armazém');
    await page.selectOption('#batchTipoErro', erro);
}
async function linhaArtigo(page, codigo, qtd = '1') {
    await page.evaluate(() => adicionarLinhaArtigo());
    const linha = page.locator('#batchArtigosContainer > div').last();
    await linha.locator('.batch-artigo-codigo').fill(codigo);
    await linha.locator('.batch-artigo-qtd').fill(qtd);
    return linha;
}

describe('v5: batch', () => {
    caso('grava a forma canónica e a observação de cada linha', semente(), async page => {
        await abrirBatchArtigos(page);
        const linha = await linhaArtigo(page, '12345', '3');
        await linha.locator('.batch-artigo-obs').fill('rasgado');
        await linhaArtigo(page, '0000067890');
        await page.evaluate(() => processarBatch());
        await alerta(page, /sucesso/);
        assert.deepEqual((await gravados(page)).map(r => [r.artigo, r.servico, r.armazem, r.qtdKanbans, r.obs]),
            [['0000012345', 'Urgência', 'A1', 3, 'rasgado'], ['0000067890', 'Urgência', 'B2', 1, '']]);
    });

    caso('tudo ou nada: uma linha inválida não deixa gravar nenhuma', semente(), async page => {
        await abrirBatchArtigos(page);
        await linhaArtigo(page, '12345', '2');
        await linhaArtigo(page, '67890', '-3');
        await linhaArtigo(page, '55555');
        await page.evaluate(() => processarBatch());
        await alerta(page, /não gravado/);
        const texto = await page.textContent('#importAlert');
        assert.match(texto, /Artigo 2: Qtd Kanbans/);
        assert.match(texto, /Artigo 3: Código "55555" não existe/);
        assert.equal((await gravados(page)).length, 0);
        assert.equal(await page.locator('#batchArtigosContainer > div').count(), 3, 'as linhas ficam para corrigir');
    });

    caso('avisa de duplicados; recusar não grava', semente(), async page => {
        const dialogos = [];
        page.on('dialog', d => { dialogos.push(d.message()); d.dismiss(); });
        await abrirBatchArtigos(page);
        await linhaArtigo(page, '12345', '2');
        await linhaArtigo(page, '0000012345', '2');
        await page.evaluate(() => processarBatch());
        assert.match(dialogos[0], /1 de 2 linha\(s\) repetem/);
        assert.equal((await gravados(page)).length, 0);
    });

    caso('múltiplos serviços: um serviço que não existe impede todos', semente(), async page => {
        await page.evaluate(() => { mudarOpTab('batch'); mudarModoBatch('servicos'); });
        await page.fill('#batchSvcData', '2026-09-23');
        await page.selectOption('#batchSvcUtilizador', 'user-1');
        await page.fill('#batchSvcArtigo', '12345');
        await page.selectOption('#batchSvcOrigem', 'Armazém');
        await page.selectOption('#batchSvcTipoErro', '1');
        for (const id of ['101', '999']) {
            await page.evaluate(() => adicionarLinhaServico());
            await page.locator('.batch-svc-id').last().fill(id);
        }
        await page.evaluate(() => processarBatchServicos());
        await alerta(page, /ID "999" não existe/);
        assert.equal((await gravados(page)).length, 0);
        await page.locator('.batch-svc-id').last().fill('202');
        await page.evaluate(() => processarBatchServicos());
        await alerta(page, /sucesso/);
        assert.deepEqual((await gravados(page)).map(r => [r.servicoId, r.artigo]), [['101', '0000012345'], ['202', '0000012345']]);
    });
});

describe('v5: ID Tag obrigatório com «ID Tag ilegível ou em falta»', () => {
    caso('no formulário', semente(), async page => {
        await page.selectOption('#utilizadorUUID', 'user-1');
        await page.fill('#servicoId', '101');
        await page.fill('#artigo', '12345');
        await page.selectOption('#origem', 'Armazém');
        assert.ok(await page.isHidden('#idTagHint'));
        await page.selectOption('#tipoErro', '7');
        assert.ok(await page.isVisible('#idTagHint'));
        await page.click('#kanbanForm button[type="submit"]');
        await page.waitForTimeout(200);
        assert.equal((await gravados(page)).length, 0);
        await page.fill('#idTag', 'T-9');
        await page.click('#kanbanForm button[type="submit"]');
        await alerta(page, /sucesso/);
        const [r] = await gravados(page);
        assert.deepEqual([r.idTag, r.artigo, r.servico], ['T-9', '0000012345', 'Urgência']);
        assert.ok(await page.isHidden('#idTagHint'), 'formulário limpo');
    });

    caso('nos dois modos de batch', semente(), async page => {
        await abrirBatchArtigos(page, { erro: '7' });
        const linha = await linhaArtigo(page, '12345');
        assert.ok(await linha.locator('.batch-artigo-tag-hint').isVisible(), 'linha criada depois de escolher o erro');
        await page.evaluate(() => processarBatch());
        await alerta(page, /ID Tag/);
        assert.equal((await gravados(page)).length, 0);
        await linha.locator('.batch-artigo-tag').fill('T-1');
        await page.evaluate(() => processarBatch());
        await alerta(page, /sucesso/);
        assert.equal((await gravados(page))[0].idTag, 'T-1');
        await page.evaluate(() => mudarModoBatch('servicos'));
        await page.selectOption('#batchSvcTipoErro', '7');
        assert.ok(await page.isVisible('#batchSvcIdTagHint'));
        await page.evaluate(() => limparBatchServicos());
        assert.ok(await page.isHidden('#batchSvcIdTagHint'));
    }, { aceitarDialogos: true });
});

describe('v5: formulário', () => {
    caso('serviço ou artigo fora das referências não é gravado', semente(), async page => {
        await page.selectOption('#utilizadorUUID', 'user-1');
        await page.fill('#servicoId', '999');
        await page.fill('#artigo', '12345');
        await page.selectOption('#origem', 'Armazém');
        await page.selectOption('#tipoErro', '1');
        await page.click('#kanbanForm button[type="submit"]');
        await alerta(page, /Serviço/);
        assert.equal((await gravados(page)).length, 0);
    });

    caso('«Kanban perdido» pede o último estado e conta nas perdas', semente([criarRegisto(1, { tipoErro: '8' })]), async page => {
        await page.selectOption('#tipoErro', '8');
        assert.ok(await page.isVisible('#ultimoEstadoRFID'));
        assert.equal(await page.evaluate(() => isRegistoErroKBPerdido(registos[0])), true);
    });

    caso('um aviso novo não é escondido pelo temporizador do anterior; «error» tem estilo', semente(), async page => {
        await page.evaluate(() => { mostrarAlerta('um', 'info', 300); mostrarAlerta('❌ dois', 'error', 5000); });
        await page.waitForTimeout(500);
        assert.ok(await page.isVisible('#avisoFlutuante'), 'vê-se em Registos');
        assert.match(await page.getAttribute('#avisoFlutuante', 'class'), /alert-warning/);
        assert.equal((await page.textContent('#avisoFlutuante')).trim(), '❌ dois', 'um só ícone');
        await page.click('#avisoFlutuante');
        assert.ok(await page.isHidden('#avisoFlutuante'));
        await page.evaluate(() => { mudarTabPrincipal('gestao'); mostrarAlerta('três', 'info'); });
        assert.ok(await page.isVisible('#importAlert'));
        assert.ok(await page.isHidden('#avisoFlutuante'), 'em Gestão dos Dados não aparece duas vezes');
    });
});

describe('v5: Histórico', () => {
    const regs = [criarRegisto(1, { tipoErro: '5' }), criarRegisto(2), criarRegisto(3, { servicoId: '202', servico: 'Pediatria', idTag: 'ABC' })];
    const total = (page, n) => page.waitForFunction(
        n => document.querySelectorAll('#histDataTable tr[aria-rowindex]').length === n, n, { timeout: 5000 });
    caso('filtro por tipo de erro, que se mantém ao mudar de separador', semente(regs), async page => {
        await page.evaluate(() => mudarOpTab('historico'));
        await total(page, 3);
        await page.selectOption('#histTipoErro', '5');
        await page.evaluate(() => aplicarFiltrosHistorico());
        await total(page, 1);
        await page.evaluate(() => { mudarOpTab('batch'); mudarOpTab('historico'); });
        assert.equal(await page.inputValue('#histTipoErro'), '5');
        await total(page, 1);
        await page.evaluate(() => limparFiltrosHistorico());
        await total(page, 3);
    });
    caso('pesquisa enquanto se escreve', semente(regs), async page => {
        await page.evaluate(() => mudarOpTab('historico'));
        for (const [campo, texto] of [['#histServico', 'pedia'], ['#histIdTag', 'abc']]) {
            await page.fill(campo, texto);
            await total(page, 1);
            await page.fill(campo, '');
            await total(page, 3);
        }
    });
});

describe('v5: Excel', () => {
    const lerDownload = async d => {
        const wb = XLSX.read(fs.readFileSync(await d.path()));
        return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    };
    const excel = folhas => {
        const wb = XLSX.utils.book_new();
        for (const [n, l] of Object.entries(folhas)) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(l), n);
        return { name: 'f.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })) };
    };

    caso('exportar o detalhe de um gráfico; o foco abre no ✕', semente([criarRegisto(1), criarRegisto(2, { tipoErro: '5' })]), async page => {
        await page.evaluate(() => abrirModalDetalheGrafico('Setembro', 'x', registos.slice(1), 'red'));
        assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-acao')), 'fecharModalDetalhe');
        const [d] = await Promise.all([page.waitForEvent('download'), page.click('[data-acao="exportarModalDetalheExcel"]')]);
        const linhas = await lerDownload(d);
        assert.equal(linhas.length, 1);
        assert.ok(Object.values(linhas[0]).includes('Kanban danificado'));
    });

    caso('exportar e importar: descrição do erro, e registos iguais com UUID diferente entram todos',
        semente([criarRegisto(1, { tipoErro: '5' }), { ...criarRegisto(1, { tipoErro: '5' }), uuid: 'gemeo' }]), async page => {
            await page.evaluate(() => mudarTabPrincipal('gestao'));
            const [d] = await Promise.all([page.waitForEvent('download'), page.click('#btnExportar')]);
            assert.equal((await lerDownload(d))[0]['Tipo Erro Descrição'], 'Kanban danificado');
            const ficheiro = fs.readFileSync(await d.path());
            await page.evaluate(async () => { registos = []; await salvarDados(true); });
            const importar = async () => {
                await page.evaluate(() => { document.getElementById('importAlert').textContent = ''; });
                await page.setInputFiles('#fileImport', { name: 'r.xlsx', mimeType: 'application/octet-stream', buffer: ficheiro });
                await page.waitForFunction(() => document.getElementById('importAlert').textContent !== '');
            };
            await importar();
            assert.deepEqual((await gravados(page)).map(r => r.uuid).sort(), ['gemeo', 'seed-1']);
            await importar();
            assert.equal((await gravados(page)).length, 2, 'importar outra vez não repete');
        }, { aceitarDialogos: true });

    caso('ficheiro acima de 20 MB é recusado', semente(), async page => {
        assert.equal(await page.evaluate(() => validarTamanhoFicheiroExcel({ size: 21 * 1024 * 1024 }, mostrarAlerta)), false);
        assert.equal(await page.evaluate(() => validarTamanhoFicheiroExcel({ size: 1024 }, mostrarAlerta)), true);
    });

    caso('referências: ESTADO_CODIGO em qualquer forma, 3 origens por omissão, e limpar apaga tudo', undefined, async page => {
        await page.setInputFiles('#fileReferencia', excel({
            T_Artigo: [{ CODIGO: 1, DESCRICAO_CODIGO: 'a', ARMAZEM: 'A', ESTADO_CODIGO: 'ATIVO' },
                { CODIGO: 2, DESCRICAO_CODIGO: 'b', ARMAZEM: 'A', ESTADO_CODIGO: true },
                { CODIGO: 3, DESCRICAO_CODIGO: 'c', ARMAZEM: 'A', ESTADO_CODIGO: 'Inativo' }],
            'T_Serviços': [{ ID_SERVICO: 101, DESCRICAO_SERVICO: 's', LOCAL_SERVICO: 'l', SERVICO_ATIVO: true }],
            T_Utilizadores: [{ UUID_UTILIZADOR: 'u', DESCRICAO_UTILIZADOR: 'Ana', UTILIZADOR_ATIVO: true }],
            T_Erros: [{ CODIGO_ERRO: 1, DESCRICAO_ERRO: 'e', ERRO_ATIVO: true }],
        }));
        await page.waitForFunction(() => tArtigo.length > 0 && tErros.length > 0);
        assert.equal(await page.evaluate(() => tArtigo.length), 2);
        assert.deepEqual(await page.evaluate(() => tOrigem.map(o => o.Nome)), ['Armazém', 'Externo A', 'Externo B']);
        page.on('dialog', d => d.accept());
        await page.evaluate(() => limparReferencia());
        assert.deepEqual(await page.evaluate(() => [tArtigo.length, tServicos.length, tUtilizadores.length, tErros.length]), [0, 0, 0, 0]);
        assert.equal(await page.evaluate(() => armazemLer('kanban_v5_ref_erros')), null);
    });
});

describe('v5: backup automático na pasta partilhada', () => {
    const FICHEIRO = 'impreskanban-v5_backup.json';
    const naPasta = (page, n) => page.waitForFunction(([f, n]) => {
        const t = window.__PASTA.raiz[f];
        return t && JSON.parse(t).registos.length === n;
    }, [FICHEIRO, n], { timeout: 15000 });

    caso('grava num ficheiro próprio, sem tocar no da app publicada, e dispensa o backup semanal', semente([criarRegisto(1)]), async page => {
        await pastaFalsa(page, { 'impreskanban_backup.json': 'da publicada' });
        await page.evaluate(() => mudarTabPrincipal('gestao'));
        await page.click('#btnBackupPasta');
        await naPasta(page, 1);
        await page.evaluate(async () => { registos.push({ ...registos[0], uuid: 'novo' }); await salvarDados(); });
        await naPasta(page, 2);
        const p = await page.evaluate(() => ({ outra: window.__PASTA.raiz['impreskanban_backup.json'], nomes: Object.keys(window.__PASTA.raiz) }));
        assert.equal(p.outra, 'da publicada');
        assert.deepEqual(p.nomes.sort(), [FICHEIRO, 'impreskanban_backup.json'].sort());
        assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(k => !k.startsWith('kanban_v5_'))), [],
            'só chaves com o prefixo da v5');
        await page.waitForFunction(() => backupPasta.emDia());
        await page.clock.setFixedTime(new Date('2026-09-25T10:00:00+01:00'));   // sexta-feira
        await page.evaluate(() => verificarBackupSemanal());
        assert.ok(await page.isHidden('#modalBackupSemanal'));
    });

    caso('se outra pessoa gravou, avisa; «abrir» junta os dois', semente([criarRegisto(1)]), async page => {
        page.on('dialog', d => d.accept());
        const deOutra = JSON.stringify({ versao: '5.5.0', dataBackup: '2026-09-22T10:00:00.000Z', updatedAt: '2026-09-22T10:00:00.000Z', registos: [criarRegisto(2)] });
        await pastaFalsa(page, { [FICHEIRO]: deOutra });
        await page.evaluate(() => mudarTabPrincipal('gestao'));
        await page.click('#btnBackupPasta');
        await page.waitForSelector('#backupPastaAviso:not(.hidden)');
        assert.equal(await page.evaluate(() => window.__PASTA.escritas), 0, 'não gravou por cima');
        await page.click('#btnBackupPastaAbrir');
        await page.waitForFunction(() => registos.length === 2);
        await page.waitForSelector('#backupPastaAviso', { state: 'hidden' });
    });
});

describe('v5: página', () => {
    test("não há style=\"\" nem onclick=\"\" no código, e o CSP não tem 'unsafe-inline'", () => {
        const html = lerCodigoDaApp('v5/index.html');
        const codigo = html.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*(\/\/|\*).*$/gm, '');
        assert.deepEqual(codigo.match(/(^|[^-\w])style="/gm) || [], []);
        assert.deepEqual(codigo.match(/\son[a-z]+="[^"]/g) || [], []);
        const csp = /Content-Security-Policy"\s+content="([\s\S]*?)"/.exec(html)[1];
        assert.doesNotMatch(csp, /unsafe-inline/);
    });

    caso('um estilo injetado é recusado; data-estilo aplica-se', semente(), async (page, context, erros) => {
        const r = await page.evaluate(() => {
            document.body.insertAdjacentHTML('beforeend', '<i id="a" style="color: rgb(1, 2, 3)">a</i><i id="b" data-estilo="color: rgb(4, 5, 6)">b</i>');
            return ['a', 'b'].map(i => getComputedStyle(document.getElementById(i)).color);
        });
        assert.notEqual(r[0], 'rgb(1, 2, 3)');
        assert.equal(r[1], 'rgb(4, 5, 6)');
        assert.ok(erros.length > 0 && erros.every(e => /style/i.test(e)), String(erros));
    }, { semErros: false });

    test('arranca sem registos de diagnóstico na consola', async () => {
        const { context, logs, erros } = await abrirApp(browser, url, { storage: semente([criarRegisto(1)]) });
        assert.deepEqual([logs, erros], [[], []]);
        await context.close();
    });

    test('avisa quando a app instalada se atualiza, mas não na 1.ª instalação', async () => {
        for (const jaInstalada of [true, false]) {
            const context = await browser.newContext();
            const page = await context.newPage();
            await page.addInitScript(instalada => {
                const sw = new EventTarget();
                sw.controller = instalada ? {} : null;
                sw.register = async () => ({ scope: '' });
                Object.defineProperty(Navigator.prototype, 'serviceWorker', { get: () => sw });
            }, jaInstalada);
            await page.goto(url);
            await page.waitForFunction(() => window.__appPronta === true);
            assert.ok(await page.isHidden('#swUpdateBanner'));
            await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
            assert.equal(await page.isVisible('#swUpdateBanner'), jaInstalada);
            if (jaInstalada) {
                await page.click('#swUpdateDismissBtn');
                assert.ok(await page.isHidden('#swUpdateBanner'));
            }
            await context.close();
        }
    });

    test('com o armazenamento do browser bloqueado, a app abre na mesma', async () => {
        const context = await browser.newContext({ serviceWorkers: 'block' });
        const page = await context.newPage();
        const falhas = [];
        page.on('pageerror', e => falhas.push(e.message));
        await page.addInitScript(() => {
            for (const m of ['getItem', 'setItem', 'removeItem']) {
                Storage.prototype[m] = () => { throw new DOMException('bloqueado', 'SecurityError'); };
            }
        });
        await page.goto(url);
        await page.waitForFunction(() => window.__appPronta === true, null, { timeout: 8000 });
        assert.deepEqual(falhas, []);
        await context.close();
    });

    caso('telemóvel: nenhum botão ou campo fica cortado à direita', semente([criarRegisto(1)]), async page => {
        await page.setViewportSize({ width: 375, height: 800 });
        for (const passo of ["mudarOpTab('identificacao')", "mudarOpTab('batch'); adicionarLinhaArtigo()", "mudarModoBatch('servicos'); adicionarLinhaServico()",
            "mudarOpTab('historico')", "mudarTabPrincipal('dashboards')", "mudarTabPrincipal('relatorios')", "mudarTabPrincipal('gestao')"]) {
            const cortados = await page.evaluate(p => {
                (0, eval)(p);
                return [...document.querySelectorAll('button, input, select, textarea')]
                    .filter(e => e.offsetParent && !e.closest('[role="tablist"], .table-container, table') && e.getBoundingClientRect().right > innerWidth + 1)
                    .map(e => e.id || e.className);
            }, passo).catch(e => [e.message]);
            assert.deepEqual(cortados, [], passo);
        }
    });
});
