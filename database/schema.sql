-- ══════════════════════════════════════════════════════════════════
--  IRENE HABILLEMENT — Schéma Base de Données PostgreSQL v3.0
--  Exécuter : psql -d irene_habillement -f database/schema.sql
-- ══════════════════════════════════════════════════════════════════

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- ─── Types énumérés ──────────────────────────────────────────────
CREATE TYPE role_utilisateur   AS ENUM ('super_admin','admin','manager','support','client');
CREATE TYPE statut_utilisateur AS ENUM ('actif','inactif','bloque','suspendu','supprime');
CREATE TYPE statut_commande    AS ENUM ('en_attente','confirmee','en_preparation','en_livraison','livree','annulee','retournee','litige');
CREATE TYPE mode_paiement      AS ENUM ('airtel_money','vodacom_mpesa','orange_money','carte_bancaire','livraison','autre');
CREATE TYPE statut_paiement    AS ENUM ('en_attente','valide','refuse','rembourse','expire');
CREATE TYPE code_signalement   AS ENUM ('negocie_trop','annule_commandes','client_serieux','client_a_eviter','paiement_suspect','adresse_fausse','communication_aggressive','acheteur_fidele');
CREATE TYPE badge_produit      AS ENUM ('nouveau','promo','populaire','soldes','limite','exclusif');
CREATE TYPE severite_alerte    AS ENUM ('info','avertis','critique');

-- ─── TABLE : utilisateurs ────────────────────────────────────────
CREATE TABLE utilisateurs (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prenom                VARCHAR(80)  NOT NULL,
  nom                   VARCHAR(80)  NOT NULL,
  email                 VARCHAR(180) NOT NULL UNIQUE,
  telephone             VARCHAR(30)  NOT NULL,
  mot_de_passe          VARCHAR(255) NOT NULL,
  role                  role_utilisateur NOT NULL DEFAULT 'client',
  statut                statut_utilisateur NOT NULL DEFAULT 'actif',
  avatar_url            VARCHAR(500),
  adresse_livraison     TEXT,
  ville                 VARCHAR(100) DEFAULT 'Kinshasa',
  commune               VARCHAR(100),
  notes_internes        TEXT,
  score_confiance       SMALLINT NOT NULL DEFAULT 50 CHECK (score_confiance BETWEEN 0 AND 100),
  total_commandes       INTEGER NOT NULL DEFAULT 0,
  total_depense         NUMERIC(12,2) NOT NULL DEFAULT 0,
  dernier_achat         TIMESTAMPTZ,
  refresh_token         TEXT,
  tentatives_connexion  SMALLINT NOT NULL DEFAULT 0,
  bloque_jusqu_au       TIMESTAMPTZ,
  derniere_connexion    TIMESTAMPTZ,
  email_verifie         BOOLEAN NOT NULL DEFAULT false,
  token_verification    VARCHAR(100),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email    ON utilisateurs(email);
CREATE INDEX idx_users_role     ON utilisateurs(role);
CREATE INDEX idx_users_statut   ON utilisateurs(statut);
CREATE INDEX idx_users_score    ON utilisateurs(score_confiance);
CREATE INDEX idx_users_tel      ON utilisateurs(telephone);
CREATE INDEX idx_users_nom      ON utilisateurs USING gin(to_tsvector('french', prenom||' '||nom));

-- ─── TABLE : signalements_clients ────────────────────────────────
CREATE TABLE signalements_clients (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id    UUID NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  admin_id     UUID NOT NULL REFERENCES utilisateurs(id),
  code         code_signalement NOT NULL,
  commentaire  TEXT,
  impact_score SMALLINT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_sig_client ON signalements_clients(client_id);

-- ─── TABLE : categories ──────────────────────────────────────────
CREATE TABLE categories (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nom         VARCHAR(100) NOT NULL UNIQUE,
  slug        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  image_url   VARCHAR(500),
  ordre       SMALLINT NOT NULL DEFAULT 0,
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── TABLE : produits ────────────────────────────────────────────
CREATE TABLE produits (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nom             VARCHAR(200) NOT NULL,
  description     TEXT,
  categorie       VARCHAR(100) NOT NULL,
  prix            NUMERIC(10,2) NOT NULL CHECK (prix > 0),
  prix_promo      NUMERIC(10,2) CHECK (prix_promo IS NULL OR (prix_promo > 0 AND prix_promo < prix)),
  stock           INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  stock_minimum   INTEGER NOT NULL DEFAULT 5,
  tailles         JSONB NOT NULL DEFAULT '[]',
  couleurs        JSONB NOT NULL DEFAULT '[]',
  images          JSONB NOT NULL DEFAULT '[]',
  badge           badge_produit,
  note_moyenne    NUMERIC(3,2) NOT NULL DEFAULT 0 CHECK (note_moyenne BETWEEN 0 AND 5),
  nb_avis         INTEGER NOT NULL DEFAULT 0,
  total_ventes    INTEGER NOT NULL DEFAULT 0,
  en_vedette      BOOLEAN NOT NULL DEFAULT false,
  actif           BOOLEAN NOT NULL DEFAULT true,
  slug            VARCHAR(250) UNIQUE,
  reference       VARCHAR(50) UNIQUE,
  poids_grammes   INTEGER,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_prod_cat     ON produits(categorie);
CREATE INDEX idx_prod_actif   ON produits(actif);
CREATE INDEX idx_prod_badge   ON produits(badge);
CREATE INDEX idx_prod_stock   ON produits(stock);
CREATE INDEX idx_prod_vedette ON produits(en_vedette) WHERE en_vedette=true;
CREATE INDEX idx_prod_search  ON produits USING gin(to_tsvector('french', nom||' '||COALESCE(description,'')));

-- ─── TABLE : commandes ───────────────────────────────────────────
CREATE TABLE commandes (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reference         VARCHAR(20) NOT NULL UNIQUE,
  client_id         UUID NOT NULL REFERENCES utilisateurs(id),
  statut            statut_commande NOT NULL DEFAULT 'en_attente',
  sous_total        NUMERIC(12,2) NOT NULL,
  frais_livraison   NUMERIC(8,2) NOT NULL DEFAULT 3.00,
  remise            NUMERIC(8,2) NOT NULL DEFAULT 0,
  total             NUMERIC(12,2) NOT NULL,
  adresse_livraison TEXT NOT NULL,
  commune_livraison VARCHAR(100),
  ville_livraison   VARCHAR(100) NOT NULL DEFAULT 'Kinshasa',
  instructions_liv  TEXT,
  livreur_nom       VARCHAR(150),
  livreur_tel       VARCHAR(30),
  mode_paiement     mode_paiement NOT NULL,
  paiement_valide   BOOLEAN NOT NULL DEFAULT false,
  notes_client      TEXT,
  notes_admin       TEXT,
  confirme_le       TIMESTAMPTZ,
  livre_le          TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cmd_client  ON commandes(client_id);
CREATE INDEX idx_cmd_statut  ON commandes(statut);
CREATE INDEX idx_cmd_ref     ON commandes(reference);
CREATE INDEX idx_cmd_date    ON commandes(created_at DESC);

-- ─── TABLE : lignes_commande ─────────────────────────────────────
CREATE TABLE lignes_commande (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  commande_id   UUID NOT NULL REFERENCES commandes(id) ON DELETE CASCADE,
  produit_id    UUID NOT NULL REFERENCES produits(id),
  nom_produit   VARCHAR(200) NOT NULL,
  prix_unitaire NUMERIC(10,2) NOT NULL,
  quantite      INTEGER NOT NULL DEFAULT 1 CHECK (quantite > 0),
  taille        VARCHAR(20),
  couleur       VARCHAR(50),
  sous_total    NUMERIC(12,2) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_lc_cmd  ON lignes_commande(commande_id);
CREATE INDEX idx_lc_prod ON lignes_commande(produit_id);

-- ─── TABLE : paiements ───────────────────────────────────────────
CREATE TABLE paiements (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  commande_id   UUID NOT NULL REFERENCES commandes(id),
  mode          mode_paiement NOT NULL,
  montant       NUMERIC(12,2) NOT NULL,
  statut        statut_paiement NOT NULL DEFAULT 'en_attente',
  reference_ext VARCHAR(100),
  preuve_url    VARCHAR(500),
  note          TEXT,
  valide_par    UUID REFERENCES utilisateurs(id),
  valide_le     TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_pay_cmd    ON paiements(commande_id);
CREATE INDEX idx_pay_statut ON paiements(statut);
CREATE INDEX idx_pay_date   ON paiements(created_at DESC);

-- ─── TABLE : avis_produits ───────────────────────────────────────
CREATE TABLE avis_produits (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  produit_id  UUID NOT NULL REFERENCES produits(id) ON DELETE CASCADE,
  client_id   UUID NOT NULL REFERENCES utilisateurs(id),
  commande_id UUID REFERENCES commandes(id),
  note        SMALLINT NOT NULL CHECK (note BETWEEN 1 AND 5),
  commentaire TEXT,
  valide      BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(produit_id, client_id)
);
CREATE INDEX idx_avis_prod ON avis_produits(produit_id);

-- ─── TABLE : configuration ───────────────────────────────────────
CREATE TABLE configuration (
  cle         VARCHAR(100) PRIMARY KEY,
  valeur      TEXT NOT NULL,
  description VARCHAR(300),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── TABLE : alertes_systeme ─────────────────────────────────────
CREATE TABLE alertes_systeme (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type        VARCHAR(50) NOT NULL,
  titre       VARCHAR(200) NOT NULL,
  message     TEXT,
  severite    severite_alerte NOT NULL DEFAULT 'info',
  entite_type VARCHAR(50),
  entite_id   UUID,
  lue         BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_alertes_lue ON alertes_systeme(lue) WHERE lue=false;

-- ─── TABLE : logs_activite ───────────────────────────────────────
CREATE TABLE logs_activite (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  utilisateur_id  UUID REFERENCES utilisateurs(id),
  action          VARCHAR(100) NOT NULL,
  entite_type     VARCHAR(50),
  entite_id       UUID,
  details         JSONB,
  ip              VARCHAR(45),
  user_agent      VARCHAR(500),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_logs_user ON logs_activite(utilisateur_id);
CREATE INDEX idx_logs_date ON logs_activite(created_at DESC);
CREATE INDEX idx_logs_act  ON logs_activite(action);

-- ─── FONCTION : updated_at auto ──────────────────────────────────
CREATE OR REPLACE FUNCTION maj_updated_at()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trig_users_upd   BEFORE UPDATE ON utilisateurs  FOR EACH ROW EXECUTE FUNCTION maj_updated_at();
CREATE TRIGGER trig_prods_upd   BEFORE UPDATE ON produits      FOR EACH ROW EXECUTE FUNCTION maj_updated_at();
CREATE TRIGGER trig_cmds_upd    BEFORE UPDATE ON commandes     FOR EACH ROW EXECUTE FUNCTION maj_updated_at();
CREATE TRIGGER trig_pays_upd    BEFORE UPDATE ON paiements     FOR EACH ROW EXECUTE FUNCTION maj_updated_at();

-- ─── TRIGGER : référence commande auto ───────────────────────────
CREATE OR REPLACE FUNCTION gen_ref_commande()
RETURNS TRIGGER AS $$
DECLARE nb INTEGER;
BEGIN
  SELECT COUNT(*)+1 INTO nb FROM commandes;
  NEW.reference := 'CMD-' || LPAD(nb::TEXT, 4, '0');
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trig_gen_ref BEFORE INSERT ON commandes FOR EACH ROW EXECUTE FUNCTION gen_ref_commande();

-- ─── TRIGGER : note produit après avis ───────────────────────────
CREATE OR REPLACE FUNCTION maj_note_produit()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE produits SET
    note_moyenne = COALESCE((SELECT AVG(note)::NUMERIC(3,2) FROM avis_produits WHERE produit_id=NEW.produit_id AND valide=true), 0),
    nb_avis      = (SELECT COUNT(*) FROM avis_produits WHERE produit_id=NEW.produit_id AND valide=true)
  WHERE id = NEW.produit_id;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trig_note_prod AFTER INSERT OR UPDATE ON avis_produits FOR EACH ROW EXECUTE FUNCTION maj_note_produit();

-- ─── TRIGGER : score client après commande livrée ────────────────
CREATE OR REPLACE FUNCTION maj_stats_client()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.statut='livree' AND (OLD.statut IS NULL OR OLD.statut<>'livree') THEN
    UPDATE utilisateurs SET
      total_commandes = total_commandes+1,
      total_depense   = total_depense+NEW.total,
      dernier_achat   = NOW(),
      score_confiance = LEAST(100, score_confiance+3)
    WHERE id = NEW.client_id;
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trig_stats_client AFTER INSERT OR UPDATE ON commandes FOR EACH ROW EXECUTE FUNCTION maj_stats_client();

-- ─── TRIGGER : alerte stock faible ───────────────────────────────
CREATE OR REPLACE FUNCTION alerte_stock()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.stock <= 5 AND NEW.stock > 0 AND (OLD.stock > 5 OR OLD.stock IS NULL) THEN
    INSERT INTO alertes_systeme (type,titre,message,severite,entite_type,entite_id)
    VALUES ('stock_faible','Stock faible — '||NEW.nom,'Seulement '||NEW.stock||' unités restantes. Réapprovisionnement recommandé.','avertis','produit',NEW.id);
  END IF;
  IF NEW.stock = 0 AND OLD.stock > 0 THEN
    INSERT INTO alertes_systeme (type,titre,message,severite,entite_type,entite_id)
    VALUES ('stock_rupture','Rupture de stock — '||NEW.nom,'Le produit "'||NEW.nom||'" est en rupture totale de stock.','critique','produit',NEW.id);
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trig_alerte_stock AFTER UPDATE OF stock ON produits FOR EACH ROW EXECUTE FUNCTION alerte_stock();
