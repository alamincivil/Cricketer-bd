import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Radio,
  RefreshCw,
} from 'lucide-react';
import type { LiveApiMatch } from '../../services/liveScores';

interface QuotaInfo {
  hitsUsed?: number;
  hitsLimit?: number;
  credits?: number;
}

interface SampleMatch {
  id: string;
  name: string;
  matchType?: string;
  status: string;
  dateTimeGMT: string;
  matchStarted: boolean;
  matchEnded: boolean;
}

interface LiveDiagnosticsResponse {
  configured: boolean;
  status: 'ok' | 'unconfigured' | 'quota_or_error' | 'upstream_error' | 'timeout';
  endpoint: string;
  httpStatus: number | null;
  latencyMs: number | null;
  upstreamStatus: string | null;
  upstreamReason: string | null;
  quota: QuotaInfo | null;
  totalMatchesReturned: number;
  bangladeshMatchesFound: number;
  cached: boolean;
  cacheExpiresInSec: number;
  stale: boolean;
  checkedAt: string;
  updatedAt: string | null;
  matches: LiveApiMatch[];
  sampleMatches: SampleMatch[];
}

function getStatusBadge(status: LiveDiagnosticsResponse['status']) {
  switch (status) {
    case 'ok':
      return {
        label: 'Connected',
        cls: 'bg-emerald-100 text-emerald-800',
        icon: CheckCircle2,
      };
    case 'unconfigured':
      return {
        label: 'Key Not Set',
        cls: 'bg-amber-100 text-amber-800',
        icon: AlertCircle,
      };
    case 'timeout':
      return {
        label: 'Timed Out',
        cls: 'bg-red-100 text-red-700',
        icon: AlertCircle,
      };
    case 'quota_or_error':
      return {
        label: 'API / Quota Error',
        cls: 'bg-red-100 text-red-700',
        icon: AlertCircle,
      };
    default:
      return {
        label: 'Upstream Error',
        cls: 'bg-red-100 text-red-700',
        icon: AlertCircle,
      };
  }
}

function formatExpiry(sec: number): string {
  if (sec <= 0) return 'Expired';
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

function matchStateLabel(match: { matchStarted: boolean; matchEnded: boolean }): string {
  if (match.matchStarted && !match.matchEnded) return 'Live';
  if (match.matchEnded) return 'Completed';
  return 'Upcoming';
}

export default function AdminLiveScoresTester() {
  const [result, setResult] = useState<LiveDiagnosticsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingFresh, setLoadingFresh] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  const runCheck = async (fresh = false) => {
    if (fresh) {
      setLoadingFresh(true);
    } else {
      setLoading(true);
    }
    setError(null);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8_000);

    try {
      const url = fresh
        ? '/api/live-scores?diagnostics=1&fresh=1'
        : '/api/live-scores?diagnostics=1';
      const res = await fetch(url, {
        cache: 'no-store',
        signal: controller.signal,
      });

      if (!res.ok) {
        setError(`Endpoint returned HTTP ${res.status}. On Vercel, confirm api/live-scores.js is deployed.`);
        return;
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setError('Endpoint returned non-JSON content (check Vercel /api routing).');
        return;
      }

      const data = (await res.json()) as LiveDiagnosticsResponse;
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error && err.name === 'AbortError'
          ? 'Diagnostic request timed out after 8 seconds.'
          : 'Could not reach /api/live-scores.'
      );
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
      setLoadingFresh(false);
    }
  };

  const handleCopyJson = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const badge = result ? getStatusBadge(result.status) : null;
  const BadgeIcon = badge?.icon;
  const hitsUsed = result?.quota?.hitsUsed;
  const hitsLimit = result?.quota?.hitsLimit;
  const quotaPercent =
    typeof hitsUsed === 'number' && typeof hitsLimit === 'number' && hitsLimit > 0
      ? Math.min(100, Math.round((hitsUsed / hitsLimit) * 100))
      : null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Radio className="w-5 h-5 text-flag-500 shrink-0 mt-0.5" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Live Scores API Tester (CricketData.org)
              </h2>
              {badge && BadgeIcon && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md ${badge.cls}`}
                >
                  <BadgeIcon className="w-3 h-3" />
                  {badge.label}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Verifies your server-side <code className="font-mono text-slate-700">CRICAPI_KEY</code>{' '}
              against <code className="font-mono text-slate-700">/v1/currentMatches</code> without
              exposing the key to the browser. Free plan limit: 100 hits/day (15m cache enabled).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void runCheck(false)}
            disabled={loading || loadingFresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-flag-500 hover:bg-flag-600 text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Activity className={`w-3.5 h-3.5 ${loading ? 'animate-pulse' : ''}`} />
            {loading ? 'Checking...' : 'Test Connection'}
          </button>

          <button
            type="button"
            onClick={() => void runCheck(true)}
            disabled={loading || loadingFresh}
            title="Uses 1 API hit if more than 60s has passed since the last upstream call"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingFresh ? 'animate-spin' : ''}`} />
            {loadingFresh ? 'Fetching...' : 'Force Fresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!result && !error && (
        <div className="p-4 rounded-lg bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-600">
          Click <span className="font-semibold text-slate-900">Test Connection</span> to check
          whether <code className="font-mono text-slate-800">CRICAPI_KEY</code> is configured, see
          today&apos;s API hit usage, and preview live matches returned by CricketData.org.
          Uses the warm 15-minute cache first to protect your free daily quota.
        </div>
      )}

      {result && (
        <div className="space-y-4">
          {result.upstreamReason && (
            <div
              className={`p-3.5 rounded-lg border text-xs flex items-start gap-2 ${
                result.status === 'unconfigured'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  {result.status === 'unconfigured'
                    ? 'Environment variable missing'
                    : 'Upstream diagnostic message'}
                </p>
                <p>{result.upstreamReason}</p>
              </div>
            </div>
          )}

          {/* Key Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1">
              <p className="text-[11px] font-medium text-slate-500">Server Key</p>
              <p className="text-sm font-bold text-slate-900">
                {result.configured ? 'Configured' : 'Not Set'}
              </p>
              <p className="text-[11px] text-slate-500 font-mono">CRICAPI_KEY</p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1">
              <p className="text-[11px] font-medium text-slate-500">Response & Cache</p>
              <p className="text-sm font-bold text-slate-900 tabular-nums">
                {result.latencyMs !== null ? `${result.latencyMs} ms` : '—'}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {result.cached
                  ? `Cached (${formatExpiry(result.cacheExpiresInSec)} left)`
                  : result.stale
                    ? 'Stale fallback'
                    : 'Fresh upstream call'}
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1">
              <p className="text-[11px] font-medium text-slate-500">Matches Found</p>
              <p className="text-sm font-bold text-slate-900 tabular-nums">
                {result.bangladeshMatchesFound} BD
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                of {result.totalMatchesReturned} active returned
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1">
              <p className="text-[11px] font-medium text-slate-500">Daily Quota (Free Tier)</p>
              <p className="text-sm font-bold text-slate-900 tabular-nums">
                {typeof hitsUsed === 'number' && typeof hitsLimit === 'number'
                  ? `${hitsUsed} / ${hitsLimit}`
                  : 'Pending hit'}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {quotaPercent !== null ? `${quotaPercent}% used today` : 'Updates after API call'}
              </p>
            </div>
          </div>

          {quotaPercent !== null && (
            <div className="space-y-1">
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    quotaPercent >= 85
                      ? 'bg-red-500'
                      : quotaPercent >= 60
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${quotaPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                HTTP {result.httpStatus ?? '—'} · Upstream status:{' '}
                <span className="font-mono text-slate-700">{result.upstreamStatus ?? '—'}</span> ·
                Checked at {new Date(result.checkedAt).toLocaleTimeString()}
              </p>
            </div>
          )}

          {/* Bangladesh Matches Preview */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Bangladesh Matches ({result.matches.length})
            </h3>
            {result.matches.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.matches.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase text-slate-500">
                        {m.matchType || 'match'}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          m.matchStarted && !m.matchEnded
                            ? 'bg-red-100 text-red-700'
                            : m.matchEnded
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {matchStateLabel(m)}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">{m.name}</p>
                    {m.score.length > 0 ? (
                      <div className="space-y-0.5">
                        {m.score.map((s, idx) => (
                          <p key={idx} className="text-xs text-slate-700 tabular-nums">
                            {s.inning}:{' '}
                            <span className="font-bold text-slate-900">
                              {s.r}/{s.w}
                            </span>{' '}
                            ({s.o} ov)
                          </p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">No innings score yet</p>
                    )}
                    <p className="text-xs font-medium text-emerald-700">{m.status}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 p-3 rounded-lg bg-slate-50 border border-slate-200">
                No Bangladesh matches are currently listed in CricketData.org&apos;s active feed.
                {result.sampleMatches.length > 0
                  ? ' See sample active matches below to confirm your API key is working.'
                  : ''}
              </p>
            )}
          </div>

          {/* Sample Active Matches (proves key works on non-BD days) */}
          {result.sampleMatches.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Sample Active Matches From API (Key Verification)
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {result.sampleMatches.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{m.name}</p>
                      <p className="text-slate-500 truncate">{m.status}</p>
                    </div>
                    <span className="self-start sm:self-center shrink-0 px-2 py-0.5 text-[10px] font-bold rounded bg-slate-100 text-slate-700 uppercase">
                      {m.matchType || 'match'} · {matchStateLabel(m)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Collapsible Sanitized JSON */}
          <div className="border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowRaw((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {showRaw ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
                {showRaw ? 'Hide diagnostic JSON' : 'Show diagnostic JSON'}
              </button>

              {showRaw && (
                <button
                  type="button"
                  onClick={() => void handleCopyJson()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-flag-600 hover:underline cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  {copied ? 'Copied' : 'Copy JSON'}
                </button>
              )}
            </div>

            {showRaw && (
              <pre className="mt-2 p-3 rounded-lg bg-slate-900 text-slate-100 text-[11px] leading-relaxed overflow-x-auto max-h-64">
                {JSON.stringify(result, null, 2)}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
