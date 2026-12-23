import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { logAdminAction } from './auditLog';
import {
  AdminPermission,
  AdminRole,
  PERMISSION_META_MAP,
  ROLE_DEFAULT_PERMISSIONS,
  diffPermissions,
  getEffectivePermissions,
  isValidAdminRole,
  normalizePermissions,
} from '../utils/rbac';
import {
  DEFAULT_IP_WHITELIST_POLICY,
  IpWhitelistPolicy,
  sanitizeIpWhitelistPolicy,
} from '../utils/ipWhitelist';
import { FormatStats, Player, PlayerDivision, StatsSummary } from '../types/player';
import { QuizCategory, QUIZ_CATEGORIES, QuizQuestionItem, DEFAULT_QUIZ_QUESTIONS } from '../data/defaultQuiz';
import { TOURNAMENT_CAMPAIGNS, TournamentCampaign } from '../data/tournaments';
import {
  BangladeshFixture,
  UPCOMING_BANGLADESH_FIXTURES,
} from '../data/fixturesSchedule';
import { TrophyEntry } from '../data/trophyCabinet';
import { HistoricMatch } from '../data/historicMatches';
import { CricketDebate, DebateSide } from '../data/debateArena';
import { compareBestBowling, compareHighScores } from './players';
import { sanitizeSafeHttpUrlList, validateSafeImageUrl } from '../utils/mediaValidation';
import playersJson from '../data/players.json';
import captainsJson from '../data/captains.json';
import erasJson from '../data/eras.json';
import milestonesJson from '../data/milestones.json';

export interface CaptainRecord {
  docId?: string;
  id: string;
  name: string;
  format: 'Test' | 'ODI' | 'T20I';
  tenure: string;
  matches: number;
  won: number;
  lost: number;
  drawn: number;
  winPercentage: number;
}

export interface EraRecord {
  slug: string;
  title: string;
  decade: string;
  storyEn: string;
  storyBn?: string;
  eraTags: string[];
  highlightPlayer: string;
}

export interface MilestoneRecord {
  id: string;
  date: string;
  title: string;
  titleBn?: string;
  description: string;
  descriptionBn?: string;
  players: string[];
  era: 'pioneers' | 'golden-era' | 'modern-stars';
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: AdminRole;
  permissions?: AdminPermission[];
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface CatalogMetaRecord {
  version: number;
  updatedBy?: string;
}

export function sanitizeSlugId(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128);
}

export function getCaptainDocId(id: string, format: string): string {
  return `${sanitizeSlugId(id)}__${format.toLowerCase()}`;
}

function sanitizeFormatStats(fmtStats: FormatStats): FormatStats {
  const clean: FormatStats = {
    matches: Math.max(0, Math.min(2000, Math.round(Number(fmtStats.matches) || 0))),
    runs: Math.max(0, Math.min(50000, Math.round(Number(fmtStats.runs) || 0))),
    wickets: Math.max(0, Math.min(2000, Math.round(Number(fmtStats.wickets) || 0))),
  };

  if (typeof fmtStats.battingAvg === 'number' && Number.isFinite(fmtStats.battingAvg) && fmtStats.battingAvg >= 0) {
    clean.battingAvg = Math.min(200, Math.round(fmtStats.battingAvg * 100) / 100);
  }
  if (typeof fmtStats.strikeRate === 'number' && Number.isFinite(fmtStats.strikeRate) && fmtStats.strikeRate >= 0) {
    clean.strikeRate = Math.min(500, Math.round(fmtStats.strikeRate * 100) / 100);
  }
  if (typeof fmtStats.highScore === 'string') {
    const trimmedHs = fmtStats.highScore.trim().slice(0, 16);
    if (/^[0-9]{1,3}\*?$/.test(trimmedHs)) {
      clean.highScore = trimmedHs;
    }
  }
  if (typeof fmtStats.hundreds === 'number' && Number.isFinite(fmtStats.hundreds) && fmtStats.hundreds >= 0) {
    clean.hundreds = Math.min(200, Math.round(fmtStats.hundreds));
  }
  if (typeof fmtStats.fifties === 'number' && Number.isFinite(fmtStats.fifties) && fmtStats.fifties >= 0) {
    clean.fifties = Math.min(300, Math.round(fmtStats.fifties));
  }
  if (typeof fmtStats.economy === 'number' && Number.isFinite(fmtStats.economy) && fmtStats.economy >= 0) {
    clean.economy = Math.min(36, Math.round(fmtStats.economy * 100) / 100);
  }
  if (typeof fmtStats.fiveWickets === 'number' && Number.isFinite(fmtStats.fiveWickets) && fmtStats.fiveWickets >= 0) {
    clean.fiveWickets = Math.min(100, Math.round(fmtStats.fiveWickets));
  }
  if (typeof fmtStats.bestBowling === 'string') {
    const trimmedBbi = fmtStats.bestBowling.trim().slice(0, 16);
    if (/^[0-9]{1,2}\/[0-9]{1,3}$/.test(trimmedBbi)) {
      clean.bestBowling = trimmedBbi;
    }
  }

  return clean;
}

function sanitizeStatsSummary(summary?: StatsSummary): StatsSummary {
  const result: StatsSummary = {};
  if (summary?.test) {
    result.test = sanitizeFormatStats(summary.test);
  }
  if (summary?.odi) {
    result.odi = sanitizeFormatStats(summary.odi);
  }
  if (summary?.t20i) {
    result.t20i = sanitizeFormatStats(summary.t20i);
  }
  return result;
}

export function resolvePlayerDivision(player: Pick<Player, 'division' | 'eraTags' | 'formats' | 'statsSummary'>): PlayerDivision {
  if (player.division === 'men' || player.division === 'women' || player.division === 'domestic') {
    return player.division;
  }
  if ((player.eraTags || []).some((tag) => /women/i.test(tag))) {
    return 'women';
  }
  const intlMatches =
    (player.statsSummary?.test?.matches || 0) +
    (player.statsSummary?.odi?.matches || 0) +
    (player.statsSummary?.t20i?.matches || 0);
  if (intlMatches === 0 || (player.formats?.length === 1 && player.formats[0] === 'Domestic')) {
    return 'domestic';
  }
  return 'men';
}

function buildPlayerPayload(player: Player) {
  const payload: Record<string, unknown> = {
    id: sanitizeSlugId(player.id),
    fullName: player.fullName.trim().slice(0, 120),
    knownAs: player.knownAs.trim().slice(0, 80),
    dob: (player.dob || '').trim().slice(0, 32),
    birthPlace: (player.birthPlace || '').trim().slice(0, 160),
    district: (player.district || '').trim().slice(0, 80),
    role: player.role.trim().slice(0, 60),
    division: resolvePlayerDivision(player),
    formats: (player.formats || []).slice(0, 5).map((s) => String(s).trim()),
    eraTags: (player.eraTags || []).slice(0, 10).map((s) => String(s).trim()),
    statsSummary: sanitizeStatsSummary(player.statsSummary),
    bioEn: (player.bioEn || '').trim().slice(0, 8000),
    bioBn: (player.bioBn || '').trim().slice(0, 8000),
    sourceUrls: sanitizeSafeHttpUrlList(player.sourceUrls),
  };
  const cleanBirthPlaceBn = (player.birthPlaceBn || '').trim().slice(0, 160);
  if (cleanBirthPlaceBn) {
    payload.birthPlaceBn = cleanBirthPlaceBn;
  }
  const cleanAchEn = (player.achievementsEn || [])
    .map((s) => String(s).trim().slice(0, 400))
    .filter(Boolean)
    .slice(0, 30);
  if (cleanAchEn.length > 0) {
    payload.achievementsEn = cleanAchEn;
  }

  const cleanAchBn = (player.achievementsBn || [])
    .map((s) => String(s).trim().slice(0, 400))
    .filter(Boolean)
    .slice(0, 30);
  if (cleanAchBn.length > 0) {
    payload.achievementsBn = cleanAchBn;
  }

  const cleanAwards = (player.awards || [])
    .filter((a) => a && typeof a.name === 'string' && a.name.trim().length > 0)
    .slice(0, 30)
    .map((a) => {
      const nameBn = typeof a.nameBn === 'string' ? a.nameBn.trim().slice(0, 140) : '';
      const significanceBn =
        typeof a.significanceBn === 'string' ? a.significanceBn.trim().slice(0, 400) : '';
      return {
        name: String(a.name).trim().slice(0, 140),
        ...(nameBn ? { nameBn } : {}),
        year: Math.max(1970, Math.min(2035, Math.round(Number(a.year) || new Date().getFullYear()))),
        significance: String(a.significance || '').trim().slice(0, 400),
        ...(significanceBn ? { significanceBn } : {}),
      };
    });
  if (cleanAwards.length > 0) {
    payload.awards = cleanAwards;
  }
  const imageCheck = validateSafeImageUrl(player.imageUrl);
  if (imageCheck.reason === 'ok') {
    payload.imageUrl = imageCheck.normalized.slice(0, 500);
  }
  payload.featured = Boolean(player.featured);
  payload.status = player.status === 'draft' ? 'draft' : 'published';
  return payload;
}

export async function bumpCatalogVersion(): Promise<void> {
  const path = 'meta/catalog';
  const ref = doc(db, 'meta', 'catalog');
  try {
    const snap = await getDoc(ref);
    const updatedBy = (auth.currentUser?.email || 'admin').slice(0, 200);
    if (!snap.exists()) {
      await setDoc(ref, {
        version: 1,
        updatedBy,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        version: increment(1),
        updatedBy,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getCatalogMeta(): Promise<CatalogMetaRecord | null> {
  const path = 'meta/catalog';
  try {
    const snap = await getDoc(doc(db, 'meta', 'catalog'));
    if (!snap.exists()) return null;
    return snap.data() as CatalogMetaRecord;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchAllFirestoreCollections(): Promise<{
  players: Player[];
  captains: CaptainRecord[];
  eras: EraRecord[];
  milestones: MilestoneRecord[];
  tournaments: TournamentCampaign[];
  fixtures: BangladeshFixture[];
  trophies: TrophyEntry[];
  historicMatches: HistoricMatch[];
  debates: CricketDebate[];
  quizQuestions: QuizQuestionItem[];
}> {
  try {
    const [
      playersSnap,
      captainsSnap,
      erasSnap,
      milestonesSnap,
      tournamentsSnap,
      fixturesSnap,
      trophiesSnap,
      historicMatchesSnap,
      debatesSnap,
      quizSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'players'), limit(500))),
      getDocs(query(collection(db, 'captains'), limit(200))),
      getDocs(query(collection(db, 'eras'), limit(50))),
      getDocs(query(collection(db, 'milestones'), limit(200))),
      getDocs(query(collection(db, 'tournaments'), limit(150))),
      getDocs(query(collection(db, 'fixtures'), limit(100))),
      getDocs(query(collection(db, 'trophies'), limit(100))),
      getDocs(query(collection(db, 'historicMatches'), limit(100))),
      getDocs(query(collection(db, 'debates'), limit(100))),
      getDocs(query(collection(db, 'quizQuestions'), limit(200))),
    ]);

    return {
      players: playersSnap.docs.map((d) => d.data() as Player),
      captains: captainsSnap.docs.map((d) => ({
        docId: d.id,
        ...(d.data() as CaptainRecord),
      })),
      eras: erasSnap.docs.map((d) => d.data() as EraRecord),
      milestones: milestonesSnap.docs.map((d) => d.data() as MilestoneRecord),
      tournaments: tournamentsSnap.docs.map((d) => d.data() as TournamentCampaign),
      fixtures: fixturesSnap.docs.map((d) => d.data() as BangladeshFixture),
      trophies: trophiesSnap.docs.map((d) => d.data() as TrophyEntry),
      historicMatches: historicMatchesSnap.docs.map((d) => d.data() as HistoricMatch),
      debates: debatesSnap.docs.map((d) => d.data() as CricketDebate),
      quizQuestions: quizSnap.docs.map((d) => d.data() as QuizQuestionItem),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'catalog');
  }
}

export async function setPlayerFeatured(
  playerId: string,
  featured: boolean
): Promise<void> {
  const cleanId = sanitizeSlugId(playerId);
  const path = `players/${cleanId}`;
  try {
    await updateDoc(doc(db, 'players', cleanId), {
      featured,
      updatedAt: serverTimestamp(),
    });
    await bumpCatalogVersion();
    void logAdminAction({
      action: featured ? 'pin' : 'unpin',
      resourceType: 'player',
      resourceId: cleanId,
      summary: `${featured ? 'Pinned' : 'Unpinned'} player ${cleanId} on Home Spotlight`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Players CRUD
// ---------------------------------------------------------------------------
export async function savePlayer(player: Player, isNew: boolean): Promise<void> {
  const imageCheck = validateSafeImageUrl(player.imageUrl);
  if (!imageCheck.valid) {
    throw new Error(imageCheck.message || 'Invalid player portrait URL.');
  }

  const playerId = sanitizeSlugId(player.id);
  const path = `players/${playerId}`;
  const ref = doc(db, 'players', playerId);
  const payload = buildPlayerPayload({ ...player, id: playerId });

  try {
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingData = snap.data() as Record<string, unknown>;
        const { id: _id, ...updatePayload } = payload;
        const updateData: Record<string, unknown> = {
          ...updatePayload,
          updatedAt: serverTimestamp(),
        };
        if (!('birthPlaceBn' in updatePayload) && existingData.birthPlaceBn !== undefined) {
          updateData.birthPlaceBn = deleteField();
        }
        if (!('imageUrl' in updatePayload) && existingData.imageUrl !== undefined) {
          updateData.imageUrl = deleteField();
        }
        if (!('awards' in updatePayload) && existingData.awards !== undefined) {
          updateData.awards = deleteField();
        }
        if (!('achievementsEn' in updatePayload) && existingData.achievementsEn !== undefined) {
          updateData.achievementsEn = deleteField();
        }
        if (!('achievementsBn' in updatePayload) && existingData.achievementsBn !== undefined) {
          updateData.achievementsBn = deleteField();
        }
        await updateDoc(ref, updateData as Record<string, never>);
      }
    }
    await bumpCatalogVersion();
    void logAdminAction({
      action: isNew ? 'create' : 'update',
      resourceType: 'player',
      resourceId: playerId,
      resourceLabel: player.knownAs || player.fullName,
      summary: `${isNew ? 'Created' : 'Updated'} player profile: ${player.knownAs || player.fullName}`,
    });
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function clearPlayersImageUrls(playerIds: string[]): Promise<number> {
  const cleanIds = Array.from(
    new Set(playerIds.map((id) => sanitizeSlugId(id)).filter(Boolean))
  );
  if (cleanIds.length === 0) return 0;

  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < cleanIds.length; i += CHUNK_SIZE) {
      const chunk = cleanIds.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.update(doc(db, 'players', id), {
          imageUrl: deleteField(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    await bumpCatalogVersion();
    return cleanIds.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'players/clear-media');
  }
}

export async function updatePlayerImageUrl(
  player: Player,
  nextImageUrl: string
): Promise<string> {
  const check = validateSafeImageUrl(nextImageUrl);
  if (!check.valid) {
    throw new Error(check.message || 'Invalid portrait URL.');
  }

  const cleanId = sanitizeSlugId(player.id);
  const path = `players/${cleanId}`;
  const ref = doc(db, 'players', cleanId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload = buildPlayerPayload({
        ...player,
        id: cleanId,
        imageUrl: check.normalized || undefined,
      });
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (check.reason === 'empty') {
      await updateDoc(ref, {
        imageUrl: deleteField(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        imageUrl: check.normalized,
        updatedAt: serverTimestamp(),
      });
    }
    await bumpCatalogVersion();
    return check.normalized;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function batchUpdatePlayerImageUrls(
  updates: Array<{ player: Player; imageUrl: string }>
): Promise<number> {
  if (updates.length === 0) return 0;

  const validated = updates.map((entry) => {
    const check = validateSafeImageUrl(entry.imageUrl);
    if (!check.valid) {
      throw new Error(
        `Invalid URL for ${entry.player.knownAs || entry.player.fullName}: ${check.message || 'Must be a valid HTTPS URL.'}`
      );
    }
    return {
      cleanId: sanitizeSlugId(entry.player.id),
      player: entry.player,
      normalized: check.normalized,
      isEmpty: check.reason === 'empty',
    };
  });

  const CHUNK_SIZE = 200;
  try {
    for (let i = 0; i < validated.length; i += CHUNK_SIZE) {
      const chunk = validated.slice(i, i + CHUNK_SIZE);
      const snaps = await Promise.all(
        chunk.map((item) => getDoc(doc(db, 'players', item.cleanId)))
      );
      const batch = writeBatch(db);
      chunk.forEach((item, idx) => {
        const ref = doc(db, 'players', item.cleanId);
        const exists = snaps[idx]?.exists();
        if (!exists) {
          const payload = buildPlayerPayload({
            ...item.player,
            id: item.cleanId,
            imageUrl: item.normalized || undefined,
          });
          batch.set(ref, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (item.isEmpty) {
          batch.update(ref, {
            imageUrl: deleteField(),
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.update(ref, {
            imageUrl: item.normalized,
            updatedAt: serverTimestamp(),
          });
        }
      });
      await batch.commit();
    }
    await bumpCatalogVersion();
    return validated.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'players/batch-media-update');
  }
}

export async function removePlayer(playerId: string): Promise<void> {
  const path = `players/${playerId}`;
  try {
    await deleteDoc(doc(db, 'players', playerId));
    await bumpCatalogVersion();
    void logAdminAction({
      action: 'delete',
      resourceType: 'player',
      resourceId: playerId,
      summary: `Deleted player profile ${playerId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updatePlayerFlags(
  playerId: string,
  flags: { featured?: boolean; status?: 'published' | 'draft' }
): Promise<void> {
  const cleanId = sanitizeSlugId(playerId);
  const path = `players/${cleanId}`;
  const ref = doc(db, 'players', cleanId);
  const payload: {
    featured?: boolean;
    status?: 'published' | 'draft';
    updatedAt: ReturnType<typeof serverTimestamp>;
  } = {
    updatedAt: serverTimestamp(),
  };
  if (typeof flags.featured === 'boolean') {
    payload.featured = flags.featured;
  }
  if (flags.status === 'published' || flags.status === 'draft') {
    payload.status = flags.status;
  }
  try {
    await updateDoc(ref, payload);
    await bumpCatalogVersion();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function bulkUpdatePlayerFlags(
  playersToUpdate: Player[],
  flags: { featured?: boolean; status?: 'published' | 'draft' }
): Promise<number> {
  const hasFeatured = typeof flags.featured === 'boolean';
  const hasStatus = flags.status === 'published' || flags.status === 'draft';
  if (!hasFeatured && !hasStatus) return 0;

  const uniqueMap = new Map<string, Player>();
  for (const player of playersToUpdate) {
    const cleanId = sanitizeSlugId(player.id);
    if (cleanId && !uniqueMap.has(cleanId)) {
      uniqueMap.set(cleanId, { ...player, id: cleanId });
    }
  }
  const uniquePlayers = Array.from(uniqueMap.values());
  if (uniquePlayers.length === 0) return 0;

  const CHUNK_SIZE = 400;
  try {
    const existingSnap = await getDocs(query(collection(db, 'players'), limit(500)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));

    for (let i = 0; i < uniquePlayers.length; i += CHUNK_SIZE) {
      const chunk = uniquePlayers.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const player of chunk) {
        const ref = doc(db, 'players', player.id);
        if (existingIds.has(player.id)) {
          const updatePayload: {
            featured?: boolean;
            status?: 'published' | 'draft';
            updatedAt: ReturnType<typeof serverTimestamp>;
          } = {
            updatedAt: serverTimestamp(),
          };
          if (hasFeatured) updatePayload.featured = flags.featured;
          if (hasStatus) updatePayload.status = flags.status;
          batch.update(ref, updatePayload);
        } else {
          const merged: Player = {
            ...player,
            ...(hasFeatured ? { featured: flags.featured } : {}),
            ...(hasStatus ? { status: flags.status } : {}),
          };
          batch.set(ref, {
            ...buildPlayerPayload(merged),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    }

    await bumpCatalogVersion();
    return uniquePlayers.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'players/bulk-flags');
  }
}

export interface BulkImportItem {
  player: Player;
  presentFields?: Set<string>;
}

const BULK_PARTIAL_SCALAR_FIELDS = [
  'fullName',
  'knownAs',
  'dob',
  'birthPlace',
  'district',
  'role',
  'division',
  'formats',
  'eraTags',
  'statsSummary',
  'bioEn',
  'bioBn',
  'achievementsEn',
  'achievementsBn',
  'awards',
  'sourceUrls',
  'featured',
  'status',
] as const;

export async function bulkImportPlayers(
  items: Array<Player | BulkImportItem>,
  existingIds: Set<string>,
  overwriteExisting: boolean
): Promise<{ created: number; updated: number; skipped: number }> {
  const ops: Array<{
    type: 'set' | 'update';
    ref: ReturnType<typeof doc>;
    data: Record<string, unknown>;
  }> = [];

  let created = 0;
  let updated = 0;
  let skipped = 0;
  const seenBatchIds = new Set<string>();

  for (const rawItem of items) {
    const item = 'player' in rawItem ? rawItem.player : rawItem;
    const presentFields = 'player' in rawItem ? rawItem.presentFields : undefined;

    const cleanId = sanitizeSlugId(item.id || item.fullName);
    if (!cleanId || seenBatchIds.has(cleanId)) {
      skipped += 1;
      continue;
    }
    seenBatchIds.add(cleanId);

    const imageCheck = validateSafeImageUrl(item.imageUrl);
    if (!imageCheck.valid) {
      throw new Error(`Player "${item.fullName}" (${cleanId}): ${imageCheck.message}`);
    }

    const payload = buildPlayerPayload({ ...item, id: cleanId });
    const exists = existingIds.has(cleanId);

    if (exists && !overwriteExisting) {
      skipped += 1;
      continue;
    }

    const ref = doc(db, 'players', cleanId);
    if (exists) {
      const { id: _id, ...updatePayload } = payload;
      let finalUpdate: Record<string, unknown>;

      if (presentFields && presentFields.size > 0) {
        finalUpdate = {};
        for (const field of BULK_PARTIAL_SCALAR_FIELDS) {
          if (presentFields.has(field) && field in updatePayload) {
            finalUpdate[field] = updatePayload[field];
          }
        }
        // Only update imageUrl on existing docs if explicitly present and valid non-empty HTTPS
        if (presentFields.has('imageUrl') && typeof updatePayload.imageUrl === 'string') {
          finalUpdate.imageUrl = updatePayload.imageUrl;
        }
      } else {
        finalUpdate = { ...updatePayload };
      }

      ops.push({
        type: 'update',
        ref,
        data: { ...finalUpdate, updatedAt: serverTimestamp() },
      });
      updated += 1;
    } else {
      ops.push({
        type: 'set',
        ref,
        data: { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      });
      created += 1;
    }
  }

  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const chunk = ops.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const op of chunk) {
        if (op.type === 'set') {
          batch.set(op.ref, op.data);
        } else {
          batch.update(op.ref, op.data as Record<string, never>);
        }
      }
      await batch.commit();
    }
    if (ops.length > 0) {
      await bumpCatalogVersion();
    }
    return { created, updated, skipped };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'players/bulk-import');
  }
}

// ---------------------------------------------------------------------------
// Captains CRUD
// ---------------------------------------------------------------------------
export async function saveCaptain(captain: CaptainRecord, existingDocId?: string): Promise<void> {
  const docId = existingDocId || getCaptainDocId(captain.id, captain.format);
  const path = `captains/${docId}`;
  const ref = doc(db, 'captains', docId);
  const matches = Math.max(0, Math.round(Number(captain.matches) || 0));
  const won = Math.max(0, Math.round(Number(captain.won) || 0));
  const lost = Math.max(0, Math.round(Number(captain.lost) || 0));
  const drawn = Math.max(0, Math.round(Number(captain.drawn) || 0));
  const winPercentage = matches > 0 ? Number(((won / matches) * 100).toFixed(2)) : 0;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: sanitizeSlugId(captain.id),
        name: captain.name.trim().slice(0, 120),
        format: captain.format,
        tenure: captain.tenure.trim().slice(0, 40),
        matches,
        won,
        lost,
        drawn,
        winPercentage,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: captain.name.trim().slice(0, 120),
        format: captain.format,
        tenure: captain.tenure.trim().slice(0, 40),
        matches,
        won,
        lost,
        drawn,
        winPercentage,
        updatedAt: serverTimestamp(),
      });
    }
    await bumpCatalogVersion();
    void logAdminAction({
      action: existingDocId ? 'update' : 'create',
      resourceType: 'captain',
      resourceId: docId,
      resourceLabel: `${captain.name} (${captain.format})`,
      summary: `${existingDocId ? 'Updated' : 'Saved'} captain record: ${captain.name} (${captain.format})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeCaptain(docId: string): Promise<void> {
  const path = `captains/${docId}`;
  try {
    await deleteDoc(doc(db, 'captains', docId));
    await bumpCatalogVersion();
    void logAdminAction({
      action: 'delete',
      resourceType: 'captain',
      resourceId: docId,
      summary: `Deleted captain record ${docId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Eras CRUD
// ---------------------------------------------------------------------------
export async function saveEra(era: EraRecord): Promise<void> {
  const slug = sanitizeSlugId(era.slug);
  const path = `eras/${slug}`;
  const ref = doc(db, 'eras', slug);
  const storyBn = era.storyBn?.trim().slice(0, 10000) || '';
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        slug,
        title: era.title.trim().slice(0, 120),
        decade: era.decade.trim().slice(0, 40),
        storyEn: era.storyEn.trim().slice(0, 10000),
        ...(storyBn ? { storyBn } : {}),
        eraTags: era.eraTags.slice(0, 10),
        highlightPlayer: sanitizeSlugId(era.highlightPlayer),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data() as Record<string, unknown>;
      const updatePayload: Record<string, unknown> = {
        title: era.title.trim().slice(0, 120),
        decade: era.decade.trim().slice(0, 40),
        storyEn: era.storyEn.trim().slice(0, 10000),
        eraTags: era.eraTags.slice(0, 10),
        highlightPlayer: sanitizeSlugId(era.highlightPlayer),
        updatedAt: serverTimestamp(),
      };
      if (storyBn) {
        updatePayload.storyBn = storyBn;
      } else if (existingData.storyBn !== undefined) {
        updatePayload.storyBn = deleteField();
      }
      await updateDoc(ref, updatePayload as Record<string, never>);
    }
    await bumpCatalogVersion();
    void logAdminAction({
      action: 'update',
      resourceType: 'era',
      resourceId: slug,
      resourceLabel: era.title,
      summary: `Saved era story: ${era.title}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Milestones CRUD
// ---------------------------------------------------------------------------
export async function saveMilestone(milestone: MilestoneRecord, isNew: boolean): Promise<void> {
  const id = sanitizeSlugId(milestone.id);
  const path = `milestones/${id}`;
  const ref = doc(db, 'milestones', id);
  const titleBn = milestone.titleBn?.trim().slice(0, 160) || '';
  const descriptionBn = milestone.descriptionBn?.trim().slice(0, 2000) || '';
  try {
    const snap = await getDoc(ref);
    if (isNew || !snap.exists()) {
      await setDoc(ref, {
        id,
        date: milestone.date.trim().slice(0, 20),
        title: milestone.title.trim().slice(0, 160),
        ...(titleBn ? { titleBn } : {}),
        description: milestone.description.trim().slice(0, 2000),
        ...(descriptionBn ? { descriptionBn } : {}),
        players: (milestone.players || []).slice(0, 20),
        era: milestone.era,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data() as Record<string, unknown>;
      const updatePayload: Record<string, unknown> = {
        date: milestone.date.trim().slice(0, 20),
        title: milestone.title.trim().slice(0, 160),
        description: milestone.description.trim().slice(0, 2000),
        players: (milestone.players || []).slice(0, 20),
        era: milestone.era,
        updatedAt: serverTimestamp(),
      };
      if (titleBn) {
        updatePayload.titleBn = titleBn;
      } else if (existingData.titleBn !== undefined) {
        updatePayload.titleBn = deleteField();
      }
      if (descriptionBn) {
        updatePayload.descriptionBn = descriptionBn;
      } else if (existingData.descriptionBn !== undefined) {
        updatePayload.descriptionBn = deleteField();
      }
      await updateDoc(ref, updatePayload as Record<string, never>);
    }
    await bumpCatalogVersion();
    void logAdminAction({
      action: isNew ? 'create' : 'update',
      resourceType: 'milestone',
      resourceId: id,
      resourceLabel: milestone.title,
      summary: `${isNew ? 'Created' : 'Updated'} milestone: ${milestone.title}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeMilestone(id: string): Promise<void> {
  const path = `milestones/${id}`;
  try {
    await deleteDoc(doc(db, 'milestones', id));
    await bumpCatalogVersion();
    void logAdminAction({
      action: 'delete',
      resourceType: 'milestone',
      resourceId: id,
      summary: `Deleted milestone ${id}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Tournaments & Historic Series CRUD
// ---------------------------------------------------------------------------
function buildTournamentPayload(campaign: TournamentCampaign): Record<string, unknown> {
  const id = sanitizeSlugId(campaign.id);
  const record: Record<string, unknown> = {
    played: Math.max(0, Math.min(500, Math.round(Number(campaign.record?.played) || 0))),
    won: Math.max(0, Math.min(500, Math.round(Number(campaign.record?.won) || 0))),
    lost: Math.max(0, Math.min(500, Math.round(Number(campaign.record?.lost) || 0))),
  };
  if (
    typeof campaign.record?.other === 'number' &&
    Number.isFinite(campaign.record.other) &&
    campaign.record.other > 0
  ) {
    record.other = Math.min(500, Math.round(campaign.record.other));
  }
  const otherLabelEn = campaign.record?.otherLabelEn?.trim().slice(0, 40) || '';
  if (otherLabelEn) record.otherLabelEn = otherLabelEn;
  const otherLabelBn = campaign.record?.otherLabelBn?.trim().slice(0, 40) || '';
  if (otherLabelBn) record.otherLabelBn = otherLabelBn;

  const titleEn = campaign.titleEn.trim().slice(0, 160);
  const titleBn = (campaign.titleBn || titleEn).trim().slice(0, 160);
  const dateLabelEn = campaign.dateLabelEn.trim().slice(0, 80);
  const dateLabelBn = (campaign.dateLabelBn || dateLabelEn).trim().slice(0, 80);
  const hostEn = campaign.hostEn.trim().slice(0, 140);
  const hostBn = (campaign.hostBn || hostEn).trim().slice(0, 140);
  const finishEn = campaign.finishEn.trim().slice(0, 120);
  const finishBn = (campaign.finishBn || finishEn).trim().slice(0, 120);
  const captainNameEn = campaign.captainNameEn.trim().slice(0, 120);
  const captainNameBn = (campaign.captainNameBn || captainNameEn).trim().slice(0, 120);
  const summaryEn = campaign.summaryEn.trim().slice(0, 2000);
  const summaryBn = (campaign.summaryBn || summaryEn).trim().slice(0, 2000);

  return {
    id,
    year: Math.max(1970, Math.min(2050, Math.round(Number(campaign.year) || new Date().getFullYear()))),
    dateLabelEn,
    dateLabelBn,
    titleEn,
    titleBn,
    category: campaign.category,
    format: campaign.format,
    tier: campaign.tier,
    hostEn,
    hostBn,
    finishEn,
    finishBn,
    record,
    captainId: sanitizeSlugId(campaign.captainId || ''),
    captainNameEn,
    captainNameBn,
    summaryEn,
    summaryBn,
    signatureMomentsEn: (campaign.signatureMomentsEn || [])
      .map((m) => String(m).trim().slice(0, 400))
      .filter(Boolean)
      .slice(0, 15),
    signatureMomentsBn: (campaign.signatureMomentsBn || [])
      .map((m) => String(m).trim().slice(0, 400))
      .filter(Boolean)
      .slice(0, 15),
    standoutPlayerIds: (campaign.standoutPlayerIds || [])
      .map((pid) => sanitizeSlugId(String(pid)))
      .filter(Boolean)
      .slice(0, 15),
  };
}

export async function saveTournament(
  campaign: TournamentCampaign,
  isNew: boolean
): Promise<void> {
  const payload = buildTournamentPayload(campaign);
  const id = String(payload.id);
  if (!id) {
    throw new Error('Tournament ID is required.');
  }
  const path = `tournaments/${id}`;
  const ref = doc(db, 'tournaments', id);

  try {
    const snap = await getDoc(ref);
    if (isNew || !snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const mutable: Record<string, unknown> = {
        ...payload,
        updatedAt: serverTimestamp(),
      };
      delete mutable.id;
      await updateDoc(ref, mutable as Record<string, never>);
    }
    await bumpCatalogVersion();
    void logAdminAction({
      action: isNew ? 'create' : 'update',
      resourceType: 'tournament',
      resourceId: id,
      resourceLabel: campaign.titleEn,
      summary: `${isNew ? 'Created' : 'Updated'} tournament campaign: ${campaign.titleEn}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeTournament(id: string): Promise<void> {
  const cleanId = sanitizeSlugId(id);
  const path = `tournaments/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'tournaments', cleanId));
    await bumpCatalogVersion();
    void logAdminAction({
      action: 'delete',
      resourceType: 'tournament',
      resourceId: cleanId,
      summary: `Deleted tournament campaign ${cleanId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function seedMissingTournamentsToFirestore(): Promise<{
  created: number;
  existing: number;
}> {
  const path = 'tournaments';
  try {
    const snap = await getDocs(query(collection(db, path), limit(200)));
    const existingIds = new Set(snap.docs.map((d) => d.id));
    const missing = TOURNAMENT_CAMPAIGNS.filter((c) => !existingIds.has(sanitizeSlugId(c.id)));
    if (missing.length === 0) {
      return { created: 0, existing: existingIds.size };
    }
    const batch = writeBatch(db);
    for (const c of missing) {
      const payload = buildTournamentPayload(c);
      const id = String(payload.id);
      batch.set(doc(db, 'tournaments', id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await bumpCatalogVersion();
    return { created: missing.length, existing: existingIds.size };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Upcoming Fixtures & Matchday Predictor CRUD
// ---------------------------------------------------------------------------
function sanitizeFixtureId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 81);
}

function buildFixturePayload(fixture: BangladeshFixture): Record<string, unknown> {
  const id = sanitizeFixtureId(fixture.id);
  const seriesEn = fixture.seriesEn.trim().slice(0, 160);
  const seriesBn = (fixture.seriesBn || seriesEn).trim().slice(0, 160);
  const matchLabelEn = fixture.matchLabelEn.trim().slice(0, 160);
  const matchLabelBn = (fixture.matchLabelBn || matchLabelEn).trim().slice(0, 160);
  const opponentEn = fixture.opponentEn.trim().slice(0, 120);
  const opponentBn = (fixture.opponentBn || opponentEn).trim().slice(0, 120);
  const venueEn = fixture.venueEn.trim().slice(0, 160);
  const venueBn = (fixture.venueBn || venueEn).trim().slice(0, 160);

  const payload: Record<string, unknown> = {
    id,
    team: fixture.team === 'women' ? 'women' : 'men',
    format: fixture.format,
    seriesEn,
    seriesBn,
    matchLabelEn,
    matchLabelBn,
    opponentEn,
    opponentBn,
    venueEn,
    venueBn,
    startTimeIso: fixture.startTimeIso.trim().slice(0, 40),
    confirmedTime: Boolean(fixture.confirmedTime),
    homeAway:
      fixture.homeAway === 'home' || fixture.homeAway === 'neutral'
        ? fixture.homeAway
        : 'away',
  };

  const seriesId = fixture.seriesId ? sanitizeFixtureId(fixture.seriesId).slice(0, 80) : '';
  if (seriesId) payload.seriesId = seriesId;

  const venueLink = fixture.venueLink?.trim().slice(0, 120) || '';
  if (venueLink) payload.venueLink = venueLink;

  const pitchNoteEn = fixture.pitchNoteEn?.trim().slice(0, 400) || '';
  if (pitchNoteEn) payload.pitchNoteEn = pitchNoteEn;

  const pitchNoteBn = fixture.pitchNoteBn?.trim().slice(0, 400) || '';
  if (pitchNoteBn) payload.pitchNoteBn = pitchNoteBn;

  const h2hSummaryEn = fixture.h2hSummaryEn?.trim().slice(0, 400) || '';
  if (h2hSummaryEn) payload.h2hSummaryEn = h2hSummaryEn;

  const h2hSummaryBn = fixture.h2hSummaryBn?.trim().slice(0, 400) || '';
  if (h2hSummaryBn) payload.h2hSummaryBn = h2hSummaryBn;

  const cleanStars = (fixture.spotlightPlayerIds || [])
    .map((pid) => sanitizeSlugId(String(pid)))
    .filter(Boolean);
  if (cleanStars.length === 3) {
    payload.spotlightPlayerIds = [cleanStars[0], cleanStars[1], cleanStars[2]];
  }

  return payload;
}

export async function saveFixture(
  fixture: BangladeshFixture,
  isNew: boolean
): Promise<void> {
  const payload = buildFixturePayload(fixture);
  const id = String(payload.id);
  if (!/^[a-z0-9][a-z0-9-]{2,80}$/.test(id)) {
    throw new Error('Fixture ID must be 3–81 chars using lowercase letters, numbers, and hyphens.');
  }
  const path = `fixtures/${id}`;
  const ref = doc(db, 'fixtures', id);

  try {
    const snap = await getDoc(ref);
    if (isNew || !snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const mutable: Record<string, unknown> = {
        ...payload,
        updatedAt: serverTimestamp(),
      };
      delete mutable.id;
      await updateDoc(ref, mutable as Record<string, never>);
    }
    await bumpCatalogVersion();
    void logAdminAction({
      action: isNew ? 'create' : 'update',
      resourceType: 'fixture',
      resourceId: id,
      resourceLabel: fixture.matchLabelEn,
      summary: `${isNew ? 'Created' : 'Updated'} fixture: ${fixture.matchLabelEn}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeFixture(id: string): Promise<void> {
  const cleanId = sanitizeFixtureId(id);
  const path = `fixtures/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'fixtures', cleanId));
    await bumpCatalogVersion();
    void logAdminAction({
      action: 'delete',
      resourceType: 'fixture',
      resourceId: cleanId,
      summary: `Deleted fixture ${cleanId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function seedMissingFixturesToFirestore(): Promise<{
  created: number;
  existing: number;
}> {
  const path = 'fixtures';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const existingIds = new Set(snap.docs.map((d) => d.id));
    const missing = UPCOMING_BANGLADESH_FIXTURES.filter(
      (f) => !existingIds.has(sanitizeFixtureId(f.id))
    );
    if (missing.length === 0) {
      return { created: 0, existing: existingIds.size };
    }
    const batch = writeBatch(db);
    for (const f of missing) {
      const payload = buildFixturePayload(f);
      const id = String(payload.id);
      batch.set(doc(db, 'fixtures', id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await bumpCatalogVersion();
    return { created: missing.length, existing: existingIds.size };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Bulk Post-Series Player Stats Delta Updater
// ---------------------------------------------------------------------------
export interface SeriesStatDeltaInput {
  player: Player;
  format: 'Test' | 'ODI' | 'T20I';
  addMatches: number;
  addRuns: number;
  addWickets: number;
  addHundreds?: number;
  addFifties?: number;
  addFiveWickets?: number;
  highScoreCandidate?: string;
  bestBowlingCandidate?: string;
  updatedBattingAvg?: number;
  updatedStrikeRate?: number;
  updatedEconomy?: number;
}

export function computePostSeriesPlayerStats(input: SeriesStatDeltaInput): {
  nextStatsSummary: StatsSummary;
  nextFormats: string[];
  prevFormatStats: FormatStats;
  nextFormatStats: FormatStats;
} {
  const key = input.format.toLowerCase() as 'test' | 'odi' | 't20i';
  const prevRaw = input.player.statsSummary?.[key];
  const prevFormatStats: FormatStats = {
    matches: prevRaw?.matches || 0,
    runs: prevRaw?.runs || 0,
    wickets: prevRaw?.wickets || 0,
    ...(prevRaw?.battingAvg !== undefined ? { battingAvg: prevRaw.battingAvg } : {}),
    ...(prevRaw?.strikeRate !== undefined ? { strikeRate: prevRaw.strikeRate } : {}),
    ...(prevRaw?.highScore ? { highScore: prevRaw.highScore } : {}),
    ...(prevRaw?.hundreds !== undefined ? { hundreds: prevRaw.hundreds } : {}),
    ...(prevRaw?.fifties !== undefined ? { fifties: prevRaw.fifties } : {}),
    ...(prevRaw?.economy !== undefined ? { economy: prevRaw.economy } : {}),
    ...(prevRaw?.fiveWickets !== undefined ? { fiveWickets: prevRaw.fiveWickets } : {}),
    ...(prevRaw?.bestBowling ? { bestBowling: prevRaw.bestBowling } : {}),
  };

  const nextDraft: FormatStats = {
    ...prevFormatStats,
    matches: prevFormatStats.matches + Math.max(0, Math.round(input.addMatches || 0)),
    runs: prevFormatStats.runs + Math.max(0, Math.round(input.addRuns || 0)),
    wickets: prevFormatStats.wickets + Math.max(0, Math.round(input.addWickets || 0)),
  };

  const add100 = Math.max(0, Math.round(input.addHundreds || 0));
  if (add100 > 0) {
    nextDraft.hundreds = (prevFormatStats.hundreds || 0) + add100;
  }
  const add50 = Math.max(0, Math.round(input.addFifties || 0));
  if (add50 > 0) {
    nextDraft.fifties = (prevFormatStats.fifties || 0) + add50;
  }
  const add5w = Math.max(0, Math.round(input.addFiveWickets || 0));
  if (add5w > 0) {
    nextDraft.fiveWickets = (prevFormatStats.fiveWickets || 0) + add5w;
  }

  const hsCand = input.highScoreCandidate?.trim();
  if (hsCand && /^[0-9]{1,3}\*?$/.test(hsCand)) {
    if (!prevFormatStats.highScore || compareHighScores(hsCand, prevFormatStats.highScore) === 'A') {
      nextDraft.highScore = hsCand;
    }
  }

  const bbiCand = input.bestBowlingCandidate?.trim();
  if (bbiCand && /^[0-9]{1,2}\/[0-9]{1,3}$/.test(bbiCand)) {
    if (!prevFormatStats.bestBowling || compareBestBowling(bbiCand, prevFormatStats.bestBowling) === 'A') {
      nextDraft.bestBowling = bbiCand;
    }
  }

  if (typeof input.updatedBattingAvg === 'number' && Number.isFinite(input.updatedBattingAvg) && input.updatedBattingAvg >= 0) {
    nextDraft.battingAvg = input.updatedBattingAvg;
  }
  if (typeof input.updatedStrikeRate === 'number' && Number.isFinite(input.updatedStrikeRate) && input.updatedStrikeRate >= 0) {
    nextDraft.strikeRate = input.updatedStrikeRate;
  }
  if (typeof input.updatedEconomy === 'number' && Number.isFinite(input.updatedEconomy) && input.updatedEconomy >= 0) {
    nextDraft.economy = input.updatedEconomy;
  }

  const nextFormatStats = sanitizeFormatStats(nextDraft);
  const nextStatsSummary = sanitizeStatsSummary({
    ...input.player.statsSummary,
    [key]: nextFormatStats,
  });

  const baseFormats = Array.isArray(input.player.formats) ? [...input.player.formats] : [];
  if (!baseFormats.includes(input.format) && baseFormats.length < 5) {
    baseFormats.push(input.format);
  }

  return {
    nextStatsSummary,
    nextFormats: baseFormats,
    prevFormatStats,
    nextFormatStats,
  };
}

export async function bulkApplySeriesStatsDelta(
  inputs: SeriesStatDeltaInput[]
): Promise<{ updated: number; created: number }> {
  if (inputs.length === 0) return { updated: 0, created: 0 };

  const path = 'players/bulk-series-stats';
  try {
    // Check existing docs in parallel so we preserve createdAt on update and create cleanly if static-only
    const snaps = await Promise.all(
      inputs.map((item) => getDoc(doc(db, 'players', sanitizeSlugId(item.player.id))))
    );

    const batch = writeBatch(db);
    let updated = 0;
    let created = 0;

    inputs.forEach((item, idx) => {
      const id = sanitizeSlugId(item.player.id);
      const ref = doc(db, 'players', id);
      const { nextStatsSummary, nextFormats } = computePostSeriesPlayerStats(item);
      const exists = snaps[idx]?.exists();

      if (exists) {
        const updatePayload: Record<string, unknown> = {
          statsSummary: nextStatsSummary,
          formats: nextFormats,
          updatedAt: serverTimestamp(),
        };
        batch.update(ref, updatePayload as Record<string, never>);
        updated += 1;
      } else {
        const payload = buildPlayerPayload({
          ...item.player,
          id,
          formats: nextFormats,
          statsSummary: nextStatsSummary,
        });
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        created += 1;
      }
    });

    await batch.commit();
    await bumpCatalogVersion();
    return { updated, created };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Quiz Questions CRUD
// ---------------------------------------------------------------------------
export async function saveQuizQuestion(qItem: QuizQuestionItem, isNew: boolean): Promise<void> {
  const id = sanitizeSlugId(qItem.id);
  const path = `quizQuestions/${id}`;
  const ref = doc(db, 'quizQuestions', id);
  const questionBn = qItem.questionBn?.trim().slice(0, 400) || '';
  const rawOptionsBn = Array.isArray(qItem.optionsBn)
    ? qItem.optionsBn.slice(0, 4).map((o) => (o || '').trim().slice(0, 200))
    : [];
  const hasOptionsBn = rawOptionsBn.some(Boolean);
  const cleanOptionsBn = hasOptionsBn ? [0, 1, 2, 3].map((i) => rawOptionsBn[i] || '') : undefined;
  const category =
    qItem.category && QUIZ_CATEGORIES.includes(qItem.category as QuizCategory)
      ? qItem.category
      : undefined;
  const explanationEn = qItem.explanationEn?.trim().slice(0, 600) || '';
  const explanationBn = qItem.explanationBn?.trim().slice(0, 600) || '';

  try {
    const snap = await getDoc(ref);
    if (isNew || !snap.exists()) {
      await setDoc(ref, {
        id,
        question: qItem.question.trim().slice(0, 400),
        ...(questionBn ? { questionBn } : {}),
        options: qItem.options.slice(0, 4).map((o) => o.trim().slice(0, 200)),
        ...(cleanOptionsBn ? { optionsBn: cleanOptionsBn } : {}),
        answer: qItem.answer.trim().slice(0, 200),
        ...(category ? { category } : {}),
        ...(explanationEn ? { explanationEn } : {}),
        ...(explanationBn ? { explanationBn } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data() as Record<string, unknown>;
      const updatePayload: Record<string, unknown> = {
        question: qItem.question.trim().slice(0, 400),
        options: qItem.options.slice(0, 4).map((o) => o.trim().slice(0, 200)),
        answer: qItem.answer.trim().slice(0, 200),
        updatedAt: serverTimestamp(),
      };
      if (questionBn) {
        updatePayload.questionBn = questionBn;
      } else if (existingData.questionBn !== undefined) {
        updatePayload.questionBn = deleteField();
      }
      if (cleanOptionsBn) {
        updatePayload.optionsBn = cleanOptionsBn;
      } else if (existingData.optionsBn !== undefined) {
        updatePayload.optionsBn = deleteField();
      }
      if (category) {
        updatePayload.category = category;
      } else if (existingData.category !== undefined) {
        updatePayload.category = deleteField();
      }
      if (explanationEn) {
        updatePayload.explanationEn = explanationEn;
      } else if (existingData.explanationEn !== undefined) {
        updatePayload.explanationEn = deleteField();
      }
      if (explanationBn) {
        updatePayload.explanationBn = explanationBn;
      } else if (existingData.explanationBn !== undefined) {
        updatePayload.explanationBn = deleteField();
      }
      await updateDoc(ref, updatePayload as Record<string, never>);
    }
    await bumpCatalogVersion();
    void logAdminAction({
      action: isNew ? 'create' : 'update',
      resourceType: 'quiz',
      resourceId: qItem.id,
      summary: `${isNew ? 'Added' : 'Updated'} quiz question: ${qItem.question.slice(0, 90)}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeQuizQuestion(id: string): Promise<void> {
  const path = `quizQuestions/${id}`;
  try {
    await deleteDoc(doc(db, 'quizQuestions', id));
    await bumpCatalogVersion();
    void logAdminAction({
      action: 'delete',
      resourceType: 'quiz',
      resourceId: id,
      summary: `Deleted quiz question ${id}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Admins RBAC CRUD
// ---------------------------------------------------------------------------
export async function fetchAdmins(): Promise<AdminUserRecord[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => {
      const raw = d.data() as Partial<AdminUserRecord>;
      const role: AdminRole = isValidAdminRole(raw.role) ? raw.role : 'editor';
      return {
        uid: typeof raw.uid === 'string' && raw.uid ? raw.uid : d.id,
        email: typeof raw.email === 'string' ? raw.email : '',
        displayName: typeof raw.displayName === 'string' ? raw.displayName : '',
        role,
        ...(Array.isArray(raw.permissions)
          ? { permissions: normalizePermissions(raw.permissions) }
          : {}),
        createdAt: raw.createdAt ?? null,
        updatedAt: raw.updatedAt ?? null,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

const VALID_UID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export async function saveAdminUser(adminUser: AdminUserRecord): Promise<void> {
  const uid = adminUser.uid.trim();
  const email = adminUser.email.trim().toLowerCase().slice(0, 200);
  const displayName = (adminUser.displayName || '').trim().slice(0, 120);

  if (!VALID_UID_PATTERN.test(uid)) {
    throw new Error('Firebase User UID must be 1–128 characters using letters, numbers, hyphens, or underscores.');
  }
  if (email.length < 3 || !email.includes('@') || !email.includes('.')) {
    throw new Error('A valid Google email address is required.');
  }
  if (!isValidAdminRole(adminUser.role)) {
    throw new Error('Invalid administrator role selected.');
  }

  const normalizedPerms =
    adminUser.role === 'super_admin'
      ? [...ROLE_DEFAULT_PERMISSIONS.super_admin]
      : Array.isArray(adminUser.permissions)
        ? normalizePermissions(adminUser.permissions)
        : [...ROLE_DEFAULT_PERMISSIONS[adminUser.role]];

  const path = `admins/${uid}`;
  const ref = doc(db, 'admins', uid);
  try {
    const snap = await getDoc(ref);
    const exists = snap.exists();
    const prevData = exists ? (snap.data() as Partial<AdminUserRecord>) : null;

    if (!exists) {
      await setDoc(ref, {
        uid,
        email,
        displayName,
        role: adminUser.role,
        permissions: normalizedPerms,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email,
        displayName,
        role: adminUser.role,
        permissions: normalizedPerms,
        updatedAt: serverTimestamp(),
      });
    }

    const detailParts: string[] = [];
    if (exists && prevData) {
      const prevRole = isValidAdminRole(prevData.role) ? prevData.role : 'editor';
      if (prevRole !== adminUser.role) {
        detailParts.push(`Role: ${prevRole} → ${adminUser.role}`);
      }
      const prevPerms = getEffectivePermissions({
        email: prevData.email,
        role: prevRole,
        permissions: prevData.permissions,
      });
      const { added, removed } = diffPermissions(prevPerms, normalizedPerms);
      if (added.length > 0) {
        detailParts.push(`Granted: ${added.map((k) => PERMISSION_META_MAP[k].label).join(', ')}`);
      }
      if (removed.length > 0) {
        detailParts.push(`Revoked: ${removed.map((k) => PERMISSION_META_MAP[k].label).join(', ')}`);
      }
    } else {
      detailParts.push(
        `Initial permissions (${normalizedPerms.length}): ${normalizedPerms
          .map((k) => PERMISSION_META_MAP[k].label)
          .join(', ')}`
      );
    }

    void logAdminAction({
      action: exists ? 'update' : 'grant_admin',
      resourceType: 'admin',
      resourceId: uid,
      resourceLabel: email,
      summary: exists
        ? `Updated RBAC access (${adminUser.role}) for ${email}`
        : `Granted admin access (${adminUser.role}) to ${email}`,
      details: detailParts.join(' · ') || `Role ${adminUser.role} with ${normalizedPerms.length} permissions`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeAdminUser(uid: string, emailLabel?: string): Promise<void> {
  const cleanUid = uid.trim();
  const path = `admins/${cleanUid}`;
  try {
    await deleteDoc(doc(db, 'admins', cleanUid));
    void logAdminAction({
      action: 'revoke_admin',
      resourceType: 'admin',
      resourceId: cleanUid,
      resourceLabel: emailLabel?.trim().toLowerCase() || undefined,
      summary: emailLabel
        ? `Revoked admin access for ${emailLabel.trim().toLowerCase()}`
        : `Revoked admin access for UID ${cleanUid}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export type EditableAdminRole = 'captain' | 'editor' | 'moderator';

export interface RbacPolicyTemplates {
  captain: AdminPermission[];
  editor: AdminPermission[];
  moderator: AdminPermission[];
}

export interface RbacPolicyRecord extends RbacPolicyTemplates {
  updatedBy?: string;
  updatedAt?: Timestamp | Date | null;
}

const EDITABLE_ROLES: EditableAdminRole[] = ['captain', 'editor', 'moderator'];

export async function fetchRbacPolicy(): Promise<RbacPolicyRecord> {
  const path = 'meta/rbac';
  const fallback: RbacPolicyRecord = {
    captain: [...ROLE_DEFAULT_PERMISSIONS.captain],
    editor: [...ROLE_DEFAULT_PERMISSIONS.editor],
    moderator: [...ROLE_DEFAULT_PERMISSIONS.moderator],
    updatedBy: undefined,
    updatedAt: null,
  };
  try {
    const snap = await getDoc(doc(db, 'meta', 'rbac'));
    if (!snap.exists()) return fallback;
    const raw = snap.data() as Partial<RbacPolicyRecord>;
    return {
      captain: Array.isArray(raw.captain) ? normalizePermissions(raw.captain) : [...ROLE_DEFAULT_PERMISSIONS.captain],
      editor: Array.isArray(raw.editor) ? normalizePermissions(raw.editor) : [...ROLE_DEFAULT_PERMISSIONS.editor],
      moderator: Array.isArray(raw.moderator) ? normalizePermissions(raw.moderator) : [...ROLE_DEFAULT_PERMISSIONS.moderator],
      updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
      updatedAt: raw.updatedAt ?? null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveRbacPolicy(options: {
  next: RbacPolicyTemplates;
  previous: RbacPolicyTemplates;
  syncMembers?: AdminUserRecord[];
}): Promise<{ syncedCount: number }> {
  const path = 'meta/rbac';
  const sanitized: RbacPolicyTemplates = {
    captain: normalizePermissions(options.next.captain),
    editor: normalizePermissions(options.next.editor),
    moderator: normalizePermissions(options.next.moderator),
  };

  const actorEmail = (auth.currentUser?.email || 'admin').trim().slice(0, 200);
  const membersToUpdate = (options.syncMembers || []).filter(
    (m) =>
      m.role !== 'super_admin' &&
      m.email.toLowerCase() !== 'alamin.civil01966@gmail.com' &&
      (m.role === 'captain' || m.role === 'editor' || m.role === 'moderator')
  );

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'meta', 'rbac'), {
      captain: sanitized.captain,
      editor: sanitized.editor,
      moderator: sanitized.moderator,
      updatedBy: actorEmail,
      updatedAt: serverTimestamp(),
    });

    for (const member of membersToUpdate) {
      const roleKey = member.role as EditableAdminRole;
      batch.update(doc(db, 'admins', member.uid), {
        email: member.email.trim().toLowerCase().slice(0, 200),
        displayName: (member.displayName || '').trim().slice(0, 120),
        role: roleKey,
        permissions: sanitized[roleKey],
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    const changeNotes: string[] = [];
    for (const roleKey of EDITABLE_ROLES) {
      const { added, removed } = diffPermissions(options.previous[roleKey], sanitized[roleKey]);
      if (added.length > 0 || removed.length > 0) {
        const parts: string[] = [];
        if (added.length > 0) {
          parts.push(`+${added.map((k) => PERMISSION_META_MAP[k].label).join(', ')}`);
        }
        if (removed.length > 0) {
          parts.push(`−${removed.map((k) => PERMISSION_META_MAP[k].label).join(', ')}`);
        }
        changeNotes.push(`${roleKey}: ${parts.join(' ')}`);
      }
    }
    if (membersToUpdate.length > 0) {
      changeNotes.push(`Synced ${membersToUpdate.length} member(s)`);
    }

    void logAdminAction({
      action: 'update',
      resourceType: 'admin',
      resourceId: 'rbac-matrix',
      resourceLabel: 'Role Permission Matrix',
      summary: `Updated RBAC role permission matrix${membersToUpdate.length > 0 ? ` and synced ${membersToUpdate.length} member(s)` : ''}`,
      details: changeNotes.join(' · ') || 'Saved role matrix defaults',
    });

    return { syncedCount: membersToUpdate.length };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchIpWhitelistPolicy(): Promise<IpWhitelistPolicy> {
  const path = 'meta/ipWhitelist';
  try {
    const snap = await getDoc(doc(db, 'meta', 'ipWhitelist'));
    if (!snap.exists()) {
      return {
        ...DEFAULT_IP_WHITELIST_POLICY,
        enforceForRoles: [...DEFAULT_IP_WHITELIST_POLICY.enforceForRoles],
        entries: [],
      };
    }
    return sanitizeIpWhitelistPolicy(snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveIpWhitelistPolicy(
  next: IpWhitelistPolicy,
  previous?: IpWhitelistPolicy
): Promise<IpWhitelistPolicy> {
  const path = 'meta/ipWhitelist';
  const actorEmail = (auth.currentUser?.email || 'admin').trim().slice(0, 200);
  const sanitized = sanitizeIpWhitelistPolicy({
    ...next,
    updatedBy: actorEmail,
  });

  try {
    await setDoc(doc(db, 'meta', 'ipWhitelist'), {
      enabled: sanitized.enabled,
      allowLocalhost: sanitized.allowLocalhost,
      enforceForRoles: sanitized.enforceForRoles,
      entries: sanitized.entries,
      updatedBy: actorEmail,
      updatedAt: serverTimestamp(),
    });

    const changeNotes: string[] = [];
    if (previous && previous.enabled !== sanitized.enabled) {
      changeNotes.push(sanitized.enabled ? 'Enforcement enabled' : 'Enforcement paused');
    }
    if (previous) {
      const prevSet = new Set(previous.entries.map((e) => e.cidr));
      const nextSet = new Set(sanitized.entries.map((e) => e.cidr));
      const added = sanitized.entries.filter((e) => !prevSet.has(e.cidr)).map((e) => e.cidr);
      const removed = previous.entries.filter((e) => !nextSet.has(e.cidr)).map((e) => e.cidr);
      if (added.length > 0) changeNotes.push(`+Added: ${added.join(', ')}`);
      if (removed.length > 0) changeNotes.push(`−Removed: ${removed.join(', ')}`);
      if (
        previous.enforceForRoles.slice().sort().join(',') !==
        sanitized.enforceForRoles.slice().sort().join(',')
      ) {
        changeNotes.push(`Roles: ${sanitized.enforceForRoles.join(', ') || 'none'}`);
      }
      if (previous.allowLocalhost !== sanitized.allowLocalhost) {
        changeNotes.push(
          sanitized.allowLocalhost ? 'Local/dev access allowed' : 'Local/dev access restricted'
        );
      }
    }

    void logAdminAction({
      action: 'update',
      resourceType: 'system',
      resourceId: 'ip-whitelist',
      resourceLabel: 'IP Whitelist Policy',
      summary: `${sanitized.enabled ? 'Saved active' : 'Updated (paused)'} IP whitelist policy (${sanitized.entries.length} rule${sanitized.entries.length === 1 ? '' : 's'})`,
      details: changeNotes.join(' · ') || 'Updated authorized IP whitelist settings',
    });

    return sanitized;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Non-Destructive Admin Sync & Preview from Static JSON
// ---------------------------------------------------------------------------
export type SyncMode = 'add_missing' | 'merge_safe' | 'overwrite';

export interface SyncCollectionDiff {
  totalJson: number;
  createCount: number;
  updateCount: number;
  unchangedCount: number;
  sampleCreateIds: string[];
  sampleUpdateDetails: string[];
}

export interface SyncPlan {
  mode: SyncMode;
  players: SyncCollectionDiff;
  captains: SyncCollectionDiff;
  eras: SyncCollectionDiff;
  milestones: SyncCollectionDiff;
  tournaments: SyncCollectionDiff;
  quiz: SyncCollectionDiff;
  totalWrites: number;
}

export interface SyncExecutionResult {
  mode: SyncMode;
  players: number;
  captains: number;
  eras: number;
  milestones: number;
  tournaments: number;
  quiz: number;
  created: number;
  updated: number;
  unchanged: number;
}

interface SyncWriteOp {
  type: 'set' | 'update';
  ref: ReturnType<typeof doc>;
  data: Record<string, unknown>;
  label: string;
}

function isBlankText(v: unknown): boolean {
  return typeof v !== 'string' || v.trim().length === 0;
}

function isBlankList(v: unknown): boolean {
  return !Array.isArray(v) || v.length === 0;
}

function createEmptyDiff(totalJson: number): SyncCollectionDiff {
  return {
    totalJson,
    createCount: 0,
    updateCount: 0,
    unchangedCount: 0,
    sampleCreateIds: [],
    sampleUpdateDetails: [],
  };
}

function pushSample(arr: string[], value: string, max = 6) {
  if (arr.length < max) arr.push(value);
}

function valuesDiffer(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) !== JSON.stringify(b ?? null);
}

async function buildSyncOperations(
  mode: SyncMode,
  options: { preserveExistingPortraits?: boolean } = {}
): Promise<{ plan: SyncPlan; operations: SyncWriteOp[] }> {
  const preserveExistingPortraits = options.preserveExistingPortraits ?? true;
  const players = playersJson as Player[];
  const captains = captainsJson as CaptainRecord[];
  const eras = erasJson as EraRecord[];
  const milestones = milestonesJson as MilestoneRecord[];
  const tournaments = TOURNAMENT_CAMPAIGNS;
  const quiz = DEFAULT_QUIZ_QUESTIONS;

  const existingPlayersMap = new Map<string, Record<string, unknown>>();
  const existingCaptainsMap = new Map<string, Record<string, unknown>>();
  const existingErasMap = new Map<string, Record<string, unknown>>();
  const existingMilestonesMap = new Map<string, Record<string, unknown>>();
  const existingTournamentsMap = new Map<string, Record<string, unknown>>();
  const existingQuizMap = new Map<string, Record<string, unknown>>();

  try {
    const [playersSnap, captainsSnap, erasSnap, milestonesSnap, tournamentsSnap, quizSnap] =
      await Promise.all([
        getDocs(query(collection(db, 'players'), limit(1000))),
        getDocs(query(collection(db, 'captains'), limit(500))),
        getDocs(query(collection(db, 'eras'), limit(100))),
        getDocs(query(collection(db, 'milestones'), limit(500))),
        getDocs(query(collection(db, 'tournaments'), limit(200))),
        getDocs(query(collection(db, 'quizQuestions'), limit(500))),
      ]);
    playersSnap.docs.forEach((d) => existingPlayersMap.set(d.id, d.data() as Record<string, unknown>));
    captainsSnap.docs.forEach((d) => existingCaptainsMap.set(d.id, d.data() as Record<string, unknown>));
    erasSnap.docs.forEach((d) => existingErasMap.set(d.id, d.data() as Record<string, unknown>));
    milestonesSnap.docs.forEach((d) =>
      existingMilestonesMap.set(d.id, d.data() as Record<string, unknown>)
    );
    tournamentsSnap.docs.forEach((d) =>
      existingTournamentsMap.set(d.id, d.data() as Record<string, unknown>)
    );
    quizSnap.docs.forEach((d) => existingQuizMap.set(d.id, d.data() as Record<string, unknown>));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'seed');
  }

  const operations: SyncWriteOp[] = [];
  const playersDiff = createEmptyDiff(players.length);
  const captainsDiff = createEmptyDiff(captains.length);
  const erasDiff = createEmptyDiff(eras.length);
  const milestonesDiff = createEmptyDiff(milestones.length);
  const tournamentsDiff = createEmptyDiff(tournaments.length);
  const quizDiff = createEmptyDiff(quiz.length);

  // 1. Players
  for (const p of players) {
    const id = sanitizeSlugId(p.id);
    const payload = buildPlayerPayload({ ...p, id });
    const existing = existingPlayersMap.get(id);

    if (!existing) {
      playersDiff.createCount += 1;
      pushSample(playersDiff.sampleCreateIds, id);
      operations.push({
        type: 'set',
        ref: doc(db, 'players', id),
        data: { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        label: 'Adding new players...',
      });
      continue;
    }

    if (mode === 'add_missing') {
      playersDiff.unchangedCount += 1;
      continue;
    }

    if (mode === 'merge_safe') {
      const patch: Record<string, unknown> = {};
      const patchedFields: string[] = [];

      const textFields = [
        'dob',
        'birthPlace',
        'birthPlaceBn',
        'district',
        'division',
        'bioEn',
        'bioBn',
      ] as const;
      for (const field of textFields) {
        if (isBlankText(existing[field]) && typeof payload[field] === 'string' && payload[field]) {
          patch[field] = payload[field];
          patchedFields.push(field);
        }
      }

      const listFields = [
        'formats',
        'eraTags',
        'achievementsEn',
        'achievementsBn',
        'awards',
        'sourceUrls',
      ] as const;
      for (const field of listFields) {
        const incomingVal = payload[field];
        if (isBlankList(existing[field]) && Array.isArray(incomingVal) && incomingVal.length > 0) {
          patch[field] = incomingVal;
          patchedFields.push(field);
        }
      }

      const incomingAwards = Array.isArray(payload.awards) ? payload.awards : null;
      if (
        !patch.awards &&
        Array.isArray(existing.awards) &&
        incomingAwards &&
        existing.awards.length > 0 &&
        existing.awards.length === incomingAwards.length
      ) {
        let enrichedAwards = false;
        const nextAwards = existing.awards.map((rawExistingAward, idx) => {
          const exAw = (rawExistingAward || {}) as Record<string, unknown>;
          const incAw = incomingAwards[idx] as Record<string, unknown>;
          const mergedAw = { ...exAw };
          if (isBlankText(exAw.nameBn) && typeof incAw?.nameBn === 'string' && incAw.nameBn) {
            mergedAw.nameBn = incAw.nameBn;
            enrichedAwards = true;
          }
          if (
            isBlankText(exAw.significanceBn) &&
            typeof incAw?.significanceBn === 'string' &&
            incAw.significanceBn
          ) {
            mergedAw.significanceBn = incAw.significanceBn;
            enrichedAwards = true;
          }
          return mergedAw;
        });
        if (enrichedAwards) {
          patch.awards = nextAwards;
          patchedFields.push('awards(bn)');
        }
      }

      if (!existing.statsSummary && payload.statsSummary) {
        patch.statsSummary = payload.statsSummary;
        patchedFields.push('statsSummary');
      }

      // Only fill imageUrl if existing is missing or unsafe/placeholder AND JSON has a valid HTTPS imageUrl
      const existingImgCheck = validateSafeImageUrl(
        typeof existing.imageUrl === 'string' ? existing.imageUrl : ''
      );
      if (existingImgCheck.reason !== 'ok' && typeof payload.imageUrl === 'string') {
        patch.imageUrl = payload.imageUrl;
        patchedFields.push('imageUrl');
      }

      if (patchedFields.length === 0) {
        playersDiff.unchangedCount += 1;
      } else {
        playersDiff.updateCount += 1;
        pushSample(playersDiff.sampleUpdateDetails, `${id} (+${patchedFields.join(', ')})`);
        operations.push({
          type: 'update',
          ref: doc(db, 'players', id),
          data: { ...patch, updatedAt: serverTimestamp() },
          label: 'Enriching blank player fields...',
        });
      }
      continue;
    }

    // mode === 'overwrite'
    const { id: _id, ...updatePayload } = payload;
    const existingImgCheck = validateSafeImageUrl(
      typeof existing.imageUrl === 'string' ? existing.imageUrl : ''
    );
    if (
      preserveExistingPortraits &&
      !('imageUrl' in updatePayload) &&
      existingImgCheck.reason === 'ok'
    ) {
      updatePayload.imageUrl = existingImgCheck.normalized;
    }

    const changedKeys = Object.keys(updatePayload).filter((k) =>
      valuesDiffer(updatePayload[k], existing[k])
    );

    const needsImageClear =
      !preserveExistingPortraits &&
      !('imageUrl' in updatePayload) &&
      existing.imageUrl !== undefined;

    if (changedKeys.length === 0 && !needsImageClear) {
      playersDiff.unchangedCount += 1;
    } else {
      const updateData: Record<string, unknown> = {
        ...updatePayload,
        updatedAt: serverTimestamp(),
      };
      if (needsImageClear) {
        updateData.imageUrl = deleteField();
        changedKeys.push('imageUrl(cleared)');
      }
      playersDiff.updateCount += 1;
      pushSample(playersDiff.sampleUpdateDetails, `${id} (${changedKeys.slice(0, 3).join(', ')})`);
      operations.push({
        type: 'update',
        ref: doc(db, 'players', id),
        data: updateData,
        label: 'Overwriting players from JSON...',
      });
    }
  }

  // 2. Captains
  for (const c of captains) {
    const docId = getCaptainDocId(c.id, c.format);
    const matches = Math.max(0, Math.round(Number(c.matches) || 0));
    const won = Math.max(0, Math.round(Number(c.won) || 0));
    const mutableCaptain: Record<string, unknown> = {
      name: c.name.trim().slice(0, 120),
      format: c.format,
      tenure: c.tenure.trim().slice(0, 40),
      matches,
      won,
      lost: Math.max(0, Math.round(Number(c.lost) || 0)),
      drawn: Math.max(0, Math.round(Number(c.drawn) || 0)),
      winPercentage: matches > 0 ? Number(((won / matches) * 100).toFixed(2)) : 0,
    };
    const existing = existingCaptainsMap.get(docId);

    if (!existing) {
      captainsDiff.createCount += 1;
      pushSample(captainsDiff.sampleCreateIds, docId);
      operations.push({
        type: 'set',
        ref: doc(db, 'captains', docId),
        data: {
          id: sanitizeSlugId(c.id),
          ...mutableCaptain,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        label: 'Adding new captains...',
      });
    } else if (mode === 'overwrite') {
      const changed = Object.keys(mutableCaptain).filter((k) =>
        valuesDiffer(mutableCaptain[k], existing[k])
      );
      if (changed.length > 0) {
        captainsDiff.updateCount += 1;
        pushSample(captainsDiff.sampleUpdateDetails, docId);
        operations.push({
          type: 'update',
          ref: doc(db, 'captains', docId),
          data: { ...mutableCaptain, updatedAt: serverTimestamp() },
          label: 'Updating captains...',
        });
      } else {
        captainsDiff.unchangedCount += 1;
      }
    } else {
      captainsDiff.unchangedCount += 1;
    }
  }

  // 3. Eras
  for (const e of eras) {
    const slug = sanitizeSlugId(e.slug);
    const mutableEra: Record<string, unknown> = {
      title: e.title.trim().slice(0, 120),
      decade: e.decade.trim().slice(0, 40),
      storyEn: e.storyEn.trim().slice(0, 10000),
      eraTags: e.eraTags.slice(0, 10),
      highlightPlayer: sanitizeSlugId(e.highlightPlayer),
    };
    const storyBn = e.storyBn?.trim().slice(0, 10000);
    if (storyBn) mutableEra.storyBn = storyBn;
    const existing = existingErasMap.get(slug);

    if (!existing) {
      erasDiff.createCount += 1;
      pushSample(erasDiff.sampleCreateIds, slug);
      operations.push({
        type: 'set',
        ref: doc(db, 'eras', slug),
        data: { slug, ...mutableEra, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        label: 'Adding new eras...',
      });
    } else if (mode === 'merge_safe') {
      const patch: Record<string, unknown> = {};
      if (isBlankText(existing.storyEn) && mutableEra.storyEn) patch.storyEn = mutableEra.storyEn;
      if (isBlankText(existing.storyBn) && mutableEra.storyBn) patch.storyBn = mutableEra.storyBn;
      if (isBlankList(existing.eraTags) && (mutableEra.eraTags as string[]).length > 0) {
        patch.eraTags = mutableEra.eraTags;
      }
      if (Object.keys(patch).length > 0) {
        erasDiff.updateCount += 1;
        pushSample(erasDiff.sampleUpdateDetails, slug);
        operations.push({
          type: 'update',
          ref: doc(db, 'eras', slug),
          data: { ...patch, updatedAt: serverTimestamp() },
          label: 'Enriching eras...',
        });
      } else {
        erasDiff.unchangedCount += 1;
      }
    } else if (mode === 'overwrite') {
      const changed = Object.keys(mutableEra).filter((k) =>
        valuesDiffer(mutableEra[k], existing[k])
      );
      if (changed.length > 0) {
        erasDiff.updateCount += 1;
        pushSample(erasDiff.sampleUpdateDetails, slug);
        operations.push({
          type: 'update',
          ref: doc(db, 'eras', slug),
          data: { ...mutableEra, updatedAt: serverTimestamp() },
          label: 'Updating eras...',
        });
      } else {
        erasDiff.unchangedCount += 1;
      }
    } else {
      erasDiff.unchangedCount += 1;
    }
  }

  // 4. Milestones
  for (const m of milestones) {
    const id = sanitizeSlugId(m.id);
    const mutableMilestone: Record<string, unknown> = {
      date: m.date.trim().slice(0, 20),
      title: m.title.trim().slice(0, 160),
      description: m.description.trim().slice(0, 2000),
      players: (m.players || []).slice(0, 20),
      era: m.era,
    };
    const titleBn = m.titleBn?.trim().slice(0, 160);
    const descriptionBn = m.descriptionBn?.trim().slice(0, 2000);
    if (titleBn) mutableMilestone.titleBn = titleBn;
    if (descriptionBn) mutableMilestone.descriptionBn = descriptionBn;
    const existing = existingMilestonesMap.get(id);

    if (!existing) {
      milestonesDiff.createCount += 1;
      pushSample(milestonesDiff.sampleCreateIds, id);
      operations.push({
        type: 'set',
        ref: doc(db, 'milestones', id),
        data: { id, ...mutableMilestone, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        label: 'Adding new milestones...',
      });
    } else if (mode === 'merge_safe') {
      const patch: Record<string, unknown> = {};
      if (isBlankText(existing.titleBn) && mutableMilestone.titleBn) {
        patch.titleBn = mutableMilestone.titleBn;
      }
      if (isBlankText(existing.description) && mutableMilestone.description) {
        patch.description = mutableMilestone.description;
      }
      if (isBlankText(existing.descriptionBn) && mutableMilestone.descriptionBn) {
        patch.descriptionBn = mutableMilestone.descriptionBn;
      }
      if (isBlankList(existing.players) && (mutableMilestone.players as string[]).length > 0) {
        patch.players = mutableMilestone.players;
      }
      if (Object.keys(patch).length > 0) {
        milestonesDiff.updateCount += 1;
        pushSample(milestonesDiff.sampleUpdateDetails, id);
        operations.push({
          type: 'update',
          ref: doc(db, 'milestones', id),
          data: { ...patch, updatedAt: serverTimestamp() },
          label: 'Enriching milestones...',
        });
      } else {
        milestonesDiff.unchangedCount += 1;
      }
    } else if (mode === 'overwrite') {
      const changed = Object.keys(mutableMilestone).filter((k) =>
        valuesDiffer(mutableMilestone[k], existing[k])
      );
      if (changed.length > 0) {
        milestonesDiff.updateCount += 1;
        pushSample(milestonesDiff.sampleUpdateDetails, id);
        operations.push({
          type: 'update',
          ref: doc(db, 'milestones', id),
          data: { ...mutableMilestone, updatedAt: serverTimestamp() },
          label: 'Updating milestones...',
        });
      } else {
        milestonesDiff.unchangedCount += 1;
      }
    } else {
      milestonesDiff.unchangedCount += 1;
    }
  }

  // 5. Quiz Questions
  for (const qItem of quiz) {
    const id = sanitizeSlugId(qItem.id);
    const mutableQuiz: Record<string, unknown> = {
      question: qItem.question.trim().slice(0, 400),
      options: qItem.options.slice(0, 4),
      answer: qItem.answer.trim().slice(0, 200),
    };
    const questionBn = qItem.questionBn?.trim().slice(0, 400);
    if (questionBn) mutableQuiz.questionBn = questionBn;
    const rawOptsBn = Array.isArray(qItem.optionsBn)
      ? qItem.optionsBn.slice(0, 4).map((o) => (o || '').trim().slice(0, 200))
      : [];
    if (rawOptsBn.some(Boolean)) {
      mutableQuiz.optionsBn = [0, 1, 2, 3].map((idx) => rawOptsBn[idx] || '');
    }
    if (qItem.category && QUIZ_CATEGORIES.includes(qItem.category)) {
      mutableQuiz.category = qItem.category;
    }
    const explanationEn = qItem.explanationEn?.trim().slice(0, 600);
    if (explanationEn) mutableQuiz.explanationEn = explanationEn;
    const explanationBn = qItem.explanationBn?.trim().slice(0, 600);
    if (explanationBn) mutableQuiz.explanationBn = explanationBn;
    const existing = existingQuizMap.get(id);

    if (!existing) {
      quizDiff.createCount += 1;
      pushSample(quizDiff.sampleCreateIds, id);
      operations.push({
        type: 'set',
        ref: doc(db, 'quizQuestions', id),
        data: { id, ...mutableQuiz, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        label: 'Adding new quiz questions...',
      });
    } else if (mode === 'merge_safe') {
      const patch: Record<string, unknown> = {};
      if (isBlankText(existing.questionBn) && mutableQuiz.questionBn) {
        patch.questionBn = mutableQuiz.questionBn;
      }
      if (isBlankList(existing.optionsBn) && Array.isArray(mutableQuiz.optionsBn)) {
        patch.optionsBn = mutableQuiz.optionsBn;
      }
      if (isBlankText(existing.category) && mutableQuiz.category) {
        patch.category = mutableQuiz.category;
      }
      if (isBlankText(existing.explanationEn) && mutableQuiz.explanationEn) {
        patch.explanationEn = mutableQuiz.explanationEn;
      }
      if (isBlankText(existing.explanationBn) && mutableQuiz.explanationBn) {
        patch.explanationBn = mutableQuiz.explanationBn;
      }
      if (Object.keys(patch).length > 0) {
        quizDiff.updateCount += 1;
        pushSample(quizDiff.sampleUpdateDetails, id);
        operations.push({
          type: 'update',
          ref: doc(db, 'quizQuestions', id),
          data: { ...patch, updatedAt: serverTimestamp() },
          label: 'Enriching quiz questions...',
        });
      } else {
        quizDiff.unchangedCount += 1;
      }
    } else if (mode === 'overwrite') {
      const changed = Object.keys(mutableQuiz).filter((k) =>
        valuesDiffer(mutableQuiz[k], existing[k])
      );
      if (changed.length > 0) {
        quizDiff.updateCount += 1;
        pushSample(quizDiff.sampleUpdateDetails, id);
        operations.push({
          type: 'update',
          ref: doc(db, 'quizQuestions', id),
          data: { ...mutableQuiz, updatedAt: serverTimestamp() },
          label: 'Updating quiz questions...',
        });
      } else {
        quizDiff.unchangedCount += 1;
      }
    } else {
      quizDiff.unchangedCount += 1;
    }
  }

  // 6. Tournaments
  for (const tCampaign of tournaments) {
    const payload = buildTournamentPayload(tCampaign);
    const id = String(payload.id);
    const existing = existingTournamentsMap.get(id);
    if (!existing) {
      tournamentsDiff.createCount += 1;
      pushSample(tournamentsDiff.sampleCreateIds, id);
      operations.push({
        type: 'set',
        ref: doc(db, 'tournaments', id),
        data: { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        label: 'Adding tournament campaigns...',
      });
      continue;
    }

    if (mode === 'overwrite') {
      const mutable = { ...payload };
      delete mutable.id;
      const changed = Object.keys(mutable).filter((k) => valuesDiffer(mutable[k], existing[k]));
      if (changed.length > 0) {
        tournamentsDiff.updateCount += 1;
        pushSample(tournamentsDiff.sampleUpdateDetails, id);
        operations.push({
          type: 'update',
          ref: doc(db, 'tournaments', id),
          data: { ...mutable, updatedAt: serverTimestamp() },
          label: 'Updating tournament campaigns...',
        });
      } else {
        tournamentsDiff.unchangedCount += 1;
      }
    } else {
      tournamentsDiff.unchangedCount += 1;
    }
  }

  return {
    plan: {
      mode,
      players: playersDiff,
      captains: captainsDiff,
      eras: erasDiff,
      milestones: milestonesDiff,
      tournaments: tournamentsDiff,
      quiz: quizDiff,
      totalWrites: operations.length,
    },
    operations,
  };
}

export async function previewFirestoreSync(
  mode: SyncMode = 'add_missing',
  options: { preserveExistingPortraits?: boolean } = {}
): Promise<SyncPlan> {
  const { plan } = await buildSyncOperations(mode, options);
  return plan;
}

export async function seedFirestoreFromStaticJson(
  onProgress?: (label: string, current: number, total: number) => void,
  mode: SyncMode = 'add_missing',
  options: { preserveExistingPortraits?: boolean } = {}
): Promise<SyncExecutionResult> {
  const { plan, operations } = await buildSyncOperations(mode, options);
  const totalOps = operations.length;
  let completed = 0;

  // Commit in chunks of 400 (Firestore batch limit is 500)
  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
      const chunk = operations.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const op of chunk) {
        if (op.type === 'set') {
          batch.set(op.ref, op.data);
        } else {
          batch.update(op.ref, op.data as Record<string, never>);
        }
      }
      await batch.commit();
      completed += chunk.length;
      onProgress?.(chunk[chunk.length - 1]?.label || 'Syncing...', completed, totalOps);
    }
    if (operations.length > 0) {
      await bumpCatalogVersion();
    }

    const created =
      plan.players.createCount +
      plan.captains.createCount +
      plan.eras.createCount +
      plan.milestones.createCount +
      plan.tournaments.createCount +
      plan.quiz.createCount;
    const updated =
      plan.players.updateCount +
      plan.captains.updateCount +
      plan.eras.updateCount +
      plan.milestones.updateCount +
      plan.tournaments.updateCount +
      plan.quiz.updateCount;
    const unchanged =
      plan.players.unchangedCount +
      plan.captains.unchangedCount +
      plan.eras.unchangedCount +
      plan.milestones.unchangedCount +
      plan.tournaments.unchangedCount +
      plan.quiz.unchangedCount;

    void logAdminAction({
      action: 'sync',
      resourceType: 'system',
      summary: `Ran Firestore JSON sync (${mode}): +${created} added, ~${updated} updated, ${unchanged} preserved`,
      details: `Players: +${plan.players.createCount}/~${plan.players.updateCount}, Captains: +${plan.captains.createCount}/~${plan.captains.updateCount}, Eras: +${plan.eras.createCount}/~${plan.eras.updateCount}, Milestones: +${plan.milestones.createCount}/~${plan.milestones.updateCount}, Tournaments: +${plan.tournaments.createCount}/~${plan.tournaments.updateCount}, Quiz: +${plan.quiz.createCount}/~${plan.quiz.updateCount}`,
    });

    return {
      mode,
      players: plan.players.createCount + plan.players.updateCount,
      captains: plan.captains.createCount + plan.captains.updateCount,
      eras: plan.eras.createCount + plan.eras.updateCount,
      milestones: plan.milestones.createCount + plan.milestones.updateCount,
      tournaments: plan.tournaments.createCount + plan.tournaments.updateCount,
      quiz: plan.quiz.createCount + plan.quiz.updateCount,
      created,
      updated,
      unchanged,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed');
  }
}

// ---------------------------------------------------------------------------
// Community Corrections & Contributor Inbox
// ---------------------------------------------------------------------------
export type CorrectionCategory =
  | 'player_stats'
  | 'player_bio'
  | 'missing_player'
  | 'contributor'
  | 'other';

export type CorrectionStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';

export interface CorrectionRecord {
  id: string;
  category: CorrectionCategory;
  message: string;
  status: CorrectionStatus;
  playerId?: string;
  playerName?: string;
  pagePath?: string;
  reporterName?: string;
  reporterContact?: string;
  adminNote?: string;
  reviewedBy?: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface SubmitCorrectionInput {
  category: CorrectionCategory;
  message: string;
  playerId?: string;
  playerName?: string;
  pagePath?: string;
  reporterName?: string;
  reporterContact?: string;
}

function generateCorrectionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `corr-${crypto.randomUUID()}`;
  }
  return `corr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function submitCorrection(input: SubmitCorrectionInput): Promise<string> {
  const id = generateCorrectionId();
  const path = `corrections/${id}`;
  const message = input.message.trim().slice(0, 1500);
  if (message.length < 10) {
    throw new Error('Please provide at least 10 characters describing the correction or note.');
  }

  const payload: Record<string, unknown> = {
    id,
    category: input.category,
    message,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const cleanPlayerId = input.playerId ? sanitizeSlugId(input.playerId) : '';
  if (cleanPlayerId) payload.playerId = cleanPlayerId;

  const cleanPlayerName = input.playerName?.trim().slice(0, 120);
  if (cleanPlayerName) payload.playerName = cleanPlayerName;

  const cleanPagePath = input.pagePath?.trim().slice(0, 200);
  if (cleanPagePath) payload.pagePath = cleanPagePath;

  const cleanReporterName = input.reporterName?.trim().slice(0, 80);
  if (cleanReporterName) payload.reporterName = cleanReporterName;

  const cleanReporterContact = input.reporterContact?.trim().slice(0, 160);
  if (cleanReporterContact) payload.reporterContact = cleanReporterContact;

  try {
    await setDoc(doc(db, 'corrections', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchCorrections(limitCount = 100): Promise<CorrectionRecord[]> {
  const path = 'corrections';
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('createdAt', 'desc'), limit(limitCount))
    );
    return snap.docs.map((d) => ({
      ...(d.data() as CorrectionRecord),
      id: d.id,
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateCorrectionStatus(
  id: string,
  status: CorrectionStatus,
  adminNote?: string
): Promise<void> {
  const cleanId = sanitizeSlugId(id);
  const path = `corrections/${cleanId}`;
  const reviewedBy = (auth.currentUser?.email || 'admin').slice(0, 200);

  const payload: {
    status: CorrectionStatus;
    reviewedBy: string;
    updatedAt: ReturnType<typeof serverTimestamp>;
    adminNote?: string;
  } = {
    status,
    reviewedBy,
    updatedAt: serverTimestamp(),
  };
  if (typeof adminNote === 'string') {
    payload.adminNote = adminNote.trim().slice(0, 1000);
  }

  try {
    await updateDoc(doc(db, 'corrections', cleanId), payload);
    void logAdminAction({
      action: 'moderate',
      resourceType: 'correction',
      resourceId: cleanId,
      summary: `Marked correction ${cleanId} as "${status}"`,
      ...(payload.adminNote ? { details: `Admin note: ${payload.adminNote}` } : {}),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function removeCorrection(id: string): Promise<void> {
  const cleanId = sanitizeSlugId(id);
  const path = `corrections/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'corrections', cleanId));
    void logAdminAction({
      action: 'delete',
      resourceType: 'correction',
      resourceId: cleanId,
      summary: `Deleted correction submission ${cleanId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Vault Publisher CRUD (Trophies, Historic Match Scorecards, Debates)
// ---------------------------------------------------------------------------
export function sanitizeVaultId(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 81);
}

function assertVaultId(id: string, label: string): string {
  const clean = sanitizeVaultId(id);
  if (!/^[a-z0-9][a-z0-9-]{2,80}$/.test(clean)) {
    throw new Error(
      `${label} ID must be 3–81 chars using lowercase letters, numbers, and hyphens.`
    );
  }
  return clean;
}

function toBengaliDigits(input: string | number): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/[0-9]/g, (d) => map[Number(d)] || d);
}

function buildTrophyPayload(entry: TrophyEntry): Record<string, unknown> {
  const id = assertVaultId(entry.id, 'Trophy');
  const year = Math.max(1970, Math.min(2100, Math.round(Number(entry.year) || new Date().getFullYear())));
  const titleEn = entry.titleEn.trim().slice(0, 160);
  const titleBn = (entry.titleBn.trim() || titleEn).slice(0, 160);
  const scorelineEn = entry.scorelineEn.trim().slice(0, 100);
  const scorelineBn = (entry.scorelineBn.trim() || scorelineEn).slice(0, 100);
  const venueEn = entry.venueEn.trim().slice(0, 140);
  const venueBn = (entry.venueBn.trim() || venueEn).slice(0, 140);
  const opponentEn = entry.opponentEn.trim().slice(0, 120);
  const opponentBn = (entry.opponentBn.trim() || opponentEn).slice(0, 120);
  const formatLabelEn = entry.formatLabelEn.trim().slice(0, 80);
  const formatLabelBn = (entry.formatLabelBn.trim() || formatLabelEn).slice(0, 80);
  const captainEn = entry.captainEn.trim().slice(0, 120);
  const captainBn = (entry.captainBn.trim() || captainEn).slice(0, 120);
  const mvpEn = entry.mvpEn.trim().slice(0, 140);
  const mvpBn = (entry.mvpBn.trim() || mvpEn).slice(0, 140);
  const summaryEn = entry.summaryEn.trim().slice(0, 800);
  const summaryBn = (entry.summaryBn.trim() || summaryEn).slice(0, 800);
  const highlightEn = entry.highlightEn.trim().slice(0, 300);
  const highlightBn = (entry.highlightBn.trim() || highlightEn).slice(0, 300);

  const payload: Record<string, unknown> = {
    id,
    year,
    yearBn: (entry.yearBn.trim() || toBengaliDigits(year)).slice(0, 40),
    category: entry.category,
    pollGroup: entry.pollGroup,
    shape: entry.shape,
    metal: entry.metal,
    scorelineEn,
    scorelineBn,
    titleEn,
    titleBn,
    venueEn,
    venueBn,
    opponentEn,
    opponentBn,
    formatLabelEn,
    formatLabelBn,
    captainId: (entry.captainId || '').trim().slice(0, 80),
    captainEn,
    captainBn,
    mvpEn,
    mvpBn,
    summaryEn,
    summaryBn,
    highlightEn,
    highlightBn,
  };

  if (entry.mvpId?.trim()) payload.mvpId = entry.mvpId.trim().slice(0, 80);
  if (entry.matchId?.trim()) payload.matchId = entry.matchId.trim().slice(0, 81);
  if (entry.matchLabelEn?.trim()) payload.matchLabelEn = entry.matchLabelEn.trim().slice(0, 120);
  if (entry.matchLabelBn?.trim()) payload.matchLabelBn = entry.matchLabelBn.trim().slice(0, 120);
  if (typeof entry.featured === 'boolean') payload.featured = entry.featured;
  return payload;
}

export async function saveTrophy(entry: TrophyEntry, isNew: boolean): Promise<void> {
  const payload = buildTrophyPayload(entry);
  const id = String(payload.id);
  const path = `trophies/${id}`;
  const ref = doc(db, 'trophies', id);
  try {
    const snap = await getDoc(ref);
    if (isNew || !snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const mutable: Record<string, unknown> = { ...payload, updatedAt: serverTimestamp() };
      delete mutable.id;
      await updateDoc(ref, mutable as Record<string, never>);
    }
    await bumpCatalogVersion();
    void logAdminAction({
      action: isNew ? 'create' : 'update',
      resourceType: 'trophy',
      resourceId: id,
      resourceLabel: entry.titleEn,
      summary: `${isNew ? 'Published' : 'Updated'} trophy: ${entry.titleEn}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeTrophy(id: string): Promise<void> {
  const cleanId = sanitizeVaultId(id);
  const path = `trophies/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'trophies', cleanId));
    await bumpCatalogVersion();
    void logAdminAction({
      action: 'delete',
      resourceType: 'trophy',
      resourceId: cleanId,
      summary: `Removed trophy override ${cleanId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function buildHistoricMatchPayload(match: HistoricMatch): Record<string, unknown> {
  const id = assertVaultId(match.id, 'Match');
  const rawDate = match.date.trim();
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(rawDate)) {
    throw new Error('Match date must be in YYYY-MM-DD format.');
  }
  const year = Math.max(1970, Math.min(2100, Number(rawDate.slice(0, 4)) || match.year));
  const titleEn = match.titleEn.trim().slice(0, 180);
  const tournamentEn = match.tournamentEn.trim().slice(0, 160);
  const opponentEn = match.opponentEn.trim().slice(0, 120);
  const venueEn = match.venueEn.trim().slice(0, 160);
  const resultEn = match.resultEn.trim().slice(0, 180);
  const summaryScoreEn = match.summaryScoreEn.trim().slice(0, 240);
  const tossEn = (match.tossEn || '').trim().slice(0, 180);
  const pomEn = match.playerOfMatchEn.trim().slice(0, 140);
  const pomFigEn = (match.playerOfMatchFiguresEn || '').trim().slice(0, 140);
  const turningEn = (match.turningPointEn || '').trim().slice(0, 1200);
  const legacyEn = (match.legacyEn || '').trim().slice(0, 1200);

  const sanitizedInnings = (match.innings || []).slice(0, 4).map((inn) => ({
    teamEn: inn.teamEn.trim().slice(0, 80) || 'Team',
    teamBn: (inn.teamBn.trim() || inn.teamEn.trim() || 'দল').slice(0, 80),
    isBangladesh: Boolean(inn.isBangladesh),
    score: inn.score.trim().slice(0, 32) || '0/0',
    overs: inn.overs.trim().slice(0, 16) || '0',
    ...(inn.inningsLabelEn?.trim()
      ? { inningsLabelEn: inn.inningsLabelEn.trim().slice(0, 80) }
      : {}),
    ...(inn.inningsLabelBn?.trim()
      ? { inningsLabelBn: inn.inningsLabelBn.trim().slice(0, 80) }
      : {}),
    topBatters: (inn.topBatters || [])
      .filter((b) => b.nameEn.trim())
      .slice(0, 11)
      .map((b) => ({
        nameEn: b.nameEn.trim().slice(0, 80),
        nameBn: (b.nameBn.trim() || b.nameEn.trim()).slice(0, 80),
        ...(b.playerId?.trim() ? { playerId: b.playerId.trim().slice(0, 80) } : {}),
        runs: Math.max(0, Math.round(Number(b.runs) || 0)),
        balls: Math.max(0, Math.round(Number(b.balls) || 0)),
        ...(b.fours !== undefined ? { fours: Math.max(0, Math.round(Number(b.fours) || 0)) } : {}),
        ...(b.sixes !== undefined ? { sixes: Math.max(0, Math.round(Number(b.sixes) || 0)) } : {}),
        ...(b.notOut ? { notOut: true } : {}),
      })),
    topBowlers: (inn.topBowlers || [])
      .filter((bw) => bw.nameEn.trim())
      .slice(0, 11)
      .map((bw) => ({
        nameEn: bw.nameEn.trim().slice(0, 80),
        nameBn: (bw.nameBn.trim() || bw.nameEn.trim()).slice(0, 80),
        ...(bw.playerId?.trim() ? { playerId: bw.playerId.trim().slice(0, 80) } : {}),
        overs: bw.overs.trim().slice(0, 12) || '0',
        ...(bw.maidens !== undefined
          ? { maidens: Math.max(0, Math.round(Number(bw.maidens) || 0)) }
          : {}),
        runs: Math.max(0, Math.round(Number(bw.runs) || 0)),
        wickets: Math.max(0, Math.round(Number(bw.wickets) || 0)),
      })),
  }));

  if (sanitizedInnings.length === 0) {
    throw new Error('At least one innings scorecard is required.');
  }

  const linkedPlayerIds = Array.from(
    new Set((match.linkedPlayerIds || []).map((pid) => pid.trim()).filter(Boolean))
  ).slice(0, 25);

  const payload: Record<string, unknown> = {
    id,
    milestoneId: (match.milestoneId || id).trim().slice(0, 81),
    category: match.category,
    format: match.format,
    date: rawDate,
    year,
    titleEn,
    titleBn: (match.titleBn.trim() || titleEn).slice(0, 180),
    tournamentEn,
    tournamentBn: (match.tournamentBn.trim() || tournamentEn).slice(0, 160),
    opponentEn,
    opponentBn: (match.opponentBn.trim() || opponentEn).slice(0, 120),
    venueEn,
    venueBn: (match.venueBn.trim() || venueEn).slice(0, 160),
    resultEn,
    resultBn: (match.resultBn.trim() || resultEn).slice(0, 180),
    summaryScoreEn,
    summaryScoreBn: (match.summaryScoreBn.trim() || summaryScoreEn).slice(0, 240),
    tossEn,
    tossBn: (match.tossBn.trim() || tossEn).slice(0, 180),
    playerOfMatchEn: pomEn,
    playerOfMatchBn: (match.playerOfMatchBn.trim() || pomEn).slice(0, 140),
    playerOfMatchFiguresEn: pomFigEn,
    playerOfMatchFiguresBn: (match.playerOfMatchFiguresBn.trim() || pomFigEn).slice(0, 140),
    turningPointEn: turningEn,
    turningPointBn: (match.turningPointBn.trim() || turningEn).slice(0, 1200),
    legacyEn: legacyEn,
    legacyBn: (match.legacyBn.trim() || legacyEn).slice(0, 1200),
    innings: sanitizedInnings,
    linkedPlayerIds,
  };
  if (match.playerOfMatchId?.trim()) {
    payload.playerOfMatchId = match.playerOfMatchId.trim().slice(0, 80);
  }
  return payload;
}

export async function saveHistoricMatch(
  match: HistoricMatch,
  isNew: boolean
): Promise<void> {
  const payload = buildHistoricMatchPayload(match);
  const id = String(payload.id);
  const path = `historicMatches/${id}`;
  const ref = doc(db, 'historicMatches', id);
  try {
    const snap = await getDoc(ref);
    if (isNew || !snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const mutable: Record<string, unknown> = { ...payload, updatedAt: serverTimestamp() };
      delete mutable.id;
      await updateDoc(ref, mutable as Record<string, never>);
    }
    await bumpCatalogVersion();
    void logAdminAction({
      action: isNew ? 'create' : 'update',
      resourceType: 'match',
      resourceId: id,
      resourceLabel: match.titleEn,
      summary: `${isNew ? 'Published' : 'Updated'} historic scorecard: ${match.titleEn}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeHistoricMatch(id: string): Promise<void> {
  const cleanId = sanitizeVaultId(id);
  const path = `historicMatches/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'historicMatches', cleanId));
    await bumpCatalogVersion();
    void logAdminAction({
      action: 'delete',
      resourceType: 'match',
      resourceId: cleanId,
      summary: `Removed historic scorecard override ${cleanId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function sanitizeDebateSide(side: DebateSide): Record<string, unknown> {
  const nameEn = side.nameEn.trim().slice(0, 140);
  const taglineEn = side.taglineEn.trim().slice(0, 200);
  const keyMetricLabelEn = side.keyMetricLabelEn.trim().slice(0, 80);
  const keyMetricValueEn = side.keyMetricValueEn.trim().slice(0, 80);
  const casePointsEn = (side.casePointsEn || [])
    .map((p) => p.trim().slice(0, 280))
    .filter(Boolean)
    .slice(0, 6);
  const casePointsBn = (side.casePointsBn || [])
    .map((p) => p.trim().slice(0, 280))
    .filter(Boolean)
    .slice(0, 6);
  const playerIds = (side.playerIds || [])
    .map((pid) => pid.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 6);
  return {
    nameEn,
    nameBn: (side.nameBn.trim() || nameEn).slice(0, 140),
    taglineEn,
    taglineBn: (side.taglineBn.trim() || taglineEn).slice(0, 200),
    keyMetricLabelEn,
    keyMetricLabelBn: (side.keyMetricLabelBn.trim() || keyMetricLabelEn).slice(0, 80),
    keyMetricValueEn,
    keyMetricValueBn: (side.keyMetricValueBn.trim() || keyMetricValueEn).slice(0, 80),
    casePointsEn,
    casePointsBn: casePointsBn.length > 0 ? casePointsBn : casePointsEn,
    playerIds,
    division: side.division === 'women' ? 'women' : 'men',
  };
}

function buildDebatePayload(debate: CricketDebate): Record<string, unknown> {
  const id = assertVaultId(debate.id, 'Debate');
  const titleEn = debate.titleEn.trim().slice(0, 180);
  const questionEn = debate.questionEn.trim().slice(0, 320);

  const payload: Record<string, unknown> = {
    id,
    category: debate.category,
    titleEn,
    titleBn: (debate.titleBn.trim() || titleEn).slice(0, 180),
    questionEn,
    questionBn: (debate.questionBn.trim() || questionEn).slice(0, 320),
    sideA: sanitizeDebateSide(debate.sideA),
    sideB: sanitizeDebateSide(debate.sideB),
  };
  if (typeof debate.featured === 'boolean') {
    payload.featured = debate.featured;
  }
  if (debate.exploreLink?.to?.trim()) {
    const to = debate.exploreLink.to.trim().slice(0, 160);
    const labelEn = (debate.exploreLink.labelEn.trim() || 'Explore Details').slice(0, 100);
    const labelBn = (debate.exploreLink.labelBn.trim() || labelEn).slice(0, 100);
    payload.exploreLink = { to, labelEn, labelBn };
  }
  return payload;
}

export async function saveDebate(debate: CricketDebate, isNew: boolean): Promise<void> {
  const payload = buildDebatePayload(debate);
  const id = String(payload.id);
  const path = `debates/${id}`;
  const ref = doc(db, 'debates', id);
  try {
    const snap = await getDoc(ref);
    if (isNew || !snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const mutable: Record<string, unknown> = { ...payload, updatedAt: serverTimestamp() };
      delete mutable.id;
      await updateDoc(ref, mutable as Record<string, never>);
    }
    await bumpCatalogVersion();
    void logAdminAction({
      action: isNew ? 'create' : 'update',
      resourceType: 'debate',
      resourceId: id,
      resourceLabel: debate.titleEn,
      summary: `${isNew ? 'Published' : 'Updated'} debate prompt: ${debate.titleEn}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeDebate(id: string): Promise<void> {
  const cleanId = sanitizeVaultId(id);
  const path = `debates/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'debates', cleanId));
    await bumpCatalogVersion();
    void logAdminAction({
      action: 'delete',
      resourceType: 'debate',
      resourceId: cleanId,
      summary: `Removed debate prompt override ${cleanId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

