#!/usr/bin/env node

/**
 * Script pour tester les connexions aux bases de données
 */

require('dotenv').config();
const { testConnections, personnelPool, medicalPool } = require('../config/database');

async function testDatabase() {
  console.log('\n🔍 Test de connexion aux bases de données\n');
  console.log('Paramètres :');
  console.log('  Host:', process.env.DB_HOST);
  console.log('  User:', process.env.DB_USER);
  console.log('\n---\n');

  try {
    const connected = await testConnections();
    
    if (!connected) {
      console.error('❌ Échec de connexion aux bases de données\n');
      process.exit(1);
    }

    // Tester des requêtes
    console.log('🔍 Test des requêtes...\n');

    const [personnelTables] = await personnelPool.query('SHOW TABLES');
    console.log(`✅ personnel_db : ${personnelTables.length} tables trouvées`);

    const [medicalTables] = await medicalPool.query('SHOW TABLES');
    console.log(`✅ medical_db : ${medicalTables.length} tables trouvées`);

    console.log('\n✅ Tous les tests de base de données ont réussi !\n');
    
    await personnelPool.end();
    await medicalPool.end();
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors des tests:');
    console.error('  ', error.message);
    console.error('\nVérifiez :');
    console.error('  - Le serveur MySQL est accessible');
    console.error('  - Les credentials sont corrects');
    console.error('  - Les bases de données existent');
    console.error('  - Les permissions sont accordées');
    console.error('');
    process.exit(1);
  }
}

testDatabase();




