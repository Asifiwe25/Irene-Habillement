# Irene Habillement — Système Web Enterprise v3.0

Marketplace mode premium · Kinshasa, République Démocratique du Congo

---

## Structure du projet

```
irene-habillement/
├── frontend/                        Interface utilisateur
│   ├── index.html                   Page d'accueil (homepage)
│   ├── assets/
│   │   └── logo.svg                 Logo SVG créé sur mesure
│   ├── css/
│   │   └── design-system.css        Système de design complet
│   ├── js/
│   │   └── app.js                   Store réactif + CRUD + Auth
│   └── pages/
│       ├── connexion.html           Page connexion / inscription
│       └── dashboard.html           Dashboard admin complet
│
├── backend/                         API Node.js + Express
│   ├── server.js                    Serveur principal
│   ├── package.json                 Dépendances
│   ├── .env.example                 Variables d'environnement
│   ├── config/
│   │   └── db.js                    Pool PostgreSQL
│   ├── middleware/
│   │   └── auth.js                  JWT + Rôles RBAC
│   └── routes/
│       ├── auth.js                  Authentification complète
│       ├── produits.js              CRUD produits + stats
│       ├── commandes.js             CRUD commandes + statuts
│       ├── clients.js               Gestion clients + score
│       ├── paiements.js             Validation paiements Airtel
│       ├── admin.js                 Dashboard admin + logs
│       ├── upload.js                Upload images Cloudinary
│       ├── config.js                Configuration boutique
│       ├── analytics.js             Statistiques avancées
│       └── whatsapp.js              Webhook + envoi messages
│
└── database/
    ├── schema.sql                   Schéma complet (tables, triggers, index)
    └── seed.sql                     Données initiales
```

---

## Installation rapide (Frontend uniquement)

1. Extrayez le ZIP
2. Ouvrez `frontend/index.html` dans Chrome ou Edge
3. Pour le dashboard : `frontend/pages/connexion.html`

Comptes de démonstration :

| Rôle        | Email                      | Mot de passe |
|-------------|----------------------------|--------------|
| Super Admin | mugishobunani@gmail.com    | Admin2025!   |
| Admin       | sophie@irene.cd            | Admin123     |
| Client      | jean@email.com             | Client123    |

---

## Installation complète avec Backend

### Prérequis
- Node.js 18+
- PostgreSQL 14+
- (optionnel) Redis, Cloudinary

### Étapes

**1. Cloner / Extraire le projet**

**2. Configurer le backend**
```bash
cd backend
cp .env.example .env
# Remplir les variables dans .env
npm install
```

**3. Initialiser la base de données**
```bash
# Créer la base PostgreSQL
createdb irene_habillement

# Initialiser le schéma
psql -d irene_habillement -f ../database/schema.sql

# Insérer les données initiales
psql -d irene_habillement -f ../database/seed.sql
```

**4. Démarrer le serveur**
```bash
npm run dev        # Développement (avec rechargement auto)
npm start          # Production
```

L'API sera disponible sur : `http://localhost:3000`

---

## API — Endpoints principaux

### Authentification
```
POST   /api/v1/auth/inscription      Créer un compte
POST   /api/v1/auth/connexion        Se connecter
POST   /api/v1/auth/deconnexion      Se déconnecter
GET    /api/v1/auth/moi              Profil de l'utilisateur connecté
POST   /api/v1/auth/rafraichir       Renouveler le token
```

### Produits
```
GET    /api/v1/produits              Liste avec filtres et pagination
GET    /api/v1/produits/:id          Détail produit
POST   /api/v1/produits              Créer produit (admin)
PUT    /api/v1/produits/:id          Modifier produit (admin)
PATCH  /api/v1/produits/:id/stock    Mettre à jour le stock (admin)
DELETE /api/v1/produits/:id          Désactiver produit (admin)
GET    /api/v1/produits/stats        Statistiques produits (admin)
```

### Commandes
```
GET    /api/v1/commandes             Liste (admin: toutes, client: les siennes)
GET    /api/v1/commandes/:id         Détail commande
POST   /api/v1/commandes             Créer commande
PATCH  /api/v1/commandes/:id/statut  Changer statut (admin)
DELETE /api/v1/commandes/:id         Supprimer (super_admin)
GET    /api/v1/commandes/stats/resume Statistiques (admin)
```

### Clients
```
GET    /api/v1/clients               Liste clients (admin)
GET    /api/v1/clients/:id           Fiche client (admin)
PATCH  /api/v1/clients/:id/statut    Bloquer / débloquer (admin)
POST   /api/v1/clients/:id/signalement Signaler un client (admin)
PATCH  /api/v1/clients/:id/notes     Notes internes (admin)
DELETE /api/v1/clients/:id           Supprimer (super_admin)
```

### Paiements
```
GET    /api/v1/paiements             Liste paiements (admin)
POST   /api/v1/paiements             Enregistrer paiement
PATCH  /api/v1/paiements/:id/valider Valider paiement (admin)
PATCH  /api/v1/paiements/:id/refuser Refuser paiement (admin)
POST   /api/v1/paiements/:id/preuve  Envoyer preuve capture
```

### Analytiques
```
GET    /api/v1/analytics/kpis        KPIs globaux (admin)
GET    /api/v1/analytics/revenus     Revenus par période (admin)
GET    /api/v1/analytics/top-produits Top 10 produits (admin)
GET    /api/v1/analytics/categories  Ventes par catégorie (admin)
```

### Admin & Système
```
GET    /api/v1/admin/dashboard       Stats dashboard (admin)
GET    /api/v1/admin/logs            Journaux activité (admin)
GET    /api/v1/admin/alertes         Alertes système (admin)
GET    /api/v1/config                Configuration boutique
PUT    /api/v1/config                Modifier configuration (admin)
POST   /api/v1/whatsapp/envoyer      Envoyer message WhatsApp (admin)
POST   /api/v1/upload/image          Uploader une image (admin)
GET    /api/v1/sante                 Santé de l'API
```

---

## Palette de couleurs

| Couleur         | Code      | Usage                |
|-----------------|-----------|----------------------|
| Blanc ivoire    | #FDFAF5   | Fond principal       |
| Beige albâtre   | #F7F2EA   | Fonds sections       |
| Beige silt      | #EFE8D8   | Fonds cartes         |
| Beige perlit    | #E6DBC8   | Bordures             |
| Or discret      | #B8862A   | Accent principal     |
| Or sombre       | #7A5A10   | Textes accent        |
| Noir chaud      | #171410   | Titres               |
| Vert sauge      | #3D7A50   | Succès               |
| Terre cuite     | #8A3030   | Erreurs              |

---

## Fonctionnalités avancées

- **Store réactif** : toute modification du dashboard est appliquée en temps réel sur la boutique
- **Score de confiance client** : algorithme 0-100 avec signalements et actions automatiques
- **Triggers PostgreSQL** : référence commande auto, note produit auto, alertes stock auto
- **RBAC** : 5 niveaux (super_admin, admin, manager, support, client)
- **WhatsApp Business** : confirmation commande, notification livraison, webhook entrant
- **Logo SVG** : créé sur mesure (cintre + silhouette robe africaine + broderies or)

---

*© 2025 Irene Habillement · Kinshasa, RDC*
