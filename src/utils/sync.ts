import { SEED_UNIVERSITIES, validateUniversityDataset } from '../data/universities';
import {
  OutdatedReportPayload,
  PinnedComparison,
  University,
  UniversityDatasetMeta,
} from '../types/university';

/**
 * Deterministic checksum/version derived from the bundled seed snapshot.
 * Whenever seed data is updated in a new build, returning devices detect the
 * version bump and refresh cached seed records automatically without wiping
 * the student's profile, bookmarks, or reminders.
 */
function computeDatasetChecksum(records: University[]): string {
  let hash = 2166136261;
  const payload = records
    .map(
      (u) =>
        `${u.id}:${u.last_verified_cycle}:${u.generalJambMinimum}:${u.costs.annualTuitionMinNgn}:${u.courses
          .map((c) => `${c.id}=${c.jambCutoff}/${c.aggregateCutoff ?? ''}`)
          .join(',')}`
    )
    .join('|');
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export const SEED_DATASET_VERSION = `2026-27.${SEED_UNIVERSITIES.length}.${computeDatasetChecksum(
  SEED_UNIVERSITIES
)}`;

const APP_BASE_URL = (import.meta.env?.BASE_URL ?? '/').replace(/\/?$/, '/');
export const DEFAULT_FEED_URL = `${APP_BASE_URL}data/universities.json`;

export function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidFeedUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('./') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return true;
  }
  return isValidHttpUrl(trimmed);
}

export function buildFeedEnvelope(records: University[]) {
  return {
    version: `unipick.${records.length}.${computeDatasetChecksum(records)}`,
    verifiedCycle: records[0]?.last_verified_cycle ?? '2026/2027 Cycle',
    updatedAt: new Date().toISOString(),
    recordCount: records.length,
    universities: records,
  };
}

export function buildSeedDatasetMeta(lastSyncedAt?: string): UniversityDatasetMeta {
  return {
    source: 'seed',
    datasetVersion: SEED_DATASET_VERSION,
    lastSyncedAt: lastSyncedAt ?? new Date().toISOString(),
    recordCount: SEED_UNIVERSITIES.length,
    verifiedCycle: SEED_UNIVERSITIES[0]?.last_verified_cycle ?? '2026/2027 Cycle',
  };
}

export function pruneStalePins(
  pins: PinnedComparison[],
  universities: University[]
): PinnedComparison[] {
  const validKeys = new Set<string>();
  for (const u of universities) {
    for (const c of u.courses) {
      validKeys.add(`${u.id}::${c.id}`);
    }
  }
  return pins.filter((p) => validKeys.has(p.key));
}

export interface FeedSyncResult {
  ok: boolean;
  universities?: University[];
  meta?: UniversityDatasetMeta;
  message: string;
}

/**
 * Fetches an external JSON brochure feed (e.g. static JSON CDN or API endpoint),
 * validates every record against the UniPick NG University schema, and returns
 * updated metadata. Safe against offline/slow mobile networks with a timeout.
 */
export async function syncDatasetFromFeed(
  feedUrl: string,
  timeoutMs = 8000
): Promise<FeedSyncResult> {
  const cleanUrl = feedUrl.trim();
  if (!isValidFeedUrl(cleanUrl)) {
    return {
      ok: false,
      message: 'Enter a valid https:// URL or relative JSON path (e.g. /data/universities.json).',
    };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, message: 'Offline — using saved local brochure records.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(cleanUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        ok: false,
        message: `Feed returned HTTP ${res.status}. Kept existing offline records.`,
      };
    }
    const raw = (await res.json()) as unknown;
    // Accept either a raw array or { universities: [...] } envelope
    const list =
      Array.isArray(raw)
        ? raw
        : raw &&
          typeof raw === 'object' &&
          'universities' in raw &&
          Array.isArray((raw as { universities: unknown }).universities)
        ? (raw as { universities: unknown[] }).universities
        : null;

    if (!list || !validateUniversityDataset(list)) {
      return {
        ok: false,
        message: 'Feed JSON did not match the UniPick NG schema. Kept existing records.',
      };
    }

    const now = new Date().toISOString();
    const rawVersion =
      raw && typeof raw === 'object' && 'version' in raw && typeof (raw as { version: unknown }).version === 'string'
        ? (raw as { version: string }).version
        : null;
    const version = rawVersion ?? `feed.${list.length}.${computeDatasetChecksum(list)}`;
    const isBuiltInFeed = cleanUrl === DEFAULT_FEED_URL;
    return {
      ok: true,
      universities: list,
      meta: {
        source: 'remote_sync',
        datasetVersion: version,
        lastSyncedAt: now,
        feedUrl: cleanUrl,
        recordCount: list.length,
        verifiedCycle: list[0]?.last_verified_cycle ?? 'Remote Feed',
      },
      message: isBuiltInFeed
        ? `Synced ${list.length} records from built-in JSON feed.`
        : `Synced ${list.length} updated records from remote feed.`,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      message: isAbort
        ? 'Sync timed out on slow connection. Kept saved offline records.'
        : 'Could not reach feed URL (offline or CORS blocked). Kept saved records.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export interface FlushReportsResult {
  reports: OutdatedReportPayload[];
  newlySyncedCount: number;
  remainingQueuedCount: number;
}

/**
 * Automatically retries sending queued local verification reports when online
 * and a report webhook URL is configured. Leaves failed reports queued for the
 * next online event.
 */
export async function flushQueuedReports(
  reports: OutdatedReportPayload[],
  webhookUrl: string,
  timeoutMs = 7000
): Promise<FlushReportsResult> {
  const cleanUrl = webhookUrl.trim();
  const queued = reports.filter((r) => r.status === 'queued_local');

  if (!isValidHttpUrl(cleanUrl) || queued.length === 0) {
    return {
      reports,
      newlySyncedCount: 0,
      remainingQueuedCount: queued.length,
    };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      reports,
      newlySyncedCount: 0,
      remainingQueuedCount: queued.length,
    };
  }

  let newlySyncedCount = 0;
  const updated: OutdatedReportPayload[] = [];

  for (const report of reports) {
    if (report.status !== 'queued_local') {
      updated.push(report);
      continue;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(cleanUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(report),
        signal: controller.signal,
      });
      if (res.ok) {
        newlySyncedCount += 1;
        updated.push({
          ...report,
          status: 'synced',
          syncedAt: new Date().toISOString(),
        });
      } else {
        updated.push(report);
      }
    } catch {
      updated.push(report);
    } finally {
      clearTimeout(timer);
    }
  }

  const remainingQueuedCount = updated.filter((r) => r.status === 'queued_local').length;
  return {
    reports: updated,
    newlySyncedCount,
    remainingQueuedCount,
  };
}
