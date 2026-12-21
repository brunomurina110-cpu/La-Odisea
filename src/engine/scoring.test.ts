import { describe, expect, it } from 'vitest';
import { createSeedState } from '../data/seed';
import {
  ANNUAL_MINIMUM_POINTS,
  calculateActivityPoints,
  computeConstructorStandings,
  computeIndividualStandings,
  computeMonthlyStandings,
  getSeasonProgress,
  isValidCompetitionDate,
} from './scoring';
import type { Activity, MonthlyBonus, Player, Team } from '../types/odisea';

describe('LA ODISEA — Motor de Puntuación', () => {
  it('asigna 5 pts exactos a Gym y Entreno', () => {
    expect(calculateActivityPoints({ type: 'gym' }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'entreno' }).points).toBe(5);
  });

  it('asigna tramos estrictos no acumulativos para Correr', () => {
    const under = calculateActivityPoints({ type: 'correr', distanceKm: 5.99 });
    expect(under.points).toBe(0);
    expect(under.meetsMinimum).toBe(false);
    expect(under.warning).toBeTruthy();

    expect(calculateActivityPoints({ type: 'correr', distanceKm: 6 }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 7.99 }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 8 }).points).toBe(6);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 9.99 }).points).toBe(6);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 10 }).points).toBe(7);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 14.99 }).points).toBe(7);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 15 }).points).toBe(20);
    expect(calculateActivityPoints({ type: 'correr', distanceKm: 21.1 }).points).toBe(20);
  });

  it('asigna tramos estrictos no acumulativos para Bici', () => {
    const under = calculateActivityPoints({ type: 'bici', distanceKm: 13.9 });
    expect(under.points).toBe(0);
    expect(under.meetsMinimum).toBe(false);

    expect(calculateActivityPoints({ type: 'bici', distanceKm: 14 }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'bici', distanceKm: 19.99 }).points).toBe(5);
    expect(calculateActivityPoints({ type: 'bici', distanceKm: 20 }).points).toBe(6);
    expect(calculateActivityPoints({ type: 'bici', distanceKm: 45 }).points).toBe(6);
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
    // 2026: modo prueba con diciembre habilitado
    expect(isValidCompetitionDate('2026-01-01', 2026)).toBe(true);
    expect(isValidCompetitionDate('2026-12-21', 2026)).toBe(true);
    expect(isValidCompetitionDate('2026-12-31', 2026)).toBe(true);

    // 2027: temporada oficial estrictamente Ene–Nov (diciembre excluido)
    expect(isValidCompetitionDate('2027-01-01', 2027)).toBe(true);
    expect(isValidCompetitionDate('2027-11-30', 2027)).toBe(true);
    expect(isValidCompetitionDate('2027-12-01', 2027)).toBe(false);
    expect(isValidCompetitionDate('2027-12-31', 2027)).toBe(false);
    expect(isValidCompetitionDate('2026-06-15', 2027)).toBe(false);
  });

  it('el Bonus Mensual (+10) suma al anual y Constructores sin alterar rankings mensuales', () => {
    const teams: Team[] = [
      { id: 't1', name: 'A', color_accent: '#C9A45C' },
      { id: 't2', name: 'B', color_accent: '#3B82F6' },
    ];
    const players: Player[] = [
      { id: 'p1', name: 'Ana', nickname: 'Ana', initials: 'AN', pin_hash: 'x', team_id: 't1', avatar_url: null, is_admin: false, drive_folder_id: null },
      { id: 'p2', name: 'Beto', nickname: 'Beto', initials: 'BE', pin_hash: 'x', team_id: 't1', avatar_url: null, is_admin: false, drive_folder_id: null },
      { id: 'p3', name: 'Cris', nickname: 'Cris', initials: 'CR', pin_hash: 'x', team_id: 't2', avatar_url: null, is_admin: false, drive_folder_id: null },
      { id: 'p4', name: 'Dani', nickname: 'Dani', initials: 'DA', pin_hash: 'x', team_id: 't2', avatar_url: null, is_admin: false, drive_folder_id: null },
    ];
    const activities: Activity[] = [
      // Enero 2027: Ana gana con 20 pts
      { id: 'a1', player_id: 'p1', type: 'correr', distance_km: 15, challenge_status: null, points: 20, date: '2027-01-10', notes: '', proof_url: null, created_at: '2027-01-10T10:00:00Z' },
      // Febrero 2027: Cris tiene 5 pts, Ana tiene 0 pts (su bonus de Enero NO debe aparecer en Febrero)
      { id: 'a2', player_id: 'p3', type: 'gym', distance_km: null, challenge_status: null, points: 5, date: '2027-02-05', notes: '', proof_url: null, created_at: '2027-02-05T10:00:00Z' },
      // Diciembre 2027: debe ser ignorado por completo
      { id: 'a3', player_id: 'p4', type: 'desafio', distance_km: null, challenge_status: 'completed', points: 30, date: '2027-12-05', notes: '', proof_url: null, created_at: '2027-12-05T10:00:00Z' },
    ];
    const bonuses: MonthlyBonus[] = [
      { id: 'b1', month: 1, year: 2027, player_id: 'p1', points: 10, awarded_at: '2027-01-31T23:59:00Z' },
    ];

    const feb = computeMonthlyStandings(players, teams, activities, bonuses, 2, 2027);
    expect(feb[0].player.id).toBe('p3');
    expect(feb[0].monthlyPoints).toBe(5);
    expect(feb.find((r) => r.player.id === 'p1')?.monthlyPoints).toBe(0);

    const indiv = computeIndividualStandings(players, teams, activities, bonuses, 2027, '2027-06-15');
    expect(indiv.find((r) => r.player.id === 'p1')?.totalPoints).toBe(30); // 20 + 10 bonus
    expect(indiv.find((r) => r.player.id === 'p4')?.totalPoints).toBe(0); // diciembre 2027 excluido

    const constructors = computeConstructorStandings(indiv, teams);
    expect(constructors[0].team.id).toBe('t1');
    expect(constructors[0].totalPoints).toBe(30);
    expect(constructors[0].bonusPoints).toBe(10);
  });

  it('el dataset inicial de prueba tiene 9 jugadores en General y 8 (4 parejas) en Constructores', () => {
    const seed = createSeedState();
    expect(seed.players).toHaveLength(9);
    expect(seed.teams).toHaveLength(4);
    expect(seed.monthly_bonuses).toHaveLength(9);

    const ranieri = seed.players.find((p) => p.nickname === 'Ranieri');
    expect(ranieri?.team_id).toBeNull();

    const indiv = computeIndividualStandings(
      seed.players,
      seed.teams,
      seed.activities,
      seed.monthly_bonuses,
      seed.season.year,
      seed.season.reference_date
    );
    const constructors = computeConstructorStandings(indiv, seed.teams);

    expect(indiv).toHaveLength(9);
    expect(indiv[0].zone).toBe('gold');
    expect(indiv[1].zone).toBe('silver');
    expect(indiv[8].zone).toBe('asado');
    expect(indiv.some((r) => r.isTied)).toBe(true);

    expect(constructors).toHaveLength(4);
    expect(constructors[0].zone).toBe('gold');
    expect(constructors[3].zone).toBe('asado_after');

    // Verificar 2 integrantes por equipo (8 en total, sin Ranieri) y exactitud de suma
    for (const c of constructors) {
      expect(c.members).toHaveLength(2);
      expect(c.members.some((m) => m.player.nickname === 'Ranieri')).toBe(false);
      const sumMembers = c.members.reduce((s, m) => s + m.totalPoints, 0);
      expect(c.totalPoints).toBe(sumMembers);
    }

    // Verificar cálculo de ritmo hacia 720 pts y distribución realista (adelantados y atrasados)
    const progress = getSeasonProgress(seed.season.year, seed.season.reference_date);
    expect(progress.daysRemaining).toBe(74); // 18 Oct -> 31 Dic en modo prueba 2026
    expect(progress.expectedPointsToDate).toBeGreaterThan(0);
    expect(progress.expectedPointsToDate).toBeLessThan(ANNUAL_MINIMUM_POINTS);

    const aheadCount = indiv.filter((r) => r.paceStatus === 'ahead').length;
    const behindCount = indiv.filter((r) => r.paceStatus === 'behind').length;
    expect(aheadCount).toBeGreaterThanOrEqual(2);
    expect(behindCount).toBeGreaterThanOrEqual(2);
  });
});
