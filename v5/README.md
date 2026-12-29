# 📦 Análise KPI para Manutenção do Planeamento

> Ferramenta web **100% offline** para controlo e análise de Kanban e gestão de KPI para equipas de manutenção de supermercados.

**Versão atual:** 5.7.0 — `v5/index.html`

> ⚠️ **Em validação.** Tem tudo o que a app publicada (raiz do repositório) tem até à 4.38.2. Os dados são guardados à parte dos dela: para os trazer, faça lá um backup e use aqui **Recuperar Backup**.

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
| **Registar** | Folha de registo: várias linhas de uma vez, e o que se gravou hoje |
| **Painel** | Análise gráfica e estatística — Perdas, Operacional, Gestão, Qualidade |
| **Histórico** | Pesquisar, editar e apagar registos |
| **Relatórios** | Geração de briefings executivos em PDF (mensal e anual) |
| **Dados** | Carregar ficheiro de referência, importar/exportar, backups |

---

## 🚀 Como Usar

### Passo 1: Carregar Ficheiro de Referência

Antes de registar, aceda a **Dados** e carregue o ficheiro Excel com as tabelas de referência. Sem este passo, o autocompletar de artigos e serviços não funciona.

### Passo 2: Registar na folha

No separador **Registar**, escolha o que muda em cada linha:

| Modo | Quando usar |
|---|---|
| **Vários artigos** | Um serviço → um ou mais artigos |
| **Vários serviços** | Um artigo → um ou mais serviços |

**Em cima**, uma vez para todas as linhas: Serviço (ou Artigo), Tipo de erro, Origem, Utilizador e Data (hoje, editável). Ficam preenchidos depois de gravar.

**Em cada linha**:

| Campo | Obrigatoriedade | Descrição |
|---|---|---|
| Artigo (ou Serviço) | Obrigatório | Código, com autocompletar; a descrição e o armazém aparecem sozinhos |
| ID Tag | Opcional | Identificador de etiqueta física |
| Kanbans | Obrigatório | Mínimo 1 |
| Observação | Opcional | Texto livre |

Há sempre uma linha vazia no fim. Ou grava tudo, ou nada: se uma linha estiver errada, a app diz qual e não grava nenhuma. Por baixo fica a lista do que se gravou hoje.

> Quando o Tipo de Erro é **KB Perdido**, o campo **Último Estado do RFID** torna-se obrigatório. Com **ID Tag ilegível ou em falta**, é o campo **ID Tag**.

### Passo 3: Corrigir um registo

Em **Histórico**, clique em **Editar**, altere e escolha **Guardar alterações**.

### Passo 4: Análise no Dashboard

Aceda a **Painel** para análise gráfica. O Operacional filtra por data; Gestão e Qualidade filtram por data e origem. Clicar nas barras dos gráficos abre um modal com os registos detalhados do período.

**Perdas** (hoje, 7 dias, 4 semanas, 3 meses ou 12 meses):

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

### Backup automático na pasta partilhada

Em **Dados → Backup & Recuperação** escolha uma pasta (Chrome ou Edge de computador). Cada alteração é gravada, uns segundos depois, em `impreskanban-v5_backup.json`. A app publicada usa outro nome (`impreskanban_backup.json`), por isso as duas podem usar a mesma pasta. Se outra pessoa gravou entretanto, a app avisa e não grava por cima.

### Painel e-ink

Em **Dados → Painel e-ink** escolha uma pasta partilhada (Chrome ou Edge de computador). A v5 grava lá `impreskanban.painel.json` com o resumo dos registos. É o mesmo ficheiro da app publicada: na mesma pasta, o painel mostra os dados da última que gravou.

---

## 🛠️ Requisitos Técnicos

| Browser | Versão Mínima |
|---|---|
| Google Chrome | 90+ |
| Microsoft Edge | 90+ |
| Mozilla Firefox | 88+ |
| Safari | 14+ |

### Ao mudar o código

Depois de alterar um `<script>` ou `<style>` de `v5/index.html`, correr `node scripts/csp-hashes.js --atualizar` na raiz do repositório; sem isso o browser recusa-o e a app não arranca (o CI verifica). Nos botões usar `data-acao="nomeDaFunção"` em vez de `onclick`; ver `executarAcao`. Nos estilos usar `data-estilo="…"` em vez de `style="…"`.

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
| **5.7.0** | 29 Dez 2026 | 🎨 Revisão de design: período escolhido marcado, cores dos erros pelo significado, Histórico em blocos no telemóvel |
| **5.6.1** | 26 Dez 2026 | 🛡️ Limpar os dados não estraga o backup da pasta; importações com valores estragados |
| **5.6.0** | 26 Dez 2026 | Folha de registo em vez de formulário e batch; Histórico como secção; painel aberto nas perdas |
| **5.5.0** | 26 Dez 2026 | ✨ Tudo o que a app publicada tem: backup na pasta partilhada, batch «tudo ou nada», ID Tag obrigatório, filtro por tipo de erro, Excel do detalhe |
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
