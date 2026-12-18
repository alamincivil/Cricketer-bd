export interface FormatStats {
  matches: number;
  runs: number;
  wickets: number;
  battingAvg?: number;
  strikeRate?: number;
  highScore?: string;
  hundreds?: number;
  fifties?: number;
  economy?: number;
  fiveWickets?: number;
  bestBowling?: string;
}

export interface StatsSummary {
  test?: FormatStats;
  odi?: FormatStats;
  t20i?: FormatStats;
}

export interface Award {
  name: string;
  nameBn?: string;
  year: number;
  significance: string;
  significanceBn?: string;
}

export type PlayerDivision = 'men' | 'women' | 'domestic';

export interface Player {
  id: string;
  fullName: string;
  knownAs: string;
  nameBn?: string;
  fullNameBn?: string;
  dob: string;
  birthPlace: string;
  birthPlaceBn?: string;
  role: string;
  division?: PlayerDivision;
  formats: string[];
  eraTags: string[];
  statsSummary: StatsSummary;
  bioEn: string;
  bioBn: string;
  achievementsEn?: string[];
  achievementsBn?: string[];
  awards?: Award[];
  sourceUrls: string[];
  imageUrl?: string;
  district: string;
  featured?: boolean;
  status?: 'published' | 'draft';
}

export interface LeaderStat {
  player: Player;
  matches: number;
  runs?: number;
  wickets?: number;
  perMatch: number;
  battingAvg?: number;
  strikeRate?: number;
  highScore?: string;
  highScoreFormat?: 'Test' | 'ODI' | 'T20I';
  hundreds?: number;
  fifties?: number;
  economy?: number;
  fiveWickets?: number;
  bestBowling?: string;
  bestBowlingFormat?: 'Test' | 'ODI' | 'T20I';
}
