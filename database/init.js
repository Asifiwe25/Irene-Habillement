// ══════════════════════════════════════════════
//  SCRIPT — Initialisation de la base de données
//  Usage : node database/init.js
// ══════════════════════════════════════════════
'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../backend/.env') });
const { Pool } = require('pg');
const fs       = require('fs');
const path     = require('path');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'irene_habillement',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

async function initialiser() {
  const client = await pool.connect();
  try {
    console.log('\n🚀 Initialisation de la base de données Irene Habillement...\n');

    // Lire et exécuter schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      console.log('📋 Exécution du schéma...');
      const schema = fs.readFileSync(schemaPath, 'utf8');
      await client.query(schema);
      console.log('   ✅ Schéma créé (tables, index, triggers)\n');
    } else {
      console.error('❌ Fichier schema.sql introuvable.');
      process.exit(1);
    }

    // Lire et exécuter seed.sql
    const seedPath = path.join(__dirname, 'seed.sql');
    if (fs.existsSync(seedPath)) {
      console.log('🌱 Insertion des données initiales...');
      const seed = fs.readFileSync(seedPath, 'utf8');
      await client.query(seed);
      console.log('   ✅ Données initiales insérées\n');
    }

    // Vérifications
    const tables = await client.query(`
      SELECT tablename FROM pg_tables
      WHERE schemaname='public' ORDER BY tablename`);
    console.log('📊 Tables créées :');
    tables.rows.forEach(t => console.log('   ·', t.tablename));

    const produits = await client.query('SELECT COUNT(*) FROM produits');
    const users    = await client.query('SELECT COUNT(*) FROM utilisateurs');
    const cats     = await client.query('SELECT COUNT(*) FROM categories');
    console.log(`\n📈 Données :`);
    console.log(`   · Produits    : ${produits.rows[0].count}`);
    console.log(`   · Utilisateurs: ${users.rows[0].count}`);
    console.log(`   · Catégories  : ${cats.rows[0].count}`);

    console.log('\n✅ Base de données initialisée avec succès !');
    console.log('\nConnexion backend :');
    console.log(`   DB_HOST=${process.env.DB_HOST || 'localhost'}`);
    console.log(`   DB_NAME=${process.env.DB_NAME || 'irene_habillement'}`);
    console.log('\nDémarrer le serveur : npm run dev\n');

  } catch (err) {
    console.error('\n❌ Erreur initialisation :', err.message);
    if (err.code === '42P07') console.error('   → Les tables existent déjà. Utilisez DROP DATABASE puis recreez-la.');
    if (err.code === '3D000') console.error('   → Base de données introuvable. Créez-la : createdb irene_habillement');
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

initialiser();
