# 📦 Análise KPI para Manutenção do Planeamento

> Ferramenta web **100% offline** para controlo e análise de Kanban e gestão de KPI para equipas de manutenção de supermercados.

**Versão atual:** 5.4.1 — `v5/index.html`

> ⚠️ **Em validação.** Parte da linha 4.12 e ainda não inclui o que a app publicada (raiz do repositório) ganhou da 4.13 à 4.36.2. Os dados são guardados à parte dos da app publicada.

---

## 📋 Índice

- [Sobre o Projeto](#sobre-o-projeto)
- [Características](#características)
- [Como Usar](#como-usar)
- [Formato dos Ficheiros](#formato-dos-ficheiros)
- [Requisitos Técnicos](#requisitos-técnicos)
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
- ✅ Tema claro com contraste WCAG AA e letra de leitura fácil (Atkinson Hyperlegible Next)
- ✅ Feedback visual em tempo real
- ✅ Animações suaves e layout responsivo
- ✅ 100% offline — sem necessidade de internet

### Separadores Principais

| Separador | Função |
|---|---|
| **Registos** | Formulário individual, batch (múltiplos artigos ou serviços) e histórico pesquisável |
| **Dashboards** | Análise gráfica e estatística — Operacional, Gestão, Qualidade, Perdas |
| **Relatórios** | Geração de briefings executivos em PDF (mensal e anual) |
| **Gestão dos Dados** | Carregar ficheiro de referência, importar/exportar, backups |

---

## 🚀 Como Usar

### Passo 1: Carregar Ficheiro de Referência

Antes de registar, aceda a **Gestão dos Dados** e carregue o ficheiro Excel com as tabelas de referência. Sem este passo, o autocompletar de artigos e serviços não funciona.

### Passo 2: Registo Individual

Preencha os campos obrigatórios e opcionais no separador **Registos → Identificação**:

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

### Passo 3: Registo em Batch

Aceda a **Registos → Batch** para registar múltiplos itens de uma vez:

| Modo | Quando usar |
|---|---|
| **Múltiplos Artigos** | Um serviço → vários artigos diferentes |
| **Múltiplos Serviços** | Um artigo → vários serviços diferentes |

### Passo 4: Análise no Dashboard

Aceda a **Dashboards** para análise gráfica. O Operacional filtra por data; Gestão e Qualidade filtram por data e origem. Clicar nas barras dos gráficos abre um modal com os registos detalhados do período.

**Dashboard Perdas** (30 dias, 90 dias ou 12 meses):

| KPI | Definição |
|---|---|
| Taxa de perda | Kanbans com tipo de erro "KB Perdido" ÷ todos os kanbans do período |
| Comparação | Diferença, em pontos, face ao período anterior com a mesma duração |
| Onde estavam | Último estado do RFID dos kanbans perdidos (Supermercado ou Armazém) |
| Perda repetida | O mesmo artigo perdido 2 ou mais vezes no mesmo serviço |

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

> Apenas registos com `*_ATIVO = true` são carregados. Se T_Origem não existir, são usados valores padrão (Armazém, Externo A, Externo B).

---

### Painel e-ink

Em **Gestão dos Dados → Painel e-ink** escolha uma pasta partilhada (Chrome ou Edge de computador). A v5 grava lá `impreskanban.painel.json` com o resumo dos registos. É o mesmo ficheiro da app publicada: na mesma pasta, o painel mostra os dados da última que gravou.

---

## 🛠️ Requisitos Técnicos

| Browser | Versão Mínima |
|---|---|
| Google Chrome | 90+ |
| Microsoft Edge | 90+ |
| Mozilla Firefox | 88+ |
| Safari | 14+ |

### Ao mudar o código

Depois de alterar um `<script>` de `v5/index.html`, correr `node scripts/csp-hashes.js --atualizar` na raiz do repositório; sem isso o browser recusa o script e a app não arranca (o CI verifica). Nos botões usar `data-acao="nomeDaFunção"` em vez de `onclick`; ver `executarAcao`.

### Recursos Utilizados
- **SheetJS (xlsx.js):** Processamento de ficheiros Excel (embutido, como o jsPDF: ver `bibliotecas/`)
- **jsPDF + AutoTable:** Geração de relatórios PDF
- **IndexedDB:** Armazenamento local de dados (base de dados própria, `kanban_v5_db`). Não substitui o backup em ficheiro
- **File API / Blob API:** Upload e download de ficheiros

---

## 📝 Histórico de Versões

Consulte o ficheiro [`versao.md`](./versao.md) para o histórico completo.

| Versão | Data | Destaque |
|---|---|---|
| **5.4.1** | 26 Dez 2026 | 🛡️ Proteção dos dados: duas abas, dados danificados, Excel com números e datas, referências inválidas, edição de registos antigos |
| **5.4.0** | 25 Dez 2026 | 🔒 Só corre o código da app (CSP); indicador de backup verde só com um ficheiro |
| **5.3.0** | 25 Dez 2026 | 🔒 Backups manipulados não correm código; bibliotecas atuais e offline; dados em IndexedDB; importar backup junta |
| **5.2.1** | 25 Dez 2026 | 📟 Painel e-ink no mesmo ficheiro da app publicada |
| **5.2.0** | 25 Dez 2026 | 📟 Gravação para o painel e-ink |
| **5.1.1** | 25 Dez 2026 | 🔒 Dados e cache separados da app publicada |
| **5.1.0** | 25 Dez 2026 | 🎨 Briefings em PDF com o novo aspeto e as perdas |
| **5.0.0** | 25 Dez 2026 | 🎨 Novo aspeto com contraste WCAG AA + dashboard Perdas |
| **4.12.1** | 25 Dez 2026 | 🐛 Briefing mensal em PDF com as datas certas na hora de verão |
| **4.12.0** | 24 Dez 2026 | ⚡ Histórico e dashboards mais rápidos + acessibilidade por teclado e leitor de ecrã |
| 4.11.2 | 21 Jul 2026 | 🔌 Service Worker, manifest e falha de quota |
| 4.11.1 | 19 Jul 2026 | 🔒 Correções da auditoria de segurança |
| 4.11.0 | 18 Jul 2026 | 📌 PWA com `index.html` estável |
| 4.10.0 | 11 Jul 2026 | 📱 App instalável (PWA) |
| 4.9.8 | 11 Jun 2026 | 🐛 Fix utilizador "undefined" após reestruturação T_Utilizadores v4.8 |
| 4.9 | 10 Mai 2026 | 🧹 Limpeza de código — −860 linhas, −10% tamanho |
| 4.8 | 09 Mai 2026 | 🔄 Origens dinâmicas + backup unificado |
| 4.7.8 | Mai 2026 | 🗑️ Remoção "Anomalias" + novos stat cards |
| 4.7.6 | Abr 2026 | 🖱️ Modal de detalhes em todos os gráficos |
| 4.7.0 | Fev 2026 | 🆕 Batch múltiplos serviços |
| 4.6.0 | Fev 2026 | 📄 Relatórios PDF executivos |

---

*"A simplicidade é o mais alto grau de sofisticação." — Leonardo da Vinci*

**Desenvolvido para: Equipa de Manutenção do Planeamento**
