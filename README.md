# 📦 Análise KPI para manutenção do sistema de dupla caixa e a impressão de indicadores visuais

> Ferramenta web **100% offline** para controlo e análise de Kanban e gestão de KPI para equipas de manutenção de supermercados.

**Versão atual:** 4.38.4 — servida como `index.html`

---

## 📋 Índice

- [Sobre o Projeto](#sobre-o-projeto)
- [Características](#características)
- [Como Usar](#como-usar)
- [Formato dos Ficheiros](#formato-dos-ficheiros)
- [Requisitos Técnicos](#requisitos-técnicos)
- [Controlo de Versões (Git)](#controlo-de-versões-git)
- [Testes](#-testes)
- [Histórico de Versões](#histórico-de-versões)

---

## 🎯 Sobre o Projeto

Esta aplicação web permite analisar o trabalho de manutenção do sistema de dupla caixa e a impressão de indicadores visuais (kanbans).

### Princípios da Impressão de Kanbans

1. Garantir que a informação está correta e atualizada
2. Garantir que todos os kanbans sejam contabilizados
3. Diminuir ruturas de fornecimento dos serviços
4. Gerar KPI para o serviço

---

## ✨ Características

### Interface Moderna e Intuitiva
- ✅ Design profissional com tema claro (Medical Brutalist)
- ✅ Feedback visual em tempo real
- ✅ Animações suaves e layout responsivo
- ✅ 100% offline — sem necessidade de internet
- ✅ **Progressive Web App** — instalável no ecrã inicial (Android/iOS/Desktop) e utilizável offline após a primeira visita online

### Separadores Principais

| Separador | Função |
|---|---|
| **📋 Registos** | Formulário individual, batch (múltiplos artigos ou serviços) e histórico pesquisável |
| **📊 Dashboards** | Análise gráfica e estatística — Operacional, Gestão, Qualidade |
| **📄 Relatórios** | Geração de briefings executivos em PDF (mensal e anual) |
| **💾 Gestão dos Dados** | Carregar ficheiro de referência, importar/exportar, backups |

### 📟 Painel e-ink

O painel e-ink de 7.5″ (a app `painel.html` do repositório [qzte/e-ink_panel](https://github.com/qzte/e-ink_panel)) mostra
uma página com os kanbans impressos: hoje, nos últimos 7 dias e no mês, por dia (14 dias), por tipo de erro e por serviço.
Em **💾 Gestão dos Dados → 📟 Painel e-ink** escolhe-se uma **pasta partilhada** — a mesma das outras apps e do
`painel.html` —, uma vez; a app grava lá `impreskanban.painel.json` sempre que os registos mudam. Ao reabrir a app o
browser pode pedir licença outra vez: **o primeiro clique em qualquer sítio da app volta a dá-la** e grava logo. Se a app não
conseguir gravar na pasta (licença perdida ou erro), uma **faixa no topo** diz porquê, com o botão «Dar acesso» / «Escolher a pasta»
(desde a 4.34.0). Só no Chrome ou no Edge de computador. O formato está em
`docs/09-formato-feed.md` do qzte/e-ink_panel; o resumo é calculado aqui (`dadosPainelKanban`).
O ficheiro diz **quem o gravou** (`autor`): ao escolher a pasta, a app pergunta uma vez o nome deste computador (ou de quem o usa);
sem nome, fica um código `PC-XXXX`. «Mudar nome», no mesmo cartão, muda-o. O painel mostra-o na lista e no rodapé das páginas.
O escritor do painel (no `index.html`) é uma cópia do de qzte/e-ink_panel (desde a 4.36.2, a da v1.28.0 do painel, que volta a tentar sozinha quando uma gravação falha; ao mudar
lá, copiar de novo e subir a versão). Nos dias úteis às 12h a app regrava o ficheiro mesmo sem alterações
(`escrever(dados, true)`), para o painel não a dar como parada.
Para o painel mostrar quem gravou, o `painel.html` tem de ser a v1.13.0 ou mais recente (hoje, a v1.27.0); com um
`painel.html` mais antigo o campo é ignorado e o resto funciona igual. As versões das três apps e onde se muda o nome
em cada uma estão no README do qzte/e-ink_panel («As apps»).

---

## 🚀 Como Usar

### Passo 1: Carregar Ficheiro de Referência

Antes de registar, aceda a **💾 Gestão dos Dados** e carregue o ficheiro Excel com as tabelas de referência. Sem este passo, o autocompletar de artigos e serviços não funciona.

### Passo 2: Registo Individual

Preencha os campos obrigatórios e opcionais no separador **📋 Registos → Identificação**:

| Campo | Obrigatoriedade | Descrição |
|---|---|---|
| Data | Automático | Preenchida com a data atual; editável |
| Utilizador | Obrigatório | Selecionado da tabela T_Utilizadores |
| Serviço | Obrigatório | ID do serviço com autocompletar |
| Artigo | Obrigatório | Código do artigo com autocompletar |
| Armazém | Automático | Preenchido ao selecionar o artigo |
| Origem | Obrigatório | Carregado dinamicamente de T_Origem |
| Quantidade de Kanbans | Obrigatório | Mínimo 1 |
| Tipo de Erro | Obrigatório | Carregado de T_Erros |
| ID Tag | Opcional | Identificador de etiqueta física |
| Observações | Opcional | Campo de texto livre |

> Quando o Tipo de Erro é **KB Perdido**, o campo **Último Estado do RFID** torna-se obrigatório.

> **Serviço e Artigo têm de existir nas referências** (v4.11.2). O registo só é aceite se o ID do serviço e o código do artigo constarem das tabelas carregadas — é daí que vêm a descrição, o local e o armazém. O código do artigo pode ser escrito sem os zeros à esquerda; é gravado na forma canónica de 10 dígitos.

### Passo 3: Registo em Batch

Aceda a **📋 Registos → Batch** para registar múltiplos itens de uma vez:

| Modo | Quando usar |
|---|---|
| **Múltiplos Artigos** | Um serviço → vários artigos diferentes |
| **Múltiplos Serviços** | Um artigo → vários serviços diferentes |

> O batch segue as regras do registo individual (v4.29.0): serviço e artigo têm de existir nas referências e a quantidade tem de ser um inteiro maior que zero. É **tudo ou nada** — com uma linha inválida não é gravada nenhuma e o formulário fica como está, para corrigir.

### Passo 4: Análise no Dashboard

Aceda a **📊 Dashboards** para análise gráfica. Todos os dashboards suportam filtros de data e origem. Clicar nas barras dos gráficos abre um modal com os registos detalhados do período.

---

## 💾 Gestão de Dados

### Ficheiro de Referência

Ficheiro Excel (`.xlsx`) com as seguintes folhas obrigatórias:

| Folha | Colunas Obrigatórias |
|---|---|
| **T_Artigo** | `CODIGO`, `DESCRICAO_CODIGO`, `ARMAZEM`, `ESTADO_CODIGO` |
| **T_Serviços** | `ID_SERVICO`, `DESCRICAO_SERVICO`, `LOCAL_SERVICO`, `SERVICO_ATIVO` |
| **T_Utilizadores** | `UUID_UTILIZADOR`, `DESCRICAO_UTILIZADOR`, `UTILIZADOR_ATIVO` |
| **T_Erros** | `CODIGO_ERRO`, `DESCRICAO_ERRO`, `ERRO_ATIVO` |
| **T_Origem** *(opcional)* | `ID_ORIGEM`, `DESCRICAO_ORIGEM`, `ORIGEM_ATIVO` |

> Apenas registos com `*_ATIVO = true` são carregados (aceite também como texto "VERDADEIRO"/"TRUE"/"SIM" ou número `1` — ver `isValorAtivo()`, v4.9.9). Se T_Origem não existir, são usados valores padrão (Armazém, Externo A, Externo B) — os mesmos no arranque, ao carregar um Excel sem a folha e em «Limpar referências» (`origensPadrao()`, v4.30.0).

### Backup na pasta partilhada (v4.32.0)

Em **Gestão dos Dados › Backup & Recuperação**, **Escolher pasta** (Chrome ou Edge de computador; a pasta fica lembrada no browser). Daí em diante, cada alteração aos registos ou às tabelas de referência é gravada sozinha em `impreskanban_backup.json`, uns 4 segundos depois — o mesmo conteúdo do **Fazer Backup (JSON)**, mais o campo `updatedAt` (a versão). «Gravar sozinho» desliga-se; **Gravar agora na pasta** grava já. Com a pasta a gravar sem conflito, o backup semanal das sextas fica dispensado.

Com várias pessoas na mesma pasta, a app **nunca grava por cima do trabalho de outra**: antes de gravar relê o ficheiro e, se foi gravado depois da versão de onde estes dados partiram, a gravação automática **pára** e mostra um aviso:

- **Abrir a versão da pasta…** — passa pela importação normal («Importar backup JSON?» e depois Concatenar ou Substituir); depois de juntar, a app grava o resultado;
- **Gravar por cima…** — pergunta primeiro.

Antes de substituir o ficheiro, a versão que lá estava fica em `copias-backup/impreskanban_backup_AAAA-MM-DD_HH-MM-SS.json` (30 dias, e sempre as 10 mais recentes; das gravações da própria app, uma por hora). A pasta é relida de 2 em 2 minutos e ao voltar ao separador.

Está em `criarPastaBackup()` e `criarBackupAutomatico()` (`index.html`); a mecânica é a da app *supermercados* (`src/app/nucleo/pasta-backup.js`), copiada e adaptada porque esta app é um único `index.html`. A importação do JSON é `importarBackupTexto()`, partilhada com o backup da pasta.

**Deixar de usar a pasta** larga-a neste browser; o ficheiro e as cópias que lá estão não são apagados. Desde a v4.33.2 pergunta antes, como a Auditoria 5S, e limpa também o que era dessa pasta (o último erro, a hora da última gravação e a versão gravada pela app), para não ficar à vista ao escolher outra.

O supermercados (3.46.0) foi buscar daqui a gravação logo numa pasta sem backup e o «Deixar de usar esta pasta»; a limpeza da v4.33.2 veio de lá. Ao mudar uma regra (conflitos, cópias, prazos, vigia), ver se se repete no supermercados e na Auditoria 5S.

---

## 🛠️ Requisitos Técnicos

| Browser | Versão Mínima |
|---|---|
| Google Chrome | 90+ |
| Microsoft Edge | 90+ |
| Mozilla Firefox | 88+ |
| Safari | 14+ |

> **Instalação como app / modo offline (PWA):** requer HTTPS ou `localhost` — o Service Worker não regista em `file://`. Sem HTTPS, a aplicação continua a funcionar normalmente no browser, incluindo Excel e PDF sem internet, apenas sem instalação.

### Recursos Utilizados
- **SheetJS (xlsx.js):** Processamento de ficheiros Excel
- **jsPDF + AutoTable:** Geração de relatórios PDF
- **IndexedDB:** Armazenamento local de dados (pedido como persistente via `navigator.storage.persist()`), sem o limite prático de ~5-10MB do `localStorage`. Não substitui o backup: exporte regularmente o **Backup JSON** para ficheiro — a tab 💾 Gestão dos Dados fica amarela se o último tiver mais de 7 dias
- **File API / Blob API:** Upload e download de ficheiros
- **Service Worker (`sw.js`) + `manifest.json`:** Instalação como PWA e cache-first para funcionamento offline

---

## 🔀 Controlo de Versões (Git)

### Convenções deste projecto

**Ficheiro:** `index.html` (nome estável desde a v4.11.0)  
**Tag git:** `v{major}.{minor}.{patch}`  
**Versionamento:** [Semantic Versioning](https://semver.org/)

| Tipo | Quando | Exemplo |
|---|---|---|
| **Patch** | Bug fix, texto, CSS | `v4.9.8 → v4.9.9` |
| **Minor** | Nova feature, novo campo | `v4.9.13 → v4.10.0` |
| **Major** | Redesign, quebra de dados | `v4.9.8 → v5.0.0` |

### Workflow por alteração

```bash
# 1. Ver estado actual
git status

# 2. Adicionar alterações
git add index.html version.js versao.md README.md

# 3. Commit com mensagem descritiva
git commit -m "feat(form): ID Tag obrigatório quando o erro é 'ID Tag ilegível ou em falta'"

# 4. Enviar para GitHub
git push

# 5. Criar tag de versão
git tag -a v4.13.0 -m "Descrição curta da alteração"
git push origin v4.13.0
```

### Onde atualizar a versão

A versão tem uma fonte única, `version.js` (`APP_VERSION`), usada pelo título, pelo `index.html` e pelo `sw.js`. Ao mudar de versão, atualizar estes três sítios — o CI (`scripts/check-version-sync.js`) falha se não coincidirem:

```
1. version.js            → const APP_VERSION = '...'
2. index.html            → cabeçalho do bloco <style>: "KANBAN KPI ANALYZER v..."
3. versao.md             → nova entrada "## v..." no topo
```

### Inicialização (primeira vez)

```bash
git clone https://github.com/SEU-USER/kanban-kpi-analyzer.git
cd kanban-kpi-analyzer
```

## 🧪 Testes

A app não precisa de build. O `package.json` serve só para as ferramentas de teste.

Os testes unitários correm em Node 20+; os de interface pedem **Node 22+** (`node --test` com padrões glob). Os testes de interface fixam o Playwright em `1.65.0` (`package.json`); o CI corre ambas as suites em `ubuntu-latest`.

```bash
# Testes unitários das funções puras (sem dependências)
node --test

# Testes de interface: abrem a app num Chromium real (Playwright)
npm ci
npx playwright install chromium   # só na primeira vez
npm run test:e2e
```

| Pasta | O que cobre |
|---|---|
| `test/` | Funções puras extraídas de `index.html` (validações, quantidades de kanbans, datas, pesquisas nas referências, merge de backups) |
| `e2e/` | Fluxos completos no browser: arranque, registo individual (validação, duplicados), registo em Batch (validação nas referências, tudo ou nada, duplicados), período do briefing mensal, Histórico (paginação, filtros, editar, eliminar), importação de registos de Excel (duplicados por UUID), origens por omissão, backup JSON (exportar, importar Concatenar/Substituir, ficheiro inválido), backup semanal, backup automático na pasta partilhada (conflitos, cópias), recuperação de dados corrompidos, Content-Security-Policy (com xlsx.js/jsPDF/autotable reais, também por `file://` sem rede), os filtros dos 3 dashboards e o motor de armazenamento IndexedDB (migração, fallback, limite acima do do localStorage) |

Os testes de interface correm com o relógio fixo, fuso de Lisboa e sem rede, por isso dão o mesmo resultado em qualquer dia. As duas suites correm no CI em cada PR (menos nos que só mudam documentação) e não se repetem depois do merge: mudar sempre por PR, porque um push direto para a `main` não é testado.

### 🔒 Content-Security-Policy: ao mexer num `<script>` ou no `<style>` de `index.html`

O CSP não tem `'unsafe-inline'` em `script-src` (desde a 4.35.0) nem em `style-src` (desde a 4.36.0): o browser só usa os `<script>` e o `<style>` inline cujo SHA-256 está no `<meta>` do CSP. **Depois de alterar código dentro de um `<script>` ou do `<style>`** (o número da versão no cabeçalho do `<style>` também conta), atualize os hashes (senão a app não arranca ou fica sem estilos; o CI falha antes):

```bash
node scripts/csp-hashes.js --atualizar
```

As bibliotecas de Excel e PDF estão no fim do `index.html`. Para mudar a versão de uma, troque o ficheiro em `bibliotecas/` (ver o README de lá) e corra `node scripts/bibliotecas.js` antes do comando acima.

Handlers inline (`onclick="…"`, `onchange="…"`, …) também deixaram de funcionar. Nos botões use `data-acao="nomeDaFunção"` (e `data-arg="x"`, `data-args="[…]"` ou `data-com-evento` para os argumentos); ver `executarAcao` no script principal.

Estilos inline (`style="…"`) também são recusados. Use `data-estilo="…"` com o mesmo conteúdo: um script no `<head>` aplica-o (recusa `url()`).

---

## 📝 Histórico de Versões

Consulte o ficheiro [`versao.md`](./versao.md) para o histórico completo.

| Versão | Data | Destaque |
|---|---|---|
| **4.38.4** | 26 Dez 2026 | 🔒 Ficheiros importados com valores estragados já não bloqueiam a app |
| **4.38.3** | 26 Dez 2026 | 🛡️ Limpar os dados não estraga o backup da pasta partilhada |
| **4.38.2** | 26 Dez 2026 | 🐛 Os avisos («Registo gravado», «Batch não gravado») veem-se em qualquer separador |
| **4.38.1** | 26 Dez 2026 | 🐛 Importar Excel com números e datas; Excel de referências inválido; data entre a meia-noite e a 1h; editar registos antigos |
| **4.38.0** | 26 Dez 2026 | 🛡️ Proteção dos dados: duas abas já não se apagam, «gravado» só depois de gravado, cópia dos dados danificados, Concatenar fica com a edição mais recente |
| **4.37.0** | 25 Dez 2026 | 📴 Excel e PDF sem internet (bibliotecas dentro do `index.html`); só o dashboard à vista é desenhado; gráficos com o teclado |
| **4.36.2** | 23 Dez 2026 | 📟 Painel e-ink: uma gravação que falha já não pára as seguintes (escritor da v1.28.0 do painel) |
| **4.36.1** | 28 Nov 2026 | 🔒 Segurança: `qtdKanbans` de backups JSON normalizado (injeção de HTML no Histórico); `data-acao` só chama funções da app |
| **4.36.0** | 28 Nov 2026 | 🔒 CSP sem `'unsafe-inline'` em `style-src`: `<style>` por hash, `style=""` trocados por `data-estilo` |
| **4.35.0** | 28 Nov 2026 | 🔒 CSP sem `'unsafe-inline'` em `script-src`: scripts autorizados por hash, handlers inline trocados por `data-acao` |
| **4.34.2** | 28 Nov 2026 | 🔒 Segurança: jsPDF 2.5.1 → 4.2.1 e jspdf-autotable 3.5.31 → 5.0.9 (CVE-2025-29907, CVE-2025-57810, CVE-2025-68428) |
| **4.34.1** | 28 Nov 2026 | 🔒 Segurança: corrigido XSS no gráfico «Atividade por Dia/Mês» (datas inválidas de backups/Excel); xlsx.js 0.18.5 → 0.20.3 (CVE-2023-30533, CVE-2024-22363) |
| **4.34.0** | 27 Nov 2026 | 📟 Painel e-ink: aviso quando não grava na pasta (faixa no topo) e o 1.º clique em qualquer sítio volta a dar a licença (escritor da v1.27.0 do painel) |
| **4.33.2** | 27 Nov 2026 | 💾 Backup na pasta: «Deixar de usar a pasta» pergunta antes e limpa o estado da pasta esquecida |
| **4.33.1** | 24 Nov 2026 | 📟 Painel e-ink: escritor actualizado (cópia da v1.13.2 de qzte/e-ink_panel) |
| **4.33.0** | 24 Nov 2026 | 📟 Painel e-ink: o ficheiro diz quem o gravou (o nome deste computador), para o painel mostrar a quem perguntar |
| **4.32.1** | 23 Nov 2026 | 📟 Painel e-ink: o primeiro clique ao reabrir a app pede a licença da pasta, para o feed não ficar com os dados do dia anterior |
| **4.32.0** | 17 Nov 2026 | 💾 Backup automático na pasta partilhada, com deteção de conflitos e cópias das versões substituídas |
| **4.31.0** | 13 Nov 2026 | 📟 Universo de kanbans mensal e `universoPorMes` no feed do painel e-ink |
| **4.30.0** | 13 Nov 2026 | 🧹 Origens por omissão iguais em todos os caminhos, importação de Excel por UUID, Playwright 1.65 |
| **4.29.0** | 13 Nov 2026 | 🛡️ Batch com as regras do registo individual (tudo ou nada), período do briefing mensal na hora de verão, alertas e concatenação de backups |
| **4.28.0** | 8 Out 2026 | 📟 Painel e-ink: o ano corrente passa a produção mensal (`anoPorMes`) em vez de diária |
| **4.27.0** | 8 Out 2026 | 📟 Painel e-ink: o tipo de erro vai com a descrição em vez do código |
| **4.26.0** | 8 Out 2026 | 📟 Painel e-ink: «Hoje» passa a «Mês corrente» e «Mês» a «Ano corrente» (produção diária, origens, tipos de erro) |
| **4.25.0** | 8 Out 2026 | 📟 Painel e-ink: o resumo ganha comparações, hora, dia da semana, artigos, origens e ID tags |
| **4.24.0** | 8 Out 2026 | 📟 Painel e-ink: grava `impreskanban.painel.json` numa pasta partilhada |
| **4.23.0** | 25 Set 2026 | 🗄️ Migração de localStorage para IndexedDB |
| 4.22.0 | 25 Set 2026 | 🧹 Filtros dos dashboards: fábrica partilhada pelos 3 |
| 4.21.0 | 25 Set 2026 | 🛡️ Wrapper de localStorage |
| 4.20.0 | 25 Set 2026 | 🔒 Content-Security-Policy |
| 4.19.0 | 25 Set 2026 | 📋 Histórico paginado (100 linhas + "Mostrar mais") |
| 4.18.0 | 25 Set 2026 | 💾 Armazenamento: fim da cópia de backup no localStorage, pedido de armazenamento persistente, pesquisas O(1) |
| 4.17.0 | 25 Set 2026 | ⚡ Revisão de código: carregamento diferido de xlsx.js/jsPDF, testes e robustez |
| 4.16.1 | 18 Set 2026 | 🔄 Filtro Tipo de Erro (dropdown) no Histórico, em vez de ID Tag |
| 4.16.0 | 11 Set 2026 | ✨ Aviso de nova versão na PWA |
| 4.15.0 | 08 Set 2026 | ✨ Concatenar backups de dois operadores (em vez de substituir) |
| 4.14.0 | 18 Ago 2026 | ✨ Campo Observação no registo em Batch (Múltiplos Artigos) |
| 4.13.0 | 17 Ago 2026 | ✨ ID Tag obrigatório quando o erro é "ID Tag ilegível ou em falta" |
| 4.12.0 | 14 Ago 2026 | ✨ Exportar para Excel no popup de detalhe (gráficos, ex.: por tipo de erro) |
| 4.11.5 | 13 Ago 2026 | 🐛 Fix: Descrição do Tipo de Erro em falta no Excel exportado |
| 4.11.4 | 07 Ago 2026 | 📱 Fix: layout responsivo partido em telemóvel (separadores sem quebra de linha) |
| 4.11.3 | 03 Ago 2026 | 🎨 Ícone Kkpi nas 4 variantes + favicon |
| 4.11.2 | 03 Ago 2026 | 🚑 PWA reparada (app shell nunca instalava) + validação de serviço/artigo nas referências |
| 4.11.1 | 19 Jul 2026 | 🔒 SRI nos scripts CDN + escape de mensagens de alerta |
| 4.11.0 | 18 Jul 2026 | 📌 App servida como `index.html` estável |
| 4.10.0 | 11 Jul 2026 | 📱 Progressive Web App — instalável e utilizável offline (`manifest.json` + `sw.js`) |
| 4.9.13 | 11 Jul 2026 | 📅 Limite de 40 dias no gráfico "Atividade por Dia" |
| 4.9.12 | 02 Jul 2026 | 🧹 Refactor: filtros rápidos unificados (`calcularIntervaloDataRapido`) |
| 4.9.11 | 02 Jul 2026 | 🎨 Cores de origem dinâmicas (fix roxo duplicado + badges dinâmicos) |
| 4.9.10 | 02 Jul 2026 | 🐛 Consistência de filtros de origem (Gestão vs Qualidade) e duplicados |
| 4.9.9 | 02 Jul 2026 | 🔒 Fixes de segurança (XSS) e robustez (`isValorAtivo`) |
| 4.9.8 | 11 Jun 2026 | 🐛 Fix utilizador "undefined" após reestruturação T_Utilizadores v4.8 |
| 4.9 | 10 Mai 2026 | 🧹 Limpeza de código — −860 linhas, −10% tamanho |
| 4.8 | 09 Mai 2026 | 🔄 Origens dinâmicas + backup unificado |
| 4.7.8 | Mai 2026 | 🗑️ Remoção "Anomalias" + novos stat cards |
| 4.7.6 | Abr 2026 | 🖱️ Modal de detalhes em todos os gráficos |
| 4.7.0 | Fev 2026 | 🆕 Batch múltiplos serviços |
| 4.6.0 | Fev 2026 | 📄 Relatórios PDF executivos |

---

*"A simplicidade é o mais alto grau de sofisticação." — Leonardo da Vinci*

