import { levelKey, MAX_SHRINK } from './aredl.ts';
import type { Level, Snapshot } from './types.ts';

export interface Player {
  /** Short and stable, because it appears in share links. */
  id: string;
  name: string;
  /** Account IDs. Usernames differ between the sites and can change. */
  aredl: string;
  pointercrate: number;
}

/** Players with a "Completed by" category. */
export const PLAYERS: Player[] = [
  { id: 'zoink', name: 'Zoink', aredl: 'bd3100d4-4bc7-48f8-bbb8-b3732ed0a799', pointercrate: 53408 },
  { id: 'wpopoff', name: 'wPopoff', aredl: 'baca2bcc-c9b7-421a-aa5e-f02c08b3e74a', pointercrate: 51613 },
  { id: 'trick', name: 'Trick', aredl: '08caa61e-712b-43ee-8072-7926a36253a9', pointercrate: 36915 },
  { id: 'doggie', name: 'Doggie', aredl: '07b9abc9-2273-47bf-b462-22c2b2b213ee', pointercrate: 5223 },
  { id: 'zeronium', name: 'Zeronium', aredl: 'b3a8d110-d1c3-4bd1-b803-18fb8719231a', pointercrate: 6238 },
];

/** The parts of the two sites' responses that we use. AREDL's records include verifications. */
export interface AredlProfile {
  records: { level: { level_id: number; two_player: boolean } }[];
}

export interface PointercrateDemon {
  id: number;
  level_id: number | null;
}

export interface PointercratePlayer {
  records: { progress: number; demon: { id: number } }[];
  verified: { id: number }[];
}

/** IDs of every level the player has completed or verified according to either site. */
export function completedLevels(
  aredl: AredlProfile,
  pointercrate: PointercratePlayer,
  demons: PointercrateDemon[],
): Set<string> {
  // Pointercrate ranks only the Solo version of levels that AREDL lists twice, so the plain ID is right.
  const levelIds = new Map(demons.map((d) => [d.id, d.level_id]));
  const demonIds = [
    ...pointercrate.records.filter((r) => r.progress === 100).map((r) => r.demon.id),
    ...pointercrate.verified.map((d) => d.id),
  ];
  return new Set([
    ...aredl.records.map((r) => levelKey(r.level)),
    ...demonIds.flatMap((id) => levelIds.get(id) ?? []).map(String),
  ]);
}

/** Fills in completedBy. The map is keyed by player ID. */
export function addCompletions(levels: Level[], completions: Map<string, Set<string>>): Level[] {
  return levels.map((level) => ({
    ...level,
    completedBy: [...completions].filter(([, levelIds]) => levelIds.has(level.id)).map(([player]) => player),
  }));
}

/** Returns the reasons the new completions must not replace the previous ones. */
export function findCompletionProblems(next: Snapshot, previous?: Snapshot): string[] {
  return PLAYERS.flatMap(({ id, name }) => {
    // Snapshots saved before player categories existed have no completedBy.
    const count = (snapshot?: Snapshot) => snapshot?.levels.filter((l) => l.completedBy?.includes(id)).length ?? 0;
    const [before, after] = [count(previous), count(next)];
    if (after === 0) return [`no completions for ${name}`];
    return after < before * (1 - MAX_SHRINK) ? [`completions by ${name} fell from ${before} to ${after}`] : [];
  });
}
