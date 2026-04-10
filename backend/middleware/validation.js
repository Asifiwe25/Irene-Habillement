// ══════════════════════════════════════════════
//  MIDDLEWARE — Validation des données
// ══════════════════════════════════════════════
'use strict';

// Valider email
function validerEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Valider téléphone (format DRC : +243XXXXXXXXX)
function validerTelephone(tel) {
  return /^(\+243|0)(8[1-9]|9[0-9])\d{7}$/.test(tel.replace(/\s/g, ''));
}

// Middleware de validation inscription
function validerInscription(req, res, next) {
  const { prenom, nom, email, telephone, motDePasse } = req.body;
  const erreurs = [];

  if (!prenom?.trim() || prenom.trim().length < 2)
    erreurs.push('Le prénom doit contenir au moins 2 caractères.');
  if (!nom?.trim() || nom.trim().length < 2)
    erreurs.push('Le nom doit contenir au moins 2 caractères.');
  if (!email || !validerEmail(email))
    erreurs.push('Adresse email invalide.');
  if (!telephone || !validerTelephone(telephone))
    erreurs.push('Numéro de téléphone invalide. Format attendu : +243XXXXXXXXX');
  if (!motDePasse || motDePasse.length < 8)
    erreurs.push('Le mot de passe doit contenir au moins 8 caractères.');

  if (erreurs.length) {
    return res.status(400).json({ succes: false, message: 'Données invalides.', erreurs });
  }
  next();
}

// Middleware validation produit
function validerProduit(req, res, next) {
  const { nom, categorie, prix, stock } = req.body;
  const erreurs = [];
  const CATS = ['robes','ensembles','boubous','vestes','jupes','hommes','accessoires','ceremonie'];

  if (!nom?.trim() || nom.trim().length < 3)
    erreurs.push('Le nom du produit doit contenir au moins 3 caractères.');
  if (!categorie || !CATS.includes(categorie))
    erreurs.push(`Catégorie invalide. Valeurs acceptées : ${CATS.join(', ')}`);
  if (!prix || isNaN(prix) || +prix <= 0)
    erreurs.push('Le prix doit être un nombre positif.');
  if (stock === undefined || isNaN(stock) || +stock < 0)
    erreurs.push('Le stock doit être un entier positif ou nul.');

  if (erreurs.length) {
    return res.status(400).json({ succes: false, message: 'Données produit invalides.', erreurs });
  }
  next();
}

// Middleware validation commande
function validerCommande(req, res, next) {
  const { articles, adresseLivraison, modePaiement } = req.body;
  const erreurs = [];
  const MODES = ['airtel_money','vodacom_mpesa','orange_money','carte_bancaire','livraison','autre'];

  if (!articles?.length)
    erreurs.push('La commande doit contenir au moins un article.');
  if (!adresseLivraison?.trim())
    erreurs.push('L\'adresse de livraison est requise.');
  if (!modePaiement || !MODES.includes(modePaiement))
    erreurs.push(`Mode de paiement invalide. Valeurs : ${MODES.join(', ')}`);

  if (erreurs.length) {
    return res.status(400).json({ succes: false, message: 'Données commande invalides.', erreurs });
  }
  next();
}

// Middleware : vérifier UUID valide
function validerUUID(paramName = 'id') {
  return (req, res, next) => {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_REGEX.test(req.params[paramName])) {
      return res.status(400).json({ succes: false, message: `Identifiant ${paramName} invalide.` });
    }
    next();
  };
}

// Middleware : pagination sécurisée
function paginationSecurisee(req, res, next) {
  req.query.page   = Math.max(1,   parseInt(req.query.page)   || 1);
  req.query.limite = Math.min(100, parseInt(req.query.limite) || 20);
  next();
}

module.exports = {
  validerInscription, validerProduit, validerCommande,
  validerUUID, paginationSecurisee, validerEmail, validerTelephone,
};
