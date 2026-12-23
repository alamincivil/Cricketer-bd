import { formatNumber } from '../i18n/translations';
import { StatDuelCategory, StatDuelFormat } from './cricketMiniGames';
import { QuizCategoryFilter, QuizDifficulty, QuizMode } from './quizStorage';

export type ChallengeGame = 'daily' | 'guess' | 'duel' | 'grid' | 'quiz';

export interface FriendChallengePayload {
  v: 1;
  game: ChallengeGame;
  /** Sanitized short display name of the challenger. */
  from: string;
  /**
   * Score to beat:
   * - daily / guess: attempts used (1..6) if won, or 0 if failed (lower wins!)
   * - duel: winning streak (1..200, higher wins!)
   * - grid: total points (0..2100, higher wins!)
   * - quiz: correct answers count (0..total, higher pct/score wins!)
   */
  score: number;
  /** Optional solved flag for daily/guess. */
  won?: boolean;
  /** Optional puzzle number for daily. */
  puzzle?: number;
  /** Optional category for duel. */
  cat?: StatDuelCategory;
  /** Optional format for duel. */
  fmt?: StatDuelFormat;
  /** Optional board ID for grid. */
  boardId?: string;
  /** Optional solved cell count (0..9) for grid. */
  cells?: number;
  /** Optional obfuscated mystery player ID for head-to-head endless guess. */
  token?: string;
  /** Optional total question count for quiz challenges. */
  total?: number;
  /** Optional category filter for quiz challenges. */
  qCat?: QuizCategoryFilter;
  /** Optional difficulty/pace for quiz challenges. */
  qDiff?: QuizDifficulty;
  /** Optional round mode for quiz challenges. */
  qMode?: QuizMode;
  /** Optional deterministic shuffle seed for quick10 quiz challenges. */
  qSeed?: number;
}

export type ChallengeOutcome = 'won' | 'tied' | 'lost';

const VALID_GAMES = new Set<ChallengeGame>(['daily', 'guess', 'duel', 'grid', 'quiz']);
const VALID_DUEL_CATS = new Set<StatDuelCategory>([
  'all',
  'runs',
  'wickets',
  'matches',
  'hundreds',
]);
const VALID_DUEL_FMTS = new Set<StatDuelFormat>(['All', 'Test', 'ODI', 'T20I']);
const VALID_QUIZ_CATS = new Set<QuizCategoryFilter>([
  'all',
  'world-cups',
  'womens-tigers',
  'test-history',
  'captains',
]);
const VALID_QUIZ_DIFFS = new Set<QuizDifficulty>(['standard', 'blitz']);
const VALID_QUIZ_MODES = new Set<QuizMode>(['all', 'quick10']);

// Lightweight XOR mask so mystery player IDs are never trivially readable in a shared link.
const TOKEN_KEY = 0x5a;

export function encodeMysteryToken(playerId: string): string {
  try {
    const bytes = new TextEncoder().encode(playerId);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i] ^ ((TOKEN_KEY + i * 7) & 0xff));
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeMysteryToken(token: string): string | null {
  try {
    const clean = token.trim().replace(/-/g, '+').replace(/_/g, '/');
    if (!clean || clean.length > 160) return null;
    const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i) ^ ((TOKEN_KEY + i * 7) & 0xff);
    }
    const decoded = new TextDecoder().decode(bytes).trim();
    if (!/^[a-z0-9-]{2,80}$/i.test(decoded)) return null;
    return decoded;
  } catch {
    return null;
  }
}

/** Deterministic Fisher-Yates shuffle so friends get the exact same quiz questions. */
export function seededShuffle<T>(items: T[], seed: number): T[] {
  const copy = [...items];
  let state = (Math.floor(seed) >>> 0) || 1337;
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateChallengeSeed(): number {
  return Math.floor(Math.random() * 899999) + 100000;
}

function sanitizeName(raw: string | undefined): string {
  if (!raw) return '';
  return raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 24);
}

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): string | null {
  try {
    const clean = input.trim().replace(/-/g, '+').replace(/_/g, '/');
    if (!clean || clean.length > 600) return null;
    const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function encodeChallengePayload(payload: FriendChallengePayload): string {
  const compact: Record<string, unknown> = {
    v: 1,
    g: payload.game,
    n: sanitizeName(payload.from) || 'Tiger Fan',
    s: Math.max(0, Math.min(3000, Math.round(payload.score))),
  };
  if (typeof payload.won === 'boolean') compact.w = payload.won ? 1 : 0;
  if (typeof payload.puzzle === 'number' && payload.puzzle > 0) {
    compact.p = Math.round(payload.puzzle);
  }
  if (payload.cat && VALID_DUEL_CATS.has(payload.cat)) compact.c = payload.cat;
  if (payload.fmt && VALID_DUEL_FMTS.has(payload.fmt)) compact.f = payload.fmt;
  if (payload.boardId && /^[a-z0-9_-]{2,48}$/i.test(payload.boardId)) {
    compact.b = payload.boardId;
  }
  if (typeof payload.cells === 'number') {
    compact.k = Math.max(0, Math.min(9, Math.round(payload.cells)));
  }
  if (payload.token && /^[A-Za-z0-9_-]{2,160}$/.test(payload.token)) {
    compact.t = payload.token;
  }
  if (typeof payload.total === 'number' && payload.total > 0) {
    compact.q = Math.max(1, Math.min(200, Math.round(payload.total)));
  }
  if (payload.qCat && VALID_QUIZ_CATS.has(payload.qCat)) compact.qc = payload.qCat;
  if (payload.qDiff && VALID_QUIZ_DIFFS.has(payload.qDiff)) compact.qd = payload.qDiff;
  if (payload.qMode && VALID_QUIZ_MODES.has(payload.qMode)) compact.qm = payload.qMode;
  if (typeof payload.qSeed === 'number' && Number.isFinite(payload.qSeed) && payload.qSeed > 0) {
    compact.qs = Math.round(payload.qSeed);
  }
  return toBase64Url(JSON.stringify(compact));
}

export function decodeChallengePayload(raw: string | null | undefined): FriendChallengePayload | null {
  if (!raw) return null;
  const json = fromBase64Url(raw);
  if (!json) return null;

  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    if (parsed.v !== 1 || typeof parsed.g !== 'string') return null;
    if (!VALID_GAMES.has(parsed.g as ChallengeGame)) return null;

    const game = parsed.g as ChallengeGame;
    const score =
      typeof parsed.s === 'number' && Number.isFinite(parsed.s)
        ? Math.max(0, Math.min(3000, Math.round(parsed.s)))
        : 0;

    const out: FriendChallengePayload = {
      v: 1,
      game,
      from: sanitizeName(typeof parsed.n === 'string' ? parsed.n : '') || 'Tiger Fan',
      score,
    };

    if (parsed.w === 1) out.won = true;
    else if (parsed.w === 0) out.won = false;

    if (typeof parsed.p === 'number' && Number.isFinite(parsed.p) && parsed.p > 0) {
      out.puzzle = Math.round(parsed.p);
    }
    if (typeof parsed.c === 'string' && VALID_DUEL_CATS.has(parsed.c as StatDuelCategory)) {
      out.cat = parsed.c as StatDuelCategory;
    }
    if (typeof parsed.f === 'string' && VALID_DUEL_FMTS.has(parsed.f as StatDuelFormat)) {
      out.fmt = parsed.f as StatDuelFormat;
    }
    if (typeof parsed.b === 'string' && /^[a-z0-9_-]{2,48}$/i.test(parsed.b)) {
      out.boardId = parsed.b;
    }
    if (typeof parsed.k === 'number' && Number.isFinite(parsed.k)) {
      out.cells = Math.max(0, Math.min(9, Math.round(parsed.k)));
    }
    if (typeof parsed.t === 'string' && /^[A-Za-z0-9_-]{2,160}$/.test(parsed.t)) {
      out.token = parsed.t;
    }
    if (typeof parsed.q === 'number' && Number.isFinite(parsed.q) && parsed.q > 0) {
      out.total = Math.max(1, Math.min(200, Math.round(parsed.q)));
    }
    if (typeof parsed.qc === 'string' && VALID_QUIZ_CATS.has(parsed.qc as QuizCategoryFilter)) {
      out.qCat = parsed.qc as QuizCategoryFilter;
    }
    if (typeof parsed.qd === 'string' && VALID_QUIZ_DIFFS.has(parsed.qd as QuizDifficulty)) {
      out.qDiff = parsed.qd as QuizDifficulty;
    }
    if (typeof parsed.qm === 'string' && VALID_QUIZ_MODES.has(parsed.qm as QuizMode)) {
      out.qMode = parsed.qm as QuizMode;
    }
    if (typeof parsed.qs === 'number' && Number.isFinite(parsed.qs) && parsed.qs > 0) {
      out.qSeed = Math.round(parsed.qs);
    }

    return out;
  } catch {
    return null;
  }
}

export function buildChallengePath(payload: FriendChallengePayload): string {
  const encoded = encodeChallengePayload(payload);
  if (payload.game === 'daily') {
    return `/daily?ch=${encoded}`;
  }
  if (payload.game === 'quiz') {
    return `/quiz?ch=${encoded}`;
  }
  return `/games?game=${payload.game}&ch=${encoded}`;
}

export function buildChallengeUrl(payload: FriendChallengePayload): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://cricketer.bd';
  return `${origin}${buildChallengePath(payload)}`;
}

export function buildChallengeShareMessage(
  payload: FriendChallengePayload,
  lang: 'en' | 'bn'
): string {
  const url = buildChallengeUrl(payload);
  const name = sanitizeName(payload.from) || (lang === 'bn' ? 'একজন ফ্যান' : 'A Tiger fan');

  if (payload.game === 'quiz') {
    const hasScore = payload.score > 0 && typeof payload.total === 'number' && payload.total > 0;
    const paceLabel =
      payload.qDiff === 'blitz'
        ? lang === 'bn'
          ? 'ব্লিটজ (১৫ সেকেন্ড)'
          : 'Blitz 15s'
        : lang === 'bn'
          ? 'স্ট্যান্ডার্ড'
          : 'Standard';
    if (lang === 'bn') {
      if (hasScore) {
        const pct = Math.round((payload.score / (payload.total || 1)) * 100);
        return `🏏 ${name} আপনাকে বাংলাদেশ ক্রিকেট কুইজে (${paceLabel}) চ্যালেঞ্জ করেছেন — আমার স্কোর ${formatNumber(payload.score, 'bn')}/${formatNumber(payload.total!, 'bn')} (${formatNumber(pct, 'bn')}%)!\nআমার স্কোর হারাতে পারবেন?\n${url}`;
      }
      return `🏏 ${name} আপনাকে বাংলাদেশ ক্রিকেট কুইজে (${paceLabel}) অংশ নেওয়ার চ্যালেঞ্জ দিয়েছেন!\nদেখি আপনি কত পান:\n${url}`;
    }
    if (hasScore) {
      const pct = Math.round((payload.score / (payload.total || 1)) * 100);
      return `🏏 ${name} challenged you on the Bangladesh Cricket Trivia Quiz (${paceLabel}) — beat my score of ${payload.score}/${payload.total} (${pct}%)!\n${url}`;
    }
    return `🏏 ${name} challenged you to a Bangladesh Cricket Trivia Quiz (${paceLabel})!\nSee how you score:\n${url}`;
  }

  if (payload.game === 'daily') {
    const pNum = payload.puzzle ? `#${formatNumber(payload.puzzle, lang)}` : '';
    if (lang === 'bn') {
      const scoreText = payload.won
        ? `${formatNumber(payload.score, 'bn')}/৬ চেষ্টায়`
        : 'শেষ করতে পারিনি';
      return `🏏 ${name} আপনাকে দৈনিক টাইগার চ্যালেঞ্জে ${pNum} আমন্ত্রণ জানিয়েছেন (${scoreText})!\nআমার স্কোর হারাতে পারবেন?\n${url}`;
    }
    const scoreText = payload.won ? `in ${payload.score}/6 tries` : 'couldn’t crack it';
    return `🏏 ${name} challenged you on Daily Mystery Tiger ${pNum} (${scoreText})!\nCan you beat my score?\n${url}`;
  }

  if (payload.game === 'guess') {
    if (lang === 'bn') {
      const scoreText = payload.won
        ? `আমি ${formatNumber(payload.score, 'bn')}/৬ চেষ্টায় ধরেছি`
        : 'আমি ৬ চেষ্টায় ধরতে পারিনি';
      return `🏏 ${name} আপনাকে একই বাংলাদেশি ক্রিকেটার চেনার চ্যালেঞ্জ দিয়েছেন (${scoreText})!\nদেখি আপনি কত চেষ্টায় ধরতে পারেন:\n${url}`;
    }
    const scoreText = payload.won
      ? `I solved it in ${payload.score}/6`
      : 'I missed it in 6 tries';
    return `🏏 ${name} challenged you to guess the exact same Bangladesh cricketer (${scoreText})!\nPlay head-to-head:\n${url}`;
  }

  if (payload.game === 'duel') {
    if (lang === 'bn') {
      return `🏏 ${name} আপনাকে স্ট্যাট ডুয়েলে চ্যালেঞ্জ করেছেন — আমার স্ট্রিক ${formatNumber(payload.score, 'bn')}! ভাঙতে পারবেন?\n${url}`;
    }
    return `🏏 ${name} challenged you on Stat Duel — beat my streak of ${payload.score}!\n${url}`;
  }

  // grid
  const cells = payload.cells ?? 0;
  if (lang === 'bn') {
    return `🏏 ${name} আপনাকে টাইগার্স গ্রিড ৩×৩-এ চ্যালেঞ্জ করেছেন (${formatNumber(cells, 'bn')}/৯ সঠিক · ${formatNumber(payload.score, 'bn')} পয়েন্ট)!\nআমার স্কোর হারাতে পারবেন?\n${url}`;
  }
  return `🏏 ${name} challenged you on Tigers Grid 3×3 (${cells}/9 solved · ${payload.score} pts)!\nCan you top my board?\n${url}`;
}

export function buildWhatsAppChallengeUrl(
  payload: FriendChallengePayload,
  lang: 'en' | 'bn'
): string {
  const msg = buildChallengeShareMessage(payload, lang);
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
}

export function evaluateChallengeOutcome(
  challenge: FriendChallengePayload,
  playerResult: { score: number; total?: number; won?: boolean }
): ChallengeOutcome {
  if (challenge.game === 'quiz') {
    const chTotal = challenge.total && challenge.total > 0 ? challenge.total : 1;
    const myTotal = playerResult.total && playerResult.total > 0 ? playerResult.total : chTotal;
    const chPct = challenge.score / chTotal;
    const myPct = playerResult.score / myTotal;
    if (myPct > chPct + 0.0001) return 'won';
    if (myPct < chPct - 0.0001) return 'lost';
    if (playerResult.score > challenge.score) return 'won';
    if (playerResult.score < challenge.score) return 'lost';
    return 'tied';
  }

  if (challenge.game === 'daily' || challenge.game === 'guess') {
    const chWon = challenge.won !== false && challenge.score > 0;
    const myWon = playerResult.won !== false && playerResult.score > 0;
    if (myWon && !chWon) return 'won';
    if (!myWon && chWon) return 'lost';
    if (!myWon && !chWon) return 'tied';
    if (playerResult.score < challenge.score) return 'won';
    if (playerResult.score > challenge.score) return 'lost';
    return 'tied';
  }

  // Higher score / streak wins for duel and grid
  if (playerResult.score > challenge.score) return 'won';
  if (playerResult.score < challenge.score) return 'lost';
  return 'tied';
}

export function describeChallengeTarget(
  challenge: FriendChallengePayload,
  lang: 'en' | 'bn'
): string {
  if (challenge.game === 'quiz') {
    if (challenge.score <= 0 || !challenge.total) {
      return lang === 'bn'
        ? 'সর্বোচ্চ স্কোর করে বন্ধুকে চ্যালেঞ্জ পাঠান'
        : 'Finish the round and send your score back';
    }
    const pct = Math.round((challenge.score / challenge.total) * 100);
    if (lang === 'bn') {
      return `${formatNumber(challenge.score, 'bn')}/${formatNumber(challenge.total, 'bn')} (${formatNumber(pct, 'bn')}%) স্কোর ছাড়িয়ে যান`;
    }
    return `Beat ${challenge.score}/${challenge.total} (${pct}%)`;
  }

  if (challenge.game === 'daily' || challenge.game === 'guess') {
    if (challenge.won === false || challenge.score <= 0) {
      return lang === 'bn'
        ? 'সমাধান করলেই জয়ী!'
        : 'Solve it to win the challenge!';
    }
    if (lang === 'bn') {
      return `${formatNumber(challenge.score, 'bn')}/৬ চেষ্টার কমে সমাধান করুন`;
    }
    return `Solve in fewer than ${challenge.score}/6 tries`;
  }

  if (challenge.game === 'duel') {
    if (lang === 'bn') {
      return `${formatNumber(challenge.score, 'bn')} স্ট্রিক ছাড়িয়ে যান`;
    }
    return `Beat a streak of ${challenge.score}`;
  }

  if (lang === 'bn') {
    return `${formatNumber(challenge.score, 'bn')} পয়েন্ট ছাড়িয়ে যান`;
  }
  return `Beat ${challenge.score} pts on this board`;
}
