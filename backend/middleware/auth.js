// ══════════════════════════════════════════════
//  MIDDLEWARE AUTH — JWT + Rôles + Sécurité
// ══════════════════════════════════════════════
'use strict';

const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

// ── Vérifier le token JWT ──
async function verifierToken(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ succes: false, message: 'Token d\'authentification requis.' });
    }

    const token = header.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ succes: false, message: 'Session expirée. Reconnectez-vous.', code: 'TOKEN_EXPIRE' });
      }
      return res.status(401).json({ succes: false, message: 'Token invalide.' });
    }

    // Vérifier l'utilisateur en base
    const { rows } = await query(
      'SELECT id, role, statut FROM utilisateurs WHERE id = $1 AND statut != $2',
      [decoded.id, 'supprime']
    );

    if (!rows.length) {
      return res.status(401).json({ succes: false, message: 'Utilisateur introuvable ou supprimé.' });
    }
    if (rows[0].statut === 'bloque') {
      return res.status(403).json({ succes: false, message: 'Compte bloqué. Contactez l\'administrateur.' });
    }

    req.utilisateur = { id: rows[0].id, role: rows[0].role };
    next();
  } catch (err) {
    console.error('Erreur middleware auth:', err.message);
    res.status(500).json({ succes: false, message: 'Erreur d\'authentification.' });
  }
}

// ── Exiger un ou plusieurs rôles ──
function exigerRole(...roles) {
  return (req, res, next) => {
    if (!req.utilisateur) {
      return res.status(401).json({ succes: false, message: 'Non authentifié.' });
    }
    if (!roles.includes(req.utilisateur.role)) {
      return res.status(403).json({
        succes:  false,
        message: `Accès refusé. Rôle requis : ${roles.join(' ou ')}.`,
        roleActuel: req.utilisateur.role,
      });
    }
    next();
  };
}

// ── Token optionnel (attache si présent) ──
async function tokenOptionnel(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
      const { rows } = await query('SELECT id, role FROM utilisateurs WHERE id = $1', [decoded.id]);
      if (rows.length) req.utilisateur = rows[0];
    }
  } catch {
    // Token absent ou invalide → continuer sans utilisateur
  }
  next();
}

// ── Générer paire de tokens ──
function genererTokens(userId, role) {
  const payload = { id: userId, role };
  return {
    accessToken:  jwt.sign(payload, process.env.JWT_SECRET,         { expiresIn: process.env.JWT_EXPIRES_IN      || '24h' }),
    refreshToken: jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }),
  };
}

module.exports = { verifierToken, exigerRole, tokenOptionnel, genererTokens };
