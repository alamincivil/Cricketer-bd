import { getPlayerDivision } from '../services/players';
import { FormatStats, Player } from '../types/player';

const PLAYER_CSV_HEADERS = [
  'id',
  'fullName',
  'knownAs',
  'role',
  'division',
  'dob',
  'birthPlace',
  'birthPlaceBn',
  'district',
  'formats',
  'eraTags',
  'testMatches',
  'testRuns',
  'testWickets',
  'testAvg',
  'testSR',
  'testHS',
  'test100s',
  'test50s',
  'testEcon',
  'test5WI',
  'testBBI',
  'odiMatches',
  'odiRuns',
  'odiWickets',
  'odiAvg',
  'odiSR',
  'odiHS',
  'odi100s',
  'odi50s',
  'odiEcon',
  'odi5WI',
  'odiBBI',
  't20iMatches',
  't20iRuns',
  't20iWickets',
  't20iAvg',
  't20iSR',
  't20iHS',
  't20i100s',
  't20i50s',
  't20iEcon',
  't20i5WI',
  't20iBBI',
  'bioEn',
  'bioBn',
  'achievementsEn',
  'achievementsBn',
  'sourceUrls',
  'status',
  'featured',
  'imageUrl',
] as const;

function formatStatColumns(fmt?: FormatStats): unknown[] {
  return [
    fmt?.matches ?? 0,
    fmt?.runs ?? 0,
    fmt?.wickets ?? 0,
    fmt?.battingAvg ?? '',
    fmt?.strikeRate ?? '',
    fmt?.highScore ?? '',
    fmt?.hundreds ?? '',
    fmt?.fifties ?? '',
    fmt?.economy ?? '',
    fmt?.fiveWickets ?? '',
    fmt?.bestBowling ?? '',
  ];
}

export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildPlayersCsv(players: Player[]): string {
  const headerLine = PLAYER_CSV_HEADERS.join(',');
  const rows = players.map((p) => {
    const cells: unknown[] = [
      p.id,
      p.fullName,
      p.knownAs,
      p.role,
      getPlayerDivision(p),
      p.dob || '',
      p.birthPlace || '',
      p.birthPlaceBn || '',
      p.district || '',
      (p.formats || []).join(';'),
      (p.eraTags || []).join(';'),
      ...formatStatColumns(p.statsSummary?.test),
      ...formatStatColumns(p.statsSummary?.odi),
      ...formatStatColumns(p.statsSummary?.t20i),
      p.bioEn || '',
      p.bioBn || '',
      (p.achievementsEn || []).join(';'),
      (p.achievementsBn || []).join(';'),
      (p.sourceUrls || []).join(';'),
      p.status === 'draft' ? 'draft' : 'published',
      Boolean(p.featured),
      p.imageUrl || '',
    ];

    return cells.map(escapeCsvCell).join(',');
  });

  // Prepend UTF-8 BOM so Bangla text renders properly in Excel & Sheets
  return `\uFEFF${[headerLine, ...rows].join('\r\n')}`;
}

export function downloadPlayersCsv(players: Player[], filenamePrefix = 'bangladesh-cricket-players'): void {
  const csv = buildPlayersCsv(players);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-${dateStamp}.csv`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
