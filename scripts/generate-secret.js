#!/usr/bin/env node

/**
 * Script pour générer un SECRET_SESSION sécurisé
 */

const crypto = require('crypto');

function generateSecret(length = 64) {
  return crypto.randomBytes(length).toString('base64');
}

console.log('\n🔐 Générateur de clé secrète pour SESSION_SECRET\n');
console.log('Clé générée (copiez-la dans votre fichier .env) :');
console.log('\nSESSION_SECRET=' + generateSecret());
console.log('\n✅ Cette clé est sécurisée et aléatoire.\n');




