#!/usr/bin/env node

/**
 * Script pour créer un utilisateur dans personnel_db
 * (L'authentification reste via AD, mais cela crée l'entrée en base)
 */

require('dotenv').config();
const { personnelPool } = require('../config/database');

async function createUser() {
  const args = process.argv.slice(2);

  if (args.length < 5) {
    console.log('\n📝 Créer un utilisateur dans personnel_db\n');
    console.log('Usage: node create-admin.js <nom> <prenom> <email> <role_id> <dept_id>\n');
    console.log('Exemple: node create-admin.js Dupont Jean jean.dupont@dayc.local 1 1\n');
    console.log('Note: L\'authentification se fait toujours via AD.\n');
    process.exit(1);
  }

  const [nom, prenom, email, role_id, dept_id] = args;

  try {
    const [result] = await personnelPool.query(
      `INSERT INTO users (nom, prenom, email, role_id, dept_id, statut)
       VALUES (?, ?, ?, ?, ?, 'actif')`,
      [nom, prenom, email, parseInt(role_id), parseInt(dept_id)]
    );

    console.log(`\n✅ Utilisateur créé avec succès !`);
    console.log(`   ID: ${result.insertId}`);
    console.log(`   Nom: ${prenom} ${nom}`);
    console.log(`   Email: ${email}\n`);

    await personnelPool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de la création:', error.message);
    await personnelPool.end();
    process.exit(1);
  }
}

createUser();




