// ══════════════════════════════════════════════
//  ROUTES PAIEMENTS — /api/v1/paiements
// ══════════════════════════════════════════════
'use strict';
const express = require('express');
const router  = express.Router();
const { query, transaction } = require('../config/db');
const { verifierToken, exigerRole } = require('../middleware/auth');

router.get('/', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { statut, page=1, limite=20 } = req.query;
    const conds = statut ? ['p.statut=$1'] : [];
    const params = statut ? [statut] : [];
    let i = params.length+1;
    const where = conds.length ? 'WHERE '+conds.join(' AND ') : '';
    const offset = (Math.max(1,+page)-1)*+limite;
    const [lr,cr] = await Promise.all([
      query(`SELECT p.*, c.reference AS commande_ref, u.prenom||' '||u.nom AS client_nom
             FROM paiements p JOIN commandes c ON p.commande_id=c.id JOIN utilisateurs u ON c.client_id=u.id
             ${where} ORDER BY p.created_at DESC LIMIT $${i++} OFFSET $${i++}`, [...params,+limite,offset]),
      query(`SELECT COUNT(*) AS total, COALESCE(SUM(montant) FILTER (WHERE statut='valide'),0) AS ca_valide, COUNT(*) FILTER (WHERE statut='en_attente') AS en_attente FROM paiements p ${where}`, params),
    ]);
    res.json({ succes:true, donnees:lr.rows, stats:cr.rows[0], pagination:{page:+page,limite:+limite,total:+cr.rows[0].total} });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur récupération paiements.'}); }
});

router.post('/', verifierToken, async (req, res) => {
  try {
    const { commandeId, mode, montant, referenceExt } = req.body;
    if (!commandeId||!mode||!montant) return res.status(400).json({succes:false,message:'Commande, mode et montant requis.'});
    const { rows } = await query(
      `INSERT INTO paiements (commande_id,mode,montant,statut,reference_ext) VALUES ($1,$2,$3,'en_attente',$4) RETURNING *`,
      [commandeId, mode, montant, referenceExt||null]
    );
    res.status(201).json({ succes:true, message:'Paiement enregistré.', donnees:rows[0] });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur enregistrement paiement.'}); }
});

router.patch('/:id/valider', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { note } = req.body;
    await transaction(async (client) => {
      const { rows } = await client.query(
        `UPDATE paiements SET statut='valide',valide_par=$1,valide_le=NOW(),note=$2,updated_at=NOW() WHERE id=$3 RETURNING commande_id,montant`,
        [req.utilisateur.id, note||null, req.params.id]
      );
      if (!rows.length) throw new Error('Paiement introuvable.');
      await client.query("UPDATE commandes SET paiement_valide=true,statut='confirmee',confirme_le=NOW(),updated_at=NOW() WHERE id=$1", [rows[0].commande_id]);
    });
    res.json({ succes:true, message:'Paiement validé. Commande confirmée.' });
  } catch(err) { res.status(500).json({succes:false,message:err.message||'Erreur validation paiement.'}); }
});

router.patch('/:id/refuser', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { raison } = req.body;
    await query(`UPDATE paiements SET statut='refuse',note=$1,updated_at=NOW() WHERE id=$2`, [raison||null, req.params.id]);
    res.json({ succes:true, message:'Paiement refusé.' });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur refus paiement.'}); }
});

router.post('/:id/preuve', verifierToken, async (req, res) => {
  try {
    const { preuveUrl } = req.body;
    if (!preuveUrl) return res.status(400).json({succes:false,message:'URL de la preuve requise.'});
    await query('UPDATE paiements SET preuve_url=$1, updated_at=NOW() WHERE id=$2', [preuveUrl, req.params.id]);
    res.json({ succes:true, message:'Preuve de paiement enregistrée.' });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur enregistrement preuve.'}); }
});

module.exports = router;
