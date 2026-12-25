#!/usr/bin/env node
// Hashes dos <script> e <style> inline no Content-Security-Policy de index.html
// e dos <script> de v5/index.html (lá os estilos inline são permitidos, v5.4.0).
//
// O CSP não tem 'unsafe-inline' em script-src (v4.35.0) nem em style-src
// (v4.36.0): o browser só usa um <script> ou <style> inline se o SHA-256 do
// seu conteúdo estiver na diretiva. Qualquer alteração a um deles muda o
// hash — incluindo o número da versão no cabeçalho do <style> —, por isso:
//
//   node scripts/csp-hashes.js              verifica (o CI corre isto; falha se divergir)
//   node scripts/csp-hashes.js --atualizar  reescreve os hashes no <meta> do CSP
//
// Sem isto, esquecer de atualizar um hash deixava a app parada (script
// recusado) ou sem estilos (<style> recusado). O e2e também o apanha, como
// violação de CSP, mas este erro diz logo o que fazer.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { extrairScriptsInline } = require('./lib/extract-scripts.js');

const RAIZ = path.join(__dirname, '..');

// Mesmas defesas que extrairScriptsInline: só tags no início de linha, sem atributos
function extrairStylesInline(html) {
    return [...html.matchAll(/^[ \t]*<style>([\s\S]*?)<\/style>/gm)].map(m => m[1]);
}

const sha256 = codigo => `'sha256-${crypto.createHash('sha256').update(codigo, 'utf8').digest('base64')}'`;

const DIRETIVAS = [
    { nome: 'script-src', blocos: html => extrairScriptsInline(html), tag: '<script>' },
    { nome: 'style-src', blocos: extrairStylesInline, tag: '<style>' },
];

const PAGINAS = [
    { pagina: 'index.html', diretivas: DIRETIVAS },
    { pagina: 'v5/index.html', diretivas: DIRETIVAS.filter(d => d.nome === 'script-src') },
];

function regexDiretiva(nome) {
    // A linha "<nome> ...;" dentro do <meta http-equiv="Content-Security-Policy">
    return new RegExp(`(<meta http-equiv="Content-Security-Policy" content="[^"]*?${nome} )([^;"]*)(;)`);
}

function verificar(pagina, diretivas, atualizar) {
    const ficheiro = path.join(RAIZ, pagina);
    let html = fs.readFileSync(ficheiro, 'utf8');
    let falhou = false;
    let mudou = false;

    for (const { nome, blocos, tag } of diretivas) {
        const esperados = blocos(html).map(sha256);
        if (esperados.length === 0) {
            console.error(`❌ Nenhum ${tag} inline encontrado em ${pagina} — extração falhou?`);
            process.exit(1);
        }
        const regex = regexDiretiva(nome);
        const m = regex.exec(html);
        if (!m) {
            console.error(`❌ Não encontrei ${nome} no <meta> do Content-Security-Policy de ${pagina}`);
            process.exit(1);
        }
        const fontes = m[2].trim().split(/\s+/);
        if (fontes.includes("'unsafe-inline'")) {
            console.error(`❌ ${nome} voltou a ter 'unsafe-inline' — use os hashes (ver este ficheiro).`);
            process.exit(1);
        }
        const atuais = fontes.filter(f => f.startsWith("'sha256-"));
        const certo = atuais.length === esperados.length && esperados.every(h => atuais.includes(h));

        if (certo) {
            console.log(`✅ CSP: os ${esperados.length} ${tag} inline de ${pagina} têm o hash certo em ${nome}`);
        } else if (atualizar) {
            const outras = fontes.filter(f => !f.startsWith("'sha256-") && f !== "'self'" && f !== "'none'");
            html = html.replace(regex, `$1${[...(fontes.includes("'self'") ? ["'self'"] : []), ...esperados, ...outras].join(' ')}$3`);
            mudou = true;
            console.log(`✅ CSP: hashes de ${esperados.length} ${tag} inline de ${pagina} atualizados em ${nome}`);
        } else {
            falhou = true;
            console.error(`❌ CSP: os hashes dos ${tag} inline de ${pagina} em ${nome} não correspondem ao código.`);
        }
    }

    if (mudou) fs.writeFileSync(ficheiro, html);
    return !falhou;
}

function main() {
    const atualizar = process.argv.includes('--atualizar');
    const certos = PAGINAS.map(({ pagina, diretivas }) => verificar(pagina, diretivas, atualizar));
    if (certos.includes(false)) {
        console.error('   O browser ia recusar esse bloco (app parada ou sem estilos).');
        console.error('   Corra: node scripts/csp-hashes.js --atualizar');
        process.exit(1);
    }
}

main();
