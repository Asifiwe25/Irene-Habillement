// ══════════════════════════════════════════════
//  ROUTE WHATSAPP — /api/v1/whatsapp
//  Webhook + envoi de messages automatiques
// ══════════════════════════════════════════════
'use strict';
const express = require('express');
const router  = express.Router();
const { verifierToken, exigerRole } = require('../middleware/auth');

// ── Envoi de message WhatsApp ──
async function envoyerMessage(telephone, message) {
  if (!process.env.WHATSAPP_TOKEN || !process.env.WHATSAPP_PHONE_ID) {
    console.log('[WhatsApp SIMULATION] À:', telephone, '| Message:', message.substring(0,80));
    return { simule: true };
  }
  const response = await fetch(`https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to: telephone.replace(/\s+/g,'').replace('+',''),
      type: 'text', text: { body: message }
    }),
  });
  return response.json();
}

// ── Vérification webhook Meta ──
router.get('/webhook', (req, res) => {
  const mode  = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log('WhatsApp webhook vérifié');
    return res.status(200).send(challenge);
  }
  res.status(403).send('Vérification échouée');
});

// ── Réception messages ──
router.post('/webhook', (req, res) => {
  const body = req.body;
  if (body.object === 'whatsapp_business_account') {
    body.entry?.forEach(entry => {
      entry.changes?.forEach(change => {
        const messages = change.value?.messages;
        if (messages) {
          messages.forEach(msg => {
            console.log('[WhatsApp Entrant] De:', msg.from, '| Texte:', msg.text?.body);
            // Ici : traitement des messages, gestion commandes, preuves paiement...
          });
        }
      });
    });
    res.status(200).send('EVENT_RECEIVED');
  } else {
    res.status(404).send();
  }
});

// ── Envoyer confirmation commande ──
router.post('/confirmer-commande', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { telephone, nomClient, refCommande, total, modePaiement, airtelNumero } = req.body;
    const msg = modePaiement === 'airtel'
      ? `Bonjour ${nomClient} !\n\nVotre commande *${refCommande}* a bien été reçue.\n\n*Total à payer : ${total} USD*\n\nMerci d'envoyer ce montant sur Airtel Money au :\n📱 *${airtelNumero || process.env.AIRTEL_NUMERO}*\n\nEnsuite, envoyez-nous la capture de confirmation ici.\n\nMerci de votre confiance — Irene Habillement`
      : `Bonjour ${nomClient} !\n\nVotre commande *${refCommande}* a bien été reçue.\n\n*Total : ${total} USD*\n\nVous paierez à la livraison. Nous vous contacterons sous peu.\n\nMerci — Irene Habillement`;
    const result = await envoyerMessage(telephone, msg);
    res.json({ succes:true, message:'Message WhatsApp envoyé.', donnees:result });
  } catch(err) { console.error(err); res.status(500).json({succes:false,message:'Erreur envoi WhatsApp.'}); }
});

// ── Envoyer notification livraison ──
router.post('/livraison', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { telephone, nomClient, refCommande, livreurNom, livreurTel } = req.body;
    const msg = `Bonjour ${nomClient} !\n\nVotre commande *${refCommande}* est en cours de livraison.\n\n🚚 Livreur : ${livreurNom}\n📱 Tel : ${livreurTel}\n\nVous serez livré(e) très prochainement.\n\nIrene Habillement`;
    const result = await envoyerMessage(telephone, msg);
    res.json({ succes:true, message:'Notification livraison envoyée.', donnees:result });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur envoi WhatsApp.'}); }
});

// ── Envoyer message personnalisé ──
router.post('/envoyer', verifierToken, exigerRole('admin','super_admin'), async (req, res) => {
  try {
    const { telephone, message } = req.body;
    if (!telephone || !message) return res.status(400).json({succes:false,message:'Téléphone et message requis.'});
    const result = await envoyerMessage(telephone, message);
    res.json({ succes:true, message:'Message envoyé.', donnees:result });
  } catch(err) { res.status(500).json({succes:false,message:'Erreur envoi WhatsApp.'}); }
});

module.exports = router;
