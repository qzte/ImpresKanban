# 📋 Histórico de Versões — Kanban KPI Analyzer

> Registo completo de todas as alterações, correções e melhorias da aplicação.

---

## v5.7.0 — 29 Dez 2026

Revisão de design.

### ✨ Novo
- **Histórico no telemóvel**: cada registo é um bloco, com Editar e Eliminar sempre à vista
- **Artigos Únicos** no painel Gestão, em vez de «Diversidade Artigos» (artigos ÷ registos), que descia só por haver mais registos

### 🔄 Alterado
- O período escolhido fica marcado no Operacional, na Gestão, na Qualidade e nos Relatórios. Nos Relatórios, «Mês atual» e «Ano Atual» pareciam sempre escolhidos
- **Qualidade**: carmim só para o KB Perdido e cinzento para «Sem erro»; os outros tipos mantêm a cor quando o período muda
- **Perdas**: em «Onde se perde mais», os serviços com menos de 10 kanbans no período ficam no fim
- «Atividade por Dia» diz quando mostra só os últimos 40 dias com registos
- Vírgula decimal em todos os painéis
- «Limpar Todos os Dados» sai de junto de «Recuperar Backup» e fica numa zona própria
- Ícones desenhados em vez de emojis nos botões do Histórico
- No telemóvel, botões e datas do Painel com 44 px e os quatro separadores à vista

### 🐛 Corrigido
- Desligar uma origem na Gestão ou na Qualidade já não põe o número dela a 0

## v5.6.1 — 26 Dez 2026

Correções da auditoria de segurança.

### 🛡️ Dados
- **Limpar todos os dados** já não esvazia o backup da pasta partilhada: a gravação que estivesse pendente é cancelada, também nas outras abas. A seguir, a app avisa que a pasta tem outra versão em vez de gravar por cima
- Um backup sem registos nunca substitui um com registos sem ficar uma cópia em `copias-backup/`
- Ao **juntar** um backup, um registo com data de modificação no futuro (mais de um dia) já não ganha à versão local

### 🔒 Segurança
- Tabelas de referência estragadas num backup já não impedem a app de abrir, nem se já estiverem gravadas
- Uma quantidade com centenas de algarismos já não chega aos totais
- Um serviço, artigo, origem ou erro chamado `__proto__` conta nos indicadores como os outros

## v5.6.0 — 26 Dez 2026

### ✨ Novo
- **Folha de registo**: substitui o formulário e os dois modos de batch. O que é igual em todas as linhas escreve-se uma vez; os erros aparecem na própria linha; ID Tag e Observação existem nos dois modos
- **Gravado hoje**: por baixo da folha, nas mesmas colunas
- **Perdas**: períodos Hoje, 7 dias, 4 semanas, 3 e 12 meses, com um gráfico para cada um; os serviços aparecem pela taxa de perda

### 🔄 Alterado
- Cabeçalho numa só faixa, com a data do último backup em ficheiro
- **Histórico** é uma secção própria; o **Painel** abre nas Perdas; «Gestão dos Dados» chama-se **Dados**
- O formulário antigo serve só para editar, a partir do Histórico, e volta lá no fim
- Uma linha com ID Tag, nota ou quantidade mas sem código passa a ser um erro, em vez de ficar de fora sem aviso
- Se a app ficar aberta de um dia para o outro, a data da folha passa para o dia novo

## v5.5.0 — 26 Dez 2026

O que a app publicada ganhou da 4.11.3 à 4.37 e ainda faltava aqui.

### ✨ Novo
- **Backup automático na pasta partilhada** (Gestão dos Dados › Backup & Recuperação; Chrome ou Edge de computador). Grava sozinho em `impreskanban-v5_backup.json`: nome próprio, para nunca mexer no backup da app publicada. Avisa se outra pessoa gravou entretanto, e com ele em dia não aparece o backup semanal
- **ID Tag obrigatório** quando o erro é «ID Tag ilegível ou em falta», no formulário e nos dois modos de batch
- **Observação** em cada linha do batch de artigos
- **Tipo de Erro** nos filtros do Histórico. O filtro por ID Tag mantém-se, e a pesquisa atualiza-se enquanto se escreve
- **Exportar Excel** no detalhe dos gráficos, e a descrição do erro no Excel dos registos
- Aviso «Nova versão disponível» quando a app instalada se atualiza

### 🛡️ Dados
- Batch **tudo ou nada**: uma linha inválida impede a gravação, diz qual é e deixa o formulário como estava. Avisa também de duplicados
- O serviço e o artigo têm de existir nas referências, e grava-se o código de 10 dígitos: `12345` e `0000012345` são o mesmo artigo
- Importar Excel reconhece as linhas pelo UUID: registos iguais confirmados com «adicionar mesmo assim» já não se perdem
- Sem folha T_Origem, as origens são sempre Armazém, Externo A e Externo B
- «Limpar referências» limpa também utilizadores e tipos de erro
- «Kanban perdido» conta como «KB perdido»
- Ficheiros Excel acima de 20 MB são recusados
- Pede ao browser para não apagar os dados quando lhe falta espaço

### 🔒 Segurança
- Os estilos injetados na página também são recusados (`style-src` com hash; `data-estilo` em vez de `style`)

### 🐛 Correções
- No telemóvel, os cartões de backup e de relatórios e a linha do batch ficavam cortados à direita
- Os avisos («Registo gravado», «Batch não gravado», …) só se viam em Gestão dos Dados. Agora aparecem em qualquer separador; clicar fecha
- Um aviso novo já não desaparece antes do tempo por causa do anterior

---

## v5.4.1 — 26 Dez 2026

As correções das v4.38.0 e v4.38.1 da app publicada.

### 🛡️ Proteção dos dados
- Gravar numa aba já não apaga o que outra gravou: as listas juntam-se, e a outra aba atualiza-se sozinha
- Se os dados guardados não se conseguem ler, fica uma cópia do original, que se descarrega em Gestão dos Dados › Backup & Recuperação. Importar um backup nessa situação já não a perde
- **Juntar** um backup fica com a edição mais recente de cada registo, em vez de sempre a local
- Um Excel de referências inválido, ou que não se consegue gravar, deixa as tabelas como estavam

### 🐛 Correções
- Importar Excel com números e datas do Excel: a pesquisa do Histórico falhava e as datas ficavam fora dos filtros. Aceita também `DD/MM/AAAA`. Os registos já importados assim são corrigidos ao abrir
- Importar um Excel pelo botão do backup não fazia nada
- Entre a meia-noite e a 1h, no verão, o formulário propunha o dia anterior
- Editar um registo cujo utilizador, origem ou tipo de erro já não está nas referências mantém os valores que tinha
- Guardar uma edição mostrava «Edição cancelada» em vez de «Registo atualizado com sucesso!»

---

## v5.4.0 — 25 Dez 2026

### 🔒 Segunda barreira de segurança
- O browser só corre o código da própria app (Content-Security-Policy com hashes): código que entre por um backup ou por um erro novo é recusado, e a página não consegue enviar dados para fora
- Os 96 botões e campos com código embutido (`onclick`, `onchange`) passam a `data-acao`, como na app publicada. Nada muda à vista
- Os estilos inline continuam permitidos: não correm código

### 💾 Indicador de backup
- **Só fica verde com um backup guardado em ficheiro nos últimos 7 dias**, como na app publicada. Antes ficava verde com uma cópia automática que estava no mesmo browser e que a app não conseguia restaurar
- A cópia automática sai, e com ela metade do espaço ocupado. Cada alteração continua a ser gravada no momento
- «Último backup» mostra a data do último ficheiro. O backup semanal conta

### 🐛 Correções
- Com a app aberta em duas janelas, mudar de separador ou fechar a mais antiga apagava os registos gravados na outra

---

## v5.3.0 — 25 Dez 2026

### 🔒 Segurança
- Um backup ou Excel manipulado já não consegue correr código nem meter HTML na página, em nenhum campo dos registos ou das referências. Antes conseguia pela quantidade, pela data, pelo UUID e por valores em lista
- A quantidade de kanbans é sempre um inteiro: um texto neste campo estragava as somas
- Bibliotecas de Excel e PDF atualizadas (SheetJS 0.20.3, jsPDF 4.2.1, autotable 5.0.9), por falhas de segurança conhecidas nas antigas. Vão dentro do `index.html` (2 MB): importar e exportar funciona sem internet, também com o ficheiro aberto localmente

### 💾 Dados
- Registos e referências passam do `localStorage` para o IndexedDB, sem o limite de 12 000 a 13 000 registos. A passagem é automática no primeiro arranque
- **Importar backup** junta os registos aos atuais, sem repetir. Substituir continua possível, com uma confirmação própria
- Se uma gravação falhar, a app avisa e desfaz a alteração: antes dizia «Registo adicionado com sucesso» na mesma
- Se os dados guardados não abrirem, a app não grava nada por cima deles

### 🐛 Correções
- As mensagens já não mostram `<strong>` como texto

---

## v5.2.1 — 25 Dez 2026

### 📟 Painel e-ink
- Grava em `impreskanban.painel.json`, o mesmo ficheiro da app publicada: na mesma pasta, o painel mostra os dados da última que gravou. A v5 só grava depois de se escolher a pasta na própria v5
- O ficheiro `impreskanban-v5.painel.json`, se a v5.2.0 o tiver criado, deixa de ser usado e pode ser apagado

---

## v5.2.0 — 25 Dez 2026

### 📟 Painel e-ink
- Em **Gestão dos Dados → Painel e-ink** escolhe-se uma pasta partilhada; a v5 grava lá o resumo dos registos sempre que mudam e, nos dias úteis, às 12h. Mesmo escritor e mesmos dados da app publicada (v4.36.2)
- Grava em `impreskanban-v5.painel.json`: não substitui o `impreskanban.painel.json` da app publicada, mesmo na mesma pasta
- **Universo de kanbans** mensal, também enviado para o painel. Não entra nos backups
- Uma faixa no topo avisa quando não consegue gravar

---

## v5.1.1 — 25 Dez 2026

### 🔒 Dados separados da app publicada
- Dados guardados com o prefixo `kanban_v5_`: a v5 não lê nem altera os registos da app publicada. Para usar dados existentes, importar um backup
- **Limpar todos os dados** só apaga os dados da v5
- O cache do Service Worker é próprio e deixa de apagar o da app publicada
- Ícones incluídos em `icons/`

### 🧹 Origens
- Origens por omissão com nomes genéricos (Externo A, Externo B), como na app publicada

---

## v5.1.0 — 25 Dez 2026

### 🎨 Briefings em PDF
- Mensal e anual com as cores e fontes da app, com acentos
- Nova secção **Perdas**: taxa, comparação com o mês ou ano anterior e último estado do RFID (mesmas definições do dashboard)
- Gráficos com o valor em cada barra; o gráfico por hora mostra só as horas entre o primeiro e o último registo
- As tabelas já não saem da margem nem tapam o rodapé
- Os números que já existiam são calculados da mesma forma

---

## v5.0.0 — 25 Dez 2026

### 🎨 Novo aspeto
- Cores com uma função cada: amarelo = kanban, azul = registo, carmim = perda
- Contraste WCAG AA no texto; emojis retirados dos títulos e separadores; acentos corrigidos
- Fontes incluídas no ficheiro (Atkinson Hyperlegible Next e Sofia Sans Extra Condensed), disponíveis offline

### 📊 Novo dashboard Perdas
- Taxa de perda = kanbans com "KB Perdido" ÷ todos os kanbans do período (30 dias, 90 dias ou 12 meses)
- Comparação com o período anterior, evolução mensal, último estado do RFID, serviços com mais perdas e perdas repetidas

### ℹ️ Compatibilidade
- Mesmos dados e backups. Nenhuma definição de KPI existente foi alterada
- `sw.js` deixa de guardar as Google Fonts, que já não são usadas; `manifest.json` com as novas cores

---

## v4.12.1 — 25 Dez 2026

### 🐛 Correções
- **Briefing mensal em PDF:** passa a contar do primeiro ao último dia do mês. Na hora de verão, o início (Abril a Outubro) e o fim (Março a Setembro) recuavam um dia, por isso os PDF antigos desses meses podem ter totais diferentes

---

## v4.12.0 — 24 Dez 2026

### ⚡ Desempenho
- **Histórico e modal de detalhe:** as linhas são desenhadas em blocos de 200, à medida do scroll (antes: todas de uma vez). A pesquisa do browser (Ctrl+F) só encontra linhas já desenhadas; os filtros do Histórico procuram em todos os registos
- **Dashboards:** só o dashboard visível é calculado; os outros são calculados ao abrir
- **Batch:** as linhas partilham as listas de artigos e serviços do formulário
- **Importação Excel:** duplicados detetados por chave, com os mesmos 7 campos
- **Arranque:** bibliotecas Excel/PDF deixam de bloquear a primeira imagem

### ♿ Acessibilidade (sem alteração visual)
- Separadores com setas, Home e End; gráficos percorridos com setas e abertos com Enter
- Modais com foco preso, Esc e devolução do foco
- Etiquetas em todos os campos; avisos anunciados pelos leitores de ecrã em qualquer separador

### 🐛 Correções
- Voltar a **Registos** mostrava o ecrã sem conteúdo (correção de Julho que se tinha perdido)
- Eliminar um registo não o retirava do Histórico
- Falta de espaço no backup automático impedia a gravação dos registos

### ℹ️ Compatibilidade
- Mesmos dados e backups. Nenhuma definição de KPI foi alterada

---

## v4.11.2 — 21 Jul 2026
- `sw.js` e `manifest.json` passam a apontar para `index.html`; pré-cache das bibliotecas em modo `cors`; falha de quota tratada no backup automático

---

## v4.11.1 — 19 Jul 2026
- SRI nos scripts CDN; mensagens de alerta e nomes de origem escapados

---

## v4.11.0 — 18 Jul 2026
- `index.html` estável como ponto de entrada da PWA

---

## v4.10.0 — 11 Jul 2026
- App instalável: `manifest.json`, `sw.js` e ícones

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
