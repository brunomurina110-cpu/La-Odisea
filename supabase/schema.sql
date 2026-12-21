-- ============================================================================
-- LA ODISEA — Esquema PostgreSQL / Supabase
-- Competencia deportiva anual (1 de enero al 30 de noviembre)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Equipos (4 parejas para el Torneo de Constructores)
CREATE TABLE IF NOT EXISTS public.teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color_accent TEXT NOT NULL DEFAULT '#C9A45C',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Jugadores (8 participantes + vínculo a subcarpeta personal de Google Drive)
CREATE TABLE IF NOT EXISTS public.players (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  nickname TEXT NOT NULL,
  initials TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  team_id TEXT NOT NULL REFERENCES public.teams(id) ON UPDATE CASCADE,
  avatar_url TEXT,
  drive_folder_id TEXT,
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Actividades (excluye diciembre por restricción estricta de base de datos)
CREATE TABLE IF NOT EXISTS public.activities (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('gym', 'entreno', 'correr', 'bici', 'desafio')),
  distance_km NUMERIC(6, 2),
  challenge_status TEXT CHECK (challenge_status IS NULL OR challenge_status IN ('completed', 'failed')),
  points INTEGER NOT NULL,
  date DATE NOT NULL CHECK (EXTRACT(MONTH FROM date) BETWEEN 1 AND 11),
  notes TEXT NOT NULL DEFAULT '',
  proof_url TEXT,
  drive_file_id TEXT,
  drive_view_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activities_player_date ON public.activities (player_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_activities_date ON public.activities (date DESC);

-- 4. Bonos Mensuales (+10 pts al 1° de cada mes, Ene–Nov)
CREATE TABLE IF NOT EXISTS public.monthly_bonuses (
  id TEXT PRIMARY KEY,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 11),
  year INTEGER NOT NULL,
  player_id TEXT NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  points INTEGER NOT NULL DEFAULT 10 CHECK (points = 10),
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (month, year)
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

-- Realtime: habilitar publicación para sincronización instantánea entre los 8 amigos
ALTER PUBLICATION supabase_realtime ADD TABLE public.teams;
ALTER PUBLICATION supabase_realtime ADD TABLE public.players;
ALTER PUBLICATION supabase_realtime ADD TABLE public.activities;
ALTER PUBLICATION supabase_realtime ADD TABLE public.monthly_bonuses;

-- Políticas RLS básicas
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.season_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read teams" ON public.teams FOR SELECT USING (true);
CREATE POLICY "Public write teams" ON public.teams FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Public read players" ON public.players FOR SELECT USING (true);
CREATE POLICY "Public write players" ON public.players FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Public read activities" ON public.activities FOR SELECT USING (true);
CREATE POLICY "Public write activities" ON public.activities FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Public read monthly_bonuses" ON public.monthly_bonuses FOR SELECT USING (true);
CREATE POLICY "Public write monthly_bonuses" ON public.monthly_bonuses FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Public read season_config" ON public.season_config FOR SELECT USING (true);
CREATE POLICY "Public write season_config" ON public.season_config FOR ALL USING (true) WITH CHECK (true);
