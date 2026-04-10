-- ══════════════════════════════════════════════════════════════════
--  IRENE HABILLEMENT — Données initiales (Seed)
--  Exécuter après schema.sql :
--  psql -d irene_habillement -f database/seed.sql
-- ══════════════════════════════════════════════════════════════════

-- ─── Configuration ────────────────────────────────────────────────
INSERT INTO configuration (cle, valeur, description) VALUES
  ('nom_boutique',       '"Irene Habillement"',          'Nom de la boutique'),
  ('slogan',             '"La mode africaine dans toute sa splendeur"', 'Slogan'),
  ('airtel_numero',      '"+243991276769"',               'Numéro Airtel Money'),
  ('whatsapp_support',   '"+243991276769"',               'WhatsApp support client'),
  ('email_contact',      '"mugishobunani@gmail.com"',     'Email de contact'),
  ('ville_livraison',    '"Kinshasa, RDC"',               'Ville principale'),
  ('frais_livraison',    '3.00',                          'Frais livraison Kinshasa (USD)'),
  ('score_min_commande', '25',                            'Score minimum pour commander'),
  ('score_vip',          '80',                            'Seuil statut VIP'),
  ('score_suspect',      '50',                            'Seuil statut suspect'),
  ('soldes_actives',     'false',                         'Soldes globales'),
  ('delai_validation_pmt','120',                          'Délai validation paiement (min)'),
  ('monnaie',            '"USD"',                         'Monnaie principale'),
  ('hero_titre',         '"La mode africaine dans toute sa"', 'Texte hero'),
  ('hero_titre_em',      '"splendeur"',                   'Mot en italique hero'),
  ('banniere_active',    'true',                          'Bannière promo active'),
  ('banniere_titre',     '"Soldes de Janvier"',           'Titre bannière'),
  ('banniere_sous',      '"Jusqu\u0027à -40% sur une sélection exclusive"', 'Sous-titre bannière');

-- ─── Catégories ───────────────────────────────────────────────────
INSERT INTO categories (nom, slug, description, ordre) VALUES
  ('Robes',       'robes',       'Robes Wax, Bogolan et créations africaines',    1),
  ('Ensembles',   'ensembles',   'Ensembles coordonnés Wax et tissus africains',  2),
  ('Boubous',     'boubous',     'Boubous traditionnels et modernes',             3),
  ('Vestes',      'vestes',      'Vestes et manteaux en tissus africains',        4),
  ('Jupes',       'jupes',       'Jupes Wax et Bogolan pour toutes occasions',    5),
  ('Hommes',      'hommes',      'Collection homme : chemises, pantalons...',     6),
  ('Accessoires', 'accessoires', 'Foulards, sacs, bijoux africains authentiques', 7),
  ('Cérémonie',   'ceremonie',   'Tenues de prestige pour grands événements',    8);

-- ─── Super Admin : Germain Bunani ─────────────────────────────────
-- Mot de passe : Admin2025! (bcrypt rounds=12)
INSERT INTO utilisateurs (id,prenom,nom,email,telephone,mot_de_passe,role,statut,score_confiance,email_verifie) VALUES
  ('00000000-0000-0000-0000-000000000001','Germain','Bunani','mugishobunani@gmail.com','+243991276769',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMeJfQe5vA8zJqHmGKcJH7mJHe',
   'super_admin','actif',100,true);

-- Admin demo : Sophie Lunda — mot de passe : Admin123
INSERT INTO utilisateurs (id,prenom,nom,email,telephone,mot_de_passe,role,statut,score_confiance,email_verifie) VALUES
  ('00000000-0000-0000-0000-000000000002','Sophie','Lunda','sophie@irene.cd','+243812000002',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMeJfQe5vA8zJqHmGKcJH7mJHe',
   'admin','actif',100,true);

-- Clients demo
INSERT INTO utilisateurs (prenom,nom,email,telephone,mot_de_passe,role,score_confiance,statut,total_commandes,total_depense) VALUES
  ('Marie',    'Kabongo', 'marie.k@email.com',     '+243812340001','$2b$12$hash1','client',91,'actif',18,520.00),
  ('Aimée',    'Mutombo', 'aimee.m@email.com',     '+243812340002','$2b$12$hash2','client',78,'actif',11,310.00),
  ('Amina',    'Diallo',  'amina.d@email.com',     '+243812340003','$2b$12$hash3','client',62,'actif',7, 195.00),
  ('Patrick',  'Kalala',  'patrick.k@email.com',   '+243812340004','$2b$12$hash4','client',15,'bloque',2, 42.00),
  ('Cédric',   'Tshimba', 'cedric.t@email.com',    '+243812340005','$2b$12$hash5','client',88,'actif',22,680.00),
  ('Josephine','Lukeba',  'josephine.l@email.com', '+243812340006','$2b$12$hash6','client',42,'actif',4, 110.00);

-- ─── Produits ─────────────────────────────────────────────────────
INSERT INTO produits (nom,description,categorie,prix,prix_promo,stock,tailles,couleurs,images,badge,note_moyenne,nb_avis,total_ventes,en_vedette) VALUES
  ('Robe Wax Élégance Kinshasa',  'Magnifique robe en tissu Wax 100% authentique. Coupe moderne et flatteuse. Tissu hollandais de qualité supérieure.',              'robes',      28.00, NULL,  24,'["XS","S","M","L","XL"]',      '["Multicolore","Rouge/Or","Bleu/Or"]', '["👗"]','nouveau',  4.8,12,42,true),
  ('Ensemble Bogolan Premium',    'Ensemble deux pièces en tissu Bogolan artisanal. Teinture végétale naturelle, motifs traditionnels maliens. Fait main.',           'ensembles',  45.00, 35.00, 12,'["S","M","L","XL"]',           '["Marron/Blanc","Noir/Beige"]',       '["👔"]','promo',    4.6,8, 67,true),
  ('Boubou Grand Occasion Or',    'Boubou de prestige pour mariages. Broderie artisanale à l aiguille, tissu bazin riche importé.',                                   'boubous',    68.00, NULL,   5,'["S","M","L","XL","XXL"]',     '["Or/Crème","Bordeaux/Or"]',          '["🥻"]','populaire',4.9,18,89,true),
  ('Jupe Bogolan Artisanale',     'Jupe mi-longue en tissu Bogolan authentique. Élastique à la taille pour un confort optimal.',                                      'jupes',      22.00, NULL,   0,'["XS","S","M","L","XL"]',      '["Marron naturel"]',                  '["🩱"]', NULL,      4.5,6, 31,false),
  ('Chemise Wax Homme Business',  'Chemise élégante en tissu Wax pour hommes. Coupe cintrée moderne, parfaite pour un look afro-business.',                          'hommes',     32.00, 25.00, 18,'["S","M","L","XL","XXL"]',     '["Bleu/Blanc","Noir/Or"]',            '["👕"]','promo',    4.7,14,54,true),
  ('Robe de Cérémonie Royale',    'Robe exception en soie et tissu Kente. Broderies en perles et fils d or. Pour les grandes occasions : mariages, réceptions.',     'ceremonie',  95.00, NULL,   8,'["XS","S","M","L"]',           '["Or/Bordeaux","Argent/Bleu"]',       '["👘"]','limite',   5.0,7, 22,true),
  ('Foulard Kente Luxe',          'Foulard en tissu Kente authentique du Ghana. Tissage traditionnel à la main, couleurs vives résistantes.',                        'accessoires',18.00, NULL,  30,'["unique"]',                   '["Rouge/Or/Vert","Bleu/Or"]',         '["🧣"]','nouveau',  4.4,9, 38,false),
  ('Veste Ankara Moderne',        'Veste courte en tissu Ankara pour un look urban-africain. Doublure intérieure, fermeture à boutons recouverts.',                  'vestes',     52.00, 42.00,  9,'["XS","S","M","L","XL"]',      '["Multicolore vif","Bordeaux/Or"]',   '["🧥"]','soldes',   4.6,5, 29,false);

-- ─── Alertes initiales ────────────────────────────────────────────
INSERT INTO alertes_systeme (type,titre,message,severite,entite_type) VALUES
  ('stock_rupture','Rupture de stock — Jupe Bogolan Artisanale','0 unité disponible. Réapprovisionnement urgent.','critique','produit'),
  ('stock_faible', 'Stock faible — Boubou Grand Occasion Or',  '5 unités restantes. Réapprovisionnement recommandé.','avertis','produit'),
  ('bienvenue',    'Système Irene Habillement v3.0 initialisé', 'Toutes les tables et données de base sont en place.','info',NULL);

-- ─── Log initial ──────────────────────────────────────────────────
INSERT INTO logs_activite (utilisateur_id,action,details) VALUES
  ('00000000-0000-0000-0000-000000000001','INITIALISATION',
   '{"message":"Base de données Irene Habillement v3.0 initialisée avec succès","timestamp":"2025-01-01T00:00:00Z"}');
