-- ============================================================================
-- LA ODISEA — Esquema PostgreSQL / Supabase
-- Competencia deportiva anual (1 de enero al 30 de noviembre)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Clanes (5 parejas para el Torneo de Clanes + banner personalizable por sus integrantes)
CREATE TABLE IF NOT EXISTS public.teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color_accent TEXT NOT NULL DEFAULT '#C9A45C',
  banner_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS banner_url TEXT;

-- 2. Jugadores (9 participantes en General; 8 en Constructores, Ranieri con team_id NULL)
CREATE TABLE IF NOT EXISTS public.players (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  nickname TEXT NOT NULL,
  initials TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  team_id TEXT REFERENCES public.teams(id) ON UPDATE CASCADE ON DELETE SET NULL,
  avatar_url TEXT,
  drive_folder_id TEXT,
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Permitir team_id NULL si la tabla ya existía con NOT NULL
ALTER TABLE public.players ALTER COLUMN team_id DROP NOT NULL;

-- 3. Actividades (2026 habilita Dic para pruebas; desde 2027 estrictamente Ene–Nov)
CREATE TABLE IF NOT EXISTS public.activities (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('gym', 'entreno', 'correr', 'bici', 'desafio')),
  distance_km NUMERIC(6, 2),
  challenge_status TEXT CHECK (challenge_status IS NULL OR challenge_status IN ('completed', 'failed')),
  points INTEGER NOT NULL,
  date DATE NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  proof_url TEXT,
  drive_file_id TEXT,
  drive_view_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT activities_date_check CHECK (
    EXTRACT(MONTH FROM date) BETWEEN 1 AND 11
    OR EXTRACT(YEAR FROM date) = 2026
  )
);

-- Asegurar constraint actualizada si la tabla ya existía de una ejecución previa
ALTER TABLE public.activities DROP CONSTRAINT IF EXISTS activities_date_check;
ALTER TABLE public.activities ADD CONSTRAINT activities_date_check CHECK (
  EXTRACT(MONTH FROM date) BETWEEN 1 AND 11
  OR EXTRACT(YEAR FROM date) = 2026
);

CREATE INDEX IF NOT EXISTS idx_activities_player_date ON public.activities (player_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_activities_date ON public.activities (date DESC);

-- 4. Bonos Mensuales (+10 pts al 1° de cada mes; permite varios ganadores si hay empate en el 1° puesto)
CREATE TABLE IF NOT EXISTS public.monthly_bonuses (
  id TEXT PRIMARY KEY,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  player_id TEXT NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  points INTEGER NOT NULL DEFAULT 10 CHECK (points = 10),
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT monthly_bonuses_month_year_player_key UNIQUE (month, year, player_id),
  CONSTRAINT monthly_bonuses_month_check CHECK (
    month BETWEEN 1 AND 11
    OR (year = 2026 AND month = 12)
  )
);

-- Migrar unicidad si la tabla venía con UNIQUE (month, year) de 1 solo ganador
ALTER TABLE public.monthly_bonuses DROP CONSTRAINT IF EXISTS monthly_bonuses_month_year_key;
DO $$
BEGIN
  BEGIN
    ALTER TABLE public.monthly_bonuses
      ADD CONSTRAINT monthly_bonuses_month_year_player_key UNIQUE (month, year, player_id);
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

ALTER TABLE public.monthly_bonuses DROP CONSTRAINT IF EXISTS monthly_bonuses_month_check;
ALTER TABLE public.monthly_bonuses ADD CONSTRAINT monthly_bonuses_month_check CHECK (
  month BETWEEN 1 AND 11
  OR (year = 2026 AND month = 12)
);

-- 5. Configuración de temporada + Google Drive
CREATE TABLE IF NOT EXISTS public.season_config (
  id TEXT PRIMARY KEY DEFAULT 'active',
  year INTEGER NOT NULL DEFAULT 2026,
  reference_date DATE,
  admin_pin_hash TEXT NOT NULL,
  drive_root_folder_id TEXT NOT NULL DEFAULT '1-EqoCkB91BdqaVhMlF2mC1PdNVH3r6I7',
  drive_upload_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Realtime: habilitar publicación de forma segura (idempotente, se puede re-ejecutar sin error)
DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.teams; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.players; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.activities; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.monthly_bonuses; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

-- Políticas RLS básicas (idempotentes)
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.season_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read teams" ON public.teams;
DROP POLICY IF EXISTS "Public write teams" ON public.teams;
CREATE POLICY "Public read teams" ON public.teams FOR SELECT USING (true);
CREATE POLICY "Public write teams" ON public.teams FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read players" ON public.players;
DROP POLICY IF EXISTS "Public write players" ON public.players;
CREATE POLICY "Public read players" ON public.players FOR SELECT USING (true);
CREATE POLICY "Public write players" ON public.players FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read activities" ON public.activities;
DROP POLICY IF EXISTS "Public write activities" ON public.activities;
CREATE POLICY "Public read activities" ON public.activities FOR SELECT USING (true);
CREATE POLICY "Public write activities" ON public.activities FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read monthly_bonuses" ON public.monthly_bonuses;
DROP POLICY IF EXISTS "Public write monthly_bonuses" ON public.monthly_bonuses;
CREATE POLICY "Public read monthly_bonuses" ON public.monthly_bonuses FOR SELECT USING (true);
CREATE POLICY "Public write monthly_bonuses" ON public.monthly_bonuses FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public read season_config" ON public.season_config;
DROP POLICY IF EXISTS "Public write season_config" ON public.season_config;
CREATE POLICY "Public read season_config" ON public.season_config FOR SELECT USING (true);
CREATE POLICY "Public write season_config" ON public.season_config FOR ALL USING (true) WITH CHECK (true);

-- 6. Suscripciones Web Push (notificaciones en segundo plano / celular bloqueado)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  endpoint TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read push_subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Public write push_subscriptions" ON public.push_subscriptions;
CREATE POLICY "Public read push_subscriptions" ON public.push_subscriptions FOR SELECT USING (true);
CREATE POLICY "Public write push_subscriptions" ON public.push_subscriptions FOR ALL USING (true) WITH CHECK (true);

-- 7. Reacciones con emojis en las fotos del Feed
CREATE TABLE IF NOT EXISTS public.activity_reactions (
  id TEXT PRIMARY KEY,
  activity_id TEXT NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (activity_id, player_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_activity_reactions_activity ON public.activity_reactions (activity_id);

DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_reactions; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

ALTER TABLE public.activity_reactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read activity_reactions" ON public.activity_reactions;
DROP POLICY IF EXISTS "Public write activity_reactions" ON public.activity_reactions;
CREATE POLICY "Public read activity_reactions" ON public.activity_reactions FOR SELECT USING (true);
CREATE POLICY "Public write activity_reactions" ON public.activity_reactions FOR ALL USING (true) WITH CHECK (true);

-- ============================================================================
-- 8. Datos iniciales obligatorios (5 clanes, 11 jugadores y config limpia)
--    Parejas oficiales:
--      1) Bruno - Dalessio  | 2) Tolosa - Nahmias | 3) Arre - Quinte
--      4) Lentz - Greppi    | 5) Juan - Fede      | Solo Individual: Ranieri
-- ============================================================================

INSERT INTO public.teams (id, name, color_accent, banner_url) VALUES
  ('team-espartanos', 'Espartanos FC', '#C9A45C', NULL),
  ('team-poseidon', 'Hijos de Poseidón', '#10B981', NULL),
  ('team-titanes', 'Titanes del Egeo', '#3B82F6', NULL),
  ('team-atenas', 'Guardia de Atenas', '#A855F7', NULL),
  ('team-olimpo', 'Legión del Olimpo', '#F97316', NULL)
ON CONFLICT (id) DO NOTHING;

-- PIN inicial de todos los jugadores: 1234 (hash: pin_17c7d92495e3db)
INSERT INTO public.players (id, name, nickname, initials, pin_hash, team_id, avatar_url, drive_folder_id, is_admin) VALUES
  ('p-mateo', 'Bruno', 'Bruno', 'BR', 'pin_17c7d92495e3db', 'team-espartanos', NULL, '1B8FN0t2kZJupGp1OXDIdokVYy73ObIus', TRUE),
  ('p-tincho', 'Dalessio', 'Dalessio', 'DA', 'pin_17c7d92495e3db', 'team-espartanos', NULL, '1-WtmcmKU7xuRq34_d5JTVkyvUbK0D1V-', FALSE),
  ('p-tolosa', 'Tolosa', 'Tolosa', 'TO', 'pin_17c7d92495e3db', 'team-poseidon', NULL, '10VNVEiaVhz50SHvHRKJcuZPPcvC51mH1', FALSE),
  ('p-tomi', 'Nahmias', 'Nahmias', 'NA', 'pin_17c7d92495e3db', 'team-poseidon', NULL, '1pNsrmakiWCarcsuEXkV9NB5NcSUHLmp2', FALSE),
  ('p-facu', 'Arre', 'Arre', 'AR', 'pin_17c7d92495e3db', 'team-titanes', NULL, '1PgOpa-iq2yCzg1UuYQD5QYRFI5Nur9J-', FALSE),
  ('p-quinte', 'Quinte', 'Quinte', 'QU', 'pin_17c7d92495e3db', 'team-titanes', NULL, NULL, FALSE),
  ('p-lentz', 'Lentz', 'Lentz', 'LE', 'pin_17c7d92495e3db', 'team-atenas', NULL, NULL, FALSE),
  ('p-nico', 'Greppi', 'Greppi', 'GR', 'pin_17c7d92495e3db', 'team-atenas', NULL, '1pabmzUBgiFAAUeg3Z2FkLG9PXYLsfUBs', FALSE),
  ('p-santi', 'Juan', 'Juan', 'JU', 'pin_17c7d92495e3db', 'team-olimpo', NULL, '1GlGVuuFk71oqznSiKVfgjwFWvlBMeHf4', FALSE),
  ('p-lucas', 'Fede', 'Fede', 'FE', 'pin_17c7d92495e3db', 'team-olimpo', NULL, '1nzKzZAfV-qXiPFKZn0_BYSeNY-7GaB1h', FALSE),
  ('p-juli', 'Ranieri', 'Ranieri', 'RA', 'pin_17c7d92495e3db', NULL, NULL, '1NPFb8fLjkgebsEBsaZQ0CMiTtcclHkCy', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Alinear las 5 parejas oficiales si los jugadores ya existían de antes
UPDATE public.players SET team_id = 'team-espartanos' WHERE id IN ('p-mateo', 'p-tincho');
UPDATE public.players SET team_id = 'team-poseidon'   WHERE id IN ('p-tolosa', 'p-tomi');
UPDATE public.players SET team_id = 'team-titanes'    WHERE id IN ('p-facu', 'p-quinte');
UPDATE public.players SET team_id = 'team-atenas'     WHERE id IN ('p-lentz', 'p-nico');
UPDATE public.players SET team_id = 'team-olimpo'     WHERE id IN ('p-santi', 'p-lucas');
UPDATE public.players SET team_id = NULL              WHERE id = 'p-juli';

-- PIN inicial de Administrador: 0000 (hash: pin_0f22e05ca86e52)
INSERT INTO public.season_config (id, year, reference_date, admin_pin_hash, drive_root_folder_id, drive_upload_url) VALUES
  ('active', 2026, NULL, 'pin_0f22e05ca86e52', '1-EqoCkB91BdqaVhMlF2mC1PdNVH3r6I7', NULL)
ON CONFLICT (id) DO NOTHING;
