-- ============================================================
-- SpearMeet — Tables Communauté
-- À exécuter dans le SQL Editor de ton projet Supabase
-- ============================================================

-- ── 1. Discussion régionale ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS discussion_regionale (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  region_id  TEXT NOT NULL,        -- ex: 'paca', 'bretagne_n'…
  user_id    UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  contenu    TEXT NOT NULL CHECK (char_length(contenu) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE discussion_regionale ENABLE ROW LEVEL SECURITY;

CREATE POLICY "discussion_regionale_read"   ON discussion_regionale FOR SELECT USING (true);
CREATE POLICY "discussion_regionale_insert" ON discussion_regionale FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "discussion_regionale_delete" ON discussion_regionale FOR DELETE USING (auth.uid() = user_id);

-- Index pour requêtes par région
CREATE INDEX IF NOT EXISTS idx_discussion_region ON discussion_regionale (region_id, created_at DESC);

-- ── 2. Likes sur les témoignages (carnet public) ─────────────────
-- Ajouter la colonne likes si elle n'existe pas encore
ALTER TABLE temoignage ADD COLUMN IF NOT EXISTS likes UUID[] DEFAULT '{}';

-- ── 3. Annonces Buddy de chasse ──────────────────────────────────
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

CREATE POLICY "buddy_annonce_read"   ON buddy_annonce FOR SELECT USING (visible = true);
CREATE POLICY "buddy_annonce_own_read" ON buddy_annonce FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "buddy_annonce_write"  ON buddy_annonce FOR ALL USING (auth.uid() = user_id);

-- ── 4. Conversations privées ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS conversation (
  id           TEXT PRIMARY KEY,   -- '{user_a_id}_{user_b_id}' (IDs triés ASC)
  user_a_id    UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  user_b_id    UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  last_message TEXT,
  last_at      TIMESTAMPTZ DEFAULT NOW(),
  unread_a     INT DEFAULT 0,
  unread_b     INT DEFAULT 0,
  CONSTRAINT conv_unique UNIQUE (user_a_id, user_b_id)
);

ALTER TABLE conversation ENABLE ROW LEVEL SECURITY;

CREATE POLICY "conversation_participants" ON conversation
  FOR ALL USING (auth.uid() IN (user_a_id, user_b_id));

CREATE INDEX IF NOT EXISTS idx_conv_user_a ON conversation (user_a_id, last_at DESC);
CREATE INDEX IF NOT EXISTS idx_conv_user_b ON conversation (user_b_id, last_at DESC);

-- ── 5. Messages privés ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS message_prive (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id TEXT REFERENCES conversation(id) ON DELETE CASCADE,
  sender_id       UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  contenu         TEXT NOT NULL CHECK (char_length(contenu) BETWEEN 1 AND 2000),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE message_prive ENABLE ROW LEVEL SECURITY;

-- Seuls les participants de la conversation peuvent lire/écrire
CREATE POLICY "message_prive_participants" ON message_prive
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM conversation c
      WHERE c.id = conversation_id
        AND auth.uid() IN (c.user_a_id, c.user_b_id)
    )
  );

CREATE INDEX IF NOT EXISTS idx_msg_conv ON message_prive (conversation_id, created_at ASC);

-- ── 6. Realtime — activer les tables ────────────────────────────
-- À activer manuellement dans Supabase > Database > Replication
-- ou via la commande ci-dessous :
ALTER PUBLICATION supabase_realtime ADD TABLE discussion_regionale;
ALTER PUBLICATION supabase_realtime ADD TABLE message_prive;
ALTER PUBLICATION supabase_realtime ADD TABLE conversation;
ALTER PUBLICATION supabase_realtime ADD TABLE temoignage;
