// As bibliotecas embutidas em index.html (v4.37.0) e v5/index.html (v5.3.0)
// têm de ser, byte a byte, as de bibliotecas/ — se divergirem, correr
// `node scripts/bibliotecas.js`.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { BIBLIOTECAS, PAGINAS, lerEmbutida, lerOriginal } = require('../scripts/bibliotecas.js');

for (const pagina of PAGINAS) {
    const html = fs.readFileSync(path.join(__dirname, '..', pagina), 'utf8');
    for (const { id, ficheiro } of BIBLIOTECAS) {
        test(`${ficheiro} embutido em ${pagina} é igual ao original`, () => {
            assert.ok(lerEmbutida(html, id) === lerOriginal(ficheiro), `${ficheiro} divergiu — node scripts/bibliotecas.js`);
        });
    }
}
