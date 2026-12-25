#!/usr/bin/env node
// Embute em index.html e v5/index.html as bibliotecas de bibliotecas/ (xlsx.js, jsPDF e
// autotable), para a app importar/exportar Excel e PDF sem internet, também
// aberta por file:// (v4.37.0). Ficam em <script type="text/plain">: o browser
// não as executa no arranque; carregarBiblioteca() fá-lo quando são precisas.
//
// Ao mudar a versão de uma biblioteca: trocar o ficheiro em bibliotecas/ e
//   node scripts/bibliotecas.js && node scripts/csp-hashes.js --atualizar
// test/bibliotecas.test.js falha se algum dos dois divergir de bibliotecas/.

const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const BIBLIOTECAS = [
    { id: 'biblioteca-xlsx', ficheiro: 'xlsx.full.min.js' },
    { id: 'biblioteca-jspdf', ficheiro: 'jspdf.umd.min.js' },
    { id: 'biblioteca-autotable', ficheiro: 'jspdf.plugin.autotable.min.js' },
];
const PAGINAS = ['index.html', 'v5/index.html'];
const INICIO = '<!-- BIBLIOTECAS: geradas por scripts/bibliotecas.js, não editar -->\n';
const FIM = '<!-- /BIBLIOTECAS -->\n';

const lerOriginal = ficheiro => fs.readFileSync(path.join(RAIZ, 'bibliotecas', ficheiro), 'utf8');

function lerEmbutida(html, id) {
    const abertura = `<script type="text/plain" id="${id}">`;
    const inicio = html.indexOf(abertura);
    if (inicio === -1) return null;
    return html.slice(inicio + abertura.length, html.indexOf('</script>', inicio));
}

function embutir(html) {
    const blocos = BIBLIOTECAS.map(({ id, ficheiro }) => {
        const codigo = lerOriginal(ficheiro);
        // Uma tag <script>/</script> no código partia o HTML; \r e \0 são
        // alterados pelo parser e o hash do CSP deixava de bater certo
        if (/<\/?script|\r|\0/i.test(codigo)) throw new Error(`${ficheiro}: conteúdo que não se pode embutir`);
        return `<script type="text/plain" id="${id}">${codigo}</script>\n`;
    }).join('');
    const a = html.indexOf(INICIO);
    const corte = a === -1 ? html.lastIndexOf('</body>') : a;
    const resto = a === -1 ? corte : html.indexOf(FIM, a) + FIM.length;
    return html.slice(0, corte) + INICIO + blocos + FIM + html.slice(resto);
}

if (require.main === module) {
    for (const pagina of PAGINAS) {
        const ficheiro = path.join(RAIZ, pagina);
        fs.writeFileSync(ficheiro, embutir(fs.readFileSync(ficheiro, 'utf8')));
        console.log(`✅ ${BIBLIOTECAS.length} bibliotecas embutidas em ${pagina}`);
    }
}

module.exports = { BIBLIOTECAS, PAGINAS, lerEmbutida, lerOriginal };
