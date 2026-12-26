# 📋 Histórico de Versões — Kanban KPI Analyzer

> Registo completo de todas as alterações, correções e melhorias da aplicação.

---

## v4.38.4 — 26 Dez 2026

### 🔒 Segurança

As correções da auditoria da v5 que também faziam falta aqui. Só afetam ficheiros importados (ou versões da pasta partilhada) com valores estragados.

- **Tabelas de referência estragadas** já não impedem a app de abrir, nem se já estiverem gravadas.
- **Campos estragados num registo** (um booleano ou um objeto em vez de texto) já não bloqueiam o Histórico nem os indicadores.
- Ao **concatenar**, um registo com data de modificação no futuro (mais de um dia) já não ganha à versão local.
- Uma quantidade com centenas de algarismos já não chega aos totais.
- Um serviço, artigo, origem ou erro chamado `__proto__` conta nos indicadores e no PDF como os outros.
- **Testes:** `e2e/correcoes-4.38.4.e2e.js`.

---

## v4.38.3 — 26 Dez 2026

### 🛡️ Proteção dos dados

- **Limpar todos os dados já não esvazia o backup da pasta partilhada.** Uma gravação automática que estivesse pendente gravava uma lista vazia por cima. Agora é cancelada, também nas outras abas, e a seguir a app avisa que a pasta tem outra versão em vez de a substituir.
- Um backup sem registos nunca substitui um com registos sem ficar uma cópia em `copias-backup/`.
- **Testes:** `e2e/backup-pasta.e2e.js`.

---

## v4.38.2 — 26 Dez 2026

### 🐛 Correções

- **Os avisos veem-se em qualquer separador.** «Registo gravado», «Batch não gravado» e os outros só apareciam em Gestão dos Dados: em Registos, quem gravava não via mensagem nenhuma. Agora aparecem por cima da página; clicar fecha.
- **Testes:** `e2e/batch.e2e.js`.

---

## v4.38.1 — 26 Dez 2026

### 🐛 Correções

- **Importar Excel com números e datas.** Um «Serviço ID» numérico fazia falhar a pesquisa do Histórico, e uma data do Excel ficava como `46266`, fora dos filtros. Os campos passam a texto, as datas a `AAAA-MM-DD` (aceita também `DD/MM/AAAA`), e o serviço e o artigo ficam na forma das referências. As linhas sem data válida são contadas no aviso. Os registos já importados assim são corrigidos ao abrir a app.
- **Um Excel de referências inválido já não estraga as tabelas em uso.** Ficavam incompletas em memória até recarregar, e um backup feito entretanto saía sem elas. As 5 tabelas gravam-se agora todas ou nenhuma.
- **Data certa entre a meia-noite e a 1h, no verão:** o formulário propunha o dia anterior. Também nos nomes do backup semanal e do PDF.
- **Editar registos antigos** cujo serviço, artigo, utilizador, origem ou tipo de erro já não está nas referências: o valor que o registo tinha é aceite. Um valor novo continua a ter de existir nas referências.
- **Testes:** `e2e/correcoes-4.38.1.e2e.js` e `lerDataExcel` em `test/pure-functions.test.js`.

---

## v4.38.0 — 26 Dez 2026

### 🛡️ Proteção dos dados

- **Duas abas abertas já não apagam registos uma à outra.** Cada aba gravava a lista completa por cima do que a outra tivesse acrescentado. Agora, na mesma transação, lê o que está gravado e junta as duas listas (`gravarRegistos()`, `fundirRegistos()`); a outra aba atualiza-se sozinha. O mesmo registo editado nas duas fica na versão mais recente.
- **«Gravado» só aparece depois de gravado.** A app não esperava pelo fim da transação do IndexedDB: se falhasse nessa altura (ex.: disco cheio), o registo perdia-se sem aviso. E, com o IndexedDB a funcionar, uma falha já não é desviada para o localStorage, onde nunca mais era lida.
- **Dados danificados ficam guardados.** Se os registos não se conseguem ler ao abrir, o original é copiado antes de qualquer gravação e pode ser descarregado em Gestão dos Dados › Backup & Recuperação.
- **Concatenar um backup fica com a edição mais recente de cada registo.** Antes ficava sempre a versão local, sem aviso. O resumo diz quantos foram atualizados.
- **Sem IndexedDB**, a migração de dados antigos já não os apaga do localStorage.
- **Testes:** `e2e/protecao-dados.e2e.js` e `fundirRegistos` em `test/pure-functions.test.js`.

---

## v4.37.0 — 25 Dez 2026

### 📴 Excel e PDF sem internet

- **Exportar e importar passam a funcionar sempre, também com o ficheiro aberto localmente.** O SheetJS, o jsPDF e o autotable vinham da internet; o Service Worker guardava-os, mas não existe em `file://`, por isso sem ligação não havia Excel nem PDF. Agora vão dentro do `index.html` (mesmas versões, byte a byte), que passa de 0,6 para 2 MB. Só são executados quando são precisos.
- **O CSP deixa de aceitar scripts de fora:** `cdnjs.cloudflare.com` e `cdn.sheetjs.com` saem de `script-src`; as três bibliotecas são autorizadas pelo hash.
- Novo `scripts/bibliotecas.js` (embute o que está em `bibliotecas/`) e `test/bibliotecas.test.js` (falha se divergirem).

### ⚡ Desempenho

- **Só o dashboard à vista é desenhado.** Cada registo gravado, editado ou eliminado refazia os três, mesmo escondidos. Os outros atualizam-se ao abrir.
- **O dashboard de Qualidade abre mais depressa:** a data de cada registo é convertida uma vez, e não a cada comparação da ordenação. O resultado é o mesmo.

### ⌨️ Teclado e leitores de ecrã (sem mudar o aspeto)

- As barras dos gráficos com dados, os cartões de tipo de erro e «Clique para expandir» (referências) chegam-se com Tab e abrem com Enter ou Espaço.
- O detalhe do gráfico recebe o foco ao abrir, não o deixa sair, e devolve-o à barra ao fechar.
- Os filtros do Histórico têm a etiqueta ligada ao campo.
- **Testes:** `e2e/csp.e2e.js` (`file://` sem rede: exporta Excel e PDF), `e2e/dashboards.e2e.js` (desenho só do que está à vista, teclado, etiquetas).

---

## v4.36.2 — 23 Dez 2026

### 📟 Painel e-ink: recuperar de uma gravação falhada

- **Uma gravação que falha já não pára as seguintes.** Se a rede caísse ou o ficheiro estivesse ocupado, a app deixava de gravar na pasta do painel até ser reaberta. Agora tenta de novo na alteração seguinte e, sem alterações, de 30 em 30 s; a faixa no topo diz que volta a tentar e sai quando consegue. É a cópia do escritor da v1.28.0 de qzte/e-ink_panel.
- **Testes:** `e2e/painel.e2e.js` (falha, recuperação e fim da faixa).

---

## v4.36.1 — 28 Nov 2026

### 🔒 Segurança

- **Injeção de HTML pela quantidade de kanbans corrigida.** Um backup JSON (também o da pasta partilhada) com texto/HTML em `qtdKanbans` entrava sem escape no Histórico e na pré-visualização da exportação, e as somas dos dashboards juntavam o texto em vez de somar. Com o CSP o JavaScript já não corria, mas um link falso podia tapar a app inteira. Agora `filtrarRegistosUtilizaveis` — por onde passam backup em ficheiro, pasta partilhada, dados gravados e restauro automático — converte `qtdKanbans` num inteiro ≥ 1 (`lerQtdKanbans`, como o import de Excel; um valor inválido conta como 1), e as duas células passam por `escapeHTML`.
- **`data-acao` só chama funções da app.** Antes aceitava também as do browser: um `data-acao="open"` injetado abria um site externo. Funções nativas são recusadas.
- **Testes:** `test/pure-functions.test.js` (normalização de `qtdKanbans`), `e2e/dashboards.e2e.js` (o link injetado não aparece; o total conta 1), `e2e/csp.e2e.js` (`data-acao="open"` não abre janela).

---

## v4.36.0 — 28 Nov 2026

### 🔒 CSP: `style-src` também sem `'unsafe-inline'`

- **CSS injetado deixa de pegar:** um `<style>` ou um `style="…"` que entre por HTML injetado é recusado pelo browser.
- **O `<style>` da página** é autorizado pelo SHA-256 do conteúdo, como os scripts. `scripts/csp-hashes.js` passa a tratar `script-src` e `style-src` (o número da versão no cabeçalho do `<style>` também muda o hash: correr `--atualizar` a cada versão).
- **Os 494 `style="…"`** passam a `data-estilo="…"`, com o mesmo conteúdo. Um script novo no `<head>` aplica-os pelo CSSOM (`el.style.cssText`), que o CSP permite: no HTML da página antes de qualquer pintura, e no HTML inserido por `innerHTML`/`outerHTML`/`insertAdjacentHTML` na própria chamada (um `el.style.x = …` feito a seguir continua a ganhar, como antes). Recusa `url()`, `expression()`, `image-set()`, `@import` e `\`.
- **Nada muda à vista:** 13 vistas (Registos, Batch, Histórico, os 3 dashboards, modal de detalhe, Relatórios, Gestão dos Dados) comparadas antes/depois — iguais pixel a pixel.
- **Testes:** `e2e/csp.e2e.js` (`style-src` sem `'unsafe-inline'`; `style=""` e `<style>` injetados não pegam; `data-estilo` aplica-se na hora e recusa `url()`; nenhum `style=""` no código).

---

## v4.35.0 — 28 Nov 2026

### 🔒 CSP: `script-src` sem `'unsafe-inline'`

- **Um XSS que escape ao `escapeHTML()` já não corre.** Até aqui o CSP aceitava qualquer JavaScript inline, por isso um `onerror="…"` injetado (como o da 4.34.1) corria. Agora o browser bloqueia-o.
- **Os 3 `<script>` inline** são autorizados pelo SHA-256 do conteúdo, no `<meta>` do CSP. Novo `scripts/csp-hashes.js`: verifica os hashes (no CI) e, com `--atualizar`, reescreve-os depois de mudar um script.
- **Fim dos handlers inline:** os 73 `onclick`, 3 `onchange` e 20 `onmouseover`/`onmouseout` foram trocados por `data-acao="função"` (com `data-arg`, `data-args` ou `data-com-evento`) e um único ouvinte, `executarAcao`. Os efeitos de hover dos gráficos passam a CSS (`.barra-hover`, `.erro-segmento`, `.erro-cartao`). Os detalhes dos gráficos, que eram funções anónimas dentro de cada `onclick`, passam a funções com nome (`abrirDetalheHora`, `abrirDetalheDia`, …). Os argumentos são dados, nunca código.
- **`style-src` mantém `'unsafe-inline'`:** há ~490 `style=""` inline, muitos com valores calculados nos gráficos. CSS injetado não corre JavaScript.
- Nada muda para quem usa a app.
- **Testes:** `e2e/csp.e2e.js` (sem `'unsafe-inline'`, um `onerror` injetado não corre, nenhum handler inline no código, cada `data-acao` aponta para uma função existente); seletores dos testes passam a `data-acao`.

---

## v4.34.2 — 28 Nov 2026

### 🔒 Segurança: jsPDF atualizado

- **jsPDF 2.5.1 → 4.2.1.** A 2.5.1 tem falhas conhecidas: bloqueio por expressão regular em `addImage` (CVE-2025-29907), bloqueio com PNG manipulado (CVE-2025-57810) e leitura de ficheiros locais na versão Node (CVE-2025-68428). A app não usava as partes afetadas, mas fica sem bibliotecas com CVEs conhecidas.
- **jspdf-autotable 3.5.31 → 5.0.9**, a versão compatível com o jsPDF 4. As tabelas dos relatórios usam a mesma API; nada muda para quem usa a app.
- Continuam no cdnjs: URLs e SRI em `CDN_LIBS`, `sw.js` e fixtures e2e atualizados (bytes confirmados iguais aos do npm).

---

## v4.34.1 — 28 Nov 2026

### 🔒 Segurança

- **XSS no Dashboard Operacional corrigido.** Nos gráficos «Atividade por Dia» e «Atividade por Mês», a data de cada registo entrava sem escape num `onclick`. Um backup JSON (também o da pasta partilhada) ou um Excel com HTML no campo data corria JavaScript assim que o dashboard abria. Agora estes gráficos só usam datas `AAAA-MM-DD` (`isDataISO`); registos com outra coisa no campo data ficam fora destes dois gráficos.
- **xlsx.js 0.18.5 → 0.20.3.** A 0.18.5 tem duas falhas ao ler ficheiros manipulados: *prototype pollution* (CVE-2023-30533) e bloqueio por expressão regular (CVE-2024-22363). O SheetJS deixou de publicar no cdnjs/npm, por isso passa a vir de `cdn.sheetjs.com` (CSP, `sw.js` e SRI atualizados).
- O comentário de `escapeHTML` deixa claro que não protege valores dentro de handlers (`onclick="fn('…')"`).
- **Testes:** `e2e/dashboards.e2e.js` (uma data com HTML não corre script); a fixture `e2e/fixtures/cdn-libs/xlsx.full.min.js` passa a ser a 0.20.3.

---

## v4.34.0 — 27 Nov 2026

### 📟 Painel e-ink: avisa quando não grava, e reativa a licença com um clique

- **Faixa no topo** («Sem acesso de gravação à pasta «X»: o painel não recebe dados desta app…» ou «Não foi possível gravar…» com a razão), só enquanto o problema dura, com o botão «Dar acesso» / «Escolher a pasta». Antes, só mudava o texto do botão em «Gestão dos Dados».
- **Um clique em qualquer sítio** da app volta a pedir a licença da pasta (o escritor ouve-o) e grava logo o que ficou por gravar. Antes, só o primeiro `pointerdown` por abertura, tratado pela app; agora é o escritor (cópia da v1.27.0 de qzte/e-ink_panel), igual nas três apps.
- Dada a licença, regrava sempre, mesmo com os dados iguais: o `gerado` fica de hoje e o painel não dá a app como parada.
- O escritor confirma a licença a cada `escrever()`, mesmo sem dados novos: a perda dá-se a conhecer logo.
- **Testes:** `e2e/painel.e2e.js` (faixa, clique que reativa, erro ao gravar).

---

## v4.33.2 — 27 Nov 2026

### 💾 Backup na pasta: «Deixar de usar a pasta»

- **Pergunta antes**, como a Auditoria 5S: «Deixar de gravar o backup nesta pasta? O ficheiro que já lá está não é apagado.»
- **Limpa o que era da pasta esquecida:** o último erro, a hora da última gravação e a versão gravada por esta página. Antes, ao escolher outra pasta, podia ficar à vista um erro ou uma hora de gravação da pasta antiga até à gravação seguinte. Igual ao supermercados (3.46.0)
- **Testes:** `e2e/backup-pasta.e2e.js` (recusar não larga a pasta; aceitar larga-a e limpa o estado)

---

## v4.33.1 — 24 Nov 2026

### 📟 Painel e-ink: escritor actualizado

- O escritor do painel passa a ser a cópia da v1.13.2 de qzte/e-ink_panel: `pedirAutor` e `definirAutor` funcionam também soltos (`botao.onclick = painelEink.pedirAutor`). Nada muda para quem usa a app

---

## v4.33.0 — 24 Nov 2026

### 📟 Painel e-ink: o ficheiro diz quem o gravou

- **Para se saber a quem perguntar** quando a página do painel tem dados errados ou antigos: o `impreskanban.painel.json` leva o campo `autor`, o nome deste computador (ou de quem o usa), que o painel (qzte/e-ink_panel v1.13.0) mostra na lista da pasta e no rodapé da página
- A app pergunta-o **uma vez**: ao escolher a pasta, ou ao abrir esta versão com a pasta já escolhida. Sem nome, fica um código `PC-XXXX`. Em 💾 Gestão dos Dados › 📟 Painel e-ink, «Mudar nome» muda-o e regrava o ficheiro
- O escritor do painel é a cópia nova do de qzte/e-ink_panel (v1.13.1), que passou a ter o `escrever(dados, true)` que era só desta app
- **Testes:** `e2e/painel.e2e.js` (o nome pedido ao escolher a pasta e «Mudar nome»)

---

## v4.32.1 — 23 Nov 2026

### 📟 Painel e-ink: o feed deixa de ficar com os dados do dia anterior

- **Causa:** ao reabrir a app, o browser pede licença outra vez para gravar na pasta do painel e só a deixa pedir num gesto do utilizador. Enquanto ninguém carregava em «Dar acesso à pasta», nada era gravado: o `impreskanban.painel.json` ficava com os dados do último dia em que a licença foi dada (na segunda-feira, os de sexta, com o «Hoje» desse dia)
- **Correção:** o primeiro clique em qualquer sítio da app pede a licença (uma vez por abertura) e grava logo o feed. Se for recusada, fica o botão «Dar acesso à pasta», como antes
- O formato do feed não muda. O painel.html (v1.8.1) já mostra «—» no «Hoje» quando o feed é de outro dia

---

## v4.32.0 — 17 Nov 2026

### 💾 Backup automático na pasta partilhada

- **O backup grava-se sozinho na pasta partilhada.** Em Gestão dos Dados › Backup & Recuperação, «Escolher pasta» (Chrome ou Edge de computador; a pasta fica lembrada neste browser). A partir daí, cada alteração aos registos ou às tabelas de referência é gravada em `impreskanban_backup.json` uns 4 segundos depois. Esquecer o «Fazer Backup (JSON)» deixa de ser um risco. Pode desligar-se («Gravar sozinho…»); «Gravar agora na pasta» grava já
- **Nunca grava por cima do trabalho de outra pessoa.** O ficheiro leva um `updatedAt` (a versão). Antes de gravar, a app relê o ficheiro: se foi gravado depois da versão de onde estes dados partiram, **pára** e mostra o aviso, com «Abrir a versão da pasta…» (passa pela importação normal: juntar ou substituir; depois de juntar, grava o resultado) e «Gravar por cima…» (pergunta). A pasta também é relida de 2 em 2 minutos e ao voltar ao separador
- **Cópias das versões substituídas.** Antes de substituir o ficheiro, a versão que lá está fica em `copias-backup/impreskanban_backup_AAAA-MM-DD_HH-MM-SS.json`; guardam-se as dos últimos 30 dias (e sempre as 10 mais recentes). Das gravações da própria app guarda-se uma por hora
- **O backup semanal fica feito** quando a pasta está a gravar sozinha e sem conflito: o aviso das sextas deixa de aparecer
- O ficheiro tem o mesmo formato do «Fazer Backup (JSON)» (mais `updatedAt`) e abre-se em «Recuperar Backup». A importação do JSON passou a `importarBackupTexto()`, que o backup da pasta também usa
- **Testes:** `e2e/backup-pasta.e2e.js` e as regras de conflito e de cópias em `test/pure-functions.test.js`

---

## v4.31.0 — 13 Nov 2026

### 📟 Universo de kanbans no painel e-ink

- **Universo de kanbans, avaliado todos os meses.** Em Gestão dos Dados › Painel e-ink há agora «Universo de kanbans»: mês + número, guardado em `kanban_universo_mensal` (entra em «Limpar tudo»). Guardar um mês vazio ou a 0 apaga-o
- **Campo novo no feed `impreskanban.painel.json`:** `universoPorMes: [{ mes, n }]` (até 12 meses; a `versao` do feed não muda). O painel.html usa o último mês e mostra, na página «Ano corrente», a caixa «% DO UNIVERSO» (kanbans do ano ÷ universo) entre «Este ano» e «Este mês» — precisa do painel.html do qzte/e-ink_panel com esta alteração; sem ele ignora o campo
- **Testes:** `dadosPainelKanban` com universo

---

## v4.30.0 — 13 Nov 2026

### 🧹 Pontos pendentes da revisão da v4.29.0

- **Origens por omissão iguais em todos os caminhos.** Sem folha T_Origem, um Excel dava 4 origens (com «Manutenção») e o arranque e «Limpar referências» davam 3 — como o README sempre disse. Passa a haver uma só definição, `origensPadrao()`: Armazém, Externo A, Externo B
- **Importar registos de Excel identifica-os pelo UUID.** Comparar por campos descartava registos legítimos, por exemplo os que o operador tinha confirmado como «adicionar mesmo assim». Linhas sem UUID (folhas antigas) continuam a ser comparadas pelos campos
- **Playwright 1.56.1 → 1.65.0** e o job `e2e` volta a `ubuntu-latest` (o 26.04 não era suportado pela versão antiga)
- **Testes:** `e2e/origens-excel.e2e.js`
- **Nota de CI:** na v4.29.0 o job `e2e` esteve fixado em `ubuntu-24.04` (o Playwright 1.56.1 não instalava o Chromium no 26.04 do `ubuntu-latest`); a atualização para a 1.65.0 tornou isso desnecessário

---

## v4.29.0 — 13 Nov 2026

### 🛡️ Revisão da aplicação: integridade dos dados no Batch, relatórios e backups

**Registo em Batch (Múltiplos Artigos e Múltiplos Serviços)** — passa a aplicar as regras do registo individual (v4.11.2), que só existiam lá:

- **Serviço e artigo têm de existir nas referências.** Antes, um ID de serviço inexistente era gravado com o próprio ID no lugar da descrição e sem local; e um ID numérico (como o Excel o devolve) aparecia sempre como «Serviço não encontrado»
- **Código do artigo sem os zeros à esquerda** é aceite e gravado na forma canónica de 10 dígitos
- **Quantidade de kanbans** tem de ser um inteiro maior que zero (`lerQtdKanbans`). Antes gravava quantidades negativas e transformava em silêncio um campo vazio ou zero em 1
- **Tudo ou nada:** com uma linha inválida não é gravada nenhuma e o formulário fica como está, com a lista do que corrigir. Antes gravava as linhas válidas e limpava o formulário, perdendo as inválidas
- **Aviso de duplicados**, contra os registos existentes e dentro do próprio batch

**Relatórios PDF**

- **Briefing mensal com o período errado na hora de verão.** O intervalo era calculado em UTC: de abril a outubro recuava um dia (julho ia de 30 jun a 30 jul), incluindo o último dia do mês anterior e deixando de fora o último dia do mês. Passa a usar datas locais; o mesmo no nome do ficheiro do Backup JSON

**Backups**

- **Concatenar duplicava as origens por omissão** (instalações sem folha T_Origem) a cada importação: 3 → 6 → 9 opções no campo Origem. As tabelas de referência passam a ser comparadas pelas chaves internas
- **Entradas inválidas** no ficheiro (ex.: `null` na lista de registos, tabela que não é lista) são ignoradas em vez de interromperem a importação a meio

**Alertas**

- `<strong>`/`<em>` das mensagens apareciam como texto («&lt;strong&gt;Ficheiro:&lt;/strong&gt;») desde o escape da v4.11.1 — voltam a ser formatação; o resto continua escapado
- O ícone deixa de aparecer duas vezes («✅✅»), o tipo `error` tem estilo de aviso, e um alerta novo já não é escondido pelo temporizador do anterior

**Testes:** `e2e/batch.e2e.js` e `e2e/relatorios.e2e.js` (novos), caso novo em `e2e/backup.e2e.js`, `lerQtdKanbans` em `test/pure-functions.test.js`

---

## v4.28.0 — 8 Out 2026

### 📟 Painel e-ink: ano corrente com produção mensal

O gráfico de barras do ano corrente passa a mostrar a **produção mensal**. No `impreskanban.painel.json`, `anoPorDia` (365 valores) é substituído por `anoPorMes`: 12 itens `{ mes: "AAAA-MM", n }`, com zeros nos meses sem registos. O `painel.html` (qzte/e-ink_panel) acompanha esta alteração.

---

## v4.27.0 — 8 Out 2026

### 📟 Painel e-ink: tipo de erro com a descrição

`erros` e `anoErros` do `impreskanban.painel.json` passam a levar a **descrição** do tipo de erro (da T_Erros) em vez do código. Se o código não estiver na T_Erros, fica o código. O formato do ficheiro não muda.

- **Testes:** caso novo de `dadosPainelKanban` em `test/pure-functions.test.js`

---

## v4.26.0 — 8 Out 2026

### 📟 Painel e-ink: Mês corrente e Ano corrente

As duas páginas do painel passam de «Hoje» e «Mês» para **Mês corrente** e **Ano corrente**, cada uma com gráfico de barras da produção diária, distribuição por origem e distribuição por tipo de erro. Campos novos no `impreskanban.painel.json` (os anteriores ficam):

- **Mês corrente:** `mesPorDia` (todos os dias do mês, com zeros), `origens` e `erros` (já eram do mês)
- **Ano corrente:** `ano` (total), `anoPorDia` (todos os dias do ano, com zeros), `anoOrigens` e `anoErros`
- **Testes:** `dadosPainelKanban` em `test/pure-functions.test.js`; maqueta em `mockup/painel-eink.html`
- O `painel.html` (qzte/e-ink_panel) tem de ser atualizado à parte para usar os campos novos

---

## v4.25.0 — 8 Out 2026

### 📟 Painel e-ink: mais informação dos dashboards

O `impreskanban.painel.json` passa a levar o essencial dos dashboards Operacional, Gestão e Qualidade (campos novos; os anteriores ficam iguais, por isso o painel antigo continua a funcionar).

- **Novo (Operacional):** `ontem`, `semanaAnterior`, `registosHoje`, `servicosAtivosHoje`, `ultimoRegisto`, `porHora` (hoje, 08h–18h, em kanbans), `porDiaSemana` (média das últimas 8 semanas, 0 = domingo) e `servicosHoje`
- **Novo (Gestão):** `mesAnterior`, `artigos` e `origens` (do mês, do maior para o menor)
- **Novo (Qualidade):** `taxaIdTags` (fração 0–1 dos registos do mês com ID Tag, a mesma regra do dashboard) e `diasSemRegisto` (dias desde o último registo; **não** «dias sem erro», porque todos os registos são erros)
- Fica de fora o que lê mal num e-ink: atividade por mês, tags/observações, tempo entre registos e análise RFID
- **Testes:** casos novos de `dadosPainelKanban` em `test/pure-functions.test.js`; maqueta em `mockup/painel-eink.html`
- O `painel.html` (qzte/e-ink_panel) tem de ser atualizado à parte para mostrar os campos novos

---

## v4.24.0 — 8 Out 2026

### 📟 Painel e-ink

O painel e-ink passou a ser uma app à parte (repositório qzte/e-ink_panel, `painel.html`) que lê os ficheiros que as apps gravam numa **pasta partilhada** e mostra uma página por app.

- **Novo:** em **💾 Gestão dos Dados → 📟 Painel e-ink** escolhe-se a pasta (uma vez; fica lembrada neste browser). A app grava lá `impreskanban.painel.json` com o resumo dos registos — kanbans impressos hoje, nos últimos 7 dias e no mês, por dia (14 dias), por tipo de erro e por serviço (no mês) — ~2 s depois de cada gravação e de 10 em 10 minutos (os totais de «hoje» e «7 dias» mudam com o dia); não regrava se nada mudou
- Ao reabrir a app, o browser pode pedir licença outra vez: «Dar acesso à pasta». Só no Chrome/Edge de computador (File System Access); nos outros browsers o cartão diz-o e o resto da app fica igual
- A escrita fica limitada à pasta escolhida e a um ficheiro de nome fixo; o ficheiro tem contagens por dia, tipo de erro e serviço — sem nomes de utilizadores, artigos nem observações
- **Testes:** `dadosPainelKanban` em `test/pure-functions.test.js`; `e2e/painel.e2e.js` (escolher a pasta grava o ficheiro no formato do painel; um registo novo volta a gravá-lo)

---

## v4.23.0 — 25 Set 2026

### 🗄️ Migração de localStorage para IndexedDB

O `localStorage` tem um limite prático de ~5-10MB por origem e é síncrono — a leitura/escrita de arrays grandes (registos, T_Artigo) bloqueia a interface. O IndexedDB não tem nenhuma destas limitações.

- **Alterado:** o motor de armazenamento passa a ser o IndexedDB. A API pública do wrapper introduzido na v4.21.0 (`storageGet`/`storageSet`/`storageRemove`/`storageGetJSON`/`storageSetJSON`) mantém a mesma forma — só passa a devolver `Promise`s. Todas as funções que dependem dela (`salvarDados`, `carregarReferencias`, `atualizarInterface`, e mais umas 10) passaram a `async`, e todos os chamadores foram atualizados
- **Novo:** migração automática e silenciosa, uma única vez, dos dados de instalações ≤ v4.22.0 — corre no arranque, antes de carregar os dados, e limpa o `localStorage` das chaves migradas (liberta esse espaço)
- **Novo:** se o IndexedDB estiver indisponível (raro, mas acontece nalguns webviews/iframes restritos), a app cai para `localStorage`, com a mesma garantia de nunca lançar exceção introduzida na v4.21.0
- Sem alterações de comportamento visíveis para o utilizador — os mesmos fluxos, os mesmos avisos de quota esgotada (agora um limite muito mais alto)
- **Testes:** novo `e2e/storage.e2e.js` confirma que os dados vão para o IndexedDB, que a migração funciona sem perder registos, que o fallback para `localStorage` funciona sem IndexedDB, e que a app aguenta dados muito acima do limite do `localStorage` (testado com ~17MB, que excede `localStorage` mas não o IndexedDB)

---

## v4.22.0 — 25 Set 2026

### 🧹 Filtros dos dashboards: fábrica partilhada pelos 3

`criarFiltroDashboard()` (introduzida na v4.9.12) unificava a lógica de filtro rápido/aplicar/limpar dos dashboards Gestão e Qualidade, mas o Operacional continuou com a sua própria cópia quase idêntica (sem o filtro de origem, que não tem). Além disso, ligar os métodos da fábrica aos nomes globais que o HTML usa em `onclick="..."` exigia ~14 funções de uma linha só a reencaminhar ("wrappers"), 7 por dashboard.

- **Alterado:** `criarFiltroDashboard()` passa a aceitar `origensAtivas` (e `sufixoDom`/`idInfoDiv`/`idInfoText`) como opcionais — sem eles, só fica disponível o filtro por data (`filtroRapido`/`aplicarFiltro`/`limparFiltro`), sem o filtro de origem
- **Novo:** `ligarFiltroDashboard(filtro, mapa)` — regista os métodos de um filtro como funções globais a partir de um mapa `{ nomeGlobal: nomeDoMétodo }`, substituindo os wrappers escritos à mão
- O dashboard **Operacional** passa a usar `criarFiltroDashboard()`, tal como Gestão e Qualidade — deixa de ter a sua própria cópia da lógica de filtro por data
- **Testes:** novo `e2e/dashboards.e2e.js` cobre os 3 dashboards (filtro rápido, filtro de origem, limpar filtros) — área sem nenhuma cobertura de interface até agora
- Sem alterações de comportamento para o utilizador

---

## v4.21.0 — 25 Set 2026

### 🛡️ Wrapper de localStorage

Várias funções chamavam `localStorage.getItem`/`setItem`/`removeItem` diretamente, sem `try/catch`, a assumir que a operação nunca falhava. Além da quota esgotada (já tratada desde a v4.11.2), `localStorage` também pode lançar em modo privado nalguns browsers, com storage bloqueado por política do dispositivo, ou num iframe com acesso restrito — nesses casos uma exceção não apanhada a meio do arranque (`DOMContentLoaded`) ou de `atualizarInterface()` partia a app inteira, mesmo para uma leitura de diagnóstico sem importância (ex.: `atualizarInfoBackup()`).

- **Novo:** `storageGet`/`storageSet`/`storageRemove`/`storageGetJSON`/`storageSetJSON` — wrapper que nunca lança; devolve um valor neutro (`null`/`false`) e regista um aviso na consola. Substitui as ~15 chamadas diretas a `localStorage` espalhadas por `mostrarCitacao`, `verificarBackupSemanal`, `criarObjetoBackup`, `atualizarIndicadorTabGestao`, `atualizarInfoBackup`, `limparReferencia`, `salvarDados`, `carregarDados`, `salvarReferencias`, `carregarReferencias`, `tentarRestaurarDeBackupAutomatico` e `limparTodosDados`
- **Corrigido:** `tentarRestaurarDeBackupAutomatico()` lia o backup legado sem `try/catch` — se essa leitura falhasse, a exceção escapava ao próprio `catch` de `carregarDados()` que a chama, e partia o arranque da app exatamente no caminho de recuperação de dados corrompidos
- **Corrigido:** em `salvarDados()`, uma falha ao gravar a chave de diagnóstico `_version` (não lida em lado nenhum) era reportada ao utilizador como se os registos não tivessem sido gravados, mesmo quando a gravação principal tinha tido sucesso — passa a ser melhor esforço, sem afetar o resultado
- Testado com `localStorage` completamente bloqueado (todas as chamadas a lançar `SecurityError`): antes desta alteração a app não chegava a arrancar; agora arranca normalmente, só com avisos na consola

---

## v4.20.0 — 25 Set 2026

### 🔒 Content-Security-Policy

Segunda camada de defesa além do `escapeHTML()` já aplicado em todas as renderizações de tabelas: se algum escapar (bug novo, backup JSON manipulado), o CSP ainda impede a app de carregar script de um domínio desconhecido ou enviar dados para fora.

- **Novo:** `<meta http-equiv="Content-Security-Policy">` em `index.html`. `script-src`/`style-src` só permitem `'self'`, `cdnjs.cloudflare.com`/`fonts.googleapis.com` (os mesmos domínios que `sw.js` já trata como confiáveis para pré-cache) e `'unsafe-inline'` — necessário porque a app tem ~90 `onclick=""` e ~480 `style=""` inline, arquitetura pré-existente sem build step; removê-los é um refactor à parte. `connect-src`, `object-src`, `base-uri` e `form-action` ficam nas restrições mais apertadas (a app não usa `fetch`/XHR, é 100% offline)
- `frame-ancestors` (proteção contra clickjacking) não tem efeito num `<meta>` — exige cabeçalho HTTP do servidor que aloja o ficheiro, fora do controlo desta app
- **Testes:** novo `e2e/csp.e2e.js` corre Importar Referências, Exportar Dados e Relatórios PDF com o `xlsx.js`/`jsPDF`/`autotable` reais da CDN (bytes idênticos, verificados por hash — ver `e2e/fixtures/README.md`) sob esta política, confirmando que nenhuma das bibliotecas precisa de `'unsafe-eval'`

---

## v4.19.0 — 25 Set 2026

### 📋 Histórico paginado

O Histórico desenhava **todas** as linhas filtradas de uma vez: cada linha com `innerHTML` e dois listeners. Com meses de registos, e com a pesquisa a correr enquanto se escreve (v4.17.0), a interface ficava lenta.

- **Novo:** a tabela mostra os **100** registos mais recentes. O botão **"⬇️ Mostrar mais"** acrescenta os 100 seguintes sem redesenhar os anteriores, e indica "A mostrar X de Y registos". As estatísticas do topo (registos, kanbans, serviços, artigos) continuam a contar **todos** os registos filtrados
- Filtros novos voltam à primeira página. Com os mesmos filtros (por exemplo, ao reabrir a tab depois de editar um registo), mantêm-se as páginas já abertas
- **Corrigido:** ao eliminar um registo no Histórico, a linha continuava visível na tabela até se reabrir a tab. Agora a tabela é atualizada logo
- **Robustez:** a ordenação por data já não falha se algum registo não tiver data

---

## v4.18.0 — 25 Set 2026

### 💾 Armazenamento mais leve e seguro + pesquisas mais rápidas

Primeiro lote da revisão de custo/benefício: menos risco de esgotar a quota do `localStorage` e de perder dados, sem alterações à interface.

- **Removido o "backup automático" no `localStorage`:** a cada 5 minutos, ao mudar de separador e ao fechar a janela, a app gravava uma cópia completa dos registos e referências (`kanban_backup`) no próprio `localStorage`. Isso gastava cerca de **metade da quota** (~5MB) só com a cópia. Também não protegia do cenário real de perda: quando o browser apaga os dados do site, apaga a cópia junto. Cada alteração já é gravada no momento por `salvarDados()`/`salvarReferencias()`, com reversão em caso de falha. A cópia antiga é apagada assim que os dados principais carregam sem erro; se estiverem corrompidos, continua a ser oferecida para recuperação, como antes
- **Novo:** `navigator.storage.persist()` no arranque — pede ao browser para não apagar os dados da app quando falta espaço em disco (numa PWA instalada costuma ser aceite sem perguntar)
- **Alterado:** o indicador da tab 💾 Gestão dos Dados e o "Último backup" passam a refletir o último **backup JSON exportado para ficheiro** (manual ou semanal). Antes estavam sempre verdes por causa da cópia interna, mesmo sem nenhum backup real. O indicador fica amarelo quando o último backup em ficheiro tem mais de 7 dias, o mesmo ritmo do lembrete semanal
- **Performance:** `encontrarServico`, `encontrarArtigo` e `encontrarErro` passam a usar um índice (`Map`) em cache em vez de percorrer a tabela com `.find()`. O Histórico chama `encontrarErro` por linha e a T_Artigo pode ter milhares de entradas. Novos testes garantem que o índice acompanha a substituição das tabelas e mantém a semântica de "primeira ocorrência"
- **Limpeza:** o histórico de versões duplicado dentro do `index.html` (≈400 linhas de comentários, ~24KB enviados em cada visita) foi removido — a fonte é este ficheiro. O CI (`check-version-sync.js`) passa a validar a versão do topo de `versao.md`
- **Limpeza:** os ~110 `console.log` de diagnóstico só aparecem com o modo debug ligado (`localStorage.setItem('kanban_debug', '1')` e recarregar). `console.warn`/`console.error` mantêm-se sempre ativos

---

## v4.17.0 — 25 Set 2026

### ⚡ Revisão de código: performance, testes e robustez

Resultado de uma revisão de código orientada a custo/benefício (segurança, arquitetura e performance). Sem alterações de comportamento visíveis para o utilizador, exceto onde indicado.

- **Performance:** `xlsx.js`, `jsPDF` e `jspdf-autotable` deixam de ser carregados de forma estática no `<head>` — são bibliotecas pesadas (xlsx.js sozinha tem mais de 800KB) usadas apenas nas tabs de Importar/Exportar e Relatórios, mas até agora penalizavam o arranque de **todas** as visitas. Passam a ser injetadas dinamicamente (`carregarScriptExterno()`) só quando são efetivamente necessárias. O Service Worker continua a pré-cachear estes URLs (`sw.js`), por isso o carregamento diferido continua a funcionar offline após a primeira visita
- **UX:** pesquisa em tempo real (com debounce de 250ms) nos campos de texto "Serviço" e "Artigo" do filtro do Histórico — já não é preciso clicar em "Pesquisar" a cada alteração
- **Testes:** novos testes unitários para `encontrarServico`, `encontrarArtigo`, `encontrarErro`, `mergeReferencia` e `isRegistoErroKBPerdido` — funções de lógica de negócio até agora sem cobertura (ver `test/pure-functions.test.js`)
- **Robustez:** `carregarReferencias()` passa a validar que cada tabela lida do `localStorage` é de facto um array (protege contra dados corrompidos por uma gravação interrompida por quota excedida), tal como `carregarDados()` já fazia
- **Robustez:** limite de 20MB na importação de ficheiros Excel (Registos e Referências), para evitar consumo excessivo de memória com ficheiros corrompidos ou demasiado grandes
- **Acessibilidade:** `aria-label` nos botões de ação que só tinham um emoji e nenhum texto ou `title` (remover linha em Batch, eliminar registo no Histórico, fechar modal de detalhe)

---

## v4.16.1 — 18 Set 2026

### 🔄 Filtro Tipo de Erro no Histórico

No Histórico de Registos, o filtro por **"ID Tag"** obrigava a saber de memória o identificador exato da tag para encontrar os registos de um determinado tipo de erro — não havia forma de filtrar diretamente por "Tipo de Erro".

- **Alterado:** o filtro "ID Tag" foi substituído por **"Tipo de Erro"**
- O campo passou de texto livre a **dropdown** (`<select>`), populado a partir de `T_Erros` — mesma abordagem já usada no filtro "Origem"
- O filtro compara pelo código exato do erro selecionado, em vez de correspondência parcial de texto

---

## v4.16.0 — 11 Set 2026

### ✨ Feature: Aviso de nova versão na PWA

Uma página já aberta ficava num estado híbrido depois de uma atualização: o `sw.js` faz `skipWaiting()` no install e `clients.claim()` no activate, por isso o Service Worker novo assumia logo o controlo — mas o browser continuava a mostrar o HTML antigo, já carregado. Nada na interface denunciava isso; a atualização só se tornava visível se o operador recarregasse por acaso.

- **Novo:** listener de `controllerchange` que mostra o aviso fixo **"🔄 Nova versão disponível — recarregar para atualizar"**, com botão **Recarregar** e botão para dispensar
- O aviso não aparece na primeira instalação de todas (aí o `clients.claim()` dispara o mesmo evento, mas o HTML em memória veio da rede e já é o mais recente): guardado por `navigator.serviceWorker.controller`, lido antes do registo
- Dispensar apenas esconde o aviso — a app continua a correr o HTML antigo até ser recarregada

---

## v4.15.0 — 08 Set 2026

### ✨ Feature: Concatenar backups de dois operadores

A importação de backup JSON (`importarBackup()`) substituía sempre por completo os dados atuais — não havia forma de juntar o backup de um operador ao de outro sem perder um dos dois conjuntos de registos.

- **Novo:** ao importar um backup JSON, é agora perguntado se pretende **Concatenar** (juntar aos dados atuais) ou **Substituir** (comportamento anterior)
- No modo Concatenar, os `registos` do backup são juntados aos atuais sem duplicar por `uuid`, e as tabelas de referência (`tArtigo`, `tServicos`, `tUtilizadores`, `tErros`, `tOrigem`) são unidas por chave (`CODIGO`, `ID_SERVICO`, `UUID_UTILIZADOR`, `CODIGO_ERRO`, `ID_ORIGEM`), mantendo a entrada atual em caso de conflito

---

## v4.14.0 — 18 Ago 2026

### ✨ Feature: Campo Observação no registo em Batch (Múltiplos Artigos)

No separador **Batch → Múltiplos Artigos**, cada linha da secção "Artigos a Adicionar" gravava sempre o registo com o campo Observações preenchido automaticamente com o texto fixo `Batch registo N` — não havia forma de anotar algo específico sobre um artigo da lista, ao contrário do formulário individual (Identificação), que já tem um campo de Observações livre.

- **Novo:** campo de texto **"Observação"** (opcional) em cada linha de artigo, a seguir a "Qtd Kanbans"
- O texto introduzido em cada linha passa a ser gravado no campo `obs` do respetivo registo, substituindo o rótulo automático anterior; se a linha ficar em branco, o registo fica sem observação (tal como um registo individual sem notas)

---

## v4.13.0 — 17 Ago 2026

### ✨ Feature: ID Tag obrigatório quando o erro é "ID Tag ilegível ou em falta"

Ao selecionar o Tipo de Erro **"ID Tag ilegível ou em falta"**, era possível gravar o registo sem indicar o número da tag RFID — a informação que justamente identificaria a tag em causa ficava em falta no próprio registo que reporta esse problema.

- **Novo:** o campo **"ID Tag"** passa a ser obrigatório sempre que o Tipo de Erro selecionado corresponde a "ID Tag ilegível ou em falta", nos 3 formulários de registo — Identificação, Batch por Artigos (uma tag por linha) e Batch por Serviços
- O campo mostra o asterisco de obrigatório e uma nota explicativa apenas quando aplicável; nos restantes tipos de erro o "ID Tag" mantém-se opcional
- Segue o mesmo padrão já usado para o campo "Ultimo Estado do RFID" (obrigatório quando o erro é "KB Perdido"): comparação do texto do Tipo de Erro normalizado (sem acentos, minúsculas) contra a descrição de `T_Erros`
- Validação aplicada tanto no envio do formulário como ao editar um registo existente

---

## v4.12.0 — 14 Ago 2026

### ✨ Feature: Exportar para Excel no popup de detalhe

O popup de detalhe que abre ao clicar num gráfico (ex.: barras de **Tipo de Erro** no dashboard de Qualidade, como "Erro — Caixa Danificada") mostrava a lista de registos filtrados mas não permitia exportá-la — para analisar um tipo de erro específico fora da app, era preciso reconstruir o filtro manualmente no separador Registos.

- **Novo:** botão **"📤 Exportar Excel"** no cabeçalho do popup de detalhe (`#modalDetalheGrafico`), junto ao botão de fechar
- Exporta exatamente os registos atualmente mostrados no popup — sejam de um tipo de erro, de um dia, de uma hora ou de um mês, consoante o gráfico de origem
- Inclui a coluna **"Tipo Erro Descrição"** (via `encontrarErro()`), para identificar rapidamente o tipo de erro específico sem cruzar com `T_Erros`
- Nome do ficheiro inclui o título do popup (ex.: `Kanban_Detalhe_Erro_—_Caixa_Danificada_20260814_1530.xlsx`)
- Reutiliza `verificarBibliotecaExcel()` e `downloadExcelTradicional()`, já usadas no export de Registos — mesmo comportamento de fallback quando `showSaveFilePicker` não está disponível

---

## v4.11.5 — 13 Ago 2026

### 🐛 Fix: Descrição do Tipo de Erro em falta no Excel exportado

O ficheiro gerado por **"Exportar para Excel"** (separador Registos) só incluía o **código** do Tipo de Erro (ex.: `5`), não a sua descrição (ex.: `KB Perdido`) — obrigando a cruzar manualmente com `T_Erros` para perceber o que cada registo representava.

- **Fix:** nova coluna **"Tipo Erro Descrição"** no export, a seguir a "Tipo Erro", resolvida via `encontrarErro(r.tipoErro)` (mesma função já usada nos dashboards e relatórios PDF)

---

## v4.11.4 — 07 Ago 2026

### 📱 Fix: layout responsivo partido em telemóvel

A app estava efetivamente inutilizável em ecrãs de telemóvel. Causa: a barra de separadores principais (**Registos / Dashboards / Relatorios / Gestão dos Dados**) e as sub-barras de separadores (**Identificação / Batch / Histórico**, **Operacional / Gestão / Qualidade**) eram uma linha `flex` sem `flex-wrap` e sem scroll horizontal. Em ecrãs estreitos, a linha de botões ficava mais larga do que o ecrã e, como nada limitava o overflow horizontal, o browser expandia o **viewport de layout** inteiro para caber a linha — a página inteira passava a renderizar a uma escala reduzida (efeito de "zoom out"), tornando todo o resto da app ilegível e difícil de tocar.

- **Fix:** as 3 barras de separadores passam a usar `flex-wrap: wrap`, pelo que quebram para várias linhas em vez de forçar overflow da página
- **Fix:** `html`/`body` passam a ter `overflow-x: hidden` como rede de segurança — nenhum elemento futuro poderá voltar a alargar o viewport da página
- **Fix:** badge de versão do cabeçalho (`header .version`) estava `position: absolute`, ancorada ao canto inferior direito do cabeçalho; quando o subtítulo quebrava para 2/3 linhas em ecrãs estreitos, a badge ficava sobreposta ao texto — passa a `position: static` abaixo dos 768px
- Separadores (`.main-tab`, `.dashboard-tab`) com padding e tamanho de letra reduzidos abaixo dos 768px, para um aspeto mais compacto em telemóvel
- Verificado com Chromium em emulação mobile (375×667): sem overflow horizontal em nenhum dos separadores principais, `window.innerWidth` mantém-se em 375px em todos os ecrãs

> ℹ️ O sintoma (app "não funcional" em telemóvel) não era um crash — era o viewport de layout a expandir-se para acomodar uma única linha de botões demasiado larga, o que reduzia a escala de toda a interface.

---

## v4.11.3 — 03 Ago 2026

### 🎨 Identidade visual: ícone Kkpi
- Ícones da app substituídos pelo logótipo **Kkpi** (fundo vermelho, lettering branco), nas 4 variantes declaradas no `manifest.json`: `192`/`512` normais e `192`/`512` *maskable*
- As variantes *maskable* têm o fundo a sangrar e o lettering dentro da zona segura (80% central), para não serem cortadas pelas máscaras do Android
- **Ícone ligado também como `favicon` e `apple-touch-icon`** — a app não tinha nenhum e o pedido a `/favicon.ico` devolvia 404
- O bump de versão renova o `CACHE_NAME` do Service Worker, para que as PWA já instaladas recebam os ícones novos na próxima visita online

> ℹ️ `icon-192.png` e `icon-512.png` são os ficheiros originais do logótipo. As variantes *maskable* são derivadas deles por recorte do lettering e reposicionamento na zona segura — mesmos letterforms, mesmo vermelho (`#FF0000`).

---

## v4.11.2 — 03 Ago 2026

### 🚑 Revisão da app: PWA reparada + integridade de dados

**PWA estava efetivamente partida.** O `APP_SHELL` do Service Worker apontava para o ficheiro versionado (`kanban-kpi-analyzer-v4_11_1.html`) e para `./icons/icon-192.png` — pasta que não existe no repositório. Como `cache.addAll()` rejeita se **um** dos recursos falhar, a instalação do SW abortava sempre: a app nunca funcionou offline nem era realmente instalável, apesar de o registo aparecer como bem-sucedido na consola.

- **Fix:** `APP_SHELL` passa a `./index.html` + ícones da raiz (`./icon-192.png`, `./icon-512.png`)
- **Fix:** `manifest.json` — caminhos dos ícones corrigidos e adicionadas as variantes `maskable` (os ficheiros já existiam no repositório mas não estavam declarados)
- **SW: fallback de navegação offline** e **cache restrito** a same-origin + CDNs conhecidas — anunciados na v4.11.0, mas ausentes do `sw.js`; agora implementados
- ✅ Verificado em Chromium: com o servidor desligado, `index.html` e rotas desconhecidas são servidos a partir do cache

### 🛡️ Integridade dos dados
- **Fix:** era possível gravar um registo com um serviço ou artigo que não existe nas referências. O campo **Armazém** é `readonly` e, por isso, está isento da validação nativa do browser — o registo era aceite com armazém, descrição e local vazios, e depois aparecia em branco nos dashboards e nos relatórios PDF. A submissão passa a exigir serviço e artigo válidos
- Os valores gravados passam a vir das referências (forma canónica), e não do que ficou no ecrã

### 🐛 Correções
- **Referências deixam de falhar por tipo:** `ID_SERVICO` e `CODIGO_ERRO` numéricos vindos do Excel eram comparados com `===` contra strings — o serviço aparecia como "não encontrado" e o dashboard mostrava o código do erro em vez da descrição. Novas funções `encontrarServico()`, `encontrarArtigo()` e `encontrarErro()` comparam como texto (7 pesquisas duplicadas de erro substituídas por uma)
- **Código de artigo sem zeros à esquerda** (`12345` vs `0000012345`) passa a ser reconhecido e gravado na forma canónica
- **Gravar uma edição** já não mostra "Edição cancelada" por cima da confirmação de sucesso
- **`ESTADO_CODIGO`** tolerante ao tipo e à caixa da célula, à semelhança do que a v4.9.9 fez nas restantes tabelas
- **"Limpar referências"** passa a limpar também utilizadores e erros — ficavam em memória e no `localStorage`, com os dropdowns preenchidos
- **`escapeHTML(undefined)`** devolve `''` em vez de escrever literalmente "undefined" nas células de registos antigos

### 🔒 Segurança e robustez
- `limparTodosDados()` deixa de usar `localStorage.clear()`, que apagava também dados de outras páginas alojadas na mesma origem; remove apenas as chaves da aplicação (`CHAVES_STORAGE_APP`)
- `gerarUUID()` usa `crypto.randomUUID()` quando disponível
- Mensagens acionáveis quando o **espaço de armazenamento esgota** (o registo não é gravado — o utilizador tem de saber) e quando a **biblioteca de Excel da CDN** não está disponível

### 🧹 Limpeza
- `atualizarTabela()` removida — operava sobre `#dataTable`, elemento removido na v3.6.1; era código morto com saída imediata (−78 linhas)

---

## v4.11.1 — 19 Jul 2026

### 🔒 Correções de segurança (auditoria)
- **SRI (`sha384`) + `crossorigin="anonymous"`** nos 3 scripts CDN (xlsx 0.18.5, jsPDF 2.5.1, autotable 3.5.31)
- `mostrarAlerta()` e `mostrarAlertaReferencia()` escapam a mensagem com `escapeHTML()` antes do `innerHTML` (`<br>` e `\n` intencionais preservados)
- `escapeHTML()` aplicado a `origem.Nome` nos botões de filtro de origem e à lista de origens do `infoText`

---

## v4.11.0 — 18 Jul 2026

### 📌 PWA estável + Service Worker robusto
- **App servida como `index.html` estável** — `start_url` (manifest) e `APP_SHELL` (sw.js) deixam de depender do nome de ficheiro versionado; bumps futuros já não partem PWAs instaladas nos dispositivos da equipa
- **SW: fallback de navegação offline** — pedidos de navegação sem correspondência em cache respondem com o app shell (`index.html`)
- **SW: cache restrito** a same-origin + CDNs conhecidas (`cdnjs`, Google Fonts) — evita crescimento ilimitado do cache
- **Fix:** `console.log` de arranque usa `APP_VERSION` dinamicamente — elimina a 6ª localização de versão que ficava desatualizada (mostrava "v4.9")

---

## v4.10.0 — 11 Jul 2026

### 📱 Progressive Web App (PWA)
- App instalável: `manifest.json` + `sw.js` (Service Worker) adicionados à raiz do repositório
- Funciona 100% offline após a primeira visita online — cache-first para o HTML e bibliotecas CDN (xlsx.js, jsPDF, jsPDF-AutoTable, Google Fonts), permitindo exportar Excel/PDF sem internet
- `theme-color` (#0066CC) e ícones 192/512 para ecrã inicial em Android/iOS/Desktop
- ⚠️ Requer HTTPS ou localhost — não funciona em `file://` (limitação do Service Worker)

---

## v4.9.13 — 11 Jul 2026

### 📅 Limite de 40 dias no gráfico Atividade por Dia
- Gráfico "Atividade por Dia" (dashboard Operacional) mostra apenas os últimos 40 dias com registos — evita barras demasiado finas e ilegíveis em períodos longos

---

## v4.9.12 — 02 Jul 2026

### 🧹 Refactor: filtros rápidos unificados
- `filtroRapido()`/`filtroRapidoGestao()`/`filtroRapidoQualidade()` tinham a lógica de cálculo de datas triplicada — extraída para `calcularIntervaloDataRapido(tipo)`; as 3 funções passam a wrappers finos. Sem alteração de comportamento. −55 linhas

---

## v4.9.11 — 02 Jul 2026

### 🎨 Cores de origem dinâmicas
- **Fix:** `CORES_ORIGEM` tinha roxo duplicado (índices 0 e 4) — 5ª origem substituída por rosa (#EC4899)
- **Fix:** badges de origem e "Distribuição por Origem" só conheciam Armazém/Externo A/Externo B hardcoded — agora usam `obterCorOrigem()` derivada da posição em `tOrigem`
- 🧹 `getBadgeClass()` removida (substituída por `obterCorOrigem()` + `estiloBadgeOrigem()`)

---

## v4.9.10 — 02 Jul 2026

### 🐛 Consistência de filtros e duplicados
- **Fix:** Dashboard Qualidade com 0 origens selecionadas mostrava TODOS os registos; Gestão mostrava 0 — agora consistente: 0 origens = 0 registos em ambos
- **Fix:** `validarDuplicados()` não considerava origem nem tipoErro — falsos avisos em registos legítimos
- 🧹 Removida `restaurarBackup()` — código morto (substituída por `importarBackup()` desde v4.9.6)

---

## v4.9.9 — 02 Jul 2026

### 🔒 Fixes de segurança e robustez
- **Fix XSS:** `escapeHTML()` em Top Serviços, Top Artigos, Distribuição por Origem, Análise de Erros e KB Perdido/RFID
- **Fix:** onclick dos gráficos de erro deixou de interpolar texto livre no atributo — lookup por índice
- **Fix:** filtros `*_ATIVO` comparavam com `=== true`; células Excel em texto/número carregavam 0 linhas — nova `isValorAtivo()` tolerante

---

## v4.9.8 — 11 Jun 2026

### 📅 Backup semanal com modal bloqueante
- Modal de backup semanal bloqueante (overlay semi-transparente); só fecha após backup concluído
- Dia configurável via constante `BACKUP_DIA_SEMANA`; integrado com `exportarBackup()` existente
- **Fix:** utilizador "undefined" — campo email removido (não existe na nova estrutura `T_Utilizadores`)

---

## v4.9 — 10 Mai 2026

### 🧹 Limpeza de Código (Code Review)
- Removidas **~860 linhas de código morto** — 8 funções órfãs de versões anteriores que já não eram chamadas por nenhum elemento HTML: `exportarExcelCompleto`, `limparDados`, `importarExcel`, `exportarExcel`, `abrirHistorico`, `fecharHistorico`, `filtrarHistorico`, `atualizarTabelaHistorico`, `exportarHistorico`
- **Fix:** `htmlTags` declarada com `const` — era variável global implícita (potencial erro em strict mode)
- **Fix:** `mudarOpTab` duplicada removida do `<head>`; substituída por stub mínimo; implementação completa mantida no body script
- **Fix:** 10 comentários HTML duplicados (`<!-- Passo 1: Formulário... -->`) removidos do bloco `opBatch` — resquícios de refactoring anterior
- **Fix:** Discrepância `v4.8.1` no changelog interno corrigida — changelogs consolidados e consistentes
- **Fix:** Atribuições redundantes `window.mudarTabPrincipal = mudarTabPrincipal` e `window.mudarDashboard = mudarDashboard` removidas
- Resultado: **8.805 → 7.886 linhas** | **429KB → 388KB** (−10%)

---

## v4.8 — 09 Mai 2026

### 🔄 Origens Dinâmicas + Backup Unificado
- **Origens dinâmicas:** dropdown de Origem no formulário, batch e histórico carregado diretamente de `tOrigem` — sem hardcoding de "Armazém/Externo A/Externo B"
- **Backup unificado:** função `criarObjetoBackup()` partilhada entre backup automático e exportação manual — garante consistência de esquema entre os dois fluxos
- **Eliminação consistente:** aceita `uuid` e `id` legado via comparação `String(r.uuid || '') !== id` — retrocompatível com registos antigos
- **Filtros de origem dinâmicos:** botões nos dashboards Gestão e Qualidade renderizados automaticamente de `tOrigem`; contadores e toggles funcionam com qualquer número de origens
- 🔒 **Segurança XSS:** `escapeHTML()` aplicado em todas as renderizações de tabelas (`atualizarTabela`, `aplicarFiltrosHistorico`); UUIDs escapados nos atributos `onclick`

---

## v4.7.8 — Mai 2026

### 🗑️ Remoção "Anomalias no Período" + Novos Stat Cards
- Removida a funcionalidade "Anomalias no Período" do Dashboard de Qualidade (não alinhada com a lógica operacional real)
- Substituída por dois stat cards: **"Total de Registos"** e **"Total de Kanbans"** — métricas diretas e operacionalmente relevantes

---

## v4.7.7 — Abr 2026

### 🖱️ Modal de Detalhes no Gráfico de Erros
- Clique nas barras/segmentos do gráfico circular de Tipos de Erro abre modal com lista detalhada dos registos desse tipo
- Modal inclui estatísticas rápidas (registos, kanbans, serviços) e tabela ordenada por data

---

## v4.7.6 — Abr 2026

### 🖱️ Modal de Detalhes em Todos os Gráficos Operacionais
- Clique em qualquer barra dos gráficos Operacionais (Hora, Dia da Semana, Dia, Mês) abre modal com registos do período clicado
- Modal com estatísticas rápidas e tabela filtrada
- Fecha com botão ✕, tecla ESC ou clique fora do modal

---

## v4.7.5 — Mar 2026

### 🔧 Análise KB Perdido por Último Estado RFID
- Novo bloco no Dashboard de Qualidade: distribuição dos registos com erro **KB Perdido** agrupados pelo último estado do RFID (supermercado / armazém)
- Campo "Último Estado do RFID" torna-se obrigatório quando o Tipo de Erro selecionado é KB Perdido (formulário individual e batch)

---

## v4.7.4 — 05 Mar 2026

### 🗓️ Novo Gráfico: Atividade por Mês
- Adicionado gráfico **"🗓️ Atividade por Mês"** no dashboard analítico (após "Atividade por Dia")
- Agrupa registos por mês (`YYYY-MM`) e apresenta barras proporcionais ao volume
- **Cores distintas por ano** — azul (#0EA5E9), verde (#10B981), roxo (#8B5CF6), âmbar (#F59E0B), vermelho (#EF4444) — para distinguir dados de múltiplos anos
- **Legenda de anos** gerada automaticamente quando existem dados de mais de um ano
- Padding automático adaptativo conforme o valor máximo (igual lógica dos outros gráficos)
- Scroll horizontal com largura de coluna calculada dinamicamente
- Hover animado com elevação e sombra colorida
- Tooltip com nome do mês, ano e número de registos
- Mensagem "Sem dados no período" quando não há registos

---

## v4.7.3 — 05 Mar 2026

### 🔢 Correção: Ordenação "Distribuição por Origem"
- Widget **"Distribuição por Origem"** no dashboard de gestão agora ordena as origens por percentagem **descendente** (maior para menor)
- Antes: ordem de inserção dos dados (arbitrária)
- Depois: ordem decrescente por número de registos (equivalente à percentagem)

---

## v4.7.2 — 23 Fev 2026

### 📊 Gráfico "Atividade por Dia" — Alturas Proporcionais
- Altura das barras agora proporcional ao valor real
- Corrigido mínimo de 50px que tornava barras com valores baixos visualmente iguais
- Mínimo reduzido para 8px — diferença visual clara entre 1 e 16 registos

---

## v4.7.1 — Fev 2026

### 📐 Gráfico "Atividade por Dia" — Largura Dinâmica
- Largura das colunas calculada dinamicamente com base na largura real do contentor e número de dias
- Tipografia e espaçamento adaptam-se proporcionalmente à largura da coluna

---

## v4.7.0 — Fev 2026

### 🆕 Batch Múltiplos Serviços
- Mesmo artigo pode ser registado para vários serviços em simultâneo
- Seletor de modo batch: Artigos / Serviços
- Campos comuns: artigo, armazém, idTag, origem, erro
- Linhas dinâmicas de serviços com `qtdKanbans` individual
- Auto-completar: artigo preenche armazém, serviço mostra nome

---

## v4.6.0 — Fev 2026

### 📄 Relatórios PDF Executivos
- Geração de relatórios PDF com sumário executivo
- Distribuição por origem com barras visuais no PDF
- Top 5 serviços por volume em tabela formatada
- Footer com data de geração e número de página em todas as páginas

---

## v4.5.3 — 04 Fev 2026

### 💾 Backup JSON + Export Excel
- Backup automático em formato JSON para segurança dos registos
- Export para Excel (`.xlsx`) para análise e relatórios
- Dois formatos distintos para diferentes necessidades
- Backup automático JSON mantido em paralelo

---

## v4.3.1 — Jan 2026

### 🔢 Código com 10 Dígitos
- Códigos de registo formatados com 10 dígitos com zeros à esquerda

---

## v4.3.0 — Jan 2026

### ✅ Validação de Nomes
- Corrigida validação de nomes de serviços e artigos

---

## v4.2.0 — Jan 2026

### ⭐ Suporte ESTADO_CODIGO
- Adicionado suporte para campo `ESTADO_CODIGO` nos registos

---

*Ficheiro mantido manualmente pelo responsável técnico da aplicação.*
