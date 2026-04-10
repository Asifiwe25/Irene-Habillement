// ══════════════════════════════════════════════
//  ROUTES AUTH — /api/v1/auth
// ══════════════════════════════════════════════
'use strict';

const express   = require('express');
const router    = express.Router();
const bcrypt    = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { query } = require('../config/db');
const { verifierToken, genererTokens } = require('../middleware/auth');

// Anti-brute-force sur la connexion
const limiteConnexion = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_LOGIN_MAX) || 10,
  message: { succes: false, message: 'Trop de tentatives. Réessayez dans 15 minutes.' },
});

// ─── POST /api/v1/auth/inscription ───────────────────────────
router.post('/inscription', async (req, res) => {
  try {
    const { prenom, nom, email, telephone, motDePasse, adresseLivraison } = req.body;

    // Validation
    const manquants = ['prenom','nom','email','telephone','motDePasse'].filter(k => !req.body[k]);
    if (manquants.length) {
      return res.status(400).json({ succes: false, message: `Champs requis manquants : ${manquants.join(', ')}` });
    }
    if (motDePasse.length < 8) {
      return res.status(400).json({ succes: false, message: 'Le mot de passe doit contenir au moins 8 caractères.' });
    }

    // Email déjà utilisé ?
    const { rows: exist } = await query('SELECT id FROM utilisateurs WHERE email = $1', [email.toLowerCase()]);
    if (exist.length) {
      return res.status(409).json({ succes: false, message: 'Cette adresse email est déjà utilisée.' });
    }

    // Hash + insertion
    const hash = await bcrypt.hash(motDePasse, parseInt(process.env.BCRYPT_ROUNDS) || 12);
    const { rows } = await query(
      `INSERT INTO utilisateurs (prenom, nom, email, telephone, mot_de_passe, adresse_livraison, role, score_confiance, statut)
       VALUES ($1,$2,$3,$4,$5,$6,'client',50,'actif')
       RETURNING id, prenom, nom, email, telephone, role, score_confiance, created_at`,
      [prenom.trim(), nom.trim(), email.toLowerCase().trim(), telephone.trim(), hash, adresseLivraison||null]
    );
    const user = rows[0];
    const tokens = genererTokens(user.id, user.role);
    await query('UPDATE utilisateurs SET refresh_token = $1 WHERE id = $2', [tokens.refreshToken, user.id]);

    res.status(201).json({ succes: true, message: 'Compte créé avec succès.', donnees: { utilisateur: user, ...tokens } });
  } catch (err) {
    console.error('Erreur inscription:', err);
    res.status(500).json({ succes: false, message: 'Erreur lors de la création du compte.' });
  }
});

// ─── POST /api/v1/auth/connexion ─────────────────────────────
router.post('/connexion', limiteConnexion, async (req, res) => {
  try {
    const { email, motDePasse } = req.body;
    if (!email || !motDePasse) {
      return res.status(400).json({ succes: false, message: 'Email et mot de passe requis.' });
    }

    const { rows } = await query(
      `SELECT id, prenom, nom, email, telephone, mot_de_passe, role, statut, score_confiance, tentatives_connexion
       FROM utilisateurs WHERE email = $1`,
      [email.toLowerCase().trim()]
    );

    if (!rows.length) {
      return res.status(401).json({ succes: false, message: 'Email ou mot de passe incorrect.' });
    }

    const u = rows[0];
    if (u.statut === 'bloque') {
      return res.status(403).json({ succes: false, message: 'Compte bloqué. Contactez le support.' });
    }

    const ok = await bcrypt.compare(motDePasse, u.mot_de_passe);
    if (!ok) {
      await query('UPDATE utilisateurs SET tentatives_connexion = tentatives_connexion + 1 WHERE id = $1', [u.id]);
      return res.status(401).json({ succes: false, message: 'Email ou mot de passe incorrect.' });
    }

    // Succès
    await query('UPDATE utilisateurs SET tentatives_connexion=0, derniere_connexion=NOW() WHERE id=$1', [u.id]);
    const tokens = genererTokens(u.id, u.role);
    await query('UPDATE utilisateurs SET refresh_token=$1 WHERE id=$2', [tokens.refreshToken, u.id]);

    const { mot_de_passe: _, refresh_token: __, tentatives_connexion: ___, ...userSafe } = u;
    res.json({ succes: true, message: `Bienvenue, ${u.prenom} !`, donnees: { utilisateur: userSafe, ...tokens } });
  } catch (err) {
    console.error('Erreur connexion:', err);
    res.status(500).json({ succes: false, message: 'Erreur lors de la connexion.' });
  }
});

// ─── POST /api/v1/auth/deconnexion ───────────────────────────
router.post('/deconnexion', verifierToken, async (req, res) => {
  try {
    await query('UPDATE utilisateurs SET refresh_token=NULL WHERE id=$1', [req.utilisateur.id]);
    res.json({ succes: true, message: 'Déconnexion réussie.' });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur lors de la déconnexion.' });
  }
});

// ─── GET /api/v1/auth/moi ────────────────────────────────────
router.get('/moi', verifierToken, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, prenom, nom, email, telephone, role, score_confiance, statut, adresse_livraison, created_at, derniere_connexion
       FROM utilisateurs WHERE id=$1`,
      [req.utilisateur.id]
    );
    if (!rows.length) return res.status(404).json({ succes: false, message: 'Utilisateur introuvable.' });
    res.json({ succes: true, donnees: rows[0] });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur récupération profil.' });
  }
});

// ─── POST /api/v1/auth/rafraichir ────────────────────────────
router.post('/rafraichir', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ succes: false, message: 'Refresh token requis.' });

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const { rows } = await query('SELECT id, role, refresh_token FROM utilisateurs WHERE id=$1', [decoded.id]);
    if (!rows.length || rows[0].refresh_token !== refreshToken) {
      return res.status(403).json({ succes: false, message: 'Token invalide ou expiré.' });
    }
    const tokens = genererTokens(decoded.id, decoded.role);
    await query('UPDATE utilisateurs SET refresh_token=$1 WHERE id=$2', [tokens.refreshToken, decoded.id]);
    res.json({ succes: true, donnees: tokens });
  } catch (err) {
    res.status(403).json({ succes: false, message: 'Token invalide.' });
  }
});

// ─── PUT /api/v1/auth/profil ─────────────────────────────────
router.put('/profil', verifierToken, async (req, res) => {
  try {
    const { prenom, nom, telephone, adresseLivraison } = req.body;
    const { rows } = await query(
      `UPDATE utilisateurs SET prenom=COALESCE($1,prenom), nom=COALESCE($2,nom),
       telephone=COALESCE($3,telephone), adresse_livraison=COALESCE($4,adresse_livraison),
       updated_at=NOW() WHERE id=$5
       RETURNING id, prenom, nom, email, telephone, role, adresse_livraison`,
      [prenom||null, nom||null, telephone||null, adresseLivraison||null, req.utilisateur.id]
    );
    res.json({ succes: true, message: 'Profil mis à jour.', donnees: rows[0] });
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur mise à jour profil.' });
  }
});

module.exports = router;
