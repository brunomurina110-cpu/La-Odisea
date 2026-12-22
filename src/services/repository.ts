import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DRIVE_ROOT_FOLDER_ID } from '../config/driveFolders';
import { createSeedState } from '../data/seed';
import type { StoredPushSubscription } from './notifications';
import type {
  Activity,
  ActivityReaction,
  MonthlyBonus,
  OdiseaState,
  Player,
  SeasonConfig,
  Team,
} from '../types/odisea';

// v5 incluye 11 jugadores, 5 clanes definidos, banners de clan y empates mensuales multi-ganador
const STORAGE_KEY = 'la_odisea_state_v5';

export type PersistenceBackend = 'local' | 'supabase';

export interface OdiseaRepository {
  readonly backend: PersistenceBackend;
  loadState(): Promise<OdiseaState>;
  addActivity(activity: Activity): Promise<Activity>;
  updateActivity(activity: Activity): Promise<Activity>;
  deleteActivity(activityId: string): Promise<void>;
  addReaction(reaction: ActivityReaction): Promise<ActivityReaction>;
  removeReaction(reactionId: string): Promise<void>;
  replaceMonthlyBonuses(month: number, year: number, bonuses: MonthlyBonus[]): Promise<MonthlyBonus[]>;
  deleteMonthlyBonus(month: number, year: number): Promise<void>;
  updatePlayer(player: Player): Promise<Player>;
  updateTeam(team: Team): Promise<Team>;
  updateSeasonConfig(season: SeasonConfig): Promise<SeasonConfig>;
  savePushSubscription(sub: StoredPushSubscription): Promise<void>;
  triggerActivityPush(activity: Activity, senderEndpoint?: string | null): Promise<void>;
  sendTestPush(sub: StoredPushSubscription): Promise<{ ok: boolean; error?: string }>;
  resetToDemo(): Promise<OdiseaState>;
  subscribe(
    onExternalChange: () => void,
    onActivityInserted?: (activity: Activity) => void
  ): () => void;
}

function hydrateStateDefaults(parsed: OdiseaState): OdiseaState {
  const fallback = createSeedState();
  return {
    ...parsed,
    teams: parsed.teams.map((t) => ({
      ...t,
      banner_url: t.banner_url ?? null,
    })),
    reactions: Array.isArray(parsed.reactions) ? parsed.reactions : [],
    players: parsed.players.map((p) => ({
      ...p,
      drive_folder_id: p.drive_folder_id ?? null,
    })),
    season: {
      ...fallback.season,
      ...parsed.season,
      drive_root_folder_id: parsed.season?.drive_root_folder_id || DRIVE_ROOT_FOLDER_ID,
      drive_upload_url: parsed.season?.drive_upload_url ?? null,
    },
  };
}

class LocalStorageRepository implements OdiseaRepository {
  readonly backend: PersistenceBackend = 'local';

  private readRaw(): OdiseaState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = createSeedState();
        this.writeRaw(seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw) as OdiseaState;
      if (!parsed.players || !parsed.teams || !parsed.activities) {
        const seeded = createSeedState();
        this.writeRaw(seeded);
        return seeded;
      }
      return hydrateStateDefaults(parsed);
    } catch {
      return createSeedState();
    }
  }

  private writeRaw(state: OdiseaState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignorar errores de cuota en modo privado
    }
  }

  async loadState(): Promise<OdiseaState> {
    return this.readRaw();
  }

  async addActivity(activity: Activity): Promise<Activity> {
    const state = this.readRaw();
    state.activities = [activity, ...state.activities];
    this.writeRaw(state);
    return activity;
  }

  async updateActivity(activity: Activity): Promise<Activity> {
    const state = this.readRaw();
    state.activities = state.activities.map((a) => (a.id === activity.id ? activity : a));
    this.writeRaw(state);
    return activity;
  }

  async deleteActivity(activityId: string): Promise<void> {
    const state = this.readRaw();
    state.activities = state.activities.filter((a) => a.id !== activityId);
    state.reactions = (state.reactions ?? []).filter((r) => r.activity_id !== activityId);
    this.writeRaw(state);
  }

  async addReaction(reaction: ActivityReaction): Promise<ActivityReaction> {
    const state = this.readRaw();
    const list = state.reactions ?? [];
    if (!list.some((r) => r.id === reaction.id)) {
      state.reactions = [...list, reaction];
      this.writeRaw(state);
    }
    return reaction;
  }

  async removeReaction(reactionId: string): Promise<void> {
    const state = this.readRaw();
    state.reactions = (state.reactions ?? []).filter((r) => r.id !== reactionId);
    this.writeRaw(state);
  }

  async replaceMonthlyBonuses(
    month: number,
    year: number,
    bonuses: MonthlyBonus[]
  ): Promise<MonthlyBonus[]> {
    const state = this.readRaw();
    const filtered = state.monthly_bonuses.filter(
      (b) => !(b.month === month && b.year === year)
    );
    state.monthly_bonuses = [...filtered, ...bonuses].sort((a, b) => a.month - b.month);
    this.writeRaw(state);
    return bonuses;
  }

  async deleteMonthlyBonus(month: number, year: number): Promise<void> {
    const state = this.readRaw();
    state.monthly_bonuses = state.monthly_bonuses.filter(
      (b) => !(b.month === month && b.year === year)
    );
    this.writeRaw(state);
  }

  async updatePlayer(player: Player): Promise<Player> {
    const state = this.readRaw();
    state.players = state.players.map((p) => (p.id === player.id ? player : p));
    this.writeRaw(state);
    return player;
  }

  async updateTeam(team: Team): Promise<Team> {
    const state = this.readRaw();
    state.teams = state.teams.map((t) => (t.id === team.id ? team : t));
    this.writeRaw(state);
    return team;
  }

  async updateSeasonConfig(season: SeasonConfig): Promise<SeasonConfig> {
    const state = this.readRaw();
    state.season = season;
    this.writeRaw(state);
    return season;
  }

  async savePushSubscription(_sub: StoredPushSubscription): Promise<void> {
    // En modo local no hay backend Web Push
  }

  async triggerActivityPush(_activity: Activity, _senderEndpoint?: string | null): Promise<void> {
    // En modo local las pestañas se avisan vía StorageEvent
  }

  async sendTestPush(_sub: StoredPushSubscription): Promise<{ ok: boolean; error?: string }> {
    return { ok: false, error: 'Web Push requiere Supabase conectado.' };
  }

  async resetToDemo(): Promise<OdiseaState> {
    const seeded = createSeedState();
    this.writeRaw(seeded);
    return seeded;
  }

  subscribe(
    onExternalChange: () => void,
    onActivityInserted?: (activity: Activity) => void
  ): () => void {
    const handler = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        if (onActivityInserted && event.newValue && event.oldValue) {
          try {
            const prev = JSON.parse(event.oldValue) as OdiseaState;
            const next = JSON.parse(event.newValue) as OdiseaState;
            const prevIds = new Set(prev.activities.map((a) => a.id));
            const added = next.activities.filter((a) => !prevIds.has(a.id));
            for (const act of added) onActivityInserted(act);
          } catch {
            // ignore parse diff error
          }
        }
        onExternalChange();
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }
}

class SupabaseRepository implements OdiseaRepository {
  readonly backend: PersistenceBackend = 'supabase';
  private client: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey);
  }

  async loadState(): Promise<OdiseaState> {
    const [teamsRes, playersRes, activitiesRes, reactionsRes, bonusesRes, seasonRes] =
      await Promise.all([
        this.client.from('teams').select('*'),
        this.client.from('players').select('*'),
        this.client.from('activities').select('*').order('date', { ascending: false }),
        this.client.from('activity_reactions').select('*').order('created_at', { ascending: true }),
        this.client.from('monthly_bonuses').select('*').order('month', { ascending: true }),
        this.client.from('season_config').select('*').eq('id', 'active').maybeSingle(),
      ]);

    const fallback = createSeedState();
    return hydrateStateDefaults({
      teams: (teamsRes.data as Team[] | null)?.length ? (teamsRes.data as Team[]) : fallback.teams,
      players: (playersRes.data as Player[] | null)?.length
        ? (playersRes.data as Player[])
        : fallback.players,
      activities: (activitiesRes.data as Activity[] | null) ?? [],
      reactions: (reactionsRes.data as ActivityReaction[] | null) ?? [],
      monthly_bonuses: (bonusesRes.data as MonthlyBonus[] | null) ?? [],
      season: (seasonRes.data as SeasonConfig | null) ?? fallback.season,
    });
  }

  async addActivity(activity: Activity): Promise<Activity> {
    const { error } = await this.client.from('activities').insert(activity);
    if (error) throw error;
    return activity;
  }

  async updateActivity(activity: Activity): Promise<Activity> {
    const { error } = await this.client.from('activities').update(activity).eq('id', activity.id);
    if (error) throw error;
    return activity;
  }

  async deleteActivity(activityId: string): Promise<void> {
    const { error } = await this.client.from('activities').delete().eq('id', activityId);
    if (error) throw error;
  }

  async addReaction(reaction: ActivityReaction): Promise<ActivityReaction> {
    const { error } = await this.client
      .from('activity_reactions')
      .upsert(reaction, { onConflict: 'id' });
    if (error) throw error;
    return reaction;
  }

  async removeReaction(reactionId: string): Promise<void> {
    const { error } = await this.client
      .from('activity_reactions')
      .delete()
      .eq('id', reactionId);
    if (error) throw error;
  }

  async replaceMonthlyBonuses(
    month: number,
    year: number,
    bonuses: MonthlyBonus[]
  ): Promise<MonthlyBonus[]> {
    const { error: delErr } = await this.client
      .from('monthly_bonuses')
      .delete()
      .eq('month', month)
      .eq('year', year);
    if (delErr) throw delErr;

    if (bonuses.length > 0) {
      const { error: insErr } = await this.client.from('monthly_bonuses').insert(bonuses);
      if (insErr) throw insErr;
    }
    return bonuses;
  }

  async deleteMonthlyBonus(month: number, year: number): Promise<void> {
    const { error } = await this.client
      .from('monthly_bonuses')
      .delete()
      .eq('month', month)
      .eq('year', year);
    if (error) throw error;
  }

  async updatePlayer(player: Player): Promise<Player> {
    const { error } = await this.client.from('players').update(player).eq('id', player.id);
    if (error) throw error;
    return player;
  }

  async updateTeam(team: Team): Promise<Team> {
    const { error } = await this.client.from('teams').update(team).eq('id', team.id);
    if (error) throw error;
    return team;
  }

  async updateSeasonConfig(season: SeasonConfig): Promise<SeasonConfig> {
    const { error } = await this.client
      .from('season_config')
      .upsert({ id: 'active', ...season });
    if (error) throw error;
    return season;
  }

  async savePushSubscription(sub: StoredPushSubscription): Promise<void> {
    const { error } = await this.client
      .from('push_subscriptions')
      .upsert(
        {
          endpoint: sub.endpoint,
          player_id: sub.player_id,
          p256dh: sub.p256dh,
          auth: sub.auth,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'endpoint' }
      );
    if (error) throw error;
  }

  async triggerActivityPush(activity: Activity, senderEndpoint?: string | null): Promise<void> {
    try {
      await this.client.functions.invoke('send-push', {
        body: { activity, senderEndpoint: senderEndpoint ?? undefined },
      });
    } catch {
      // Silencioso: nunca bloquea el registro de la actividad
    }
  }

  async sendTestPush(sub: StoredPushSubscription): Promise<{ ok: boolean; error?: string }> {
    try {
      const { data, error } = await this.client.functions.invoke('send-push', {
        body: {
          testEndpoint: sub.endpoint,
          testSubscription: {
            endpoint: sub.endpoint,
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
      });
      if (error) {
        // Extraer HTTP status y cuerpo real del error de Edge Function
        const ctx = (error as { context?: Response }).context;
        if (ctx) {
          const status = ctx.status;
          let detail = '';
          try {
            detail = await ctx.text();
          } catch {
            detail = '';
          }
          if (status === 401) {
            return {
              ok: false,
              error: 'HTTP 401: desactivá "Verify JWT" en Supabase -> Edge Functions -> send-push.',
            };
          }
          return {
            ok: false,
            error: `HTTP ${status}: ${detail || error.message}`,
          };
        }
        return { ok: false, error: error.message };
      }
      const parsed = data as { ok?: boolean; error?: string } | null;
      return { ok: Boolean(parsed?.ok), error: parsed?.error };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  async resetToDemo(): Promise<OdiseaState> {
    return createSeedState();
  }

  subscribe(
    onExternalChange: () => void,
    onActivityInserted?: (activity: Activity) => void
  ): () => void {
    const channel = this.client
      .channel('odisea-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'activities' },
        (payload) => {
          if (onActivityInserted && payload.new) {
            onActivityInserted(payload.new as Activity);
          }
          onExternalChange();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'activities' },
        onExternalChange
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'activities' },
        onExternalChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'activity_reactions' },
        onExternalChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'monthly_bonuses' },
        onExternalChange
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players' }, onExternalChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teams' }, onExternalChange)
      .subscribe();

    return () => {
      void this.client.removeChannel(channel);
    };
  }
}

export function createRepository(): OdiseaRepository {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (url && anonKey && url.trim().length > 0 && anonKey.trim().length > 0) {
    return new SupabaseRepository(url.trim(), anonKey.trim());
  }
  return new LocalStorageRepository();
}
