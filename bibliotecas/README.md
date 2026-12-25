# Bibliotecas embutidas em `index.html` e `v5/index.html`

Ficheiros originais, sem alterações. `scripts/bibliotecas.js` copia-os para o fim dos dois ficheiros; `test/bibliotecas.test.js` confirma que são iguais.

| Ficheiro | Versão | Licença | Origem | SHA-384 |
|---|---|---|---|---|
| `xlsx.full.min.js` | 0.20.3 | Apache-2.0 | `cdn.sheetjs.com/xlsx-0.20.3/package/dist/` | `EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT` |
| `jspdf.umd.min.js` | 4.2.1 | MIT | npm `jspdf@4.2.1` | `qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3` |
| `jspdf.plugin.autotable.min.js` | 5.0.9 | MIT | npm `jspdf-autotable@5.0.9` | `A77YsHWitrPuAj8E0AuB033EXzymUxIajnWKPzrrzqFoYYSCEpFennDUjMG2R1L3` |

O SheetJS deixou de publicar no npm e no cdnjs depois da 0.18.5.

Para mudar de versão: trocar o ficheiro, confirmar o hash, atualizar esta tabela e correr:

```bash
openssl dgst -sha384 -binary bibliotecas/<ficheiro> | openssl base64 -A
node scripts/bibliotecas.js && node scripts/csp-hashes.js --atualizar
```
