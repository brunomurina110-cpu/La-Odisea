import { describe, expect, it } from 'vitest';
import { createSeedState } from '../data/seed';
import {
  ANNUAL_MINIMUM_POINTS,
  calculateActivityPoints,
  computeClanProfileStats,
  computeConstructorStandings,
  computeIndividualStandings,
  computeMonthlyStandings,
  getSeasonProgress,
  isValidCompetitionDate,
} from './scoring';
import type { Activity, MonthlyBonus, Player, Team } from '../types/odisea';

describe('LA ODISEA — Motor de Puntuación', () => {
  it('asigna 5 pts exactos a Gym y Entrenamiento', () => {
    expect(calculateActivityPoints({ type: 'gym' }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'entreno' }).points).toBe(5);
  });

  it('asigna 5 pts fijos para Correr con mínimo de 6 km (sin tramos)', () => {
    const under = calculateActivityPoints({ type: 'correr', distanceKm: 5.99 });
    expect(under.points).toBe(0);
    expect(under.meetsMinimum).toBe(false);
    expect(under.warning).toBeTruthy();

    expect(calculateActivityPoints({ type: 'correr', distanceKm: 6 }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 8 }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 10 }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 15 }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 21.1 }).points).toBe(5);
  });

  it('asigna 5 pts fijos para Bici con mínimo de 14 km (sin tramos)', () => {
    const under = calculateActivityPoints({ type: 'bici', distanceKm: 13.9 });
    expect(under.points).toBe(0);
    expect(under.meetsMinimum).toBe(false);

    expect(calculateActivityPoints({ type: 'bici', distanceKm: 14 }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'bici', distanceKm: 20 }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'bici', distanceKm: 45 }).points).toBe(5);
  });

  it('calcula Desafío cumplido (+30) y fallado (-10)', () => {
    expect(
      calculateActivityPoints({ type: 'desafio', challengeStatus: 'completed' }).points
    ).toBe(30);
    expect(
      calculateActivityPoints({ type: 'desafio', challengeStatus: 'failed' }).points
    ).toBe(-10);
  });

  it('habilita diciembre 2026 para pruebas y excluye estrictamente diciembre desde la temporada oficial 2027', () => {
    expect(isValidCompetitionDate('2026-01-01', 2026)).toBe(true);
    expect(isValidCompetitionDate('2026-12-21', 2026)).toBe(true);
    expect(isValidCompetitionDate('2026-12-31', 2026)).toBe(true);

    expect(isValidCompetitionDate('2027-01-01', 2027)).toBe(true);
    expect(isValidCompetitionDate('2027-11-30', 2027)).toBe(true);
    expect(isValidCompetitionDate('2027-12-01', 2027)).toBe(false);
    expect(isValidCompetitionDate('2027-12-31', 2027)).toBe(false);
    expect(isValidCompetitionDate('2026-06-15', 2027)).toBe(false);
  });

  it('el Bonus Mensual (+10) soporta empates en el 1° puesto y suma a todos los primeros sin alterar otros meses', () => {
    const teams: Team[] = [
      { id: 't1', name: 'Clan A', color_accent: '#C9A45C', banner_url: null },
      { id: 't2', name: 'Clan B', color_accent: '#3B82F6', banner_url: null },
    ];
    const players: Player[] = [
      { id: 'p1', name: 'Ana', nickname: 'Ana', initials: 'AN', pin_hash: 'x', team_id: 't1', avatar_url: null, is_admin: false, drive_folder_id: null },
      { id: 'p2', name: 'Beto', nickname: 'Beto', initials: 'BE', pin_hash: 'x', team_id: 't1', avatar_url: null, is_admin: false, drive_folder_id: null },
      { id: 'p3', name: 'Cris', nickname: 'Cris', initials: 'CR', pin_hash: 'x', team_id: 't2', avatar_url: null, is_admin: false, drive_folder_id: null },
      { id: 'p4', name: 'Dani', nickname: 'Dani', initials: 'DA', pin_hash: 'x', team_id: 't2', avatar_url: null, is_admin: false, drive_folder_id: null },
    ];
    const activities: Activity[] = [
      // Enero 2027: Ana y Cris empatan en 1° con 5 pts
      { id: 'a1', player_id: 'p1', type: 'correr', distance_km: 15, challenge_status: null, points: 5, date: '2027-01-10', notes: '', proof_url: null, created_at: '2027-01-10T10:00:00Z' },
      { id: 'a2', player_id: 'p3', type: 'gym', distance_km: null, challenge_status: null, points: 5, date: '2027-01-12', notes: '', proof_url: null, created_at: '2027-01-12T10:00:00Z' },
      // Febrero 2027: solo Cris suma 5 pts
      { id: 'a3', player_id: 'p3', type: 'gym', distance_km: null, challenge_status: null, points: 5, date: '2027-02-05', notes: '', proof_url: null, created_at: '2027-02-05T10:00:00Z' },
      // Diciembre 2027: debe ser ignorado
      { id: 'a4', player_id: 'p4', type: 'desafio', distance_km: null, challenge_status: 'completed', points: 30, date: '2027-12-05', notes: '', proof_url: null, created_at: '2027-12-05T10:00:00Z' },
    ];
    const bonuses: MonthlyBonus[] = [
      { id: 'b1', month: 1, year: 2027, player_id: 'p1', points: 10, awarded_at: '2027-01-31T23:59:00Z' },
      { id: 'b2', month: 1, year: 2027, player_id: 'p3', points: 10, awarded_at: '2027-01-31T23:59:00Z' },
    ];

    const jan = computeMonthlyStandings(players, teams, activities, bonuses, 1, 2027);
    expect(jan.find((r) => r.player.id === 'p1')?.hasWonBonus).toBe(true);
    expect(jan.find((r) => r.player.id === 'p3')?.hasWonBonus).toBe(true);

    const feb = computeMonthlyStandings(players, teams, activities, bonuses, 2, 2027);
    expect(feb[0].player.id).toBe('p3');
    expect(feb[0].monthlyPoints).toBe(5);
    expect(feb.find((r) => r.player.id === 'p1')?.monthlyPoints).toBe(0);

    const indiv = computeIndividualStandings(players, teams, activities, bonuses, 2027, '2027-06-15');
    expect(indiv.find((r) => r.player.id === 'p1')?.totalPoints).toBe(15); // 5 + 10
    expect(indiv.find((r) => r.player.id === 'p3')?.totalPoints).toBe(20); // 5 + 5 + 10
    expect(indiv.find((r) => r.player.id === 'p4')?.totalPoints).toBe(0); // dic 2027 excluido

    const clans = computeConstructorStandings(indiv, teams);
    expect(clans.find((c) => c.team.id === 't1')?.totalPoints).toBe(15);
    expect(clans.find((c) => c.team.id === 't2')?.totalPoints).toBe(20);
  });

  it('el dataset inicial tiene 11 jugadores en General, 5 Clanes (10 jugadores) y Ranieri solo Individual', () => {
    const seed = createSeedState();
    expect(seed.players).toHaveLength(11);
    expect(seed.teams).toHaveLength(5);

    const ranieri = seed.players.find((p) => p.nickname === 'Ranieri');
    expect(ranieri?.team_id).toBeNull();
    expect(seed.players.some((p) => p.nickname === 'Lentz')).toBe(true);
    expect(seed.players.some((p) => p.nickname === 'Quinte')).toBe(true);

    const indiv = computeIndividualStandings(
      seed.players,
      seed.teams,
      seed.activities,
      seed.monthly_bonuses,
      seed.season.year,
      seed.season.reference_date
    );
    const clans = computeConstructorStandings(indiv, seed.teams);

    expect(indiv).toHaveLength(11);
    expect(clans).toHaveLength(5);

    // Verificar exactamente 2 integrantes por clan (sin Ranieri) y estadísticas de Clan
    for (const c of clans) {
      expect(c.members).toHaveLength(2);
      expect(c.members.some((m) => m.player.nickname === 'Ranieri')).toBe(false);
      const sumMembers = c.members.reduce((s, m) => s + m.totalPoints, 0);
      expect(c.totalPoints).toBe(sumMembers);

      const clanStats = computeClanProfileStats(
        c.team.id,
        clans,
        seed.activities,
        seed.monthly_bonuses,
        seed.season.year,
        seed.season.reference_date
      );
      expect(clanStats).not.toBeNull();
      expect(clanStats?.goalTarget).toBe(ANNUAL_MINIMUM_POINTS * 2);
    }

    const progress = getSeasonProgress(seed.season.year, seed.season.reference_date);
    expect(progress.daysRemaining).toBe(74); // 18 Oct -> 31 Dic en modo prueba 2026
  });
});
