-- ============================================================
-- SpearMeet — Schéma complet tables Communauté
-- À coller dans Supabase > SQL Editor et exécuter
-- ============================================================

-- ── 0. S'assurer que profil_public existe ────────────────────
CREATE TABLE IF NOT EXISTS profil_public (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  pseudo     TEXT,
  bio        TEXT,
  niveau     TEXT,
  region     TEXT,
  avatar_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE profil_public ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "profil_public_read"  ON profil_public FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "profil_public_write" ON profil_public FOR ALL USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── 1b. Système de suivi (doit exister AVANT la RLS de temoignage) ──
CREATE TABLE IF NOT EXISTS suivi (
  follower_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  suivi_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (follower_id, suivi_id),
  CHECK (follower_id <> suivi_id)
);
ALTER TABLE suivi ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "suivi_read"   ON suivi FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "suivi_insert" ON suivi FOR INSERT WITH CHECK (auth.uid() = follower_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "suivi_delete" ON suivi FOR DELETE USING (auth.uid() = follower_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS idx_suivi_follower ON suivi (follower_id);
CREATE INDEX IF NOT EXISTS idx_suivi_suivi    ON suivi (suivi_id);

-- ── 1c. Spots favoris ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS spot_favori (
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  spot_id    UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, spot_id)
);
ALTER TABLE spot_favori ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "spot_favori_read"  ON spot_favori FOR SELECT USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "spot_favori_write" ON spot_favori FOR ALL   USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS idx_spot_favori_user ON spot_favori (user_id);

-- ── 1. Colonnes communauté sur temoignage ────────────────────
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS likes     UUID[]   DEFAULT '{}';
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN  DEFAULT FALSE;

-- Colonnes carte des spots (prises publiques géolocalisées)
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS public      BOOLEAN  DEFAULT TRUE;
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS lat         FLOAT8;
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS lon         FLOAT8;
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS spot_nom    TEXT;
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS prises      JSONB    DEFAULT '[]';
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS depth_m     FLOAT8;
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS duration_min INT;
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS comment     TEXT;
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS photo_url   TEXT;

-- Visibilité 3 niveaux (remplace le booléen public)
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS visibility TEXT DEFAULT 'public'
  CHECK (visibility IN ('public', 'friends', 'private'));

-- Rétro-compat : sync visibility ↔ public au premier passage
UPDATE temoignage SET visibility = 'public'  WHERE public = true  AND visibility IS NULL;
UPDATE temoignage SET visibility = 'private' WHERE public = false AND visibility IS NULL;

-- RLS : lecture publique OU owner OU amis (visibility='friends')
ALTER TABLE temoignage ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  DROP POLICY IF EXISTS "temoignage_read" ON temoignage;
EXCEPTION WHEN undefined_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "temoignage_read" ON temoignage FOR SELECT USING (
    visibility = 'public'
    OR auth.uid() = user_id
    OR (
      visibility = 'friends'
      AND EXISTS (
        SELECT 1 FROM suivi
        WHERE suivi.follower_id = auth.uid()
          AND suivi.suivi_id    = temoignage.user_id
      )
    )
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "temoignage_write" ON temoignage
    FOR ALL USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Index pour les requêtes carte
CREATE INDEX IF NOT EXISTS idx_temoignage_public_geo
  ON temoignage (public, lat, lon)
  WHERE public = true AND lat IS NOT NULL AND lon IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_temoignage_visibility_user
  ON temoignage (visibility, user_id, created_at DESC);

-- FK pour que le join profil_public fonctionne dans le fil d'actualité
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'temoignage_profil_fkey'
  ) THEN
    ALTER TABLE temoignage
      ADD CONSTRAINT temoignage_profil_fkey
      FOREIGN KEY (user_id) REFERENCES profil_public(user_id)
      ON DELETE SET NULL
      DEFERRABLE INITIALLY DEFERRED;
  END IF;
END $$;

-- ── 2. Discussion régionale ──────────────────────────────────
CREATE TABLE IF NOT EXISTS discussion_regionale (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id  TEXT NOT NULL,
  user_id    UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  contenu    TEXT NOT NULL CHECK (char_length(contenu) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE discussion_regionale ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "discussion_regionale_read"   ON discussion_regionale FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "discussion_regionale_insert" ON discussion_regionale FOR INSERT WITH CHECK (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "discussion_regionale_delete" ON discussion_regionale FOR DELETE USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS idx_discussion_region ON discussion_regionale (region_id, created_at DESC);

-- ── 3. Annonces Buddy de chasse ──────────────────────────────
CREATE TABLE IF NOT EXISTS buddy_annonce (
  user_id             UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  frequence           TEXT,
  regions_souhaitees  TEXT[],
  niveau_min          TEXT,
  message_intro       TEXT CHECK (char_length(message_intro) <= 500),
  visible             BOOLEAN DEFAULT TRUE,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE buddy_annonce ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "buddy_annonce_read"  ON buddy_annonce FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "buddy_annonce_write" ON buddy_annonce FOR ALL USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── 4. Conversations privées (user_a / user_b sans _id) ──────
CREATE TABLE IF NOT EXISTS conversation (
  id           TEXT PRIMARY KEY,
  user_a       UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  user_b       UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  last_message TEXT,
  last_at      TIMESTAMPTZ DEFAULT NOW(),
  unread_a     INT DEFAULT 0,
  unread_b     INT DEFAULT 0,
  CONSTRAINT conv_unique UNIQUE (user_a, user_b)
);
ALTER TABLE conversation ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "conversation_participants" ON conversation
    FOR ALL USING (auth.uid() IN (user_a, user_b));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS idx_conv_user_a ON conversation (user_a, last_at DESC);
CREATE INDEX IF NOT EXISTS idx_conv_user_b ON conversation (user_b, last_at DESC);

-- ── 5. Messages privés ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS message_prive (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id TEXT REFERENCES conversation(id) ON DELETE CASCADE,
  sender_id       UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  contenu         TEXT NOT NULL CHECK (char_length(contenu) BETWEEN 1 AND 2000),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE message_prive ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "message_prive_participants" ON message_prive
    FOR ALL USING (
      EXISTS (
        SELECT 1 FROM conversation c
        WHERE c.id = conversation_id
          AND auth.uid() IN (c.user_a, c.user_b)
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS idx_msg_conv ON message_prive (conversation_id, created_at ASC);

-- ── 6. Spots chasseurs (Par spot — BuddyChasse) ─────────────
CREATE TABLE IF NOT EXISTS spot_chasseur (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  lat        FLOAT8 NOT NULL,
  lon        FLOAT8 NOT NULL,
  message    TEXT CHECK (char_length(message) <= 300),
  visible    BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE spot_chasseur ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY "spot_chasseur_read"  ON spot_chasseur FOR SELECT USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE POLICY "spot_chasseur_write" ON spot_chasseur FOR ALL USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── 7. Realtime (ignore si déjà membre) ─────────────────────
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE discussion_regionale; EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE message_prive;         EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE conversation;           EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE temoignage;             EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE suivi;                  EXCEPTION WHEN others THEN NULL; END $$;
