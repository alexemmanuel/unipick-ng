import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Columns3,
  Moon,
  Plus,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { AddUniversityModal } from './components/AddUniversityModal';
import { AssistantChat } from './components/AssistantChat';
import { CompareDrawer } from './components/CompareDrawer';
import { DataImportModal } from './components/DataImportModal';
import { DeadlineTracker } from './components/DeadlineTracker';
import { EligibilityForm } from './components/EligibilityForm';
import { InfoModal, InfoModalTab } from './components/InfoModal';
import { MatchResults } from './components/MatchResults';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { UniversityDetail } from './components/UniversityDetail';
import { UniversityExplorer } from './components/UniversityExplorer';
import { SUBJECT_PRESETS } from './data/subjects';
import {
  SEED_UNIVERSITIES,
  fetchUniversitiesRepository,
} from './data/universities';
import {
  DeadlineReminder,
  EligibilityResult,
  OutdatedReportPayload,
  PinnedComparison,
  StudentProfile,
  SyncSettings,
  University,
  UniversityDatasetMeta,
} from './types/university';
import { evaluateEligibility, matchAllUniversities } from './utils/matcher';
import { AssistantAction } from './utils/rag';
import {
  DEFAULT_PROFILE,
  DEFAULT_SYNC_SETTINGS,
  STORAGE_KEYS,
  loadPersistedState,
  saveBookmarks,
  saveCustomDataset,
  saveDatasetMeta,
  saveLastSeedVersion,
  savePins,
  saveProfile,
  saveReminders,
  saveReports,
  saveSyncSettings,
  saveUserAddedUniversities,
} from './utils/storage';
import {
  DEFAULT_FEED_URL,
  SEED_DATASET_VERSION,
  buildSeedDatasetMeta,
  flushQueuedReports,
  pruneStalePins,
  syncDatasetFromFeed,
} from './utils/sync';

type ViewKey = 'matcher' | 'explorer' | 'deadlines' | 'compare';

export default function App() {
  const [view, setView] = useState<ViewKey>('matcher');
  const [baseUniversities, setBaseUniversities] = useState<University[]>(SEED_UNIVERSITIES);
  const [userAddedUniversities, setUserAddedUniversities] = useState<University[]>([]);
  const [datasetMeta, setDatasetMeta] = useState<UniversityDatasetMeta>(() =>
    buildSeedDatasetMeta()
  );
  const [profile, setProfile] = useState<StudentProfile>(DEFAULT_PROFILE);
  const [pins, setPins] = useState<PinnedComparison[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(['unilag-lagos', 'ui-ibadan']);
  const [reminders, setReminders] = useState<DeadlineReminder[]>([]);
  const [reports, setReports] = useState<OutdatedReportPayload[]>([]);
  const [syncSettings, setSyncSettings] = useState<SyncSettings>(DEFAULT_SYNC_SETTINGS);
  const [syncing, setSyncing] = useState(false);
  const [syncStatusMessage, setSyncStatusMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [selectedUniversityId, setSelectedUniversityId] = useState<string | null>(null);
  const [focusCourseId, setFocusCourseId] = useState<string | undefined>(undefined);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showDataModal, setShowDataModal] = useState(false);
  const [showAddUniModal, setShowAddUniModal] = useState(false);
  const [addModalInitialName, setAddModalInitialName] = useState<string | undefined>(undefined);
  const [pinLimitNotice, setPinLimitNotice] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [infoTab, setInfoTab] = useState<InfoModalTab | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const syncSettingsRef = useRef<SyncSettings>(syncSettings);
  const reportsRef = useRef<OutdatedReportPayload[]>(reports);
  const datasetMetaRef = useRef<UniversityDatasetMeta>(datasetMeta);
  const userAddedRef = useRef<University[]>(userAddedUniversities);
  const isSyncingRef = useRef(false);

  const universities = useMemo(
    () => [...userAddedUniversities, ...baseUniversities],
    [userAddedUniversities, baseUniversities]
  );

  useEffect(() => {
    syncSettingsRef.current = syncSettings;
  }, [syncSettings]);

  useEffect(() => {
    reportsRef.current = reports;
  }, [reports]);

  useEffect(() => {
    datasetMetaRef.current = datasetMeta;
  }, [datasetMeta]);

  useEffect(() => {
    userAddedRef.current = userAddedUniversities;
  }, [userAddedUniversities]);

  const runSyncCycle = useCallback(
    async (opts?: { overrideSettings?: SyncSettings; manual?: boolean }) => {
      if (isSyncingRef.current) return;
      const settings = opts?.overrideSettings ?? syncSettingsRef.current;
      const manual = opts?.manual ?? false;

      if (!manual && !settings.autoSyncEnabled) return;

      isSyncingRef.current = true;
      setSyncing(true);
      const notes: string[] = [];

      try {
        // 1. Sync remote or built-in JSON brochure feed if configured
        const trimmedFeed = settings.feedUrl.trim();
        const skipDefaultOverCustom =
          !manual &&
          trimmedFeed === DEFAULT_FEED_URL &&
          datasetMetaRef.current.source === 'custom_import';

        if (trimmedFeed.length > 0 && !skipDefaultOverCustom) {
          const feedRes = await syncDatasetFromFeed(trimmedFeed);
          if (feedRes.ok && feedRes.universities && feedRes.meta) {
            setBaseUniversities(feedRes.universities);
            setDatasetMeta(feedRes.meta);
            saveCustomDataset(feedRes.universities);
            saveDatasetMeta(feedRes.meta);
            setPins((prev) =>
              pruneStalePins(prev, [...userAddedRef.current, ...feedRes.universities!])
            );
            notes.push(feedRes.message);
          } else if (manual) {
            notes.push(feedRes.message);
          }
        } else if (!trimmedFeed && datasetMetaRef.current.source === 'seed') {
          const nextMeta = buildSeedDatasetMeta(new Date().toISOString());
          setBaseUniversities(SEED_UNIVERSITIES);
          setDatasetMeta(nextMeta);
          saveDatasetMeta(nextMeta);
          saveLastSeedVersion(SEED_DATASET_VERSION);
          setPins((prev) =>
            pruneStalePins(prev, [...userAddedRef.current, ...SEED_UNIVERSITIES])
          );
          if (manual) {
            notes.push(`Checked ${SEED_UNIVERSITIES.length} built-in records (up to date).`);
          }
        } else if (manual) {
          notes.push('Using imported JSON file. Add a feed URL to enable remote auto-updates.');
        }

        // 2. Retry any locally queued correction reports if webhook is configured
        if (settings.reportWebhookUrl.trim().length > 0) {
          const currentReports = reportsRef.current;
          const queuedBefore = currentReports.filter((r) => r.status === 'queued_local').length;
          if (queuedBefore > 0) {
            const flushed = await flushQueuedReports(
              currentReports,
              settings.reportWebhookUrl
            );
            if (flushed.newlySyncedCount > 0) {
              setReports(flushed.reports);
              saveReports(flushed.reports);
              notes.push(`Synced ${flushed.newlySyncedCount} queued report(s).`);
            } else if (manual && flushed.remainingQueuedCount > 0) {
              notes.push(
                `${flushed.remainingQueuedCount} report(s) still queued — will retry online.`
              );
            }
          }
        }

        if (notes.length > 0) {
          setSyncStatusMessage(notes.join(' '));
        } else if (manual) {
          setSyncStatusMessage('All records and queued reports are up to date.');
        }
      } finally {
        isSyncingRef.current = false;
        setSyncing(false);
      }
    },
    []
  );

  // Load persisted offline state, reconcile seed version updates, & kick off auto-sync
  useEffect(() => {
    let active = true;
    (async () => {
      const [persisted, seedData] = await Promise.all([
        loadPersistedState(),
        fetchUniversitiesRepository(),
      ]);
      if (!active) return;

      setProfile(persisted.profile);
      setBookmarkedIds(persisted.bookmarks);
      setReminders(persisted.reminders);
      setReports(persisted.reports);
      setSyncSettings(persisted.syncSettings);
      syncSettingsRef.current = persisted.syncSettings;
      reportsRef.current = persisted.reports;

      let activeRecords: University[] = seedData;
      let activeMeta: UniversityDatasetMeta;

      if (persisted.customDataset && persisted.customDataset.length > 0) {
        activeRecords = persisted.customDataset;
        const storedSource = persisted.datasetMeta?.source;
        activeMeta = {
          source: storedSource === 'remote_sync' ? 'remote_sync' : 'custom_import',
          importedAt: persisted.datasetMeta?.importedAt,
          lastSyncedAt:
            persisted.datasetMeta?.lastSyncedAt ?? persisted.datasetMeta?.importedAt,
          datasetVersion: persisted.datasetMeta?.datasetVersion,
          feedUrl: persisted.datasetMeta?.feedUrl,
          recordCount: persisted.customDataset.length,
          verifiedCycle: persisted.customDataset[0]?.last_verified_cycle ?? 'Custom',
        };
      } else {
        const seedChanged = persisted.lastSeedVersion !== SEED_DATASET_VERSION;
        activeRecords = seedData;
        activeMeta = buildSeedDatasetMeta(
          seedChanged ? new Date().toISOString() : persisted.datasetMeta?.lastSyncedAt
        );
        if (seedChanged) {
          saveLastSeedVersion(SEED_DATASET_VERSION);
          saveDatasetMeta(activeMeta);
        }
      }

      const savedUserAdded = Array.isArray(persisted.userAddedUniversities)
        ? persisted.userAddedUniversities
        : [];
      setUserAddedUniversities(savedUserAdded);
      userAddedRef.current = savedUserAdded;
      setBaseUniversities(activeRecords);
      setDatasetMeta(activeMeta);
      datasetMetaRef.current = activeMeta;
      setPins(pruneStalePins(persisted.pins, [...savedUserAdded, ...activeRecords]));
      setHydrated(true);

      // Background auto-sync on boot when online
      if (
        typeof navigator !== 'undefined' &&
        navigator.onLine &&
        persisted.syncSettings.autoSyncEnabled &&
        (persisted.syncSettings.feedUrl.trim().length > 0 ||
          (persisted.syncSettings.reportWebhookUrl.trim().length > 0 &&
            persisted.reports.some((r) => r.status === 'queued_local')))
      ) {
        void runSyncCycle({ overrideSettings: persisted.syncSettings, manual: false });
      }
    })();
    return () => {
      active = false;
    };
  }, [runSyncCycle]);

  // Automatic sync when reconnecting to the internet
  useEffect(() => {
    if (!hydrated) return;
    const handleOnline = () => {
      void runSyncCycle({ manual: false });
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [hydrated, runSyncCycle]);

  // Cross-tab sync via localStorage 'storage' event
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as unknown;
        switch (e.key) {
          case STORAGE_KEYS.profile:
            if (parsed && typeof parsed === 'object') setProfile(parsed as StudentProfile);
            break;
          case STORAGE_KEYS.pins:
            if (Array.isArray(parsed)) setPins(parsed as PinnedComparison[]);
            break;
          case STORAGE_KEYS.bookmarks:
            if (Array.isArray(parsed)) setBookmarkedIds(parsed as string[]);
            break;
          case STORAGE_KEYS.reminders:
            if (Array.isArray(parsed)) setReminders(parsed as DeadlineReminder[]);
            break;
          case STORAGE_KEYS.reports:
            if (Array.isArray(parsed)) setReports(parsed as OutdatedReportPayload[]);
            break;
          case STORAGE_KEYS.syncSettings:
            if (parsed && typeof parsed === 'object') setSyncSettings(parsed as SyncSettings);
            break;
          case STORAGE_KEYS.datasetMeta:
            if (parsed && typeof parsed === 'object') {
              setDatasetMeta(parsed as UniversityDatasetMeta);
            }
            break;
          case STORAGE_KEYS.customDataset:
            if (Array.isArray(parsed) && parsed.length > 0) {
              setBaseUniversities(parsed as University[]);
            }
            break;
          case STORAGE_KEYS.userAddedUniversities:
            if (Array.isArray(parsed)) {
              setUserAddedUniversities(parsed as University[]);
            }
            break;
        }
      } catch {
        // Ignore malformed external writes
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Theme toggle sync
  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        try {
          localStorage.setItem('unipick_theme', 'dark');
        } catch {
          // ignore
        }
      } else {
        document.documentElement.classList.remove('dark');
        try {
          localStorage.setItem('unipick_theme', 'light');
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  // Persist changes to IndexedDB + localStorage
  useEffect(() => {
    if (!hydrated) return;
    saveProfile(profile);
  }, [profile, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    savePins(pins);
  }, [pins, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveBookmarks(bookmarkedIds);
  }, [bookmarkedIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveReminders(reminders);
  }, [reminders, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveReports(reports);
  }, [reports, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveSyncSettings(syncSettings);
  }, [syncSettings, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveUserAddedUniversities(userAddedUniversities);
  }, [userAddedUniversities, hydrated]);

  const availableStates = useMemo(() => {
    const set = new Set(universities.map((u) => u.state));
    return Array.from(set).sort();
  }, [universities]);

  const matchResults = useMemo(
    () => matchAllUniversities(universities, profile),
    [universities, profile]
  );

  const summaryCounts = useMemo(() => {
    let eligible = 0;
    let traps = 0;
    for (const r of matchResults) {
      if (r.status === 'Eligible') eligible++;
      else if (r.status === 'Subject Trap') traps++;
    }
    return { eligible, traps };
  }, [matchResults]);

  const pinnedResults = useMemo(() => {
    const out: EligibilityResult[] = [];
    for (const pin of pins) {
      const uni = universities.find((u) => u.id === pin.universityId);
      if (!uni) continue;
      const course = uni.courses.find((c) => c.id === pin.courseId);
      if (!course) continue;
      out.push(evaluateEligibility(uni, course, profile));
    }
    return out;
  }, [pins, universities, profile]);

  const pinnedKeys = useMemo(() => pins.map((p) => p.key), [pins]);

  const selectedUniversity = useMemo(
    () => universities.find((u) => u.id === selectedUniversityId) ?? null,
    [universities, selectedUniversityId]
  );

  const handleTogglePin = (result: EligibilityResult) => {
    setPinLimitNotice(null);
    setPins((prev) => {
      if (prev.some((p) => p.key === result.key)) {
        return prev.filter((p) => p.key !== result.key);
      }
      if (prev.length >= 3) {
        setPinLimitNotice('Comparison matrix holds up to 3 courses. Remove one to pin another.');
        setTimeout(() => setPinLimitNotice(null), 4000);
        return prev;
      }
      return [
        ...prev,
        {
          key: result.key,
          universityId: result.university.id,
          courseId: result.course.id,
          pinnedAt: new Date().toISOString(),
        },
      ];
    });
  };

  const handleRemovePin = (key: string) => {
    setPins((prev) => prev.filter((p) => p.key !== key));
  };

  const handleClearPins = () => {
    setPins([]);
  };

  const handleToggleBookmark = (universityId: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(universityId)
        ? prev.filter((id) => id !== universityId)
        : [...prev, universityId]
    );
  };

  const handleAddReminder = (reminder: DeadlineReminder) => {
    setReminders((prev) => [reminder, ...prev]);
  };

  const handleToggleReminder = (id: string) => {
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
    );
  };

  const handleDeleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSubmitReport = (payload: OutdatedReportPayload) => {
    setReports((prev) => [payload, ...prev]);
  };

  const handleSelectUniversity = (university: University, courseId?: string) => {
    setSelectedUniversityId(university.id);
    setFocusCourseId(courseId);
    setShowCompareModal(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (nextView: ViewKey) => {
    setView(nextView);
    setSelectedUniversityId(null);
    setFocusCourseId(undefined);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImportDataset = (next: University[]) => {
    const now = new Date().toISOString();
    const meta: UniversityDatasetMeta = {
      source: 'custom_import',
      importedAt: now,
      lastSyncedAt: now,
      recordCount: next.length,
      verifiedCycle: next[0]?.last_verified_cycle ?? 'Custom JSON',
    };
    setBaseUniversities(next);
    setDatasetMeta(meta);
    saveCustomDataset(next);
    saveDatasetMeta(meta);
    setPins((prev) => pruneStalePins(prev, [...userAddedRef.current, ...next]));
  };

  const handleResetSeed = () => {
    const meta = buildSeedDatasetMeta(new Date().toISOString());
    setBaseUniversities(SEED_UNIVERSITIES);
    setDatasetMeta(meta);
    saveCustomDataset(null);
    saveDatasetMeta(meta);
    saveLastSeedVersion(SEED_DATASET_VERSION);
    setPins((prev) => pruneStalePins(prev, [...userAddedRef.current, ...SEED_UNIVERSITIES]));
  };

  const handleOpenAddModal = (initialName?: string) => {
    setAddModalInitialName(initialName);
    setShowAddUniModal(true);
  };

  const handleAddCustomUniversity = (university: University, courseId: string) => {
    setUserAddedUniversities((prev) => [university, ...prev]);
    setShowAddUniModal(false);
    setAddModalInitialName(undefined);
    setSelectedUniversityId(university.id);
    setFocusCourseId(courseId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteCustomUniversity = (universityId: string) => {
    setUserAddedUniversities((prev) => prev.filter((u) => u.id !== universityId));
    setBookmarkedIds((prev) => prev.filter((id) => id !== universityId));
    setPins((prev) => prev.filter((p) => p.universityId !== universityId));
    if (selectedUniversityId === universityId) {
      setSelectedUniversityId(null);
      setFocusCourseId(undefined);
    }
  };

  const handleUpdateSyncSettings = (next: SyncSettings) => {
    setSyncSettings(next);
    syncSettingsRef.current = next;
  };

  const handleExecuteAssistantActions = (actions: AssistantAction[]) => {
    for (const action of actions) {
      switch (action.type) {
        case 'set_jamb_score':
          setProfile((prev) => ({
            ...prev,
            admissionMode: 'UTME',
            skipJamb: false,
            jambScore: Math.max(0, Math.min(400, Math.round(action.score))),
          }));
          break;
        case 'set_admission_mode':
          setProfile((prev) => ({
            ...prev,
            admissionMode: action.mode,
            ...(action.deQualification ? { deQualification: action.deQualification } : {}),
          }));
          break;
        case 'set_institution_category':
          setProfile((prev) => ({ ...prev, institutionCategory: action.category }));
          break;
        case 'set_ownership':
          setProfile((prev) => ({ ...prev, institutionType: action.ownership }));
          break;
        case 'set_location':
          setProfile((prev) => ({
            ...prev,
            ...(action.zone !== undefined ? { preferredZone: action.zone } : {}),
            ...(action.state !== undefined ? { preferredState: action.state } : {}),
          }));
          break;
        case 'set_budget':
          setProfile((prev) => ({
            ...prev,
            maxAnnualTuitionNgn: Math.max(0, Math.round(action.maxAnnualTuitionNgn)),
          }));
          break;
        case 'set_accommodation':
          setProfile((prev) => ({ ...prev, preferHostel: action.preferHostel }));
          break;
        case 'set_utme_subjects':
          if (action.subjects.length === 3) {
            setProfile((prev) => ({ ...prev, utmeSubjects: [...action.subjects] }));
          }
          break;
        case 'set_o_levels':
          setProfile((prev) => {
            const nextOLevels = [...prev.oLevels.map((r) => ({ ...r }))];
            if (action.updates?.length) {
              for (const upd of action.updates) {
                const existingIdx = nextOLevels.findIndex(
                  (r) => r.subject.toLowerCase() === upd.subject.toLowerCase()
                );
                if (existingIdx >= 0) {
                  nextOLevels[existingIdx] = { subject: nextOLevels[existingIdx].subject, grade: upd.grade };
                } else if (nextOLevels.length < 5) {
                  nextOLevels.push({ subject: upd.subject, grade: upd.grade });
                } else {
                  const replaceIdx = nextOLevels.findIndex(
                    (r) => r.subject !== 'English Language' && r.subject !== 'Mathematics'
                  );
                  if (replaceIdx >= 0) {
                    nextOLevels[replaceIdx] = { subject: upd.subject, grade: upd.grade };
                  }
                }
              }
            }
            return {
              ...prev,
              ...(action.sittings ? { sittings: action.sittings } : {}),
              oLevels: nextOLevels,
            };
          });
          break;
        case 'apply_subject_preset': {
          const found = SUBJECT_PRESETS.find((p) => p.id === action.presetId);
          if (found) {
            setProfile((prev) => ({
              ...prev,
              utmeSubjects: [...found.utmeSubjects],
              oLevels: found.subjects.map((s) => ({ ...s })),
            }));
          }
          break;
        }
        case 'set_course_query':
          setProfile((prev) => ({ ...prev, courseQuery: action.query }));
          break;
        case 'navigate':
          handleNavigate(action.view);
          break;
        case 'open_university': {
          const uni = universities.find((u) => u.id === action.universityId);
          if (uni) {
            handleSelectUniversity(uni, action.courseId);
          }
          break;
        }
        case 'toggle_bookmark':
          handleToggleBookmark(action.universityId);
          break;
        case 'pin_course': {
          const uni = universities.find((u) => u.id === action.universityId);
          const course = uni?.courses.find((c) => c.id === action.courseId);
          if (uni && course) {
            const evalRes = evaluateEligibility(uni, course, profile);
            if (!pins.some((p) => p.key === evalRes.key)) {
              handleTogglePin(evalRes);
            }
          }
          break;
        }
        case 'open_add_school_modal':
          handleOpenAddModal(action.initialName);
          break;
        case 'reset_profile':
          setProfile(DEFAULT_PROFILE);
          setResetSignal((n) => n + 1);
          break;
      }
    }
  };

  const navItems: { id: ViewKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'matcher', label: 'Matcher', icon: SlidersHorizontal },
    { id: 'explorer', label: 'Explorer', icon: Building2 },
    { id: 'deadlines', label: 'Deadlines', icon: CalendarClock },
    { id: 'compare', label: pins.length > 0 ? `Compare (${pins.length})` : 'Compare', icon: Columns3 },
  ];

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100">
      {/* Top Bar — clean 3-zone contract */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#0B0D0F]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand mark with U app icon taking user to Home */}
          <button
            type="button"
            onClick={() => handleNavigate('matcher')}
            aria-label="UniPick NG Home"
            className="inline-flex items-center gap-0.5 text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-100 whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#046A38] dark:focus-visible:ring-emerald-500"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt="U"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg shrink-0"
            />
            <span>niPick NG</span>
          </button>

          {/* Zone 2: 4 clean single-line text nav links (Desktop) */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = view === item.id && !selectedUniversity;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'border-[#046A38] dark:border-emerald-500 text-neutral-900 dark:text-neutral-100'
                      : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme switch + Install button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 p-2 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors min-h-[38px] min-w-[38px]"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <PWAInstallButton compact />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12">
        {selectedUniversity ? (
          <UniversityDetail
            university={selectedUniversity}
            focusCourseId={focusCourseId}
            profile={profile}
            pinnedKeys={pinnedKeys}
            isBookmarked={bookmarkedIds.includes(selectedUniversity.id)}
            reportWebhookUrl={syncSettings.reportWebhookUrl}
            onBack={() => {
              setSelectedUniversityId(null);
              setFocusCourseId(undefined);
            }}
            onToggleBookmark={handleToggleBookmark}
            onTogglePin={handleTogglePin}
            onAddReminder={handleAddReminder}
            onSubmitReport={handleSubmitReport}
            onDeleteCustomUniversity={handleDeleteCustomUniversity}
          />
        ) : view === 'matcher' ? (
          <div className="space-y-6">
            {/* Concise, high-contrast intro */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div className="max-w-2xl">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                  Match your score before choosing a JAMB slot
                </h1>
                <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
                  Filter {universities.length} accredited Nigerian universities, polytechnics &amp; COEs by UTME score, Direct Entry route, aggregate targets, O-level credits, and budget — works offline.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenAddModal()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Add missing school
                </button>
                {pinnedResults.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCompareModal(true)}
                    className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#046A38] dark:bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                  >
                    <Columns3 className="w-4 h-4" aria-hidden="true" />
                    Compare {pinnedResults.length} pinned
                  </button>
                )}
              </div>
            </div>

            {/* Responsive 2-Column Decision Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] xl:grid-cols-[400px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
              <aside className="min-w-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1">
                <EligibilityForm
                  profile={profile}
                  onChange={setProfile}
                  availableStates={availableStates}
                  matchCount={matchResults.length}
                  eligibleCount={summaryCounts.eligible}
                  trapCount={summaryCounts.traps}
                  builtInCount={universities.length}
                  onOpenAddModal={() => handleOpenAddModal()}
                  onReset={() => setResetSignal((n) => n + 1)}
                  onFinishToResults={() => {
                    const el = document.getElementById('match-results-panel');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                />
              </aside>

              <div id="match-results-panel" className="min-w-0 scroll-mt-20">
                <MatchResults
                  results={matchResults}
                  profile={profile}
                  pinnedKeys={pinnedKeys}
                  bookmarkedIds={bookmarkedIds}
                  admissionMode={profile.admissionMode}
                  jambScore={profile.jambScore}
                  skipJamb={profile.admissionMode === 'UTME' && Boolean(profile.skipJamb)}
                  utmeSubjectsCount={profile.utmeSubjects.filter(Boolean).length}
                  oLevelCount={profile.oLevels.filter((o) => o.subject.trim().length > 0).length}
                  institutionCategory={profile.institutionCategory}
                  searchQuery={profile.courseQuery}
                  resetSignal={resetSignal}
                  onSwitchCategory={(cat) =>
                    setProfile((prev) => ({ ...prev, institutionCategory: cat }))
                  }
                  onTogglePin={handleTogglePin}
                  onToggleBookmark={handleToggleBookmark}
                  onSelectUniversity={handleSelectUniversity}
                  onOpenAddModal={handleOpenAddModal}
                  pinLimitNotice={pinLimitNotice}
                />
              </div>
            </div>
          </div>
        ) : view === 'explorer' ? (
          <UniversityExplorer
            universities={universities}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onSelectUniversity={(u) => handleSelectUniversity(u)}
            onOpenDataModal={() => setShowDataModal(true)}
            onOpenAddModal={() => handleOpenAddModal()}
            datasetMeta={datasetMeta}
          />
        ) : view === 'deadlines' ? (
          <DeadlineTracker
            universities={universities}
            bookmarkedIds={bookmarkedIds}
            reminders={reminders}
            onToggleBookmark={handleToggleBookmark}
            onAddReminder={handleAddReminder}
            onToggleReminder={handleToggleReminder}
            onDeleteReminder={handleDeleteReminder}
            onSelectUniversity={(u) => handleSelectUniversity(u)}
          />
        ) : (
          <CompareDrawer
            pinnedResults={pinnedResults}
            admissionMode={profile.admissionMode}
            profile={profile}
            onRemovePin={handleRemovePin}
            onClearAll={handleClearPins}
            onSelectUniversity={handleSelectUniversity}
            onBrowseMatcher={() => handleNavigate('matcher')}
          />
        )}
      </main>

      {/* Quiet minimal footer with How to Use, Privacy & Terms modal links */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-5 mb-[60px] md:mb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-neutral-500 dark:text-neutral-400">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-neutral-700 dark:text-neutral-300">UniPick NG</span>
            <span aria-hidden="true">·</span>
            <span>Data cycle: {datasetMeta.verifiedCycle}</span>
          </div>
          <nav aria-label="Legal and help links" className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <button
              type="button"
              onClick={() => setInfoTab('guide')}
              className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors underline-offset-2 hover:underline min-h-[32px]"
            >
              How to use
            </button>
            <button
              type="button"
              onClick={() => setInfoTab('privacy')}
              className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors underline-offset-2 hover:underline min-h-[32px]"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setInfoTab('terms')}
              className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors underline-offset-2 hover:underline min-h-[32px]"
            >
              Terms &amp; Disclaimer
            </button>
          </nav>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (60px height + safe area) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] pb-safe border-t border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-[#0B0D0F]/95 backdrop-blur-sm grid grid-cols-4"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.id && !selectedUniversity;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium transition-colors ${
                active
                  ? 'text-[#046A38] dark:text-emerald-400'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="truncate max-w-full px-1 tabular-nums">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quick Compare Modal */}
      {showCompareModal && (
        <CompareDrawer
          asModal
          pinnedResults={pinnedResults}
          admissionMode={profile.admissionMode}
          profile={profile}
          onRemovePin={handleRemovePin}
          onClearAll={handleClearPins}
          onSelectUniversity={handleSelectUniversity}
          onClose={() => setShowCompareModal(false)}
          onBrowseMatcher={() => {
            setShowCompareModal(false);
            handleNavigate('matcher');
          }}
        />
      )}

      {/* Dataset & Auto-Sync Modal */}
      {showDataModal && (
        <DataImportModal
          universities={universities}
          datasetMeta={datasetMeta}
          queuedReports={reports}
          syncSettings={syncSettings}
          syncing={syncing}
          syncStatusMessage={syncStatusMessage}
          onSyncNow={async (overrideSettings) => {
            await runSyncCycle({ overrideSettings, manual: true });
          }}
          onUpdateSyncSettings={handleUpdateSyncSettings}
          onImportDataset={handleImportDataset}
          onResetSeed={handleResetSeed}
          onClose={() => {
            setSyncStatusMessage(null);
            setShowDataModal(false);
          }}
        />
      )}

      {/* Add Choice University Modal */}
      {showAddUniModal && (
        <AddUniversityModal
          profile={profile}
          initialName={addModalInitialName}
          onAddUniversity={handleAddCustomUniversity}
          onClose={() => {
            setShowAddUniModal(false);
            setAddModalInitialName(undefined);
          }}
        />
      )}

      <AssistantChat
        universities={universities}
        profile={profile}
        onExecuteActions={handleExecuteAssistantActions}
        onOpenUniversity={handleSelectUniversity}
      />

      <InfoModal
        open={infoTab !== null}
        activeTab={infoTab ?? 'guide'}
        onSelectTab={(tab) => setInfoTab(tab)}
        onClose={() => setInfoTab(null)}
      />

      <OfflineIndicator />
    </div>
  );
}
