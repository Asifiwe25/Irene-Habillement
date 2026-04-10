// ══════════════════════════════════════════════
//  CONFIG BASE DE DONNÉES — PostgreSQL Pool
// ══════════════════════════════════════════════
'use strict';

const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'irene_habillement',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max:              20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

// Test connexion au démarrage
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Erreur connexion PostgreSQL:', err.message);
    console.error('   Vérifiez vos variables DB_* dans le fichier .env');
  } else {
    console.log('✅ PostgreSQL connecté —', process.env.DB_NAME);
    release();
  }
});

pool.on('error', (err) => {
  console.error('Erreur inattendue pool PostgreSQL:', err.message);
});

// Helper : exécuter une requête simple
async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.NODE_ENV === 'development' && duration > 1000) {
    console.warn(`Requête lente (${duration}ms):`, text.substring(0, 60));
  }
  return res;
}

// Helper : transaction
async function transaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, transaction };
