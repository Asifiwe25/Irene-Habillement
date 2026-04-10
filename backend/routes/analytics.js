// ══════════════════════════════════════════════
//  ROUTE ANALYTIQUES — /api/v1/analytics
// ══════════════════════════════════════════════
'use strict';
const express = require('express');
const router  = express.Router();
const { query } = require('../config/db');
const { verifierToken, exigerRole } = require('../middleware/auth');

// Revenus par période
router.get('/revenus', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { periode='7j' } = req.query;
    const jours = { '7j':7, '30j':30, '90j':90, '365j':365 }[periode] || 7;
    const { rows } = await query(`
      SELECT DATE(created_at) AS jour, COALESCE(SUM(total),0) AS ca, COUNT(*) AS nb_commandes
      FROM commandes WHERE created_at >= NOW()-($1::INT||' days')::INTERVAL AND statut NOT IN ('annulee','retournee')
      GROUP BY DATE(created_at) ORDER BY jour`, [jours]);
    res.json({ succes:true, donnees:rows });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur analytiques revenus.'}); }
});

// Top produits
router.get('/top-produits', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { rows } = await query(`SELECT id,nom,categorie,total_ventes,note_moyenne,COALESCE(prix_promo,prix) AS prix FROM produits WHERE actif=true ORDER BY total_ventes DESC LIMIT 10`);
    res.json({ succes:true, donnees:rows });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur top produits.'}); }
});

// Ventes par catégorie
router.get('/categories', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { rows } = await query(`SELECT categorie, COUNT(*) AS nb_produits, SUM(total_ventes) AS total_ventes, ROUND(AVG(COALESCE(prix_promo,prix)),2) AS prix_moyen FROM produits WHERE actif=true GROUP BY categorie ORDER BY total_ventes DESC`);
    res.json({ succes:true, donnees:rows });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur analytiques catégories.'}); }
});

// KPIs globaux
router.get('/kpis', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const [c,u,p] = await Promise.all([
      query(`SELECT COUNT(*) AS cmd_total, COALESCE(SUM(total),0) AS ca_total, ROUND(AVG(total),2) AS panier_moyen, COUNT(*) FILTER (WHERE created_at>=NOW()-INTERVAL '30 days') AS cmd_mois FROM commandes WHERE statut NOT IN ('annulee','retournee')`),
      query(`SELECT COUNT(*) AS clients_total, COUNT(*) FILTER (WHERE score_confiance>=80) AS vip, ROUND(AVG(score_confiance),0) AS score_moyen FROM utilisateurs WHERE role='client'`),
      query(`SELECT COUNT(*) FILTER (WHERE actif) AS produits_actifs, COALESCE(SUM(total_ventes),0) AS total_ventes FROM produits`),
    ]);
    res.json({ succes:true, donnees:{ ...c.rows[0], ...u.rows[0], ...p.rows[0] } });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur KPIs.'}); }
});

module.exports = router;
