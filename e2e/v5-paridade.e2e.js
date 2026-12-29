// v5 (v5/index.html): folha de registo (v5.6.0) e o que veio da app publicada — ID Tag,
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

const estado = page => page.textContent('#folhaEstado');
const estadoDiz = (page, re) => page.waitForFunction(
    r => new RegExp(r).test(document.getElementById('folhaEstado').textContent), re.source);
const linhas = page => page.locator('#opFolha tbody:not(.hidden):not(#folhaHoje) tr');

async function preencherComuns(page, { servico = '101', artigo, erro = '1' } = {}) {
    if (artigo) await page.click('#folhaModoServicos');
    await page.fill(artigo ? '#folhaArtigo' : '#folhaServico', artigo || servico);
    await page.selectOption('#folhaTipoErro', erro);
    await page.selectOption('#folhaOrigem', 'Armazém');
    await page.selectOption('#folhaUtilizador', 'user-1');
}
// Escreve na linha vazia do fim, que existe sempre
async function escreverLinha(page, codigo, { qtd, tag, obs } = {}) {
    const linha = page.locator('#' + await linhas(page).last().getAttribute('id'));
    await linha.locator('.folha-codigo').fill(codigo);
    if (qtd !== undefined) await linha.locator('.folha-qtd').fill(qtd);
    if (tag) await linha.locator('.folha-tag').fill(tag);
    if (obs) await linha.locator('.folha-obs').fill(obs);
    return linha;
}

describe('v5: folha de registo', () => {
    caso('grava a forma canónica, mostra em «Gravado hoje» e fica pronta para a seguinte', semente(), async page => {
        assert.equal(await linhas(page).count(), 1, 'abre na folha, com uma linha vazia');
        assert.equal(await page.inputValue('#folhaData'), '2026-09-23');
        await preencherComuns(page);
        await escreverLinha(page, '12345', { qtd: '3', obs: '<b>rasgado</b>' });
        await escreverLinha(page, '0000067890');
        assert.equal(await page.textContent('#folhaResumo'), '2 linhas por gravar, 4 kanbans');
        await page.click('#folhaGravar');
        await estadoDiz(page, /^2 linhas gravadas às 10:00$/);
        assert.deepEqual((await gravados(page)).map(r => [r.data, r.artigo, r.servico, r.local, r.armazem, r.qtdKanbans, r.obs, r.utilizadorNome, r.ultimoEstadoRFID]), [
            ['2026-09-23', '0000012345', 'Urgência', 'Piso 0', 'A1', 3, '<b>rasgado</b>', 'Ana Silva', ''],
            ['2026-09-23', '0000067890', 'Urgência', 'Piso 0', 'B2', 1, '', 'Ana Silva', '']]);
        assert.equal(await linhas(page).count(), 1);
        assert.equal(await page.textContent('#folhaResumo'), 'Nada por gravar');
        assert.equal(await page.inputValue('#folhaServico'), '101', 'os campos comuns ficam');
        assert.equal(await page.locator('#folhaHoje tr').count(), 2);
        assert.equal(await page.locator('#folhaHoje b').count(), 0, 'o texto não entra como HTML');
        assert.match(await page.evaluate(() => document.activeElement.className), /folha-codigo/);
    });

    caso('tudo ou nada: uma linha inválida não deixa gravar nenhuma', semente(), async page => {
        await preencherComuns(page);
        await escreverLinha(page, '12345', { qtd: '2' });
        const quantidade = await escreverLinha(page, '67890', { qtd: '-3' });
        const codigo = await escreverLinha(page, '55555');
        const semCodigo = await escreverLinha(page, '', { obs: 'nota' });
        await page.click('#folhaGravar');
        assert.equal(await estado(page), 'Nada foi gravado: 3 linhas por corrigir');
        assert.match(await quantidade.textContent(), /Kanbans tem de ser/);
        assert.match(await codigo.textContent(), /55555 não existe nas referências/);
        assert.match(await semCodigo.textContent(), /Falta o código/, 'uma nota sem código não se perde em silêncio');
        assert.equal(await quantidade.locator('.folha-qtd').getAttribute('aria-invalid'), 'true');
        assert.ok(await quantidade.locator('.folha-qtd').evaluate(e => e === document.activeElement), 'foco no primeiro erro');
        assert.equal((await gravados(page)).length, 0);
        assert.equal(await linhas(page).count(), 5, 'as linhas ficam para corrigir');
        await quantidade.locator('.folha-qtd').fill('3');
        await codigo.locator('.folha-apagar').click();
        await semCodigo.locator('.folha-apagar').click();
        await page.click('#folhaGravar');
        await estadoDiz(page, /2 linhas gravadas/);
        assert.deepEqual((await gravados(page)).map(r => r.qtdKanbans), [2, 3]);
    });

    caso('diz qual é o campo comum que falta ou não existe', semente(), async page => {
        await escreverLinha(page, '12345');
        const falta = async (re, campo) => {
            await page.click('#folhaGravar');
            assert.match(await estado(page), re);
            assert.equal(await page.evaluate(() => document.activeElement.id), campo);
        };
        await falta(/falta o serviço/, 'folhaServico');
        await page.fill('#folhaServico', '999');
        await falta(/serviço 999 não existe/, 'folhaServico');
        await page.fill('#folhaServico', '101');
        await falta(/falta o tipo de erro/, 'folhaTipoErro');
        await page.selectOption('#folhaTipoErro', '8');
        await falta(/falta o último estado do RFID/, 'folhaUltimoEstadoRFID');
        await page.selectOption('#folhaUltimoEstadoRFID', 'armazem');
        await falta(/falta a origem/, 'folhaOrigem');
        await page.selectOption('#folhaOrigem', 'Armazém');
        await falta(/falta o utilizador/, 'folhaUtilizador');
        await page.selectOption('#folhaUtilizador', 'user-1');
        await page.click('#folhaGravar');
        await estadoDiz(page, /1 linha gravada/);
        assert.equal((await gravados(page))[0].ultimoEstadoRFID, 'armazem');
    });

    caso('avisa de duplicados; recusar não grava', semente(), async page => {
        const dialogos = [];
        page.on('dialog', d => { dialogos.push(d.message()); d.dismiss(); });
        await preencherComuns(page);
        await escreverLinha(page, '12345', { qtd: '2' });
        await escreverLinha(page, '0000012345', { qtd: '2' });
        await page.click('#folhaGravar');
        await estadoDiz(page, /Nada foi gravado/);
        assert.match(dialogos[0], /1 de 2 linha\(s\) repetem/);
        assert.equal((await gravados(page)).length, 0);
    });

    caso('clicar duas vezes em Gravar grava uma vez', semente(), async page => {
        await preencherComuns(page);
        await escreverLinha(page, '12345');
        await page.evaluate(() => Promise.all([gravarFolha(), gravarFolha()]));
        assert.equal((await gravados(page)).length, 1);
    });

    caso('vários serviços: um serviço que não existe impede todos', semente(), async page => {
        await preencherComuns(page, { artigo: '12345' });
        await escreverLinha(page, '101');
        const errada = await escreverLinha(page, '999');
        await page.click('#folhaGravar');
        assert.match(await errada.textContent(), /999 não existe/);
        assert.equal((await gravados(page)).length, 0);
        await errada.locator('.folha-codigo').fill('202');
        await errada.locator('.folha-tag').fill('T-5');
        await page.click('#folhaGravar');
        await estadoDiz(page, /2 linhas gravadas/);
        assert.deepEqual((await gravados(page)).map(r => [r.servicoId, r.artigo, r.armazem, r.idTag, r.obs]),
            [['101', '0000012345', 'A1', '', ''], ['202', '0000012345', 'A1', 'T-5', '']]);
    });

    caso('mudar de modo ou de secção não perde as linhas; Limpar deixa os campos comuns', semente([criarRegisto(1)]), async page => {
        await preencherComuns(page);
        await escreverLinha(page, '12345');
        await page.click('#folhaModoServicos');
        assert.equal(await page.textContent('#folhaResumo'), 'Nada por gravar');
        await page.click('#mainTabHistorico');
        assert.ok(await page.isHidden('#opFolha'));
        assert.equal(await page.getAttribute('#mainTabHistorico', 'aria-selected'), 'true');
        assert.equal(await page.getAttribute('#mainTabOperacoes', 'aria-selected'), 'false');
        await page.click('#mainTabOperacoes');
        await page.click('#folhaModoArtigos');
        assert.equal(await page.textContent('#folhaResumo'), '1 linha por gravar, 1 kanban');
        await page.click('#folhaLimpar');
        assert.equal(await linhas(page).count(), 1);
        assert.equal(await page.inputValue('#folhaTipoErro'), '1');
    });

    caso('aberta de um dia para o outro, propõe a data nova; a que o operador escolheu fica', semente(), async page => {
        await page.clock.setFixedTime(new Date('2026-09-24T07:00:00+01:00'));
        await page.evaluate(() => window.dispatchEvent(new Event('focus')));
        assert.equal(await page.inputValue('#folhaData'), '2026-09-24');
        await page.fill('#folhaData', '2026-09-20');
        await page.clock.setFixedTime(new Date('2026-09-25T07:00:00+01:00'));
        await page.evaluate(() => window.dispatchEvent(new Event('focus')));
        assert.equal(await page.inputValue('#folhaData'), '2026-09-20');
    });
});

describe('v5: ID Tag obrigatório com «ID Tag ilegível ou em falta»', () => {
    for (const artigo of [undefined, '12345']) caso(artigo ? 'em vários serviços' : 'em vários artigos', semente(), async page => {
        await preencherComuns(page, { artigo, erro: '7' });
        const linha = await escreverLinha(page, artigo ? '101' : '12345');
        await page.click('#folhaGravar');
        assert.match(await linha.textContent(), /Falta o ID Tag/);
        assert.equal((await gravados(page)).length, 0);
        await linha.locator('.folha-tag').fill('T-9');
        await page.click('#folhaGravar');
        await estadoDiz(page, /1 linha gravada/);
        const [r] = await gravados(page);
        assert.deepEqual([r.idTag, r.artigo, r.servico], ['T-9', '0000012345', 'Urgência']);
    });

    caso('ao editar', semente([criarRegisto(1)]), async page => {
        await page.evaluate(() => editarRegisto('seed-1'));
        await page.waitForFunction(() => document.getElementById('servicoId').value === '101');
        assert.ok(await page.isHidden('#idTagHint'));
        await page.selectOption('#tipoErro', '7');
        assert.ok(await page.isVisible('#idTagHint'));
        await page.click('#kanbanForm button[type="submit"]');
        await page.waitForTimeout(200);
        assert.equal((await gravados(page))[0].tipoErro, '1');
    });
});

describe('v5: editar um registo', () => {
    caso('serviço fora das referências não é gravado; guardar volta ao Histórico', semente([criarRegisto(1)]), async page => {
        await page.evaluate(() => editarRegisto('seed-1'));
        await page.waitForFunction(() => document.getElementById('servicoId').value === '101');
        await page.fill('#servicoId', '999');
        await page.click('#kanbanForm button[type="submit"]');
        await alerta(page, /Serviço/);
        assert.equal((await gravados(page))[0].servicoId, '101');
        await page.click('#mainTabDashboards');
        await page.click('#mainTabOperacoes');
        assert.equal(await page.inputValue('#servicoId'), '999', 'a meio da edição volta-se ao formulário');
        await page.fill('#servicoId', '202');
        await page.click('#kanbanForm button[type="submit"]');
        await alerta(page, /atualizado/);
        assert.equal((await gravados(page))[0].servico, 'Pediatria');
        assert.ok(await page.isVisible('#opHistorico'));
        await page.click('#mainTabOperacoes');
        assert.ok(await page.isVisible('#opFolha'));
    });
});

describe('v5: painel de perdas', () => {
    const regs = [
        criarRegisto(1, { data: '2026-09-23', tipoErro: '8', qtdKanbans: 10, timestamp: '2026-09-23T08:10:00Z' }),
        criarRegisto(2, { data: '2026-09-21', qtdKanbans: 30 }),
        criarRegisto(3, { data: '2026-09-01', servicoId: '202', servico: 'Pediatria', tipoErro: '8', qtdKanbans: 40 }),
        criarRegisto(4, { data: '2026-07-01', qtdKanbans: 80 }),
    ];
    caso('abre nas perdas dos últimos 7 dias; em cada período o gráfico soma o total', semente(regs), async page => {
        assert.equal(await page.evaluate(() => isRegistoErroKBPerdido(registos[0])), true, '«Kanban perdido» conta');
        await page.click('#mainTabDashboards');
        assert.match(await page.textContent('.perdas-frase'), /25,0%/);
        for (const [dias, barras, total, taxa] of [[1, 10, 10, '100,0%'], [7, 7, 40, '25,0%'], [28, 4, 80, '62,5%'], [91, 13, 160, '31,3%'], [365, 12, 160, '31,3%']]) {
            await page.click(`.perdas-periodo [data-dias="${dias}"]`);
            const v = await page.locator('.mes > b').allTextContents();
            assert.deepEqual([v.length, v.reduce((s, x) => s + Number(x), 0)], [barras, total], `${dias} dias`);
            assert.ok((await page.textContent('.perdas-frase')).startsWith(taxa), `${dias} dias`);
        }
        assert.deepEqual(await page.locator('.perdas-servicos tbody td:first-child').allTextContents(), ['Pediatria', 'Urgência'], 'por taxa');
    });
});

describe('v5: avisos', () => {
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
        await page.evaluate(() => { mudarOpTab('folha'); mudarOpTab('historico'); });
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
        for (const passo of ["mudarOpTab('folha')", "mudarModoFolha('servicos')", "mudarOpTab('identificacao')",
            "mudarOpTab('historico')", "mudarTabPrincipal('dashboards')", "mudarTabPrincipal('relatorios')", "mudarTabPrincipal('gestao')"]) {
            const cortados = await page.evaluate(p => {
                (0, eval)(p);
                return [...document.querySelectorAll('button, input, select, textarea')]
                    .filter(e => e.offsetParent && !e.closest('[role="tablist"], .table-container, table:not(.folha-tabela)') && e.getBoundingClientRect().right > innerWidth + 1)
                    .map(e => e.id || e.className);
            }, passo).catch(e => [e.message]);
            assert.deepEqual(cortados, [], passo);
        }
    });
});
