// As bibliotecas embutidas em index.html (v4.37.0) têm de ser, byte a byte, as
// de bibliotecas/ — se divergirem, correr `node scripts/bibliotecas.js`.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { BIBLIOTECAS, lerEmbutida, lerOriginal } = require('../scripts/bibliotecas.js');
const { lerIndexHtml } = require('../scripts/lib/extract-scripts.js');

for (const { id, ficheiro } of BIBLIOTECAS) {
    test(`${ficheiro} embutido em index.html é igual ao original`, () => {
        assert.ok(lerEmbutida(lerIndexHtml(), id) === lerOriginal(ficheiro), `${ficheiro} divergiu — node scripts/bibliotecas.js`);
    });
}
