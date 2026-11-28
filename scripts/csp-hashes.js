#!/usr/bin/env node
// Hashes dos <script> inline no Content-Security-Policy de index.html (v4.35.0).
//
// O CSP deixou de ter 'unsafe-inline' em script-src: o browser só corre um
// <script> inline se o SHA-256 do seu conteúdo estiver em script-src. Qualquer
// alteração a um <script> inline muda o hash, por isso:
//
//   node scripts/csp-hashes.js            verifica (o CI corre isto; falha se divergir)
//   node scripts/csp-hashes.js --atualizar  reescreve os hashes no <meta> do CSP
//
// Sem isto, esquecer de atualizar o hash deixava a app inteira parada (o
// browser recusava o script principal) — o e2e também o apanha, como violação
// de CSP, mas este erro diz logo o que fazer.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { extrairScriptsInline } = require('./lib/extract-scripts.js');

const INDEX_HTML = path.join(__dirname, '..', 'index.html');

function hashesEsperados(html) {
    return extrairScriptsInline(html).map(codigo =>
        `'sha256-${crypto.createHash('sha256').update(codigo, 'utf8').digest('base64')}'`);
}

// A linha "script-src ...;" dentro do <meta http-equiv="Content-Security-Policy">
const REGEX_SCRIPT_SRC = /(<meta http-equiv="Content-Security-Policy" content="[^"]*?script-src )([^;"]*)(;)/;

function main() {
    const atualizar = process.argv.includes('--atualizar');
    const html = fs.readFileSync(INDEX_HTML, 'utf8');
    const esperados = hashesEsperados(html);
    if (esperados.length === 0) {
        console.error('❌ Nenhum <script> inline encontrado em index.html — extração falhou?');
        process.exit(1);
    }

    const m = REGEX_SCRIPT_SRC.exec(html);
    if (!m) {
        console.error('❌ Não encontrei script-src no <meta> do Content-Security-Policy de index.html');
        process.exit(1);
    }
    const fontes = m[2].trim().split(/\s+/);
    if (fontes.includes("'unsafe-inline'")) {
        console.error("❌ script-src voltou a ter 'unsafe-inline' — use os hashes (ver este ficheiro).");
        process.exit(1);
    }
    const atuais = fontes.filter(f => f.startsWith("'sha256-"));
    const certo = atuais.length === esperados.length && esperados.every(h => atuais.includes(h));

    if (certo) {
        console.log(`✅ CSP: os ${esperados.length} <script> inline de index.html têm o hash certo em script-src`);
        return;
    }
    if (!atualizar) {
        console.error('❌ CSP: os hashes dos <script> inline em script-src não correspondem ao código.');
        console.error('   O browser ia recusar o script e a app não arrancava.');
        console.error('   Corra: node scripts/csp-hashes.js --atualizar');
        process.exit(1);
    }

    const outras = fontes.filter(f => !f.startsWith("'sha256-") && f !== "'self'");
    const novo = ["'self'", ...esperados, ...outras].join(' ');
    fs.writeFileSync(INDEX_HTML, html.replace(REGEX_SCRIPT_SRC, `$1${novo}$3`));
    console.log(`✅ CSP: hashes de ${esperados.length} <script> inline atualizados em index.html`);
}

main();
