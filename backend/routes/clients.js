// ══════════════════════════════════════════════
//  ROUTES CLIENTS — /api/v1/clients
// ══════════════════════════════════════════════
'use strict';
const express = require('express');
const router  = express.Router();
const { query } = require('../config/db');
const { verifierToken, exigerRole } = require('../middleware/auth');

const CODES_SIGNALEMENT = ['negocie_trop','annule_commandes','client_serieux','client_a_eviter','paiement_suspect','adresse_fausse','communication_aggressive','acheteur_fidele'];
const IMPACTS = { negocie_trop:-5, annule_commandes:-8, client_serieux:+10, client_a_eviter:-15, paiement_suspect:-12, adresse_fausse:-10, communication_aggressive:-8, acheteur_fidele:+15 };

router.get('/', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { statut, page=1, limite=20, recherche } = req.query;
    const conds = []; const params = []; let i=1;
    if (statut) { conds.push(`statut=$${i++}`); params.push(statut); }
    if (recherche) { conds.push(`(prenom||' '||nom ILIKE $${i} OR email ILIKE $${i} OR telephone ILIKE $${i})`); params.push('%'+recherche+'%'); i++; }
    const where = conds.length ? 'WHERE '+conds.join(' AND ') : '';
    const offset = (Math.max(1,+page)-1) * +limite;
    const [lr,cr] = await Promise.all([
      query(`SELECT id,prenom,nom,email,telephone,role,statut,score_confiance,total_commandes,total_depense,created_at,derniere_connexion FROM utilisateurs ${where} ORDER BY score_confiance DESC, created_at DESC LIMIT $${i++} OFFSET $${i++}`, [...params,+limite,offset]),
      query(`SELECT COUNT(*) AS total FROM utilisateurs ${where}`, params),
    ]);
    res.json({ succes:true, donnees:lr.rows, pagination:{page:+page,limite:+limite,total:+cr.rows[0].total} });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur récupération clients.'}); }
});

router.get('/:id', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { rows } = await query('SELECT id,prenom,nom,email,telephone,role,statut,score_confiance,total_commandes,total_depense,adresse_livraison,notes_internes,created_at FROM utilisateurs WHERE id=$1', [req.params.id]);
    if (!rows.length) return res.status(404).json({succes:false,message:'Client introuvable.'});
    const { rows:sigs } = await query('SELECT * FROM signalements_clients WHERE client_id=$1 ORDER BY created_at DESC', [req.params.id]);
    res.json({ succes:true, donnees:{...rows[0], signalements:sigs} });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur récupération client.'}); }
});

router.patch('/:id/statut', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { statut } = req.body;
    if (!['actif','bloque','suspendu'].includes(statut)) return res.status(400).json({succes:false,message:'Statut invalide.'});
    await query('UPDATE utilisateurs SET statut=$1, updated_at=NOW() WHERE id=$2', [statut, req.params.id]);
    res.json({ succes:true, message:`Client ${statut}.` });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur changement statut.'}); }
});

router.post('/:id/signalement', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { code, commentaire } = req.body;
    if (!CODES_SIGNALEMENT.includes(code)) return res.status(400).json({succes:false,message:'Code de signalement invalide.'});
    const impact = IMPACTS[code] || 0;
    await query('INSERT INTO signalements_clients (client_id,admin_id,code,commentaire,impact_score) VALUES ($1,$2,$3,$4,$5)', [req.params.id, req.utilisateur.id, code, commentaire||null, impact]);
    const { rows } = await query('UPDATE utilisateurs SET score_confiance=GREATEST(0,LEAST(100,score_confiance+$1)), updated_at=NOW() WHERE id=$2 RETURNING score_confiance', [impact, req.params.id]);
    const score = rows[0].score_confiance;
    const statut = score>=80?'vip':score>=50?'normal':score>=25?'suspect':'bloque';
    await query('UPDATE utilisateurs SET statut=$1 WHERE id=$2', [statut==='vip'||statut==='normal'?'actif':statut==='bloque'?'bloque':'actif', req.params.id]);
    res.json({ succes:true, message:'Signalement enregistré.', donnees:{score, statut, impact} });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur signalement.'}); }
});

router.patch('/:id/notes', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    await query('UPDATE utilisateurs SET notes_internes=$1, updated_at=NOW() WHERE id=$2', [req.body.notes, req.params.id]);
    res.json({ succes:true, message:'Notes mises à jour.' });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur mise à jour notes.'}); }
});

router.delete('/:id', verifierToken, exigerRole('super_admin'), async (req, res) => {
  try {
    await query("UPDATE utilisateurs SET statut='supprime', email=email||'_deleted_'||id, updated_at=NOW() WHERE id=$1", [req.params.id]);
    res.json({ succes:true, message:'Client supprimé.' });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur suppression client.'}); }
});

module.exports = router;
