#!/usr/bin/env node

/**
 * Script pour ajouter une nouvelle salle
 */

require('dotenv').config();
const { personnelPool } = require('../config/database');

async function addRoom() {
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.log('\n📝 Ajouter une nouvelle salle\n');
    console.log('Usage: node add-room.js <code_salle> [mode]\n');
    console.log('Exemple: node add-room.js OP4');
    console.log('Exemple: node add-room.js CONSULTATION_3 IDLE\n');
    console.log('Modes disponibles: IDLE, OPERATION, CLEANING\n');
    process.exit(1);
  }

  const code = args[0];
  const mode = args[1] || 'IDLE';

  if (!['IDLE', 'OPERATION', 'CLEANING'].includes(mode)) {
    console.error('❌ Mode invalide. Utilisez: IDLE, OPERATION ou CLEANING');
    process.exit(1);
  }

  try {
    const [result] = await personnelPool.query(
      `INSERT INTO room_state (code, mode, set_at)
       VALUES (?, ?, NOW())`,
      [code, mode]
    );

    console.log(`\n✅ Salle créée avec succès !`);
    console.log(`   ID: ${result.insertId}`);
    console.log(`   Code: ${code}`);
    console.log(`   Mode: ${mode}\n`);

    await personnelPool.end();
    process.exit(0);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      console.error(`❌ Une salle avec le code "${code}" existe déjà`);
    } else {
      console.error('❌ Erreur lors de la création:', error.message);
    }
    await personnelPool.end();
    process.exit(1);
  }
}

addRoom();




