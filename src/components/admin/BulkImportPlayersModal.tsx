import React, { useMemo, useState } from 'react';
import { X, Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Award, FormatStats, Player, PlayerDivision } from '../../types/player';
import {
  BulkImportItem,
  bulkImportPlayers,
  resolvePlayerDivision,
  sanitizeSlugId,
} from '../../services/firestoreData';
import { validateSafeImageUrl } from '../../utils/mediaValidation';

interface BulkImportPlayersModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingIds: Set<string>;
  onImported: (summary: { created: number; updated: number; skipped: number }) => Promise<void>;
}

const SAMPLE_CSV = `id,fullName,knownAs,role,division,dob,birthPlace,district,formats,eraTags,odiMatches,odiRuns,odiWickets,bioEn,bioBn,status,featured
nahid-rana,Nahid Rana,Nahid Rana,Fast Bowler,men,2002-10-02,Chapainawabganj Bangladesh,Chapainawabganj,Test;ODI,2020s,3,2,4,Express right-arm fast bowler from Chapainawabganj.,চাঁপাইনবাবগঞ্জ থেকে উঠে আসা গতিময় ডানহাতি ফাস্ট বোলার।,draft,false`;

const SAMPLE_JSON = JSON.stringify(
  [
    {
      id: 'nahid-rana',
      fullName: 'Nahid Rana',
      knownAs: 'Nahid Rana',
      role: 'Fast Bowler',
      dob: '2002-10-02',
      birthPlace: 'Chapainawabganj, Bangladesh',
      district: 'Chapainawabganj',
      formats: ['Test', 'ODI'],
      eraTags: ['2020s'],
      statsSummary: {
        test: { matches: 6, runs: 8, wickets: 20 },
        odi: { matches: 3, runs: 2, wickets: 4 },
        t20i: { matches: 0, runs: 0, wickets: 0 },
      },
      bioEn: 'Express right-arm fast bowler from Chapainawabganj.',
      bioBn: 'চাঁপাইনবাবগঞ্জ থেকে উঠে আসা গতিময় ডানহাতি ফাস্ট বোলার।',
      status: 'draft',
      featured: false,
    },
  ],
  null,
  2
);

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(current.trim());
      current = '';
    } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
      if (ch === '\r') i += 1;
      row.push(current.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }
  row.push(current.trim());
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }
  return rows;
}

function splitList(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split(/[;|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function toInt(val: unknown): number {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
}

function toOptFloat(val: unknown, max: number): number | undefined {
  if (val === undefined || val === null || String(val).trim() === '') return undefined;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Math.min(max, Math.round(num * 100) / 100) : undefined;
}

function toOptInt(val: unknown, max: number): number | undefined {
  if (val === undefined || val === null || String(val).trim() === '') return undefined;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Math.min(max, Math.round(num)) : undefined;
}

function buildImportedFormatStats(
  rawFmt: Record<string, unknown> | undefined,
  raw: Record<string, unknown>,
  prefix: 'test' | 'odi' | 't20i'
): FormatStats {
  const matches = toInt(rawFmt?.matches ?? raw[`${prefix}Matches`] ?? raw[`${prefix}matches`]);
  const runs = toInt(rawFmt?.runs ?? raw[`${prefix}Runs`] ?? raw[`${prefix}runs`]);
  const wickets = toInt(rawFmt?.wickets ?? raw[`${prefix}Wickets`] ?? raw[`${prefix}wickets`]);

  const out: FormatStats = { matches, runs, wickets };

  const battingAvg = toOptFloat(rawFmt?.battingAvg ?? raw[`${prefix}Avg`] ?? raw[`${prefix}avg`], 200);
  if (battingAvg !== undefined) out.battingAvg = battingAvg;

  const strikeRate = toOptFloat(rawFmt?.strikeRate ?? raw[`${prefix}SR`] ?? raw[`${prefix}sr`], 500);
  if (strikeRate !== undefined) out.strikeRate = strikeRate;

  const hsRaw = String(rawFmt?.highScore ?? raw[`${prefix}HS`] ?? raw[`${prefix}hs`] ?? '').trim();
  if (/^[0-9]{1,3}\*?$/.test(hsRaw)) out.highScore = hsRaw;

  const hundreds = toOptInt(rawFmt?.hundreds ?? raw[`${prefix}100s`], 200);
  if (hundreds !== undefined) out.hundreds = hundreds;

  const fifties = toOptInt(rawFmt?.fifties ?? raw[`${prefix}50s`], 300);
  if (fifties !== undefined) out.fifties = fifties;

  const economy = toOptFloat(rawFmt?.economy ?? raw[`${prefix}Econ`] ?? raw[`${prefix}econ`], 36);
  if (economy !== undefined) out.economy = economy;

  const fiveWickets = toOptInt(rawFmt?.fiveWickets ?? raw[`${prefix}5WI`] ?? raw[`${prefix}5wi`], 100);
  if (fiveWickets !== undefined) out.fiveWickets = fiveWickets;

  const bbiRaw = String(rawFmt?.bestBowling ?? raw[`${prefix}BBI`] ?? raw[`${prefix}bbi`] ?? '').trim();
  if (/^[0-9]{1,2}\/[0-9]{1,3}$/.test(bbiRaw)) out.bestBowling = bbiRaw;

  return out;
}

function hasAnyKey(raw: Record<string, unknown>, keys: string[]): boolean {
  return keys.some((k) => raw[k] !== undefined);
}

function parseAwards(rawAwards: unknown): Award[] | undefined {
  if (!Array.isArray(rawAwards)) return undefined;
  const cleaned = rawAwards
    .filter((a): a is Record<string, unknown> => Boolean(a) && typeof a === 'object')
    .map((a) => ({
      name: String(a.name || '').trim().slice(0, 140),
      year: Math.max(1970, Math.min(2035, Math.round(Number(a.year) || new Date().getFullYear()))),
      significance: String(a.significance || '').trim().slice(0, 400),
    }))
    .filter((a) => a.name.length > 0);
  return cleaned.length > 0 ? cleaned : undefined;
}

function normalizeCandidate(raw: Record<string, unknown>, index: number): {
  item?: BulkImportItem;
  error?: string;
} {
  const fullName = String(raw.fullName || raw.fullname || raw.name || '').trim();
  const knownAs = String(raw.knownAs || raw.knownas || fullName).trim();
  const role = String(raw.role || 'All-rounder').trim();
  const id = sanitizeSlugId(String(raw.id || fullName));

  if (!fullName || !knownAs || !id) {
    return { error: `Row ${index + 1}: Missing valid fullName or id.` };
  }

  const dob = String(raw.dob || '').trim();
  if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return { error: `Row ${index + 1} (${fullName}): Invalid dob "${dob}" (use YYYY-MM-DD).` };
  }

  const rawImageUrl = String(raw.imageUrl || raw.imageurl || '').trim();
  const imageCheck = validateSafeImageUrl(rawImageUrl);
  if (!imageCheck.valid) {
    return {
      error: `Row ${index + 1} (${fullName}): ${imageCheck.message || 'Invalid imageUrl'}`,
    };
  }

  const rawStats = (raw.statsSummary as Record<string, Record<string, unknown>> | undefined) || {};
  const statsSummary = {
    test: buildImportedFormatStats(rawStats.test, raw, 'test'),
    odi: buildImportedFormatStats(rawStats.odi, raw, 'odi'),
    t20i: buildImportedFormatStats(rawStats.t20i, raw, 't20i'),
  };

  const rawStatus = String(raw.status || 'published').trim().toLowerCase();
  const status: 'published' | 'draft' = rawStatus === 'draft' ? 'draft' : 'published';
  const featured =
    raw.featured === true || String(raw.featured || '').trim().toLowerCase() === 'true';

  const formats = splitList(raw.formats);
  const eraTags = splitList(raw.eraTags ?? raw.eratags);
  const rawDivision = String(raw.division || '').trim().toLowerCase();
  const explicitDivision: PlayerDivision | undefined =
    rawDivision === 'men' || rawDivision === 'women' || rawDivision === 'domestic'
      ? (rawDivision as PlayerDivision)
      : undefined;

  const resolvedFormats = formats.length > 0 ? formats.slice(0, 5) : ['ODI'];
  const resolvedEraTags = eraTags.length > 0 ? eraTags.slice(0, 10) : ['2020s'];

  const division = resolvePlayerDivision({
    division: explicitDivision,
    formats: resolvedFormats,
    eraTags: resolvedEraTags,
    statsSummary,
  });

  const awards = parseAwards(raw.awards);

  // Track which fields were actually supplied so partial CSV/JSON updates never erase omitted fields
  const presentFields = new Set<string>(['fullName', 'knownAs']);
  if (hasAnyKey(raw, ['role'])) presentFields.add('role');
  if (hasAnyKey(raw, ['dob'])) presentFields.add('dob');
  if (hasAnyKey(raw, ['birthPlace', 'birthplace'])) presentFields.add('birthPlace');
  if (hasAnyKey(raw, ['district'])) presentFields.add('district');
  if (hasAnyKey(raw, ['division'])) presentFields.add('division');
  if (hasAnyKey(raw, ['formats'])) presentFields.add('formats');
  if (hasAnyKey(raw, ['eraTags', 'eratags'])) presentFields.add('eraTags');
  if (
    hasAnyKey(raw, [
      'statsSummary',
      ...['test', 'odi', 't20i'].flatMap((p) => [
        `${p}Matches`, `${p}matches`,
        `${p}Runs`, `${p}runs`,
        `${p}Wickets`, `${p}wickets`,
        `${p}Avg`, `${p}avg`,
        `${p}SR`, `${p}sr`,
        `${p}HS`, `${p}hs`,
        `${p}100s`, `${p}50s`,
        `${p}Econ`, `${p}econ`,
        `${p}5WI`, `${p}5wi`,
        `${p}BBI`, `${p}bbi`,
      ]),
    ])
  ) {
    presentFields.add('statsSummary');
  }
  if (hasAnyKey(raw, ['bioEn', 'bioen'])) presentFields.add('bioEn');
  if (hasAnyKey(raw, ['bioBn', 'biobn'])) presentFields.add('bioBn');
  if (hasAnyKey(raw, ['achievementsEn'])) presentFields.add('achievementsEn');
  if (hasAnyKey(raw, ['achievementsBn'])) presentFields.add('achievementsBn');
  if (awards) presentFields.add('awards');
  if (hasAnyKey(raw, ['sourceUrls'])) presentFields.add('sourceUrls');
  if (hasAnyKey(raw, ['imageUrl', 'imageurl'])) presentFields.add('imageUrl');
  if (hasAnyKey(raw, ['featured'])) presentFields.add('featured');
  if (hasAnyKey(raw, ['status'])) presentFields.add('status');

  const player: Player = {
    id,
    fullName,
    knownAs,
    dob,
    birthPlace: String(raw.birthPlace || raw.birthplace || '').trim(),
    district: String(raw.district || '').trim(),
    role,
    division,
    formats: resolvedFormats,
    eraTags: resolvedEraTags,
    statsSummary,
    bioEn: String(raw.bioEn || raw.bioen || '').trim(),
    bioBn: String(raw.bioBn || raw.biobn || '').trim(),
    achievementsEn: splitList(raw.achievementsEn),
    achievementsBn: splitList(raw.achievementsBn),
    ...(awards ? { awards } : {}),
    sourceUrls: splitList(raw.sourceUrls),
    imageUrl: imageCheck.normalized,
    featured,
    status,
  };

  return { item: { player, presentFields } };
}

export default function BulkImportPlayersModal({
  isOpen,
  onClose,
  existingIds,
  onImported,
}: BulkImportPlayersModalProps) {
  const [rawText, setRawText] = useState('');
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const parsed = useMemo(() => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      return { valid: [] as BulkImportItem[], errors: [] as string[], existingMatches: 0 };
    }

    const candidates: Record<string, unknown>[] = [];
    const parseErrors: string[] = [];

    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const json = JSON.parse(trimmed);
        const list = Array.isArray(json) ? json : [json];
        list.forEach((item) => {
          if (item && typeof item === 'object') {
            candidates.push(item as Record<string, unknown>);
          }
        });
      } catch (err) {
        parseErrors.push(
          `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse'}`
        );
      }
    } else {
      const rows = parseCsvRows(trimmed);
      if (rows.length < 2) {
        parseErrors.push('CSV input needs a header row plus at least one player row.');
      } else {
        const headers = rows[0].map((h) => h.trim());
        for (let r = 1; r < rows.length; r += 1) {
          const obj: Record<string, unknown> = {};
          headers.forEach((header, idx) => {
            if (header) {
              obj[header] = rows[r][idx] ?? '';
            }
          });
          candidates.push(obj);
        }
      }
    }

    const valid: BulkImportItem[] = [];
    const seenIds = new Set<string>();
    let existingMatches = 0;

    candidates.forEach((rawCandidate, idx) => {
      const { item, error } = normalizeCandidate(rawCandidate, idx);
      if (error) {
        parseErrors.push(error);
        return;
      }
      if (item) {
        if (seenIds.has(item.player.id)) {
          parseErrors.push(
            `Row ${idx + 1}: Duplicate slug ID "${item.player.id}" in import batch.`
          );
          return;
        }
        seenIds.add(item.player.id);
        if (existingIds.has(item.player.id)) existingMatches += 1;
        valid.push(item);
      }
    });

    return { valid, errors: parseErrors, existingMatches };
  }, [rawText, existingIds]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
        setSubmitError(null);
      }
    };
    reader.readAsText(file);
  };

  const actionableCount = overwriteExisting
    ? parsed.valid.length
    : parsed.valid.length - parsed.existingMatches;

  const handleConfirmImport = async () => {
    if (actionableCount <= 0) return;
    setImporting(true);
    setSubmitError(null);
    try {
      const result = await bulkImportPlayers(parsed.valid, existingIds, overwriteExisting);
      await onImported(result);
      setRawText('');
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Bulk import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-flag-500" />
            <h2 className="text-lg font-bold text-slate-900">Bulk Import Players (JSON / CSV)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={importing}
            className="p-1 text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
              <Upload className="w-4 h-4 text-flag-500" />
              <span>Upload .json or .csv file</span>
              <input
                type="file"
                accept=".json,.csv,application/json,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_CSV)}
                className="px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
              >
                Load Sample CSV
              </button>
              <button
                type="button"
                onClick={() => setRawText(SAMPLE_JSON)}
                className="px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
              >
                Load Sample JSON
              </button>
            </div>
          </div>

          <textarea
            rows={9}
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              setSubmitError(null);
            }}
            placeholder="Paste a JSON array of players or CSV with header row (id,fullName,knownAs,role,dob,district,formats,eraTags,odiMatches,odiRuns,odiWickets,status,featured)..."
            className="w-full p-3 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500"
          />

          <label className="flex items-start gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={overwriteExisting}
              onChange={(e) => setOverwriteExisting(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-flag-500 focus:ring-flag-500"
            />
            <span>
              Update existing players when Slug ID matches (only columns included in your batch are
              updated; omitted portraits, bios, and awards stay intact)
            </span>
          </label>

          {rawText.trim() && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  {parsed.valid.length} valid player(s) parsed
                </span>
                <span className="text-slate-600">
                  {parsed.valid.length - parsed.existingMatches} new • {parsed.existingMatches}{' '}
                  existing ({overwriteExisting ? 'will safely merge' : 'will skip'})
                </span>
              </div>

              {parsed.errors.length > 0 && (
                <div className="pt-2 border-t border-slate-200 text-red-700 space-y-1 max-h-28 overflow-y-auto">
                  {parsed.errors.map((err, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{err}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {submitError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={importing}
            className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={importing || actionableCount <= 0}
            onClick={handleConfirmImport}
            className="px-5 py-2 text-sm font-medium text-white bg-flag-500 rounded-lg hover:bg-flag-600 disabled:opacity-50"
          >
            {importing
              ? 'Importing...'
              : `Import ${actionableCount > 0 ? actionableCount : ''} Player${
                  actionableCount === 1 ? '' : 's'
                }`}
          </button>
        </div>
      </div>
    </div>
  );
}
