#!/usr/bin/env node
/* =========================================================
   DOPPIO PLAYSHOP — chiffrement d'une présentation pour le site
   ---------------------------------------------------------
   Usage (depuis le dossier SITE DOPPIO, dans PowerShell) :

     node _playshop/chiffrer.js "<dossier de la présentation>" "<code client>"

   Exemple :
     node _playshop/chiffrer.js "..\Doppio Playshop\presentations\bondues" "tilleul-brique-42-galandage"

   Le script :
   - lit presentation.js et toutes les images qu'il utilise ;
   - chiffre le tout avec le code (AES-256-GCM, clé dérivée par PBKDF2) ;
   - écrit le résultat dans playshop/p/<identifiant>/ (identifiant tiré du code) ;
   - n'écrit JAMAIS le code dans le site : notez-le de votre côté.

   Sans le code, les fichiers publiés sont illisibles, même sur GitHub.
   Changer de code = relancer le script avec le nouveau code, puis supprimer
   l'ancien dossier playshop/p/<ancien identifiant>/.
   Aucune dépendance : Node.js 18 ou plus suffit.
   ========================================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

/* Doit rester identique à playshop/index.html et à la page de maintenance */
const SALT = 'doppio-playshop-v1';
const ITER = 300000;

function norm(code) {
  return String(code).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}
function derive(code) {
  const bits = crypto.pbkdf2Sync(norm(code), SALT, ITER, 48, 'sha256');
  return { key: bits.subarray(0, 32), id: bits.subarray(32, 48).toString('hex') };
}
function encrypt(key, buf) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const out = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([iv, out, c.getAuthTag()]);   /* même format que WebCrypto : iv | données | tag */
}

const [src, code] = process.argv.slice(2);
if (!src || !code) {
  console.log('Usage : node _playshop/chiffrer.js "<dossier de la présentation>" "<code client>"');
  process.exit(1);
}
if (norm(code).length < 12) {
  console.error('Code trop court : utilisez au moins 3 ou 4 mots (ex. tilleul-brique-42-galandage).');
  process.exit(1);
}
const dir = path.resolve(src);
const pjs = path.join(dir, 'presentation.js');
if (!fs.existsSync(pjs)) { console.error('presentation.js introuvable dans ' + dir); process.exit(1); }

/* 1. lire la présentation */
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(pjs, 'utf8'), sandbox, { filename: pjs });
const data = sandbox.window.PLAYSHOP;
if (!data) { console.error('presentation.js ne définit pas window.PLAYSHOP'); process.exit(1); }

/* 2. repérer les images utilisées et leur donner un nom neutre */
const files = {};
let n = 0;
(function walk(o) {
  if (Array.isArray(o)) o.forEach(walk);
  else if (o && typeof o === 'object') Object.values(o).forEach(walk);
  else if (typeof o === 'string' && /^images\/.+\.(jpe?g|png|webp|gif|svg)$/i.test(o) && !files[o]) files[o] = (++n) + '.bin';
})(data);

/* 3. chiffrer */
const { key, id } = derive(code);
const site = path.resolve(__dirname, '..');
const out = path.join(site, 'playshop', 'p', id);
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) fs.unlinkSync(path.join(out, f));   /* repart d'un dossier propre */

let total = 0;
for (const [rel, bin] of Object.entries(files)) {
  const p = path.join(dir, rel);
  if (!fs.existsSync(p)) { console.error('Image manquante : ' + rel); process.exit(1); }
  const enc = encrypt(key, fs.readFileSync(p));
  fs.writeFileSync(path.join(out, bin), enc); total += enc.length;
}
const types = {};
for (const rel of Object.keys(files)) types[files[rel]] = /\.png$/i.test(rel) ? 'image/png' : /\.svg$/i.test(rel) ? 'image/svg+xml' : /\.webp$/i.test(rel) ? 'image/webp' : 'image/jpeg';
const manifest = { v: 1, presentation: data, files, types };
const enc = encrypt(key, Buffer.from(JSON.stringify(manifest), 'utf8'));
fs.writeFileSync(path.join(out, 'data.bin'), enc); total += enc.length;

console.log('');
console.log('  Présentation chiffrée : ' + (data.projet || path.basename(dir)));
console.log('  ' + Object.keys(files).length + ' images, ' + (total / 1048576).toFixed(1) + ' Mo');
console.log('  Dossier du site : playshop/p/' + id + '/');
console.log('  Code client     : ' + code + '   (à noter de votre côté, il n\'est écrit nulle part)');
console.log('  Lien direct     : https://doppioarchitecture.com/playshop/#code=' + encodeURIComponent(code));
console.log('');
