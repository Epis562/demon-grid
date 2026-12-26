export interface Level {
  /** In-game level ID, plus "_2p" for the two-player entry of a level listed twice (as in AREDL's URLs). */
  id: string;
  /** Name as AREDL shows it, including any suffix such as "(Solo)". */
  name: string;
  /** Name without the suffix. Used by the name categories. */
  baseName: string;
  position: number;
  legacy: boolean;
  /** Tag names. */
  tags: string[];
  /** Missing values are null and never match a category. */
  enjoyment: number | null;
  nlwTier: string | null;
  songId: number | null;
  /** Accepted AREDL records, not counting verifications. */
  records: number | null;
  /** IDs of the players in players.ts who have completed or verified it, on AREDL or Pointercrate. */
  completedBy: string[];
}

export interface Tag {
  name: string;
  description: string;
  group: string;
}

export interface Snapshot {
  generatedAt: string;
  tags: Tag[];
  levels: Level[];
}
