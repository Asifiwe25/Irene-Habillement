// ══════════════════════════════════════════════
//  UTILITAIRE — Emails (Nodemailer)
// ══════════════════════════════════════════════
'use strict';

const nodemailer = require('nodemailer');

// Créer le transporteur SMTP
const transporteur = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST   || 'smtp.gmail.com',
  port:   parseInt(process.env.EMAIL_PORT) || 587,
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER     || '',
    pass: process.env.EMAIL_PASSWORD || '',
  },
});

// Vérifier la connexion SMTP au démarrage
if (process.env.EMAIL_USER) {
  transporteur.verify((err) => {
    if (err) console.warn('⚠️  SMTP non disponible:', err.message);
    else     console.log('✅ SMTP email connecté');
  });
}

// ── Template HTML de base ──
function templateBase(titre, contenu) {
  return `
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<style>
  body{font-family:'Helvetica Neue',Arial,sans-serif;background:#FAF8F4;margin:0;padding:0;}
  .container{max-width:600px;margin:30px auto;background:white;border-radius:12px;overflow:hidden;border:1px solid #EDE5D8;}
  .header{background:linear-gradient(135deg,#7A5A10,#B8862A);padding:28px 32px;color:white;}
  .header h1{margin:0;font-size:1.4rem;font-weight:700;letter-spacing:0.02em;}
  .header p{margin:6px 0 0;font-size:13px;opacity:0.8;}
  .body{padding:32px;}
  .body p{color:#2A2318;font-size:14.5px;line-height:1.7;margin-bottom:14px;}
  .btn{display:inline-block;background:linear-gradient(135deg,#7A5A10,#B8862A);color:white;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:700;font-size:13.5px;margin:8px 0;}
  .info-box{background:#FAF8F4;border:1px solid #EDE5D8;border-radius:8px;padding:16px 20px;margin:18px 0;}
  .footer{padding:18px 32px;background:#F7F2EA;font-size:12px;color:#847060;text-align:center;border-top:1px solid #EDE5D8;}
  .or{color:#B8862A;font-weight:700;}
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <h1>Irene Habillement</h1>
    <p>Mode Premium · Kinshasa, RDC</p>
  </div>
  <div class="body">
    <h2 style="font-size:1.2rem;color:#171410;margin-bottom:16px;">${titre}</h2>
    ${contenu}
  </div>
  <div class="footer">
    &copy; 2025 Irene Habillement · Kinshasa, RDC<br>
    <a href="mailto:${process.env.EMAIL_USER}" style="color:#B8862A;">${process.env.EMAIL_USER}</a>
  </div>
</div>
</body>
</html>`;
}

// ── Envoyer un email ──
async function envoyerEmail({ destinataire, sujet, html, texte }) {
  if (!process.env.EMAIL_USER) {
    console.log(`[Email SIMULATION] À: ${destinataire} | Sujet: ${sujet}`);
    return { simule: true };
  }
  try {
    const info = await transporteur.sendMail({
      from:    process.env.EMAIL_FROM || `"Irene Habillement" <${process.env.EMAIL_USER}>`,
      to:      destinataire,
      subject: sujet,
      html,
      text: texte || sujet,
    });
    return { messageId: info.messageId };
  } catch (err) {
    console.error('Erreur envoi email:', err.message);
    throw err;
  }
}

// ── Templates prêts à l'emploi ──

async function emailBienvenue({ email, prenom }) {
  const contenu = `
    <p>Bonjour <strong>${prenom}</strong>,</p>
    <p>Bienvenue sur <span class="or">Irene Habillement</span> ! Votre compte a été créé avec succès.</p>
    <p>Vous pouvez maintenant parcourir notre catalogue, passer des commandes et profiter de tous nos avantages membres.</p>
    <div class="info-box">
      <strong>Vos avantages :</strong><br>
      · Score de confiance et statut VIP<br>
      · Suivi de vos commandes en temps réel<br>
      · Offres exclusives membres
    </div>
    <a href="${process.env.APP_URL}" class="btn">Découvrir la boutique</a>`;
  return envoyerEmail({ destinataire: email, sujet: `Bienvenue chez Irene Habillement, ${prenom} !`, html: templateBase('Bienvenue !', contenu) });
}

async function emailConfirmationCommande({ email, prenom, refCommande, total, modePaiement, airtelNumero }) {
  const infosPaiement = modePaiement === 'airtel_money'
    ? `<div class="info-box"><strong>Paiement Airtel Money :</strong><br>Envoyez <span class="or">${total} USD</span> au numéro :<br><span class="or" style="font-size:1.1rem;">${airtelNumero || process.env.AIRTEL_NUMERO}</span><br><br>Puis envoyez la capture de confirmation sur WhatsApp.</div>`
    : `<div class="info-box">Vous paierez <span class="or">${total} USD</span> à la livraison. Notre livreur vous contactera sous peu.</div>`;
  const contenu = `
    <p>Bonjour <strong>${prenom}</strong>,</p>
    <p>Votre commande <span class="or">${refCommande}</span> a bien été enregistrée.</p>
    ${infosPaiement}
    <p>Notre équipe la traitera dans les meilleurs délais. En cas de question, contactez-nous sur WhatsApp.</p>
    <a href="https://wa.me/${(process.env.WHATSAPP_NUMERO||'+243991276769').replace(/\D/g,'')}" class="btn">Contacter le support WhatsApp</a>`;
  return envoyerEmail({ destinataire: email, sujet: `Confirmation commande ${refCommande} — Irene Habillement`, html: templateBase(`Commande ${refCommande} confirmée`, contenu) });
}

async function emailLivraison({ email, prenom, refCommande, livreurNom, livreurTel }) {
  const contenu = `
    <p>Bonjour <strong>${prenom}</strong>,</p>
    <p>Bonne nouvelle ! Votre commande <span class="or">${refCommande}</span> est en cours de livraison.</p>
    <div class="info-box">
      <strong>Votre livreur :</strong><br>
      ${livreurNom}<br>
      <span class="or">${livreurTel}</span>
    </div>
    <p>Vous serez livré(e) très prochainement. Merci de votre confiance.</p>`;
  return envoyerEmail({ destinataire: email, sujet: `Livraison en cours — ${refCommande}`, html: templateBase('Votre commande est en route !', contenu) });
}

async function emailRapportHebdo({ email, stats }) {
  const contenu = `
    <p>Voici le rapport hebdomadaire d'activité de votre boutique :</p>
    <div class="info-box">
      <strong>Semaine du ${stats.dateDebut} au ${stats.dateFin}</strong><br><br>
      · Chiffre d'affaires : <span class="or">${stats.ca} USD</span><br>
      · Commandes reçues : <strong>${stats.commandes}</strong><br>
      · Nouveaux clients : <strong>${stats.nouveauxClients}</strong><br>
      · Panier moyen : <strong>${stats.panierMoyen} USD</strong><br>
      · Paiements validés : <strong>${stats.paiementsValides}</strong>
    </div>`;
  return envoyerEmail({ destinataire: email, sujet: `Rapport hebdomadaire — Irene Habillement`, html: templateBase('Rapport de la semaine', contenu) });
}

module.exports = {
  envoyerEmail,
  emailBienvenue,
  emailConfirmationCommande,
  emailLivraison,
  emailRapportHebdo,
};
