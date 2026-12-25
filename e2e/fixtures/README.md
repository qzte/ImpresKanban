# Fixtures dos testes de interface

## `referencias-exemplo.xlsx`

Workbook mínimo e válido para testar **Importar Referências**: as 4 sheets
obrigatórias (`T_Artigo`, `T_Serviços`, `T_Utilizadores`, `T_Erros`) com as
colunas exigidas por `carregarReferencia()`, 1–2 linhas cada. Gerado com
SheetJS (o `xlsx` de `bibliotecas/`) e commitado em vez de gerado a cada
run — é um ficheiro `.xlsx` binário, não um JSON fácil de escrever à mão.

Para regenerar (por exemplo, para acrescentar uma sheet `T_Origem` a um
teste novo):

```bash
cd /tmp && npm pack xlsx@0.18.5 && tar xzf xlsx-0.18.5.tgz
node -e "
const XLSX = require('./package');
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
  { CODIGO: 12345, DESCRICAO_CODIGO: 'Luvas Nitrilo M', ARMAZEM: 1, ESTADO_CODIGO: 'Ativo' },
  { CODIGO: 67890, DESCRICAO_CODIGO: 'Seringa 5ml', ARMAZEM: 2, ESTADO_CODIGO: 'Ativo' },
]), 'T_Artigo');
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
  { ID_SERVICO: 101, DESCRICAO_SERVICO: 'Urgência', LOCAL_SERVICO: 'Piso 0', SERVICO_ATIVO: true },
  { ID_SERVICO: 202, DESCRICAO_SERVICO: 'Pediatria', LOCAL_SERVICO: 'Piso 2', SERVICO_ATIVO: true },
]), 'T_Serviços');
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
  { UUID_UTILIZADOR: 'user-1', DESCRICAO_UTILIZADOR: 'Ana Silva', UTILIZADOR_ATIVO: true },
]), 'T_Utilizadores');
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
  { CODIGO_ERRO: 1, DESCRICAO_ERRO: 'Sem erro', ERRO_ATIVO: true },
  { CODIGO_ERRO: 5, DESCRICAO_ERRO: 'Kanban danificado', ERRO_ATIVO: true },
]), 'T_Erros');
XLSX.writeFile(wb, 'referencias-exemplo.xlsx');
"
# copiar para e2e/fixtures/referencias-exemplo.xlsx
```
