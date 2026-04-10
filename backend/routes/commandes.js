// ══════════════════════════════════════════════
//  ROUTES COMMANDES — /api/v1/commandes
// ══════════════════════════════════════════════
'use strict';

const express = require('express');
const router  = express.Router();
const { query, transaction } = require('../config/db');
const { verifierToken, exigerRole } = require('../middleware/auth');

const STATUTS_VALIDES = ['en_attente','confirmee','en_preparation','en_livraison','livree','annulee','retournee','litige'];

// ─── GET /api/v1/commandes ───────────────────────────────────
router.get('/', verifierToken, async (req, res) => {
  try {
    const estAdmin = ['admin','super_admin'].includes(req.utilisateur.role);
    const { statut, page=1, limite=20, client_id, date_debut, date_fin } = req.query;
    const conditions = [];
    const params = [];
    let i = 1;

    // Un client ne voit que ses propres commandes
    if (!estAdmin) { conditions.push(`c.client_id=$${i++}`); params.push(req.utilisateur.id); }
    else if (client_id) { conditions.push(`c.client_id=$${i++}`); params.push(client_id); }

    if (statut && STATUTS_VALIDES.includes(statut)) { conditions.push(`c.statut=$${i++}`); params.push(statut); }
    if (date_debut) { conditions.push(`c.created_at>=$${i++}`); params.push(date_debut); }
    if (date_fin)   { conditions.push(`c.created_at<=$${i++}`); params.push(date_fin); }

    const whereSQL = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const offset = (Math.max(1,+page)-1) * +limite;

    const [listRes, countRes] = await Promise.all([
      query(`SELECT c.*, u.prenom||' '||u.nom AS client_nom, u.telephone AS client_tel
             FROM commandes c JOIN utilisateurs u ON c.client_id=u.id
             ${whereSQL} ORDER BY c.created_at DESC LIMIT $${i++} OFFSET $${i++}`,
        [...params, +limite, offset]),
      query(`SELECT COUNT(*) AS total FROM commandes c ${whereSQL}`, params),
    ]);

    res.json({
      succes: true,
      donnees: listRes.rows,
      pagination: { page:+page, limite:+limite, total:+countRes.rows[0].total },
    });
  } catch (err) {
    console.error('GET /commandes:', err);
    res.status(500).json({ succes: false, message: 'Erreur récupération commandes.' });
  }
});

// ─── GET /api/v1/commandes/:id ───────────────────────────────
router.get('/:id', verifierToken, async (req, res) => {
  try {
    const estAdmin = ['admin','super_admin'].includes(req.utilisateur.role);
    const { rows } = await query(
      `SELECT c.*, u.prenom||' '||u.nom AS client_nom, u.email AS client_email, u.telephone AS client_tel
       FROM commandes c JOIN utilisateurs u ON c.client_id=u.id WHERE c.id=$1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ succes: false, message: 'Commande introuvable.' });
    if (!estAdmin && rows[0].client_id !== req.utilisateur.id) {
      return res.status(403).json({ succes: false, message: 'Accès refusé.' });
    }

    // Lignes de commande
    const { rows: lignes } = await query(
      'SELECT * FROM lignes_commande WHERE commande_id=$1', [req.params.id]
    );

    res.json({ succes: true, donnees: { ...rows[0], lignes } });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur récupération commande.' });
  }
});

// ─── POST /api/v1/commandes ──────────────────────────────────
router.post('/', verifierToken, async (req, res) => {
  try {
    const { articles, adresseLivraison, communeLivraison, modePaiement, notes, instructionsLivraison } = req.body;

    if (!articles?.length || !adresseLivraison || !modePaiement) {
      return res.status(400).json({ succes: false, message: 'Articles, adresse et mode de paiement requis.' });
    }

    // Vérifier le score client
    const { rows: clientRows } = await query('SELECT score_confiance, statut FROM utilisateurs WHERE id=$1', [req.utilisateur.id]);
    if (!clientRows.length || clientRows[0].statut === 'bloque') {
      return res.status(403).json({ succes: false, message: 'Compte bloqué. Impossible de commander.' });
    }
    if (clientRows[0].score_confiance < 25) {
      return res.status(403).json({ succes: false, message: 'Score insuffisant pour passer commande.' });
    }

    const result = await transaction(async (client) => {
      // Calculer le total & vérifier les stocks
      let sousTotal = 0;
      const lignes = [];
      for (const art of articles) {
        const { rows: pr } = await client.query('SELECT * FROM produits WHERE id=$1 AND actif=true FOR UPDATE', [art.produitId]);
        if (!pr.length) throw new Error(`Produit ${art.produitId} introuvable.`);
        if (pr[0].stock < art.quantite) throw new Error(`Stock insuffisant pour "${pr[0].nom}".`);

        const prixUnit = pr[0].prix_promo || pr[0].prix;
        const stLigne  = prixUnit * art.quantite;
        sousTotal += stLigne;
        lignes.push({ produit: pr[0], prixUnit, quantite: art.quantite, taille: art.taille||null, stLigne });

        // Décrémenter stock
        await client.query('UPDATE produits SET stock=stock-$1, total_ventes=total_ventes+$2 WHERE id=$3', [art.quantite, art.quantite, art.produitId]);
      }

      const frais = 3.00;
      const total = sousTotal + frais;

      // Créer la commande
      const { rows: cmdRows } = await client.query(
        `INSERT INTO commandes (client_id,statut,sous_total,frais_livraison,total,adresse_livraison,commune_livraison,mode_paiement,notes_client,instructions_liv)
         VALUES ($1,'en_attente',$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [req.utilisateur.id, sousTotal, frais, total, adresseLivraison, communeLivraison||null, modePaiement, notes||null, instructionsLivraison||null]
      );
      const cmd = cmdRows[0];

      // Insérer les lignes
      for (const l of lignes) {
        await client.query(
          `INSERT INTO lignes_commande (commande_id,produit_id,nom_produit,prix_unitaire,quantite,taille,sous_total)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [cmd.id, l.produit.id, l.produit.nom, l.prixUnit, l.quantite, l.taille, l.stLigne]
        );
      }
      return cmd;
    });

    res.status(201).json({ succes: true, message: 'Commande créée avec succès.', donnees: result });
  } catch (err) {
    console.error('POST /commandes:', err);
    res.status(err.message.includes('Stock') || err.message.includes('introuvable') ? 400 : 500)
      .json({ succes: false, message: err.message });
  }
});

// ─── PATCH /api/v1/commandes/:id/statut ──────────────────────
router.patch('/:id/statut', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { statut, notesAdmin } = req.body;
    if (!STATUTS_VALIDES.includes(statut)) {
      return res.status(400).json({ succes: false, message: 'Statut invalide.' });
    }
    const updates = ['statut=$1','updated_at=NOW()'];
    const params  = [statut];
    let i = 2;
    if (statut === 'livree')    { updates.push(`livre_le=NOW()`); }
    if (statut === 'confirmee') { updates.push(`confirme_le=NOW()`); }
    if (notesAdmin) { updates.push(`notes_admin=$${i++}`); params.push(notesAdmin); }
    params.push(req.params.id);

    const { rows } = await query(
      `UPDATE commandes SET ${updates.join(',')} WHERE id=$${i} RETURNING id,reference,statut`,
      params
    );
    if (!rows.length) return res.status(404).json({ succes: false, message: 'Commande introuvable.' });
    res.json({ succes: true, message: `Statut mis à jour : ${statut}`, donnees: rows[0] });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur changement statut.' });
  }
});

// ─── DELETE /api/v1/commandes/:id ────────────────────────────
router.delete('/:id', verifierToken, exigerRole('super_admin'), async (req, res) => {
  try {
    await query('DELETE FROM commandes WHERE id=$1', [req.params.id]);
    res.json({ succes: true, message: 'Commande supprimée.' });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur suppression commande.' });
  }
});

// ─── GET /api/v1/commandes/stats/resume ──────────────────────
router.get('/stats/resume', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { rows:[s] } = await query(`
      SELECT
        COUNT(*)                                    AS total,
        COUNT(*) FILTER (WHERE statut='en_attente') AS en_attente,
        COUNT(*) FILTER (WHERE statut='en_livraison') AS en_livraison,
        COUNT(*) FILTER (WHERE statut='livree')     AS livrees,
        COUNT(*) FILTER (WHERE statut='annulee')    AS annulees,
        COALESCE(SUM(total) FILTER (WHERE statut NOT IN ('annulee','retournee')),0) AS ca_total,
        COALESCE(AVG(total) FILTER (WHERE statut NOT IN ('annulee','retournee')),0) AS panier_moyen
      FROM commandes`);
    res.json({ succes: true, donnees: s });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur stats commandes.' });
  }
});

module.exports = router;
