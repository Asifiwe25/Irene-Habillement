// ══════════════════════════════════════════════
//  ROUTES ADMIN — /api/v1/admin
// ══════════════════════════════════════════════
'use strict';
const express = require('express');
const router  = express.Router();
const { query } = require('../config/db');
const { verifierToken, exigerRole } = require('../middleware/auth');

// Dashboard stats global
router.get('/dashboard', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const [cmd, clients, prods, pays] = await Promise.all([
      query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE statut='en_attente') AS en_attente, COUNT(*) FILTER (WHERE statut='livree') AS livrees, COALESCE(SUM(total) FILTER (WHERE statut NOT IN ('annulee','retournee')),0) AS ca, ROUND(AVG(total) FILTER (WHERE statut NOT IN ('annulee','retournee')),2) AS panier_moyen FROM commandes`),
      query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE score_confiance>=80) AS vip, COUNT(*) FILTER (WHERE statut='bloque') AS bloques, ROUND(AVG(score_confiance),0) AS score_moyen FROM utilisateurs WHERE role='client'`),
      query(`SELECT COUNT(*) FILTER (WHERE actif) AS total, COUNT(*) FILTER (WHERE actif AND stock=0) AS rupture, COUNT(*) FILTER (WHERE actif AND stock>0 AND stock<=5) AS faible FROM produits`),
      query(`SELECT COUNT(*) FILTER (WHERE statut='en_attente') AS en_attente, COALESCE(SUM(montant) FILTER (WHERE statut='valide'),0) AS valide FROM paiements`),
    ]);
    const revenuHebdo = [];
    for (let j=6; j>=0; j--) {
      const r = await query(`SELECT COALESCE(SUM(total),0) AS ca FROM commandes WHERE DATE(created_at)=CURRENT_DATE-$1 AND statut NOT IN ('annulee','retournee')`, [j]);
      revenuHebdo.push(+r.rows[0].ca);
    }
    res.json({ succes:true, donnees:{ commandes:cmd.rows[0], clients:clients.rows[0], produits:prods.rows[0], paiements:pays.rows[0], revenuHebdo } });
  } catch(err) { console.error(err); res.status(500).json({succes:false,message:'Erreur dashboard.'}); }
});

// Logs d'activité
router.get('/logs', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { rows } = await query(`SELECT l.*, u.prenom||' '||u.nom AS utilisateur_nom FROM logs_activite l LEFT JOIN utilisateurs u ON l.utilisateur_id=u.id ORDER BY l.created_at DESC LIMIT 100`);
    res.json({ succes:true, donnees:rows });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur récupération logs.'}); }
});

// Alertes système
router.get('/alertes', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { rows } = await query(`SELECT * FROM alertes_systeme WHERE lue=false ORDER BY created_at DESC`);
    res.json({ succes:true, donnees:rows });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur récupération alertes.'}); }
});

router.patch('/alertes/:id/lue', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    await query('UPDATE alertes_systeme SET lue=true WHERE id=$1', [req.params.id]);
    res.json({ succes:true, message:'Alerte marquée comme lue.' });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur.'}); }
});

// Gestion admins (super_admin seulement)
router.post('/admins', verifierToken, exigerRole('super_admin'), async (req, res) => {
  try {
    const { userId, role } = req.body;
    if (!['admin','manager','support'].includes(role)) return res.status(400).json({succes:false,message:'Rôle invalide.'});
    await query('UPDATE utilisateurs SET role=$1, updated_at=NOW() WHERE id=$2', [role, userId]);
    res.json({ succes:true, message:`Rôle ${role} accordé.` });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur attribution rôle.'}); }
});

module.exports = router;
