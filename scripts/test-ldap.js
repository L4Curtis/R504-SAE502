#!/usr/bin/env node

/**
 * Script pour tester la connexion LDAP
 */

require('dotenv').config();
const ldapService = require('../config/ldap');

async function testLDAP() {
  console.log('\n🔍 Test de connexion LDAP/Active Directory\n');
  console.log('Paramètres :');
  console.log('  URL:', process.env.LDAP_URL);
  console.log('  Base DN:', process.env.LDAP_BASE_DN);
  console.log('  Bind DN:', process.env.LDAP_BIND_DN);
  console.log('\n---\n');

  try {
    await ldapService.testConnection();
    console.log('✅ Connexion LDAP réussie !\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur de connexion LDAP:');
    console.error('  ', error.message);
    console.error('\nVérifiez :');
    console.error('  - Le serveur AD est accessible');
    console.error('  - Les credentials LDAP sont corrects');
    console.error('  - Le firewall autorise le port 389');
    console.error('');
    process.exit(1);
  }
}

testLDAP();




