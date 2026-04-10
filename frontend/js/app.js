/* ═══════════════════════════════════════════════════════════
   IRENE HABILLEMENT — Moteur JS v3.0
   Gestion d'état · CRUD · Auth · Panier · CMS complet
   ═══════════════════════════════════════════════════════════ */
'use strict';

/* ════════════════════════════════
   STORE — État global réactif
════════════════════════════════ */
const Store = {
  _state: null,
  _listeners: [],

  getState() {
    if (!this._state) this._state = this._load();
    return this._state;
  },

  setState(updater) {
    const prev = this.getState();
    const next = typeof updater === 'function' ? updater(prev) : {...prev, ...updater};
    this._state = next;
    this._save(next);
    this._listeners.forEach(fn => fn(next, prev));
  },

  subscribe(fn) {
    this._listeners.push(fn);
    return () => { this._listeners = this._listeners.filter(l => l !== fn); };
  },

  _load() {
    try {
      const s = localStorage.getItem('ih_store_v3');
      return s ? JSON.parse(s) : this._defaultState();
    } catch { return this._defaultState(); }
  },

  _save(state) {
    try { localStorage.setItem('ih_store_v3', JSON.stringify(state)); } catch {}
  },

  _defaultState() {
    return {
      config: {
        nomBoutique:      'Irene Habillement',
        slogan:           'La mode africaine dans toute sa splendeur',
        airtelNumero:     '+243 991 276 769',
        whatsappSupport:  '+243 991 276 769',
        email:            'mugishobunani@gmail.com',
        ville:            'Kinshasa, RDC',
        scoreMinCommande: 25,
        scoreVip:         80,
        scoreSuspect:     50,
        soldesActives:    false,
        fraisLivraison:   3.00,
        heroTitre:        'La mode africaine dans toute sa',
        heroTitreEm:      'splendeur',
        heroSous:         'Découvrez notre collection exclusive de tenues Wax, Bogolan et Ankara. Des créations artisanales à prix justes, livrées directement chez vous à Kinshasa.',
        heroCta1:         'Explorer la boutique',
        heroCta2:         'Nos catégories',
        banniereActive:   true,
        banniereTitre:    'Soldes de Janvier',
        banniereSous:     'Jusqu\'à -40% sur une sélection exclusive',
        banniereFinDate:  new Date(Date.now() + 5*24*60*60*1000).toISOString(),
        annonces:         [
          { id:'ann-1', titre:'Collection Cérémonie 2025', sous:'Les plus belles pièces pour vos grands moments', badge:'Nouveau', emoji:'👘', actif:true },
          { id:'ann-2', titre:'Promo Flash — Wax Exclusif', sous:'Offre limitée · Livraison offerte dès 50 USD', badge:'Promo', emoji:'👗', actif:true },
          { id:'ann-3', titre:'Artisanat Bogolan Authentique', sous:'Teintures naturelles · Fabriqué main en RDC', badge:'Artisanal', emoji:'🧶', actif:true },
        ],
        temoignages:      [
          { id:'t1', nom:'Marie K.', ville:'Gombe, Kinshasa', note:5, texte:'Magnifique robe pour mon mariage, livrée en 24h! Tissu exceptionnel, coutures parfaites. Irene Habillement est ma boutique de confiance.', actif:true },
          { id:'t2', nom:'Aimée M.', ville:'Limete, Kinshasa', note:5, texte:'Service WhatsApp très réactif, les photos correspondent exactement aux produits. J\'ai commandé 3 fois et je suis toujours satisfaite.', actif:true },
          { id:'t3', nom:'Josephine L.', ville:'Lemba, Kinshasa', note:4, texte:'Paiement Airtel Money simple et sécurisé. La validation en 2h est vraiment pratique. Belle qualité de tissus africains authentiques.', actif:true },
        ],
      },
      produits: [
        { id:'PRD-001', nom:'Robe Wax Élégance Kinshasa', desc:'Magnifique robe en tissu Wax 100% authentique. Coupe moderne et flatteuse, idéale pour les sorties et événements. Coutures renforcées, tissu hollandais de qualité supérieure.', cat:'robes', prix:28, prixPromo:null, stock:24, tailles:['XS','S','M','L','XL'], couleurs:['Multicolore','Rouge/Or','Bleu/Or'], images:['👗'], badge:'nouveau', note:4.8, ventes:42, vedette:true, actif:true, dateAjout:'2025-01-01' },
        { id:'PRD-002', nom:'Ensemble Bogolan Premium', desc:'Ensemble deux pièces en tissu Bogolan artisanal. Teinture végétale naturelle, motifs traditionnels maliens. Pièce unique faite main par des artisans qualifiés.', cat:'ensembles', prix:45, prixPromo:35, stock:12, tailles:['S','M','L','XL'], couleurs:['Marron/Blanc','Noir/Beige'], images:['👔'], badge:'promo', note:4.6, ventes:67, vedette:true, actif:true, dateAjout:'2025-01-02' },
        { id:'PRD-003', nom:'Boubou Grand Occasion Or', desc:'Boubou de prestige pour mariages et événements. Broderie artisanale à l\'aiguille, tissu bazin riche importé.', cat:'boubous', prix:68, prixPromo:null, stock:5, tailles:['S','M','L','XL','XXL'], couleurs:['Or/Crème','Bordeaux/Or'], images:['🥻'], badge:'populaire', note:4.9, ventes:89, vedette:true, actif:true, dateAjout:'2024-12-15' },
        { id:'PRD-004', nom:'Jupe Bogolan Artisanale', desc:'Jupe mi-longue en tissu Bogolan authentique. Élastique à la taille pour un confort optimal.', cat:'jupes', prix:22, prixPromo:null, stock:0, tailles:['XS','S','M','L','XL'], couleurs:['Marron naturel'], images:['🩱'], badge:null, note:4.5, ventes:31, vedette:false, actif:true, dateAjout:'2024-12-20' },
        { id:'PRD-005', nom:'Chemise Wax Homme Business', desc:'Chemise élégante en tissu Wax pour hommes. Coupe cintrée moderne, col classique. Parfaite pour un look afro-business.', cat:'hommes', prix:32, prixPromo:25, stock:18, tailles:['S','M','L','XL','XXL'], couleurs:['Bleu/Blanc','Noir/Or'], images:['👕'], badge:'promo', note:4.7, ventes:54, vedette:true, actif:true, dateAjout:'2025-01-05' },
        { id:'PRD-006', nom:'Robe de Cérémonie Royale', desc:'Robe d\'exception en soie et tissu Kente. Broderies en perles et fils d\'or. Pour les grandes occasions.', cat:'ceremonie', prix:95, prixPromo:null, stock:8, tailles:['XS','S','M','L'], couleurs:['Or/Bordeaux','Argent/Bleu'], images:['👘'], badge:'limite', note:5.0, ventes:22, vedette:true, actif:true, dateAjout:'2025-01-08' },
        { id:'PRD-007', nom:'Foulard Kente Luxe', desc:'Foulard en tissu Kente authentique du Ghana. Tissage traditionnel à la main, couleurs vives résistantes.', cat:'accessoires', prix:18, prixPromo:null, stock:30, tailles:['unique'], couleurs:['Rouge/Or/Vert','Bleu/Or'], images:['🧣'], badge:'nouveau', note:4.4, ventes:38, vedette:false, actif:true, dateAjout:'2025-01-10' },
        { id:'PRD-008', nom:'Veste Ankara Moderne', desc:'Veste courte en tissu Ankara pour un look urban-africain. Doublure intérieure, fermeture à boutons recouverts.', cat:'vestes', prix:52, prixPromo:42, stock:9, tailles:['XS','S','M','L','XL'], couleurs:['Multicolore vif','Bordeaux/Or'], images:['🧥'], badge:'soldes', note:4.6, ventes:29, vedette:false, actif:true, dateAjout:'2024-12-28' },
      ],
      clients: [
        { id:'CLT-001', prenom:'Marie',     nom:'Kabongo',  email:'marie.k@email.com',      tel:'+243812340001', score:91, statut:'vip',     commandes:18, depense:520, dateInscription:'2024-06-12', signalements:[], notes:'' },
        { id:'CLT-002', prenom:'Aimée',     nom:'Mutombo',  email:'aimee.m@email.com',       tel:'+243812340002', score:78, statut:'normal',  commandes:11, depense:310, dateInscription:'2024-08-01', signalements:[], notes:'' },
        { id:'CLT-003', prenom:'Amina',     nom:'Diallo',   email:'amina.d@email.com',       tel:'+243812340003', score:62, statut:'normal',  commandes:7,  depense:195, dateInscription:'2024-09-15', signalements:[], notes:'' },
        { id:'CLT-004', prenom:'Patrick',   nom:'Kalala',   email:'patrick.k@email.com',     tel:'+243812340004', score:15, statut:'bloque',  commandes:2,  depense:42,  dateInscription:'2024-11-20', signalements:[{code:'CLIENT À ÉVITER',date:'2024-12-10',impact:-20},{code:'PAIEMENT SUSPECT',date:'2024-12-18',impact:-15}], notes:'Client à surveiller' },
        { id:'CLT-005', prenom:'Cédric',    nom:'Tshimba',  email:'cedric.t@email.com',      tel:'+243812340005', score:88, statut:'vip',     commandes:22, depense:680, dateInscription:'2024-05-03', signalements:[], notes:'Très bon client, VIP' },
        { id:'CLT-006', prenom:'Josephine', nom:'Lukeba',   email:'josephine.l@email.com',   tel:'+243812340006', score:42, statut:'suspect', commandes:4,  depense:110, dateInscription:'2024-10-08', signalements:[{code:'ANNULE COMMANDES',date:'2025-01-05',impact:-8}], notes:'' },
      ],
      commandes: [
        { id:'CMD-001', ref:'CMD-0001', clientId:'CLT-001', client:'Marie Kabongo',    produits:[{nom:'Robe Wax Élégance',qte:1,prix:28}], statut:'livree',      total:28,  paiement:'airtel',   date:'2025-01-10', adresse:'45 Av. Kasa-Vubu, Gombe', notes:'' },
        { id:'CMD-002', ref:'CMD-0002', clientId:'CLT-002', client:'Aimée Mutombo',   produits:[{nom:'Boubou Grand Occasion',qte:1,prix:68}], statut:'en_livraison', total:68, paiement:'airtel',  date:'2025-01-12', adresse:'12 Av. Sendwe, Limete', notes:'' },
        { id:'CMD-003', ref:'CMD-0003', clientId:'CLT-003', client:'Amina Diallo',    produits:[{nom:'Ensemble Bogolan',qte:1,prix:35}], statut:'en_attente',  total:55,  paiement:'airtel',   date:'2025-01-14', adresse:'7 Av. du Commerce, Barumbu', notes:'Prière livrer le matin' },
        { id:'CMD-004', ref:'CMD-0004', clientId:'CLT-005', client:'Cédric Tshimba',  produits:[{nom:'Robe Cérémonie Royale',qte:1,prix:95}], statut:'en_attente', total:95, paiement:'airtel',  date:'2025-01-15', adresse:'23 Av. Patrice Lumumba, Kalamu', notes:'' },
        { id:'CMD-005', ref:'CMD-0005', clientId:'CLT-006', client:'Josephine Lukeba',produits:[{nom:'Chemise Wax Homme',qte:1,prix:32}], statut:'annulee',     total:32,  paiement:'livraison',date:'2025-01-08', adresse:'99 Av. Kimbanguiste, Lemba', notes:'Annulée par client' },
      ],
      paiements: [
        { id:'PAY-001', cmdId:'CMD-004', client:'Cédric Tshimba',    montant:95, mode:'airtel', statut:'en_attente', preuve:'preuve_004.jpg', date:'2025-01-15' },
        { id:'PAY-002', cmdId:'CMD-003', client:'Amina Diallo',      montant:55, mode:'airtel', statut:'en_attente', preuve:'preuve_003.jpg', date:'2025-01-14' },
        { id:'PAY-003', cmdId:'CMD-001', client:'Marie Kabongo',     montant:28, mode:'airtel', statut:'valide',     preuve:'preuve_001.jpg', date:'2025-01-10' },
        { id:'PAY-004', cmdId:'CMD-002', client:'Aimée Mutombo',     montant:68, mode:'airtel', statut:'valide',     preuve:'preuve_002.jpg', date:'2025-01-12' },
        { id:'PAY-005', cmdId:'CMD-005', client:'Josephine Lukeba',  montant:32, mode:'livraison', statut:'rembourse', preuve:null, date:'2025-01-08' },
      ],
      panier: [],
      favoris: [],
      user: null,
      auth: false,
    };
  },
};

/* ════════════════════════════════
   AUTH
════════════════════════════════ */
const Auth = {
  comptes: [
    { id:'u1', prenom:'Germain', nom:'Bunani', email:'mugishobunani@gmail.com', mdp:'Admin2025!', role:'super_admin', initiales:'GB' },
    { id:'u2', prenom:'Sophie',  nom:'Lunda',  email:'sophie@irene.cd',          mdp:'Admin123',   role:'admin',       initiales:'SL' },
    { id:'u3', prenom:'Jean',    nom:'Mukeba', email:'jean@email.com',            mdp:'Client123',  role:'client',      initiales:'JM' },
  ],

  connecter(email, mdp) {
    const c = this.comptes.find(x => x.email.toLowerCase() === email.toLowerCase() && x.mdp === mdp);
    if (c) {
      const { mdp: _, ...safe } = c;
      Store.setState(s => ({...s, user: safe, auth: true}));
      return { ok: true, user: safe };
    }
    return { ok: false, msg: 'Email ou mot de passe incorrect.' };
  },
  deconnecter()   { Store.setState(s => ({...s, user: null, auth: false})); },
  get()           { return Store.getState().user; },
  estConnecte()   { return !!Store.getState().auth; },
  estAdmin()      { const u = this.get(); return u && ['admin','super_admin'].includes(u.role); },
  estSuperAdmin() { const u = this.get(); return u?.role === 'super_admin'; },

  garder(url = 'pages/connexion.html') {
    if (!this.estConnecte()) { window.location.href = url; return true; }
    return false;
  },
  garderAdmin(url = '../index.html') {
    if (!this.estAdmin()) { window.location.href = url; return true; }
    return false;
  },
};

/* ════════════════════════════════
   CRUD PRODUITS
════════════════════════════════ */
const Produits = {
  tous()       { return Store.getState().produits; },
  actifs()     { return this.tous().filter(p => p.actif); },
  vedettes()   { return this.actifs().filter(p => p.vedette); },
  parCat(cat)  { return this.actifs().filter(p => p.cat === cat); },
  parId(id)    { return this.tous().find(p => p.id === id); },

  ajouter(data) {
    const id = 'PRD-' + String(Date.now()).slice(-6);
    const prod = { id, dateAjout: new Date().toISOString(), actif: true, ventes: 0, note: 0, ...data };
    Store.setState(s => ({...s, produits: [...s.produits, prod]}));
    Notif.show('Produit ajouté', `"${prod.nom}" a été ajouté au catalogue.`, 'success');
    return prod;
  },

  modifier(id, data) {
    Store.setState(s => ({...s, produits: s.produits.map(p => p.id === id ? {...p, ...data} : p)}));
    Notif.show('Produit modifié', 'Les modifications ont été enregistrées.', 'success');
  },

  supprimer(id) {
    const p = this.parId(id);
    Store.setState(s => ({...s, produits: s.produits.map(x => x.id === id ? {...x, actif: false} : x)}));
    Notif.show('Produit désactivé', `"${p?.nom}" a été retiré du catalogue.`, 'info');
  },

  restaurer(id) {
    Store.setState(s => ({...s, produits: s.produits.map(x => x.id === id ? {...x, actif: true} : x)}));
    Notif.show('Produit restauré', 'Le produit est à nouveau visible.', 'success');
  },

  stats() {
    const prods = this.tous();
    return {
      total:    prods.filter(p => p.actif).length,
      rupture:  prods.filter(p => p.actif && p.stock === 0).length,
      faible:   prods.filter(p => p.actif && p.stock > 0 && p.stock <= 5).length,
      prixMoyen: (prods.reduce((s, p) => s + (p.prixPromo || p.prix), 0) / prods.length).toFixed(2),
    };
  },
};

/* ════════════════════════════════
   CRUD CLIENTS
════════════════════════════════ */
const Clients = {
  tous()     { return Store.getState().clients; },
  parId(id)  { return this.tous().find(c => c.id === id); },
  parStatut(s) { return s === 'tous' ? this.tous() : this.tous().filter(c => c.statut === s); },

  ajouter(data) {
    const id = 'CLT-' + String(Date.now()).slice(-6);
    const client = { id, dateInscription: new Date().toISOString().split('T')[0], signalements: [], notes: '', score: 50, statut: 'normal', commandes: 0, depense: 0, ...data };
    Store.setState(s => ({...s, clients: [...s.clients, client]}));
    Notif.show('Client ajouté', `${client.prenom} ${client.nom} a été créé.`, 'success');
    return client;
  },

  modifier(id, data) {
    Store.setState(s => ({...s, clients: s.clients.map(c => c.id === id ? {...c, ...data} : c)}));
    Notif.show('Client modifié', 'Le profil a été mis à jour.', 'success');
  },

  supprimer(id) {
    const c = this.parId(id);
    Store.setState(s => ({...s, clients: s.clients.filter(x => x.id !== id)}));
    Notif.show('Client supprimé', `${c?.prenom} ${c?.nom} a été supprimé.`, 'info');
  },

  signaler(clientId, code, impact) {
    Store.setState(s => ({...s, clients: s.clients.map(c => {
      if (c.id !== clientId) return c;
      const nouveauScore = Math.max(0, Math.min(100, c.score + impact));
      const statut = nouveauScore >= 80 ? 'vip' : nouveauScore >= 50 ? 'normal' : nouveauScore >= 25 ? 'suspect' : 'bloque';
      return {...c, score: nouveauScore, statut, signalements: [...c.signalements, {code, date: new Date().toISOString().split('T')[0], impact}]};
    })}));
    Notif.show('Signalement enregistré', `Score mis à jour (${impact > 0 ? '+' : ''}${impact} pts).`, impact > 0 ? 'success' : 'warning');
  },

  bloquer(id)   { this.modifier(id, {statut:'bloque', score: 0}); Notif.show('Client bloqué', 'Le client ne peut plus commander.', 'error'); },
  debloquer(id) { this.modifier(id, {statut:'normal', score: 50}); Notif.show('Client débloqué', 'Le client peut à nouveau commander.', 'success'); },

  stats() {
    const cl = this.tous();
    return {
      total: cl.length,
      vip:   cl.filter(c => c.statut === 'vip').length,
      bloque: cl.filter(c => c.statut === 'bloque').length,
      scoreMoyen: Math.round(cl.reduce((s, c) => s + c.score, 0) / cl.length),
    };
  },
};

/* ════════════════════════════════
   CRUD COMMANDES
════════════════════════════════ */
const Commandes = {
  toutes()   { return Store.getState().commandes; },
  parId(id)  { return this.toutes().find(c => c.id === id); },
  parStatut(s) { return s === 'tous' ? this.toutes() : this.toutes().filter(c => c.statut === s); },

  ajouter(data) {
    const nb  = this.toutes().length + 1;
    const id  = 'CMD-' + String(Date.now()).slice(-6);
    const ref = 'CMD-' + String(nb).padStart(4, '0');
    const cmd = { id, ref, date: new Date().toISOString().split('T')[0], statut: 'en_attente', notes: '', ...data };
    Store.setState(s => ({...s, commandes: [...s.commandes, cmd]}));
    Notif.show('Commande créée', `Commande ${ref} enregistrée.`, 'success');
    return cmd;
  },

  modifierStatut(id, statut) {
    Store.setState(s => ({...s, commandes: s.commandes.map(c => c.id === id ? {...c, statut} : c)}));
    Notif.show('Statut mis à jour', `Commande ${id} — ${Fmt.statutLabel(statut)}.`, 'success');
  },

  modifier(id, data) {
    Store.setState(s => ({...s, commandes: s.commandes.map(c => c.id === id ? {...c, ...data} : c)}));
  },

  supprimer(id) {
    Store.setState(s => ({...s, commandes: s.commandes.filter(c => c.id !== id)}));
    Notif.show('Commande supprimée', 'La commande a été retirée.', 'info');
  },

  stats() {
    const all = this.toutes();
    return {
      total:     all.length,
      attente:   all.filter(c => c.statut === 'en_attente').length,
      livraison: all.filter(c => c.statut === 'en_livraison').length,
      livrees:   all.filter(c => c.statut === 'livree').length,
      ca:        all.filter(c => c.statut !== 'annulee').reduce((s, c) => s + c.total, 0),
    };
  },
};

/* ════════════════════════════════
   CONFIG — CMS global
════════════════════════════════ */
const Config = {
  get()          { return Store.getState().config; },
  set(data)      {
    Store.setState(s => ({...s, config: {...s.config, ...data}}));
    Notif.show('Configuration sauvegardée', 'Les modifications sont appliquées.', 'success');
  },
  ajouterAnnonce(data) {
    const a = { id: 'ann-' + Date.now(), actif: true, ...data };
    Store.setState(s => ({...s, config: {...s.config, annonces: [...s.config.annonces, a]}}));
    Notif.show('Annonce ajoutée', 'La publicité est maintenant visible.', 'success');
    return a;
  },
  modifierAnnonce(id, data) {
    Store.setState(s => ({...s, config: {...s.config, annonces: s.config.annonces.map(a => a.id === id ? {...a, ...data} : a)}}));
  },
  supprimerAnnonce(id) {
    Store.setState(s => ({...s, config: {...s.config, annonces: s.config.annonces.filter(a => a.id !== id)}}));
    Notif.show('Annonce supprimée', '', 'info');
  },
  ajouterTemoignage(data) {
    const t = { id: 't' + Date.now(), actif: true, ...data };
    Store.setState(s => ({...s, config: {...s.config, temoignages: [...s.config.temoignages, t]}}));
    Notif.show('Témoignage ajouté', '', 'success');
    return t;
  },
  supprimerTemoignage(id) {
    Store.setState(s => ({...s, config: {...s.config, temoignages: s.config.temoignages.filter(t => t.id !== id)}}));
  },
};

/* ════════════════════════════════
   PANIER
════════════════════════════════ */
const Panier = {
  items()    { return Store.getState().panier; },
  ajouter(prodId, nom, prix, emoji) {
    const items = this.items();
    const exist = items.find(i => i.id === prodId);
    if (exist) {
      Store.setState(s => ({...s, panier: s.panier.map(i => i.id === prodId ? {...i, qte: i.qte+1} : i)}));
    } else {
      Store.setState(s => ({...s, panier: [...s.panier, {id:prodId,nom,prix,emoji,qte:1}]}));
    }
    this.majBadge();
    Notif.show('Ajouté au panier', `${nom}`, 'success');
  },
  retirer(id) {
    Store.setState(s => ({...s, panier: s.panier.filter(i => i.id !== id)}));
    this.majBadge();
  },
  vider() { Store.setState(s => ({...s, panier: []})); this.majBadge(); },
  total() { return this.items().reduce((s, i) => s + i.prix * i.qte, 0); },
  nbArticles() { return this.items().reduce((s, i) => s + i.qte, 0); },
  majBadge() {
    const n = this.nbArticles();
    document.querySelectorAll('.cart-badge').forEach(el => {
      el.textContent = n; el.style.display = n > 0 ? 'flex' : 'none';
    });
  },
};

/* ════════════════════════════════
   FAVORIS
════════════════════════════════ */
const Favoris = {
  tous()       { return Store.getState().favoris; },
  toggle(id)   {
    const favs = this.tous();
    const exists = favs.includes(id);
    Store.setState(s => ({...s, favoris: exists ? s.favoris.filter(f => f !== id) : [...s.favoris, id]}));
    Notif.show(exists ? 'Retiré des favoris' : 'Ajouté aux favoris', '', exists ? 'info' : 'success');
    return !exists;
  },
  estFavori(id) { return this.tous().includes(id); },
};

/* ════════════════════════════════
   NOTIFICATIONS
════════════════════════════════ */
const Notif = {
  _container: null,
  icons: { success:'check-circle', error:'x-circle', info:'info', warning:'alert-triangle' },

  init() {
    this._container = document.createElement('div');
    this._container.className = 'notif-container';
    document.body.appendChild(this._container);
  },

  show(title, msg, type = 'info', duration = 4000) {
    if (!this._container) this.init();
    const svgIcons = {
      success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22,4 12,14.01 9,11.01"/></svg>',
      error:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      info:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
      warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    };
    const n = document.createElement('div');
    n.className = `notif ${type}`;
    n.innerHTML = `
      <div class="notif-icon">${svgIcons[type]||svgIcons.info}</div>
      <div class="notif-body">
        <div class="notif-title">${title}</div>
        ${msg ? `<div class="notif-msg">${msg}</div>` : ''}
      </div>
      <button class="notif-close" onclick="this.parentElement.remove()">&#215;</button>`;
    this._container.appendChild(n);
    setTimeout(() => { n.style.transition='opacity 0.4s'; n.style.opacity='0'; setTimeout(()=>n.remove(),400); }, duration);
  },
};

/* ════════════════════════════════
   MODAL
════════════════════════════════ */
const Modal = {
  open(id)  { const m=document.getElementById(id); if(m){m.style.display='flex';document.body.style.overflow='hidden';} },
  close(id) { const m=document.getElementById(id); if(m){m.style.display='none';document.body.style.overflow='';} },
  closeAll() { document.querySelectorAll('.modal-overlay').forEach(m=>{m.style.display='none';}); document.body.style.overflow=''; },
};
document.addEventListener('click', e => { if(e.target.classList.contains('modal-overlay')) Modal.closeAll(); });

/* ════════════════════════════════
   FORMATAGE
════════════════════════════════ */
const Fmt = {
  prix: n => (typeof n === 'number' ? n.toFixed(2) : '0.00') + ' USD',
  nb:   n => new Intl.NumberFormat('fr-FR').format(n),
  date: d => new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}),
  dateCourt: d => new Date(d).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'}),
  initiales: (p,n) => ((p||'')[0]+(n||'')[0]).toUpperCase(),

  statutLabel(s) {
    return { en_attente:'En attente', confirmee:'Confirmée', en_preparation:'En préparation',
      en_livraison:'En livraison', livree:'Livrée', annulee:'Annulée', retournee:'Retournée', litige:'Litige' }[s] || s;
  },
  statutClass(s) {
    return { en_attente:'badge-ambre', confirmee:'badge-bleu', en_preparation:'badge-bleu',
      en_livraison:'badge-bleu', livree:'badge-vert', annulee:'badge-rouge', litige:'badge-rouge' }[s] || 'badge-neutre';
  },
  scoreStatut(score) {
    if (score >= 80) return { label:'VIP',     classe:'badge-or',    fill:'score-vip',     couleur:'var(--or-d)' };
    if (score >= 50) return { label:'Normal',  classe:'badge-vert',  fill:'score-normal',  couleur:'var(--vert-d)' };
    if (score >= 25) return { label:'Suspect', classe:'badge-ambre', fill:'score-suspect', couleur:'var(--ambre)' };
    return              { label:'Bloqué',  classe:'badge-rouge', fill:'score-blocked', couleur:'var(--rouge)' };
  },
  badgeTag(b) {
    const m = { nouveau:{c:'tag-new',l:'Nouveau'}, promo:{c:'tag-promo',l:'Promo'},
      populaire:{c:'tag-hot',l:'Populaire'}, soldes:{c:'tag-sale',l:'Soldes'},
      limite:{c:'tag-ltd',l:'Limité'}, exclusif:{c:'tag-excl',l:'Exclusif'} };
    return m[b] || null;
  },
  etoiles(note) {
    return '★'.repeat(Math.floor(note)) + (note%1>=0.5?'½':'') + ' ' + note.toFixed(1);
  },
};

/* ════════════════════════════════
   GRAPHIQUES Canvas
════════════════════════════════ */
const Graphiques = {
  barres(canvas, data, labels) {
    if (!canvas) return;
    const W = canvas.offsetWidth || canvas.width || 600;
    const H = 200;
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = W * dpr; canvas.height = H * dpr;
    canvas.style.height = H + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);
    if (!data.length) return;
    const max = Math.max(...data) * 1.18;
    const padL = 8, padB = 28, padT = 20;
    const chartH = H - padB - padT;
    const barW   = (W - padL*2) / data.length;

    // Lignes grille
    ctx.strokeStyle = 'rgba(160,138,110,0.12)';
    ctx.lineWidth   = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padL, y); ctx.stroke();
    }
    // Barres
    data.forEach((v, i) => {
      const h   = (v / max) * chartH;
      const x   = padL + i * barW + barW * 0.2;
      const w   = barW * 0.6;
      const y   = padT + chartH - h;
      const isLast = i === data.length - 1;
      // Ombre
      ctx.fillStyle = 'rgba(160,138,110,0.08)';
      this._rr(ctx, x+2, y+3, w, h, 5); ctx.fill();
      // Barre
      const g = ctx.createLinearGradient(0, y, 0, y+h);
      g.addColorStop(0, isLast ? '#B8862A' : '#C4974A');
      g.addColorStop(1, isLast ? '#7A5A10' : '#9A7030');
      ctx.fillStyle = g;
      this._rr(ctx, x, y, w, h, 5); ctx.fill();
      // Label
      ctx.fillStyle = '#B0A090'; ctx.font = '700 11px Lato,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(labels[i] || '', x + w/2, H - 7);
      // Valeur
      ctx.fillStyle = '#2A2318'; ctx.font = '700 12px Lato,sans-serif';
      ctx.fillText(v, x + w/2, y - 6);
    });
  },
  _rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h); ctx.lineTo(x,y+h); ctx.lineTo(x,y+r);
    ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath();
  },
  spark(el, data, couleur) {
    if (!el) return;
    const max = Math.max(...data);
    el.innerHTML = data.map((v, i) => {
      const h = Math.max(4, Math.round((v/max)*36));
      const last = i === data.length-1;
      return `<div class="spark-bar" style="height:${h}px;background:${last?couleur:couleur.replace(')',',0.3)')};"></div>`;
    }).join('');
  },
};

/* ════════════════════════════════
   UTILS
════════════════════════════════ */
const Utils = {
  animCounter(el, from, to, dur = 1200) {
    if (!el) return;
    const start = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now()-start)/dur);
      const e = 1 - Math.pow(1-p, 3);
      el.textContent = Math.round(from + (to-from)*e);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  },
  debounce(fn, d=300) { let t; return (...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),d);}; },
};

/* ════════════════════════════════
   COMPTE À REBOURS
════════════════════════════════ */
function startCountdown(containerId, endDateStr) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const update = () => {
    const diff = new Date(endDateStr) - new Date();
    if (diff <= 0) { el.innerHTML = '<span style="color:var(--rouge-l)">Terminé</span>'; return; }
    const j = Math.floor(diff/86400000), h = Math.floor((diff%86400000)/3600000);
    const m = Math.floor((diff%3600000)/60000), s = Math.floor((diff%60000)/1000);
    ['j','h','m','s'].forEach((u,i) => {
      const vEl = el.querySelector(`.cd-${u}`);
      if (vEl) vEl.textContent = String([j,h,m,s][i]).padStart(2,'0');
    });
  };
  update(); setInterval(update, 1000);
}

/* ════════════════════════════════
   SCROLL / NAV
════════════════════════════════ */
window.addEventListener('scroll', () => {
  document.querySelector('.nav')?.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

/* ════════════════════════════════
   INIT
════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  Notif.init();
  Panier.majBadge();
  const splash = document.getElementById('splash');
  if (splash) {
    setTimeout(() => {
      splash.style.opacity = '0'; splash.style.transition = 'opacity 0.5s';
      setTimeout(() => splash.remove(), 520);
    }, 1900);
  }
});
