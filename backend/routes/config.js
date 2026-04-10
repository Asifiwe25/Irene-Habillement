// ══════════════════════════════════════════════
//  ROUTE CONFIG — /api/v1/config
// ══════════════════════════════════════════════
'use strict';
const express = require('express');
const router  = express.Router();
const { query } = require('../config/db');
const { verifierToken, exigerRole } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const { rows } = await query('SELECT cle, valeur FROM configuration ORDER BY cle');
    const cfg = {};
    rows.forEach(r => { try { cfg[r.cle]=JSON.parse(r.valeur); } catch { cfg[r.cle]=r.valeur; } });
    res.json({ succes:true, donnees:cfg });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur récupération configuration.'}); }
});

router.put('/', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { params } = req.body;
    if (!Array.isArray(params)) return res.status(400).json({succes:false,message:'Format invalide. Attendu: {params:[{cle,valeur}]}'});
    for (const p of params) {
      const val = typeof p.valeur === 'object' ? JSON.stringify(p.valeur) : String(p.valeur);
      await query(`INSERT INTO configuration (cle,valeur,updated_at) VALUES ($1,$2,NOW()) ON CONFLICT(cle) DO UPDATE SET valeur=$2, updated_at=NOW()`, [p.cle, val]);
    }
    res.json({ succes:true, message:`${params.length} paramètre(s) mis à jour.` });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur mise à jour configuration.'}); }
});

router.get('/:cle', async (req, res) => {
  try {
    const { rows } = await query('SELECT valeur FROM configuration WHERE cle=$1', [req.params.cle]);
    if (!rows.length) return res.status(404).json({succes:false,message:'Clé introuvable.'});
    let val; try { val=JSON.parse(rows[0].valeur); } catch { val=rows[0].valeur; }
    res.json({ succes:true, donnees:{ cle:req.params.cle, valeur:val } });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur.'}); }
});

module.exports = router;
