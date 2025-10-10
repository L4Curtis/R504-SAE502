const mysql = require('mysql2/promise');
require('dotenv').config();

// Pool de connexions pour personnel_db
const personnelPool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'personnel_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
});

// Pool de connexions pour medical_db
const medicalPool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'medical_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
});

// Fonction pour tester les connexions
async function testConnections() {
  try {
    await personnelPool.query('SELECT 1');
    console.log('✓ Connexion à personnel_db établie');
    
    await medicalPool.query('SELECT 1');
    console.log('✓ Connexion à medical_db établie');
    
    return true;
  } catch (error) {
    console.error('✗ Erreur de connexion à la base de données:', error.message);
    return false;
  }
}

module.exports = {
  personnelPool,
  medicalPool,
  testConnections
};




