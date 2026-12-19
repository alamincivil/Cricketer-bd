export type DreamXIMode = 'all-time' | 'odi' | 't20i' | 'women';

export interface DreamXIDraft {
  playerIds: string[];
  captainId: string | null;
  viceCaptainId: string | null;
  customName: string;
}

export type DraftStore = Record<DreamXIMode, DreamXIDraft>;

export interface SavedDreamXiSquad {
  id: string;
  name: string;
  mode: DreamXIMode;
  playerIds: string[];
  captainId: string | null;
  viceCaptainId: string | null;
  updatedAtMs: number;
}

export const DREAM_XI_STORAGE_KEY = 'cricketer_bd_dream_xi_v1';
export const SAVED_SQUADS_STORAGE_KEY = 'cricketer_bd_dream_xi_saved_v1';
export const DREAM_XI_CHANGED_EVENT = 'cricketerbd:dream-xi-changed';
export const MAX_SAVED_SQUADS = 12;

export const EMPTY_DREAM_XI_DRAFT: DreamXIDraft = {
  playerIds: [],
  captainId: null,
  viceCaptainId: null,
  customName: '',
};

export const DEFAULT_DRAFT_STORE: DraftStore = {
  'all-time': { ...EMPTY_DREAM_XI_DRAFT },
  odi: { ...EMPTY_DREAM_XI_DRAFT },
  t20i: { ...EMPTY_DREAM_XI_DRAFT },
  women: { ...EMPTY_DREAM_XI_DRAFT },
};

export function normalizeDreamXiDraft(draft?: Partial<DreamXIDraft> | null): DreamXIDraft {
  if (!draft || !Array.isArray(draft.playerIds)) {
    return { ...EMPTY_DREAM_XI_DRAFT };
  }
  const uniqueIds = Array.from(
    new Set(
      draft.playerIds
        .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        .map((id) => id.trim().slice(0, 128))
    )
  ).slice(0, 11);

  const captainId =
    typeof draft.captainId === 'string' && uniqueIds.includes(draft.captainId)
      ? draft.captainId
      : null;

  const viceCaptainId =
    typeof draft.viceCaptainId === 'string' &&
    uniqueIds.includes(draft.viceCaptainId) &&
    draft.viceCaptainId !== captainId
      ? draft.viceCaptainId
      : null;

  return {
    playerIds: uniqueIds,
    captainId,
    viceCaptainId,
    customName: typeof draft.customName === 'string' ? draft.customName.slice(0, 60) : '',
  };
}

export function normalizeDraftStore(raw?: Partial<DraftStore> | null): DraftStore {
  return {
    'all-time': normalizeDreamXiDraft(raw?.['all-time']),
    odi: normalizeDreamXiDraft(raw?.odi),
    t20i: normalizeDreamXiDraft(raw?.t20i),
    women: normalizeDreamXiDraft(raw?.women),
  };
}

export function normalizeSavedSquads(raw: unknown): SavedDreamXiSquad[] {
  if (!Array.isArray(raw)) return [];
  const validModes: DreamXIMode[] = ['all-time', 'odi', 't20i', 'women'];
  const seenIds = new Set<string>();
  const out: SavedDreamXiSquad[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<SavedDreamXiSquad>;
    const id =
      typeof candidate.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(candidate.id)
        ? candidate.id
        : '';
    if (!id || seenIds.has(id)) continue;

    const mode: DreamXIMode = validModes.includes(candidate.mode as DreamXIMode)
      ? (candidate.mode as DreamXIMode)
      : 'all-time';
    const normalized = normalizeDreamXiDraft({
      playerIds: candidate.playerIds,
      captainId: candidate.captainId,
      viceCaptainId: candidate.viceCaptainId,
      customName: candidate.name,
    });
    if (normalized.playerIds.length === 0) continue;

    const name = (typeof candidate.name === 'string' ? candidate.name.trim() : '').slice(0, 60);
    seenIds.add(id);
    out.push({
      id,
      name: name || 'My Dream XI',
      mode,
      playerIds: normalized.playerIds,
      captainId: normalized.captainId,
      viceCaptainId: normalized.viceCaptainId,
      updatedAtMs:
        typeof candidate.updatedAtMs === 'number' && Number.isFinite(candidate.updatedAtMs)
          ? Math.floor(candidate.updatedAtMs)
          : Date.now(),
    });
    if (out.length >= MAX_SAVED_SQUADS) break;
  }

  return out.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

export function readDraftStore(): DraftStore {
  try {
    const raw = localStorage.getItem(DREAM_XI_STORAGE_KEY);
    if (!raw) return DEFAULT_DRAFT_STORE;
    return normalizeDraftStore(JSON.parse(raw) as Partial<DraftStore>);
  } catch {
    return DEFAULT_DRAFT_STORE;
  }
}

export function writeDraftStore(store: DraftStore, emit = true): void {
  const clean = normalizeDraftStore(store);
  try {
    localStorage.setItem(DREAM_XI_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors
  }
  if (emit && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DREAM_XI_CHANGED_EVENT));
  }
}

export function readSavedSquads(): SavedDreamXiSquad[] {
  try {
    const raw = localStorage.getItem(SAVED_SQUADS_STORAGE_KEY);
    if (!raw) return [];
    return normalizeSavedSquads(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeSavedSquads(squads: SavedDreamXiSquad[], emit = true): void {
  const clean = normalizeSavedSquads(squads);
  try {
    localStorage.setItem(SAVED_SQUADS_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors
  }
  if (emit && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DREAM_XI_CHANGED_EVENT));
  }
}

export function mergeDraftStores(localStore: DraftStore, cloudStore: DraftStore): DraftStore {
  const modes: DreamXIMode[] = ['all-time', 'odi', 't20i', 'women'];
  const merged = { ...DEFAULT_DRAFT_STORE };
  for (const m of modes) {
    const localDraft = normalizeDreamXiDraft(localStore[m]);
    const cloudDraft = normalizeDreamXiDraft(cloudStore[m]);
    // Prefer the draft with more players (or local if equal & non-empty)
    merged[m] =
      localDraft.playerIds.length >= cloudDraft.playerIds.length && localDraft.playerIds.length > 0
        ? localDraft
        : cloudDraft.playerIds.length > 0
          ? cloudDraft
          : localDraft;
  }
  return merged;
}

export function mergeSavedSquads(
  localSquads: SavedDreamXiSquad[],
  cloudSquads: SavedDreamXiSquad[]
): SavedDreamXiSquad[] {
  const byId = new Map<string, SavedDreamXiSquad>();
  for (const sq of [...cloudSquads, ...localSquads]) {
    const existing = byId.get(sq.id);
    if (!existing || sq.updatedAtMs > existing.updatedAtMs) {
      byId.set(sq.id, sq);
    }
  }
  return normalizeSavedSquads(Array.from(byId.values()));
}
