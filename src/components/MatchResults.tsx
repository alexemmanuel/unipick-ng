import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  LifeBuoy,
  MessageCircle,
  Pin,
  ShieldAlert,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  AdmissionMode,
  EligibilityResult,
  EligibilityStatus,
  InstitutionCategory,
  InstitutionType,
  StudentProfile,
  University,
} from '../types/university';
import { formatNgnCompact } from '../utils/format';
import {
  buildRescueMatches,
  getNoJambPathway,
} from '../utils/matcher';
import {
  buildParentBriefText,
  buildWhatsAppUrl,
} from '../utils/share';

const OWNERSHIP_ORDER: InstitutionType[] = ['Federal', 'State', 'Private'];

const OWNERSHIP_META: Record<
  InstitutionType,
  { heading: string; subtitle: string; textClass: string }
> = {
  Federal: {
    heading: 'Federal Institutions',
    subtitle: 'Lowest subsidized tuition · Catchment quota applies',
    textClass: 'text-[#046A38] dark:text-emerald-400',
  },
  State: {
    heading: 'State Institutions',
    subtitle: 'State-owned · Indigene & non-indigene fee tiers',
    textClass: 'text-blue-700 dark:text-blue-400',
  },
  Private: {
    heading: 'Private Institutions',
    subtitle: 'Independent · Fast, strike-free academic calendars',
    textClass: 'text-indigo-700 dark:text-indigo-400',
  },
};

interface MatchResultsProps {
  results: EligibilityResult[];
  profile: StudentProfile;
  pinnedKeys: string[];
  bookmarkedIds: string[];
  admissionMode: AdmissionMode;
  jambScore: number;
  skipJamb?: boolean;
  utmeSubjectsCount?: number;
  oLevelCount?: number;
  institutionCategory: InstitutionCategory | 'All';
  searchQuery?: string;
  onSwitchCategory?: (cat: InstitutionCategory | 'All') => void;
  onTogglePin: (result: EligibilityResult) => void;
  onToggleBookmark: (universityId: string) => void;
  onSelectUniversity: (university: University, focusCourseId?: string) => void;
  onOpenAddModal?: (initialSchoolName?: string) => void;
  pinLimitNotice: string | null;
  resetSignal?: number;
}

type ResultTab = 'all' | 'rescue' | 'eligible' | 'borderline' | 'traps';
type RescueFilter = 'all' | 'safest' | 'lowest_cost';
type SortMode = 'fit' | 'lowest_cost' | 'margin' | 'calendar';

const CALENDAR_RANK: Record<string, number> = {
  Fast: 3,
  Moderate: 2,
  'Prone to delays': 1,
};

function renderStatusInline(status: EligibilityStatus) {
  switch (status) {
    case 'Eligible':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#046A38] dark:text-emerald-400 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Eligible
        </span>
      );
    case 'Borderline':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Borderline
        </span>
      );
    case 'Subject Trap':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400 whitespace-nowrap">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Subject trap
        </span>
      );
    case 'Over Budget':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
          <Wallet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Over budget
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Below cut-off
        </span>
      );
  }
}

export const MatchResults: React.FC<MatchResultsProps> = ({
  results,
  profile,
  pinnedKeys,
  bookmarkedIds,
  admissionMode,
  jambScore,
  skipJamb = false,
  utmeSubjectsCount = 0,
  oLevelCount = 0,
  institutionCategory,
  searchQuery,
  onSwitchCategory,
  onTogglePin,
  onToggleBookmark,
  onSelectUniversity,
  onOpenAddModal,
  pinLimitNotice,
  resetSignal = 0,
}) => {
  const [activeTab, setActiveTab] = useState<ResultTab>('all');
  const [rescueFilter, setRescueFilter] = useState<RescueFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('fit');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [browseAllBlank, setBrowseAllBlank] = useState(false);

  useEffect(() => {
    if (resetSignal === 0) return;
    setBrowseAllBlank(false);
    setActiveTab('all');
    setRescueFilter('all');
    setSortMode('fit');
    setCopiedKey(null);
  }, [resetSignal]);

  const rescueSuggestions = useMemo(
    () => buildRescueMatches(results, profile),
    [results, profile]
  );

  const displayedRescue = useMemo(() => {
    const base =
      rescueFilter === 'safest' && admissionMode === 'UTME' && !skipJamb
        ? rescueSuggestions.filter((s) => s.result.scoreMargin >= 15)
        : rescueSuggestions;
    if (rescueFilter === 'lowest_cost') {
      return [...base].sort(
        (a, b) =>
          a.result.estimatedFirstYearCostNgn - b.result.estimatedFirstYearCostNgn
      );
    }
    return base;
  }, [rescueSuggestions, rescueFilter, admissionMode, skipJamb]);

  const counts = useMemo(() => {
    let eligible = 0;
    let borderline = 0;
    let traps = 0;
    for (const r of results) {
      if (r.status === 'Eligible') eligible++;
      else if (r.status === 'Borderline') borderline++;
      else if (r.status === 'Subject Trap') traps++;
    }
    return {
      all: results.length,
      rescue: rescueSuggestions.length,
      eligible,
      borderline,
      traps,
    };
  }, [results, rescueSuggestions.length]);

  const filtered = useMemo(() => {
    const base = results.filter((r) => {
      if (activeTab === 'eligible') return r.status === 'Eligible';
      if (activeTab === 'borderline') return r.status === 'Borderline';
      if (activeTab === 'traps') return r.status === 'Subject Trap';
      return true;
    });

    const sorted = [...base];
    sorted.sort((a, b) => {
      if (sortMode === 'lowest_cost') {
        return a.estimatedFirstYearCostNgn - b.estimatedFirstYearCostNgn;
      }
      if (sortMode === 'margin') {
        return b.scoreMargin - a.scoreMargin;
      }
      if (sortMode === 'calendar') {
        return (
          (CALENDAR_RANK[b.university.calendarStability] ?? 0) -
          (CALENDAR_RANK[a.university.calendarStability] ?? 0)
        );
      }
      return b.rankWeight - a.rankWeight;
    });
    return sorted;
  }, [results, activeTab, sortMode]);

  const groupedByOwnership = useMemo(() => {
    const groups: Record<InstitutionType, EligibilityResult[]> = {
      Federal: [],
      State: [],
      Private: [],
    };
    for (const item of filtered) {
      groups[item.university.ownership].push(item);
    }
    return OWNERSHIP_ORDER.map((type) => ({
      type,
      items: groups[type],
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  const handleCopyShare = async (item: EligibilityResult) => {
    const text = buildParentBriefText(item, profile);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(item.key);
      setTimeout(() => setCopiedKey((prev) => (prev === item.key ? null : prev)), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const showPolyFallbackBanner =
    admissionMode === 'UTME' &&
    !skipJamb &&
    jambScore >= 100 &&
    jambScore < 150 &&
    institutionCategory === 'University';

  const isDE = admissionMode === 'DIRECT_ENTRY';
  const hasScore = isDE || skipJamb || jambScore > 0;
  const hasSubjects = isDE || skipJamb || utmeSubjectsCount >= 3;
  const hasOLevels = oLevelCount >= 5;
  const isProfileReady = hasScore && hasSubjects && hasOLevels;

  const showPendingChecklist =
    !isProfileReady &&
    !(searchQuery && searchQuery.trim().length > 0) &&
    !browseAllBlank;

  if (showPendingChecklist) {
    const checklistSteps = [
      {
        done: hasScore,
        title: skipJamb
          ? '1. JAMB skipped'
          : isDE
          ? '1. Direct Entry mode'
          : '1. Score & track',
        detail: skipJamb
          ? 'No-JAMB mode — matching non-UTME routes only.'
          : isDE
          ? 'Ready — using Direct Entry pathway.'
          : hasScore
          ? `JAMB / UTME score entered (${jambScore}).`
          : 'Enter your UTME score in Step 1.',
      },
      {
        done: hasSubjects,
        title: '2. UTME subjects',
        detail: skipJamb
          ? 'Skipped for no-JAMB mode.'
          : isDE
          ? 'Skipped for Direct Entry.'
          : hasSubjects
          ? '3 elective subjects selected.'
          : `${utmeSubjectsCount}/3 electives selected in Step 2.`,
      },
      {
        done: hasOLevels,
        title: '3. O-Level grades',
        detail: hasOLevels
          ? '5 WAEC / NECO subjects entered.'
          : `${oLevelCount}/5 subjects entered in Step 3.`,
      },
    ];

    return (
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#14171A] p-6 sm:p-8 space-y-6">
        <div className="max-w-lg space-y-1.5">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {hasScore && !hasOLevels
              ? 'Finish your O-Levels to unlock accurate matches'
              : 'Complete Steps 1–3 to see real matches'}
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Matches wait until your subjects and 5 O-Level grades are entered so you don&apos;t see misleading cut-off or subject-trap warnings.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-neutral-200 dark:border-neutral-800 pt-5 text-xs">
          {checklistSteps.map((st) => (
            <li key={st.title} className="space-y-1">
              <p
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  st.done
                    ? 'text-[#046A38] dark:text-emerald-400'
                    : 'text-neutral-900 dark:text-neutral-100'
                }`}
              >
                {st.done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                {st.title}
              </p>
              <p className="text-neutral-600 dark:text-neutral-400 tabular-nums">{st.detail}</p>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => setBrowseAllBlank(true)}
            className="rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3.5 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors min-h-[40px]"
          >
            Browse all {results.length} courses without waiting
          </button>
          {onOpenAddModal && (
            <button
              type="button"
              onClick={() => onOpenAddModal()}
              className="text-xs font-semibold text-[#046A38] dark:text-emerald-400 hover:underline min-h-[40px] px-1"
            >
              Add a missing school
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* No-JAMB Pathway Context Banner */}
      {skipJamb && (
        <div
          role="region"
          aria-label="No-JAMB pathway notice"
          className="rounded-xl border border-[#046A38]/25 dark:border-emerald-700/60 bg-[#046A38]/5 dark:bg-emerald-950/30 p-3.5 text-xs text-neutral-800 dark:text-neutral-200 leading-relaxed"
        >
          <span className="font-semibold text-[#046A38] dark:text-emerald-400">
            No-JAMB mode active:
          </span>{' '}
          Matched using your O-Level grades and budget against institutions offering non-UTME entry routes (Foundation, Pre-Degree, JUPEB/IJMB, Part-Time, or Distance Learning).
        </div>
      )}

      {/* Polytechnic / COE Fallback Banner for scores 100–149 */}
      {showPolyFallbackBanner && (
        <div
          role="region"
          aria-label="Polytechnic and College of Education fallback options"
          className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 p-4 space-y-2.5"
        >
          <div className="flex items-start gap-2 text-xs text-amber-950 dark:text-amber-100">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">
                Score {jambScore} is below the 150 national university floor — ND &amp; NCE routes are open
              </p>
              <p className="text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                Polytechnics and Colleges of Education use a 100 national JAMB baseline. Complete an ND or NCE and transition to 200-level university via Direct Entry.
              </p>
            </div>
          </div>
          {onSwitchCategory && (
            <div className="flex flex-wrap items-center gap-2 pl-6">
              <button
                type="button"
                onClick={() => onSwitchCategory('Polytechnic')}
                className="rounded-lg bg-neutral-900 dark:bg-neutral-100 px-3 py-1.5 text-xs font-medium text-white dark:text-neutral-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 min-h-[36px]"
              >
                View Polytechnics
              </button>
              <button
                type="button"
                onClick={() => onSwitchCategory('COE')}
                className="rounded-lg border border-amber-400 dark:border-amber-700 px-3 py-1.5 text-xs font-medium text-amber-950 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
              >
                View COEs (NCE)
              </button>
              <button
                type="button"
                onClick={() => onSwitchCategory('All')}
                className="rounded-lg border border-amber-400 dark:border-amber-700 px-3 py-1.5 text-xs font-medium text-amber-950 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
              >
                Show All Tracks
              </button>
            </div>
          )}
        </div>
      )}

      {/* One-tap guided discovery bar for students unsure where to apply */}
      {results.length > 0 && !(searchQuery && searchQuery.trim().length > 0) && (
        <div
          aria-label="Quick recommendation shortcuts"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-[#14171A] px-3.5 py-2.5"
        >
          <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Not sure where to apply?
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('eligible');
                setSortMode(admissionMode === 'UTME' ? 'margin' : 'fit');
              }}
              className="rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:border-[#046A38] dark:hover:border-emerald-500 transition-colors whitespace-nowrap"
            >
              Safest eligible
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('eligible');
                setSortMode('lowest_cost');
              }}
              className="rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:border-[#046A38] dark:hover:border-emerald-500 transition-colors whitespace-nowrap"
            >
              Lowest cost
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('eligible');
                setSortMode('calendar');
              }}
              className="rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:border-[#046A38] dark:hover:border-emerald-500 transition-colors whitespace-nowrap"
            >
              Fastest calendar
            </button>
          </div>
        </div>
      )}

      {/* Toolbar: Segmented tabs + sort */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
        <div
          className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#14171A] overflow-x-auto"
          role="tablist"
          aria-label="Filter match results by status"
        >
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'rescue', label: `Rescue My Slot (${counts.rescue})` },
              { id: 'eligible', label: `Eligible (${counts.eligible})` },
              { id: 'borderline', label: `Borderline (${counts.borderline})` },
              { id: 'traps', label: `Traps (${counts.traps})` },
            ] as { id: ResultTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  active
                    ? 'bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="match-sort-select"
            className="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap"
          >
            Sort
          </label>
          <select
            id="match-sort-select"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#14171A] px-2.5 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-2 focus:ring-[#046A38] dark:focus:ring-emerald-500 min-h-[36px]"
          >
            <option value="fit">Best fit</option>
            <option value="lowest_cost">Lowest 1st-year cost</option>
            {admissionMode === 'UTME' && !skipJamb && (
              <option value="margin">Highest cut-off margin</option>
            )}
            <option value="calendar">Fastest calendar</option>
          </select>
        </div>
      </div>

      {pinLimitNotice && (
        <div
          role="status"
          className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
        >
          {pinLimitNotice}
        </div>
      )}

      {/* Quick ownership breakdown & jump links */}
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-600 dark:text-neutral-400">
          {OWNERSHIP_ORDER.map((type) => {
            const count =
              groupedByOwnership.find((g) => g.type === type)?.items.length ?? 0;
            const meta = OWNERSHIP_META[type];
            return (
              <button
                key={type}
                type="button"
                disabled={count === 0}
                onClick={() => {
                  const el = document.getElementById(`match-group-${type.toLowerCase()}`);
                  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`inline-flex items-center gap-1.5 tabular-nums transition-opacity whitespace-nowrap ${
                  count > 0
                    ? 'hover:underline cursor-pointer'
                    : 'opacity-40 cursor-default'
                }`}
              >
                <span className={`font-semibold ${meta.textClass}`}>{type}</span>
                <span className="font-mono text-neutral-700 dark:text-neutral-300">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Rescue My Slot Mode OR Ownership-Grouped Match Results */}
      {activeTab === 'rescue' ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#046A38]/25 dark:border-emerald-700/60 bg-[#046A38]/5 dark:bg-emerald-950/30 p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <LifeBuoy
                className="w-4 h-4 shrink-0 mt-0.5 text-[#046A38] dark:text-emerald-400"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Change-of-Course / Change-of-Institution Rescue Engine
                </h2>
                <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  {skipJamb
                    ? 'Ranked backup options that clear your O-Levels and budget with zero subject traps.'
                    : admissionMode === 'DIRECT_ENTRY'
                    ? 'High-value backup courses matching your O-Levels and Direct Entry credential.'
                    : 'High-value backup courses and lower-competition schools you can switch to using your existing 4 UTME subjects and O-Levels—zero subject change required.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pl-6">
              {(
                [
                  { id: 'all', label: 'All backups' },
                  ...(admissionMode === 'UTME' && !skipJamb
                    ? [{ id: 'safest', label: 'Safest (+15 margin)' }]
                    : []),
                  { id: 'lowest_cost', label: 'Lowest cost' },
                ] as { id: RescueFilter; label: string }[]
              ).map((f) => {
                const active = rescueFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRescueFilter(f.id)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap min-h-[34px] ${
                      active
                        ? 'border-[#046A38] dark:border-emerald-500 bg-[#046A38] dark:bg-emerald-600 text-white'
                        : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {displayedRescue.length === 0 ? (
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#14171A] p-8 text-center space-y-3">
              <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                No zero-trap rescue slots under the current filters
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {admissionMode === 'UTME' && !skipJamb && jambScore > 0 && jambScore < 150 && institutionCategory === 'University'
                  ? 'Your score is below the 150 university floor. Switch to Polytechnics or COEs (100 floor) for ND/NCE rescue options.'
                  : 'Try raising your tuition cap, switching zone/state to All, or switching institution track to All.'}
              </p>
              {onSwitchCategory && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onSwitchCategory('Polytechnic')}
                    className="rounded-lg bg-[#046A38] dark:bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:opacity-90 min-h-[38px]"
                  >
                    Check Polytechnics (100 floor)
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchCategory('All')}
                    className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[38px]"
                  >
                    Search all tracks
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#0B0D0F] overflow-hidden">
              {displayedRescue.map((entry) => {
                const item = entry.result;
                const isPinned = pinnedKeys.includes(item.key);
                const isBookmarked = bookmarkedIds.includes(item.university.id);
                const isCopied = copiedKey === item.key;
                const parentBrief = buildParentBriefText(item, profile);
                const marginText =
                  item.scoreMargin >= 0
                    ? `+${item.scoreMargin}`
                    : `${item.scoreMargin}`;

                return (
                  <article
                    key={item.key}
                    className="p-4 sm:p-5 hover:bg-neutral-50/80 dark:hover:bg-[#14171A]/80 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                          <span className="font-semibold text-[#046A38] dark:text-emerald-400">
                            {entry.badgeLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-neutral-700 dark:text-neutral-300">
                            {item.university.shortName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${OWNERSHIP_META[item.university.ownership].textClass}`}>
                            {item.university.ownership}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.course.competitiveness} demand</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.university.calendarStability} calendar</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectUniversity(item.university, item.course.id)}
                          className="text-left text-base font-semibold text-neutral-900 dark:text-neutral-100 hover:text-[#046A38] dark:hover:text-emerald-400 transition-colors"
                        >
                          {item.course.name}
                        </button>
                        <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                          {entry.reason}
                        </p>
                      </div>

                      <div className="flex items-center sm:flex-col sm:items-end justify-between sm:justify-start gap-1.5 shrink-0 text-right">
                        <div className="font-mono text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                          {formatNgnCompact(item.estimatedFirstYearCostNgn)}
                        </div>
                        {!skipJamb && admissionMode === 'UTME' ? (
                          <div className="font-mono text-[11px] tabular-nums text-[#046A38] dark:text-emerald-400 font-semibold">
                            Cut-off {item.course.jambCutoff} ({marginText})
                          </div>
                        ) : (
                          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                            1st yr total
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-neutral-600 dark:text-neutral-400">
                        <span className="font-medium text-[#046A38] dark:text-emerald-400">
                          Zero traps:
                        </span>{' '}
                        {skipJamb
                          ? 'O-Levels cleared'
                          : 'Matches your existing UTME & O-Levels'}
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleCopyShare(item)}
                          aria-label={`Generate WhatsApp-ready parent brief for ${item.university.shortName} ${item.course.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap min-h-[36px]"
                          title="Generate Parent Summary"
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-[#046A38] dark:text-emerald-400" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{isCopied ? 'Copied' : 'Parent Brief'}</span>
                        </button>
                        <a
                          href={buildWhatsAppUrl(parentBrief)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Send Parent Brief for ${item.university.shortName} ${item.course.name} on WhatsApp`}
                          className="inline-flex items-center justify-center rounded-md border border-neutral-300 dark:border-neutral-700 px-2 py-1.5 text-xs font-medium text-[#046A38] dark:text-emerald-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap min-h-[36px]"
                          title="Send Parent Brief on WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(item.university.id)}
                          aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark school'}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                            isBookmarked
                              ? 'border-neutral-900 dark:border-neutral-200 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
                              : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTogglePin(item)}
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                            isPinned
                              ? 'border-[#046A38] dark:border-emerald-500 bg-[#046A38] dark:bg-emerald-600 text-white'
                              : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isPinned ? 'Pinned' : 'Compare'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectUniversity(item.university, item.course.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap min-h-[36px]"
                        >
                          Details
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#14171A] p-8 text-center">
          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            No matching programs found
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Try raising your tuition cap, switching zone or track to All, or clearing your search query.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {activeTab !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className="rounded-lg bg-neutral-900 dark:bg-neutral-100 px-4 py-2 text-xs font-medium text-white dark:text-neutral-900 hover:opacity-90 transition-opacity"
              >
                Show all results
              </button>
            )}
            {onOpenAddModal && (
              <button
                type="button"
                onClick={() => onOpenAddModal(searchQuery?.trim() || undefined)}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                {searchQuery && searchQuery.trim().length > 0
                  ? `Check "${searchQuery.trim()}" manually`
                  : 'Add missing school'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByOwnership.map(({ type, items }) => {
            const meta = OWNERSHIP_META[type];
            return (
              <section
                key={type}
                id={`match-group-${type.toLowerCase()}`}
                aria-label={meta.heading}
                className="space-y-2.5 scroll-mt-24"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-baseline gap-2">
                    <h2 className={`text-sm font-bold tracking-tight ${meta.textClass}`}>
                      {meta.heading}
                    </h2>
                    <span className="font-mono text-xs font-medium tabular-nums text-neutral-500 dark:text-neutral-400">
                      ({items.length})
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {meta.subtitle}
                  </p>
                </div>

                <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#0B0D0F] overflow-hidden">
                  {items.map((item) => {
            const isPinned = pinnedKeys.includes(item.key);
            const isBookmarked = bookmarkedIds.includes(item.university.id);
            const isCopied = copiedKey === item.key;
            const marginText =
              item.scoreMargin >= 0
                ? `+${item.scoreMargin}`
                : `${item.scoreMargin}`;
            const nationalFloor = item.university.jambNationalFloor ?? 150;
            const waiverCount = item.course.specialWaivers?.length ?? 0;
            const shareText = buildParentBriefText(item, profile);

            return (
              <article
                key={item.key}
                className="p-4 sm:p-5 hover:bg-neutral-50/80 dark:hover:bg-[#14171A]/80 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {/* Top unboxed metadata row */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {renderStatusInline(item.status)}
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-neutral-700 dark:text-neutral-300">
                        {item.university.shortName}
                      </span>
                      {item.university.category && item.university.category !== 'University' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-neutral-700 dark:text-neutral-300">
                            {item.university.category}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${OWNERSHIP_META[item.university.ownership].textClass}`}>
                        {item.university.ownership}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.university.state}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.university.calendarStability} calendar</span>
                      {item.university.id.startsWith('custom-') && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-neutral-700 dark:text-neutral-300">
                            Custom
                          </span>
                        </>
                      )}
                    </div>

                    {/* Title & degree */}
                    <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onSelectUniversity(item.university, item.course.id)}
                        className="text-left text-base font-semibold text-neutral-900 dark:text-neutral-100 hover:text-[#046A38] dark:hover:text-emerald-400 transition-colors"
                      >
                        {item.course.name}
                      </button>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400">
                        {item.course.degree} · {item.course.durationYears} yrs
                      </span>
                    </div>

                    <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                      {item.university.name} · Verified {item.university.last_verified_cycle}
                      {waiverCount > 0 && (
                        <>
                          {' '}·{' '}
                          <span className="font-medium text-neutral-700 dark:text-neutral-300">
                            {waiverCount} special {waiverCount === 1 ? 'waiver' : 'waivers'}
                          </span>
                        </>
                      )}
                    </p>

                    {/* Aggregate target line (UTME mode) */}
                    {admissionMode === 'UTME' && item.aggregate && (
                      <div className="mt-2 text-xs font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                        {item.aggregate.requiredPostUtmePct !== null ? (
                          item.aggregate.requiredPostUtmePct <= 0 ? (
                            <span className="text-[#046A38] dark:text-emerald-400 font-medium">
                              Clears {item.aggregate.targetAggregate} aggregate on UTME + O-Level
                            </span>
                          ) : item.aggregate.requiredPostUtmePct > 100 ? (
                            <span className="text-red-700 dark:text-red-400 font-medium">
                              Requires {item.aggregate.requiredPostUtmePct}% Post-UTME to beat {item.aggregate.targetAggregate} (stretch)
                            </span>
                          ) : (
                            <span>
                              Need{' '}
                              <strong className="text-neutral-900 dark:text-neutral-100">
                                ≥ {item.aggregate.requiredPostUtmePct}%
                              </strong>{' '}
                              Post-UTME to beat {item.aggregate.targetAggregate} aggregate
                            </span>
                          )
                        ) : (
                          <span>
                            Projected screening aggregate:{' '}
                            <strong className="text-neutral-900 dark:text-neutral-100">
                              {item.aggregate.projectedAtPct(0)}
                            </strong>{' '}
                            vs {item.aggregate.targetAggregate} last cycle
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Numeric metrics column */}
                  <div className="flex items-center sm:flex-col sm:items-end justify-between sm:justify-start gap-2 shrink-0 text-right">
                    <div>
                      <div className="font-mono text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                        {formatNgnCompact(item.estimatedFirstYearCostNgn)}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        1st yr incl. 9-mo living
                      </div>
                    </div>
                    {skipJamb ? (
                      <div className="text-[11px] font-medium text-[#046A38] dark:text-emerald-400">
                        No-JAMB route
                      </div>
                    ) : admissionMode === 'UTME' ? (
                      <div className="font-mono text-[11px] tabular-nums text-right">
                        <span className="text-neutral-500 dark:text-neutral-400">
                          Floor {nationalFloor} · School {item.university.generalJambMinimum} · Dept {item.course.jambCutoff}{' '}
                        </span>
                        <span
                          className={
                            item.scoreMargin >= 15
                              ? 'font-semibold text-[#046A38] dark:text-emerald-400'
                              : item.scoreMargin >= 0
                              ? 'font-semibold text-amber-700 dark:text-amber-400'
                              : 'font-semibold text-red-700 dark:text-red-400'
                          }
                        >
                          ({marginText})
                        </span>
                      </div>
                    ) : (
                      <div className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                        Direct Entry route
                      </div>
                    )}
                  </div>
                </div>

                {/* Structured Disqualifying Traps (incl. National Floor, Sittings, O-Level, UTME, DE gap) */}
                {(() => {
                  const disqualifying = item.traps.filter(
                    (t) =>
                      t.severity === 'DISQUALIFYING' &&
                      t.code !== 'SCORE_BELOW_CUTOFF'
                  );
                  const warnings = item.traps.filter((t) => t.severity === 'WARNING');
                  return (
                    <>
                      {disqualifying.length > 0 && (
                        <div className="mt-3 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/30 p-3 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-red-800 dark:text-red-300">
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Disqualification risk detected</span>
                          </div>
                          <ul className="space-y-1 text-xs text-red-900/90 dark:text-red-200/90">
                            {disqualifying.map((trap, i) => (
                              <li key={`${trap.code}-${i}`} className="leading-relaxed">
                                {trap.message}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {warnings.length > 0 && (
                        <div className="mt-2.5 rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/30 p-3 space-y-1">
                          <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-200">
                            {warnings.map((w, i) => (
                              <li key={`${w.code}-${i}`} className="flex items-start gap-1.5 leading-relaxed">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                                <span>{w.message}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Secondary info & actions */}
                <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-neutral-600 dark:text-neutral-400 truncate max-w-full sm:max-w-[52%]">
                    {skipJamb ? (
                      <>
                        <span className="font-medium text-neutral-700 dark:text-neutral-300">
                          No-JAMB route:
                        </span>{' '}
                        {getNoJambPathway(item.university) ?? 'Foundation / JUPEB / Part-Time'}
                      </>
                    ) : admissionMode === 'UTME' ? (
                      <>
                        <span className="font-medium text-neutral-700 dark:text-neutral-300">
                          UTME:
                        </span>{' '}
                        {item.course.utmeSubjects.join(', ')}
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-neutral-700 dark:text-neutral-300">
                          DE:
                        </span>{' '}
                        {item.course.deRequirements
                          ? item.course.deRequirements.acceptedPathways.join(', ')
                          : item.course.directEntry}
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleCopyShare(item)}
                      aria-label={`Generate WhatsApp-ready parent summary for ${item.university.shortName} ${item.course.name}`}
                      className="inline-flex items-center gap-1 rounded-md border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap min-h-[36px]"
                      title="Generate Parent Summary"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-[#046A38] dark:text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span className="hidden md:inline">
                        {isCopied ? 'Copied Brief' : 'Parent Brief'}
                      </span>
                    </button>

                    <a
                      href={buildWhatsAppUrl(shareText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Send Parent Brief for ${item.university.shortName} ${item.course.name} on WhatsApp`}
                      className="inline-flex items-center justify-center rounded-md border border-neutral-300 dark:border-neutral-700 px-2 py-1.5 text-xs font-medium text-[#046A38] dark:text-emerald-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap min-h-[36px]"
                      title="Send Parent Brief on WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item.university.id)}
                      aria-label={
                        isBookmarked
                          ? `Remove bookmark for ${item.university.shortName}`
                          : `Bookmark ${item.university.shortName}`
                      }
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                        isBookmarked
                          ? 'border-neutral-900 dark:border-neutral-200 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
                          : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onTogglePin(item)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                        isPinned
                          ? 'border-[#046A38] dark:border-emerald-500 bg-[#046A38] dark:bg-emerald-600 text-white'
                          : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isPinned ? 'Pinned' : 'Compare'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectUniversity(item.university, item.course.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap min-h-[36px]"
                    >
                      Details
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
