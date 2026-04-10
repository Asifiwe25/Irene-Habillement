// ══════════════════════════════════════════════
//  UTILITAIRES — Fonctions générales
// ══════════════════════════════════════════════
'use strict';

// ── Formater un prix ──
function formaterPrix(montant, devise = 'USD') {
  if (isNaN(montant)) return '0.00 ' + devise;
  return parseFloat(montant).toFixed(2) + ' ' + devise;
}

// ── Formater une date ──
function formaterDate(date, locale = 'fr-FR') {
  if (!date) return '—';
  return new Date(date).toLocaleDateString(locale, {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}

// ── Générer un slug ──
function genererSlug(texte) {
  return texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// ── Paginer une requête ──
function paginer(page = 1, limite = 20) {
  const p = Math.max(1, parseInt(page));
  const l = Math.min(100, Math.max(1, parseInt(limite)));
  return { offset: (p - 1) * l, limite: l, page: p };
}

// ── Construire la réponse paginée ──
function reponsePaginee(donnees, total, page, limite) {
  return {
    succes: true,
    donnees,
    pagination: {
      page:       parseInt(page),
      limite:     parseInt(limite),
      total:      parseInt(total),
      totalPages: Math.ceil(parseInt(total) / parseInt(limite)),
      hasPrev:    parseInt(page) > 1,
      hasNext:    parseInt(page) < Math.ceil(parseInt(total) / parseInt(limite)),
    },
  };
}

// ── Sanitiser une chaîne (anti-XSS basique) ──
function sanitiser(str) {
  if (!str || typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

// ── Masquer données sensibles ──
function masquerEmail(email) {
  if (!email) return '';
  const [local, domain] = email.split('@');
  return local.slice(0, 2) + '***@' + domain;
}

function masquerTelephone(tel) {
  if (!tel) return '';
  return tel.slice(0, 5) + '****' + tel.slice(-2);
}

// ── Délai async ──
const attendre = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// ── Extraire IP réelle ──
function extraireIP(req) {
  return req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
         req.connection?.remoteAddress ||
         req.socket?.remoteAddress ||
         req.ip || '0.0.0.0';
}

// ── Calculer la date de fin d'un compte à rebours ──
function dateFinDans(jours = 7) {
  const d = new Date();
  d.setDate(d.getDate() + jours);
  d.setHours(23, 59, 59, 0);
  return d.toISOString();
}

// ── Tronquer un texte ──
function tronquer(texte, max = 100) {
  if (!texte) return '';
  return texte.length <= max ? texte : texte.slice(0, max - 3) + '…';
}

module.exports = {
  formaterPrix, formaterDate, genererSlug,
  paginer, reponsePaginee,
  sanitiser, masquerEmail, masquerTelephone,
  attendre, extraireIP, dateFinDans, tronquer,
};
