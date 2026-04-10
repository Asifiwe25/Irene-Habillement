// ══════════════════════════════════════════════
//  ROUTES PRODUITS — /api/v1/produits
//  CRUD complet avec filtres, pagination, stats
// ══════════════════════════════════════════════
'use strict';

const express = require('express');
const router  = express.Router();
const { query, transaction } = require('../config/db');
const { verifierToken, exigerRole, tokenOptionnel } = require('../middleware/auth');

// ─── GET /api/v1/produits ────────────────────────────────────
// Public — liste filtrée avec pagination
router.get('/', tokenOptionnel, async (req, res) => {
  try {
    const { categorie, badge, min_prix, max_prix, tri, page=1, limite=20, recherche, vedette } = req.query;
    const conditions = ['p.actif = true'];
    const params = [];
    let i = 1;

    if (categorie) { conditions.push(`p.categorie=$${i++}`); params.push(categorie); }
    if (badge)     { conditions.push(`p.badge=$${i++}`);     params.push(badge); }
    if (vedette)   { conditions.push(`p.en_vedette=true`); }
    if (min_prix)  { conditions.push(`COALESCE(p.prix_promo,p.prix)>=$${i++}`); params.push(+min_prix); }
    if (max_prix)  { conditions.push(`COALESCE(p.prix_promo,p.prix)<=$${i++}`); params.push(+max_prix); }
    if (recherche) {
      conditions.push(`(to_tsvector('french',p.nom||' '||COALESCE(p.description,'')) @@ plainto_tsquery('french',$${i++}))`);
      params.push(recherche);
    }

    const triSQL = {
      'prix_asc':  'COALESCE(p.prix_promo,p.prix) ASC',
      'prix_desc': 'COALESCE(p.prix_promo,p.prix) DESC',
      'note':      'p.note_moyenne DESC',
      'ventes':    'p.total_ventes DESC',
      'nouveau':   'p.created_at DESC',
    }[tri] || 'p.created_at DESC';

    const offset = (Math.max(1,+page)-1) * Math.min(50,+limite);
    const whereSQL = conditions.join(' AND ');

    const [listRes, countRes] = await Promise.all([
      query(`SELECT p.*,
               COALESCE(p.prix_promo,p.prix) AS prix_effectif,
               CASE WHEN p.prix_promo IS NOT NULL THEN ROUND((1-p.prix_promo/p.prix)*100)::INT ELSE 0 END AS reduction_pct,
               CASE WHEN p.stock=0 THEN 'rupture' WHEN p.stock<=5 THEN 'faible' ELSE 'disponible' END AS statut_stock,
               p.created_at > NOW()-INTERVAL '14 days' AS est_nouveau
             FROM produits p WHERE ${whereSQL}
             ORDER BY ${triSQL} LIMIT $${i++} OFFSET $${i++}`,
        [...params, Math.min(50,+limite), offset]),
      query(`SELECT COUNT(*) AS total FROM produits p WHERE ${whereSQL}`, params),
    ]);

    res.json({
      succes: true,
      donnees: listRes.rows,
      pagination: { page:+page, limite:+limite, total:+countRes.rows[0].total, totalPages: Math.ceil(+countRes.rows[0].total/+limite) },
    });
  } catch (err) {
    console.error('GET /produits:', err);
    res.status(500).json({ succes: false, message: 'Erreur récupération produits.' });
  }
});

// ─── GET /api/v1/produits/stats ──────────────────────────────
router.get('/stats', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { rows:[stats] } = await query(`
      SELECT
        COUNT(*) FILTER (WHERE actif)              AS total_actifs,
        COUNT(*) FILTER (WHERE NOT actif)          AS total_inactifs,
        COUNT(*) FILTER (WHERE actif AND stock=0)  AS en_rupture,
        COUNT(*) FILTER (WHERE actif AND stock>0 AND stock<=5) AS stock_faible,
        ROUND(AVG(COALESCE(prix_promo,prix)),2)    AS prix_moyen,
        SUM(total_ventes)                          AS total_ventes,
        ROUND(AVG(note_moyenne),2)                 AS note_moyenne
      FROM produits`);
    res.json({ succes: true, donnees: stats });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur stats produits.' });
  }
});

// ─── GET /api/v1/produits/:id ────────────────────────────────
router.get('/:id', tokenOptionnel, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT p.*, COALESCE(p.prix_promo,p.prix) AS prix_effectif,
              CASE WHEN p.prix_promo IS NOT NULL THEN ROUND((1-p.prix_promo/p.prix)*100)::INT ELSE 0 END AS reduction_pct
       FROM produits p WHERE p.id=$1 AND p.actif=true`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ succes: false, message: 'Produit introuvable.' });
    res.json({ succes: true, donnees: rows[0] });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur récupération produit.' });
  }
});

// ─── POST /api/v1/produits ───────────────────────────────────
router.post('/', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { nom, description, categorie, prix, prixPromo, stock, tailles, couleurs, images, badge, enVedette, reference } = req.body;
    if (!nom || !categorie || !prix || stock===undefined) {
      return res.status(400).json({ succes: false, message: 'Nom, catégorie, prix et stock sont requis.' });
    }
    const slug = nom.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    const { rows } = await query(
      `INSERT INTO produits (nom,description,categorie,prix,prix_promo,stock,tailles,couleurs,images,badge,en_vedette,reference,slug,actif)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,true) RETURNING *`,
      [nom, description||null, categorie, prix, prixPromo||null, stock,
       JSON.stringify(tailles||[]), JSON.stringify(couleurs||[]), JSON.stringify(images||[]),
       badge||null, enVedette||false, reference||null, slug+'-'+Date.now()]
    );
    res.status(201).json({ succes: true, message: 'Produit créé avec succès.', donnees: rows[0] });
  } catch (err) {
    console.error('POST /produits:', err);
    res.status(500).json({ succes: false, message: 'Erreur création produit.' });
  }
});

// ─── PUT /api/v1/produits/:id ────────────────────────────────
router.put('/:id', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { nom, description, categorie, prix, prixPromo, stock, tailles, couleurs, images, badge, enVedette, actif } = req.body;
    const { rows } = await query(
      `UPDATE produits SET nom=$1,description=$2,categorie=$3,prix=$4,prix_promo=$5,stock=$6,
       tailles=$7,couleurs=$8,images=$9,badge=$10,en_vedette=$11,actif=$12,updated_at=NOW()
       WHERE id=$13 RETURNING *`,
      [nom, description||null, categorie, prix, prixPromo||null, stock,
       JSON.stringify(tailles||[]), JSON.stringify(couleurs||[]), JSON.stringify(images||[]),
       badge||null, enVedette||false, actif!==undefined?actif:true, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ succes: false, message: 'Produit introuvable.' });
    res.json({ succes: true, message: 'Produit mis à jour.', donnees: rows[0] });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur modification produit.' });
  }
});

// ─── PATCH /api/v1/produits/:id/stock ────────────────────────
router.patch('/:id/stock', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { stock, ajout } = req.body;
    const sql = ajout !== undefined
      ? 'UPDATE produits SET stock=stock+$1, updated_at=NOW() WHERE id=$2 RETURNING id,nom,stock'
      : 'UPDATE produits SET stock=$1, updated_at=NOW() WHERE id=$2 RETURNING id,nom,stock';
    const val = ajout !== undefined ? ajout : stock;
    const { rows } = await query(sql, [val, req.params.id]);
    if (!rows.length) return res.status(404).json({ succes: false, message: 'Produit introuvable.' });
    res.json({ succes: true, message: 'Stock mis à jour.', donnees: rows[0] });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur mise à jour stock.' });
  }
});

// ─── DELETE /api/v1/produits/:id ─────────────────────────────
// Soft delete (désactive le produit)
router.delete('/:id', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    await query('UPDATE produits SET actif=false, updated_at=NOW() WHERE id=$1', [req.params.id]);
    res.json({ succes: true, message: 'Produit désactivé avec succès.' });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur suppression produit.' });
  }
});

module.exports = router;
