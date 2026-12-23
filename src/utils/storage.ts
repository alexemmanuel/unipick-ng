import {
  DeadlineReminder,
  OutdatedReportPayload,
  PinnedComparison,
  StudentProfile,
  SyncSettings,
  University,
  UniversityDatasetMeta,
} from '../types/university';
import { DEFAULT_FEED_URL } from './sync';

const DB_NAME = 'unipick_ng_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv_store';

export const STORAGE_KEYS = {
  profile: 'unipick_profile_v1',
  pins: 'unipick_pins_v1',
  bookmarks: 'unipick_bookmarks_v1',
  reminders: 'unipick_reminders_v1',
  reports: 'unipick_reports_v1',
  customDataset: 'unipick_custom_universities_v1',
  userAddedUniversities: 'unipick_user_added_universities_v1',
  datasetMeta: 'unipick_dataset_meta_v1',
  syncSettings: 'unipick_sync_settings_v1',
  lastSeedVersion: 'unipick_seed_version_v1',
} as const;

export const DEFAULT_SYNC_SETTINGS: SyncSettings = {
  autoSyncEnabled: true,
  feedUrl: DEFAULT_FEED_URL,
  reportWebhookUrl: '',
};

export const DEFAULT_PROFILE: StudentProfile = {
  admissionMode: 'UTME',
  deQualification: 'ND Upper Credit',
  jambScore: 0,
  skipJamb: false,
  sittings: 1,
  utmeSubjects: [],
  oLevels: [],
  institutionCategory: 'University',
  institutionType: 'All',
  preferredZone: 'All',
  preferredState: 'All',
  maxAnnualTuitionNgn: 0,
  preferHostel: true,
  courseQuery: '',
};

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result !== undefined ? (req.result as T) : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function lsGet<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function lsSet<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or restricted storage
  }
}

export async function loadPersistedState() {
  // Purge any pre-rename localStorage/IDB cache keys from testing
  for (const legacyKey of [
    'unimatch_profile_v1',
    'unimatch_profile_v2',
    'unimatch_profile_v3',
    'unimatch_theme',
  ]) {
    try {
      window.localStorage.removeItem(legacyKey);
    } catch {
      // ignore storage errors
    }
    void idbDelete(legacyKey);
  }

  const [
    profile,
    pins,
    bookmarks,
    reminders,
    reports,
    customDataset,
    userAddedUniversities,
    datasetMeta,
    syncSettings,
    lastSeedVersion,
  ] = await Promise.all([
    idbGet<StudentProfile>(STORAGE_KEYS.profile),
    idbGet<PinnedComparison[]>(STORAGE_KEYS.pins),
    idbGet<string[]>(STORAGE_KEYS.bookmarks),
    idbGet<DeadlineReminder[]>(STORAGE_KEYS.reminders),
    idbGet<OutdatedReportPayload[]>(STORAGE_KEYS.reports),
    idbGet<University[]>(STORAGE_KEYS.customDataset),
    idbGet<University[]>(STORAGE_KEYS.userAddedUniversities),
    idbGet<UniversityDatasetMeta>(STORAGE_KEYS.datasetMeta),
    idbGet<SyncSettings>(STORAGE_KEYS.syncSettings),
    idbGet<string>(STORAGE_KEYS.lastSeedVersion),
  ]);

  const rawProfile = profile ?? lsGet<Partial<StudentProfile>>(STORAGE_KEYS.profile);
  const mergedProfile: StudentProfile = {
    ...DEFAULT_PROFILE,
    ...(rawProfile ?? {}),
    admissionMode: rawProfile?.admissionMode === 'DIRECT_ENTRY' ? 'DIRECT_ENTRY' : 'UTME',
    deQualification: rawProfile?.deQualification ?? DEFAULT_PROFILE.deQualification,
    institutionCategory: rawProfile?.institutionCategory ?? 'University',
    sittings: rawProfile?.sittings === 2 ? 2 : 1,
    skipJamb: Boolean(rawProfile?.skipJamb),
    jambScore:
      typeof rawProfile?.jambScore === 'number' && Number.isFinite(rawProfile.jambScore)
        ? Math.max(0, Math.min(400, Math.round(rawProfile.jambScore)))
        : 0,
    maxAnnualTuitionNgn:
      typeof rawProfile?.maxAnnualTuitionNgn === 'number' &&
      Number.isFinite(rawProfile.maxAnnualTuitionNgn)
        ? Math.max(0, Math.round(rawProfile.maxAnnualTuitionNgn))
        : 0,
    utmeSubjects: Array.isArray(rawProfile?.utmeSubjects)
      ? rawProfile.utmeSubjects
      : DEFAULT_PROFILE.utmeSubjects,
    oLevels: Array.isArray(rawProfile?.oLevels)
      ? rawProfile.oLevels
      : DEFAULT_PROFILE.oLevels,
    preferHostel:
      typeof rawProfile?.preferHostel === 'boolean'
        ? rawProfile.preferHostel
        : true,
  };

  const rawSync = syncSettings ?? lsGet<Partial<SyncSettings>>(STORAGE_KEYS.syncSettings);
  const mergedSyncSettings: SyncSettings = {
    ...DEFAULT_SYNC_SETTINGS,
    ...(rawSync ?? {}),
    autoSyncEnabled:
      typeof rawSync?.autoSyncEnabled === 'boolean' ? rawSync.autoSyncEnabled : true,
    feedUrl:
      typeof rawSync?.feedUrl === 'string' && rawSync.feedUrl.trim().length > 0
        ? rawSync.feedUrl
        : DEFAULT_FEED_URL,
    reportWebhookUrl:
      typeof rawSync?.reportWebhookUrl === 'string' ? rawSync.reportWebhookUrl : '',
  };

  return {
    profile: mergedProfile,
    pins: pins ?? lsGet<PinnedComparison[]>(STORAGE_KEYS.pins) ?? [],
    bookmarks: bookmarks ?? lsGet<string[]>(STORAGE_KEYS.bookmarks) ?? ['unilag-lagos', 'ui-ibadan'],
    reminders: reminders ?? lsGet<DeadlineReminder[]>(STORAGE_KEYS.reminders) ?? [],
    reports: reports ?? lsGet<OutdatedReportPayload[]>(STORAGE_KEYS.reports) ?? [],
    customDataset: customDataset ?? lsGet<University[]>(STORAGE_KEYS.customDataset),
    userAddedUniversities:
      userAddedUniversities ??
      lsGet<University[]>(STORAGE_KEYS.userAddedUniversities) ??
      [],
    datasetMeta: datasetMeta ?? lsGet<UniversityDatasetMeta>(STORAGE_KEYS.datasetMeta),
    syncSettings: mergedSyncSettings,
    lastSeedVersion: lastSeedVersion ?? lsGet<string>(STORAGE_KEYS.lastSeedVersion),
  };
}

export function saveProfile(profile: StudentProfile): void {
  lsSet(STORAGE_KEYS.profile, profile);
  void idbSet(STORAGE_KEYS.profile, profile);
}

export function savePins(pins: PinnedComparison[]): void {
  lsSet(STORAGE_KEYS.pins, pins);
  void idbSet(STORAGE_KEYS.pins, pins);
}

export function saveBookmarks(bookmarks: string[]): void {
  lsSet(STORAGE_KEYS.bookmarks, bookmarks);
  void idbSet(STORAGE_KEYS.bookmarks, bookmarks);
}

export function saveReminders(reminders: DeadlineReminder[]): void {
  lsSet(STORAGE_KEYS.reminders, reminders);
  void idbSet(STORAGE_KEYS.reminders, reminders);
}

export function saveReports(reports: OutdatedReportPayload[]): void {
  lsSet(STORAGE_KEYS.reports, reports);
  void idbSet(STORAGE_KEYS.reports, reports);
}

export function saveCustomDataset(dataset: University[] | null): void {
  if (dataset) {
    lsSet(STORAGE_KEYS.customDataset, dataset);
    void idbSet(STORAGE_KEYS.customDataset, dataset);
  } else {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.customDataset);
    } catch {
      // ignore
    }
    void idbSet(STORAGE_KEYS.customDataset, null);
  }
}

export function saveUserAddedUniversities(list: University[]): void {
  lsSet(STORAGE_KEYS.userAddedUniversities, list);
  void idbSet(STORAGE_KEYS.userAddedUniversities, list);
}

export function saveDatasetMeta(meta: UniversityDatasetMeta): void {
  lsSet(STORAGE_KEYS.datasetMeta, meta);
  void idbSet(STORAGE_KEYS.datasetMeta, meta);
}

export function saveSyncSettings(settings: SyncSettings): void {
  lsSet(STORAGE_KEYS.syncSettings, settings);
  void idbSet(STORAGE_KEYS.syncSettings, settings);
}

export function saveLastSeedVersion(version: string): void {
  lsSet(STORAGE_KEYS.lastSeedVersion, version);
  void idbSet(STORAGE_KEYS.lastSeedVersion, version);
}
