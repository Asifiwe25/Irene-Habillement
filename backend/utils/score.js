// ══════════════════════════════════════════════
//  UTILITAIRE — Algorithme Score de Confiance
// ══════════════════════════════════════════════
'use strict';

// ── Impacts par code de signalement ──
const IMPACTS_SIGNALEMENT = {
  negocie_trop:              -5,
  annule_commandes:          -8,
  client_serieux:           +10,
  client_a_eviter:          -15,
  paiement_suspect:         -12,
  adresse_fausse:           -10,
  communication_aggressive:  -8,
  acheteur_fidele:          +15,
};

// ── Événements automatiques ──
const IMPACTS_AUTO = {
  commande_completee:    +3,
  paiement_airtel_ok:   +5,
  compte_verifie:       +10,
  commande_annulee:     -8,
  comportement_suspect: -15,
  retard_paiement:      -5,
};

// ── Calculer le statut selon le score ──
function calculerStatut(score) {
  if (score >= 80) return { statut: 'vip',     label: 'VIP',     couleur: '#B8862A', dbStatut: 'actif'   };
  if (score >= 50) return { statut: 'normal',  label: 'Normal',  couleur: '#3D7A50', dbStatut: 'actif'   };
  if (score >= 25) return { statut: 'suspect', label: 'Suspect', couleur: '#9A6820', dbStatut: 'actif'   };
  return                  { statut: 'bloque',  label: 'Bloqué',  couleur: '#8A3030', dbStatut: 'bloque'  };
}

// ── Appliquer un impact et retourner le nouveau score ──
function appliquerImpact(scoreActuel, impact) {
  return Math.max(0, Math.min(100, scoreActuel + impact));
}

// ── Vérifier si un client peut commander ──
function peutCommander(scoreConfiance, statut, scoreMin = 25) {
  if (statut === 'bloque') return { ok: false, raison: 'Compte bloqué par l\'administrateur.' };
  if (scoreConfiance < scoreMin) return { ok: false, raison: `Score insuffisant (${scoreConfiance}/${scoreMin} minimum).` };
  return { ok: true };
}

// ── Résumé lisible d'un score ──
function resumeScore(score) {
  const s = calculerStatut(score);
  return {
    score,
    ...s,
    description:
      score >= 80 ? 'Client fidèle et fiable. Accès aux offres VIP.' :
      score >= 50 ? 'Client en règle. Comportement normal.' :
      score >= 25 ? 'Client à surveiller. Historique négatif partiel.' :
                    'Client bloqué. Commandes refusées automatiquement.',
  };
}

// ── Middleware Express : vérifier si le client peut commander ──
async function verifierPeutCommander(req, res, next) {
  try {
    const { query } = require('../config/db');
    const { rows } = await query(
      'SELECT score_confiance, statut FROM utilisateurs WHERE id=$1',
      [req.utilisateur.id]
    );
    if (!rows.length) return res.status(404).json({ succes: false, message: 'Client introuvable.' });

    const { rows: cfg } = await query("SELECT valeur FROM configuration WHERE cle='score_min_commande'");
    const scoreMin = cfg.length ? parseInt(cfg[0].valeur) : 25;
    const check    = peutCommander(rows[0].score_confiance, rows[0].statut, scoreMin);

    if (!check.ok) return res.status(403).json({ succes: false, message: check.raison });
    next();
  } catch (err) {
    res.status(500).json({ succes: false, message: 'Erreur vérification score.' });
  }
}

module.exports = {
  IMPACTS_SIGNALEMENT,
  IMPACTS_AUTO,
  calculerStatut,
  appliquerImpact,
  peutCommander,
  resumeScore,
  verifierPeutCommander,
};
