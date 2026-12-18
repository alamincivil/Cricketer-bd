/**
 * Phase 0 Payload-First Security TDD specification for Cricketer.bd Firestore Rules.
 * Documents the 12 adversarial payloads that firestore.rules must reject with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: string;
  description: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated user cannot create a player',
    operation: 'create',
    path: 'players/fake-player',
    auth: null,
    payload: { id: 'fake-player', fullName: 'Fake' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Non-admin authenticated user cannot update a player',
    operation: 'update',
    path: 'players/shakib-al-hasan',
    auth: { uid: 'fan-1', email: 'fan@example.com', email_verified: true },
    payload: { knownAs: 'Hacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Unverified admin email spoof must be rejected',
    operation: 'create',
    path: 'players/spoof-player',
    auth: { uid: 'spoof-1', email: 'alamin.civil01966@gmail.com', email_verified: false },
    payload: { id: 'spoof-player', fullName: 'Spoof' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Non-admin cannot self-promote in /admins/{uid}',
    operation: 'create',
    path: 'admins/attacker-uid',
    auth: { uid: 'attacker-uid', email: 'attacker@example.com', email_verified: true },
    payload: { uid: 'attacker-uid', email: 'attacker@example.com', role: 'super_admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Shadow/ghost field injection rejected on player create',
    operation: 'create',
    path: 'players/ghost-player',
    auth: { uid: 'admin-1', email: 'alamin.civil01966@gmail.com', email_verified: true },
    payload: { id: 'ghost-player', fullName: 'Test', ghostField: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Oversized or invalid document ID rejected',
    operation: 'create',
    path: `players/${'a'.repeat(150)}`,
    auth: { uid: 'admin-1', email: 'alamin.civil01966@gmail.com', email_verified: true },
    payload: { id: 'a'.repeat(150), fullName: 'Too Long' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Forged client timestamp rejected on milestone create',
    operation: 'create',
    path: 'milestones/forged-ms',
    auth: { uid: 'admin-1', email: 'alamin.civil01966@gmail.com', email_verified: true },
    payload: { id: 'forged-ms', createdAt: '2000-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Immutable createdAt mutation rejected on captain update',
    operation: 'update',
    path: 'captains/shakib-al-hasan__test',
    auth: { uid: 'admin-1', email: 'alamin.civil01966@gmail.com', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Type poisoning (string for numeric matches) rejected',
    operation: 'update',
    path: 'captains/shakib-al-hasan__test',
    auth: { uid: 'admin-1', email: 'alamin.civil01966@gmail.com', email_verified: true },
    payload: { matches: 'fifty' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Public user cannot read analyticsDaily',
    operation: 'get',
    path: 'analyticsDaily/2026-12-07',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Malformed dateId or inflated initial totalViews rejected on analyticsDaily',
    operation: 'create',
    path: 'analyticsDaily/not-a-date',
    auth: null,
    payload: { date: 'not-a-date', totalViews: 999999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Undeclared collection path blocked by default-deny net',
    operation: 'create',
    path: 'secretNotes/note-1',
    auth: { uid: 'admin-1', email: 'alamin.civil01966@gmail.com', email_verified: true },
    payload: { text: 'hello' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-13',
    description: 'Public user cannot read or list corrections inbox',
    operation: 'list',
    path: 'corrections',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-14',
    description: 'Public correction submission cannot pre-resolve status or inject adminNote',
    operation: 'create',
    path: 'corrections/corr-spoof-1',
    auth: null,
    payload: {
      id: 'corr-spoof-1',
      category: 'player_stats',
      message: 'Fake pre-resolved correction payload.',
      status: 'resolved',
      adminNote: 'Spoofed',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-15',
    description: 'Player division outside men/women/domestic enum rejected',
    operation: 'update',
    path: 'players/shakib-al-hasan',
    auth: { uid: 'admin-1', email: 'alamin.civil01966@gmail.com', email_verified: true },
    payload: { division: 'legends' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-16',
    description: 'Quiz optionsBn must match 4-string bound when supplied',
    operation: 'update',
    path: 'quizQuestions/quiz-1',
    auth: { uid: 'admin-1', email: 'alamin.civil01966@gmail.com', email_verified: true },
    payload: { optionsBn: ['only-one'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-17',
    description: 'Inflated analytics interaction counters or unlisted pageViews keys rejected',
    operation: 'update',
    path: 'analyticsDaily/2026-12-17',
    auth: null,
    payload: { mapClicks: 999, dreamXiShares: 500, statCardDownloads: 500, pageViews: { admin_secret: 1 } },
    expected: 'PERMISSION_DENIED',
  },
];
