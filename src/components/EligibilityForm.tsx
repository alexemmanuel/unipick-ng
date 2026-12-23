import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Lock,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  GEOPOLITICAL_ZONES,
  NIGERIAN_SUBJECTS,
  O_LEVEL_GRADES,
  SUBJECT_NAMES,
  SUBJECT_PRESETS,
  UTME_ELECTIVE_CODES,
  ZONE_STATES,
} from '../data/subjects';
import {
  AdmissionMode,
  DEQualification,
  GeopoliticalZone,
  InstitutionCategory,
  InstitutionType,
  OLevelGrade,
  StudentProfile,
  SubjectCode,
} from '../types/university';
import { formatNgnCompact } from '../utils/format';
import { DEFAULT_PROFILE } from '../utils/storage';

interface EligibilityFormProps {
  profile: StudentProfile;
  onChange: (next: StudentProfile) => void;
  availableStates: string[];
  matchCount: number;
  eligibleCount: number;
  trapCount: number;
  builtInCount?: number;
  onOpenAddModal?: () => void;
  onFinishToResults?: () => void;
  onReset?: () => void;
}

type StepId = 1 | 2 | 3 | 4;

interface StepDef {
  id: StepId;
  shortLabel: string;
  title: string;
  subtitle: string;
}

const STEPS: StepDef[] = [
  {
    id: 1,
    shortLabel: 'Score',
    title: 'Step 1 of 4 · Track & Score',
    subtitle: 'Pick your admission route, institution track, and UTME score.',
  },
  {
    id: 2,
    shortLabel: 'Subjects',
    title: 'Step 2 of 4 · Subjects',
    subtitle: 'Select a quick preset or set your exact UTME subject combination.',
  },
  {
    id: 3,
    shortLabel: 'O-Levels',
    title: 'Step 3 of 4 · O-Level Grades',
    subtitle: 'Enter your 5 WAEC / NECO subjects and number of sittings.',
  },
  {
    id: 4,
    shortLabel: 'Budget',
    title: 'Step 4 of 4 · Filters & Budget',
    subtitle: 'Narrow by ownership, state, annual tuition cap, and housing.',
  },
];

const OWNERSHIP_OPTIONS: (InstitutionType | 'All')[] = [
  'All',
  'Federal',
  'State',
  'Private',
];

const CATEGORY_OPTIONS: { id: InstitutionCategory | 'All'; label: string }[] = [
  { id: 'University', label: 'Univ.' },
  { id: 'Polytechnic', label: 'Poly' },
  { id: 'COE', label: 'COE' },
  { id: 'All', label: 'All' },
];

const DE_OPTIONS: DEQualification[] = [
  'A-Level / JUPEB',
  'IJMB',
  'ND Upper Credit',
  'ND Lower Credit',
  'NCE',
  'First Degree',
];

const BUDGET_PRESETS = [
  { label: 'Any', value: 0 },
  { label: '₦200k', value: 200000 },
  { label: '₦500k', value: 500000 },
  { label: '₦2m', value: 2000000 },
  { label: '₦4m', value: 4000000 },
];

const CREDIT_GRADES = new Set<OLevelGrade>(['A1', 'B2', 'B3', 'C4', 'C5', 'C6']);

export const EligibilityForm: React.FC<EligibilityFormProps> = ({
  profile,
  onChange,
  availableStates,
  matchCount,
  eligibleCount,
  trapCount,
  builtInCount,
  onOpenAddModal,
  onFinishToResults,
  onReset,
}) => {
  const [step, setStep] = useState<StepId>(1);
  const [mobileOpen, setMobileOpen] = useState(true);

  const isDE = profile.admissionMode === 'DIRECT_ENTRY';
  const chosenUtme = profile.utmeSubjects.filter(Boolean);
  const hasDuplicateUtme =
    !isDE && new Set(chosenUtme).size < chosenUtme.length;
  const filledOLevels = profile.oLevels.map((o) => o.subject).filter(Boolean);
  const hasDuplicateOLevel = new Set(filledOLevels).size < filledOLevels.length;

  const creditCount = useMemo(
    () =>
      profile.oLevels.filter(
        (o) => o.subject.trim().length > 0 && CREDIT_GRADES.has(o.grade)
      ).length,
    [profile.oLevels]
  );

  const skipJamb = !isDE && Boolean(profile.skipJamb);
  const step1Complete = skipJamb
    ? true
    : isDE
    ? Boolean(profile.deQualification)
    : profile.jambScore > 0;
  const step2Complete =
    skipJamb || isDE ? true : chosenUtme.length >= 3 && !hasDuplicateUtme;
  const step3Complete = filledOLevels.length >= 5 && !hasDuplicateOLevel;

  const isStepComplete = (id: StepId) => {
    if (skipJamb) {
      if (id === 1 || id === 2) return false;
      if (id === 3) return step3Complete;
      return step3Complete;
    }
    if (id === 1) return step1Complete;
    if (id === 2) return step2Complete;
    if (id === 3) return step3Complete;
    return step1Complete && step2Complete && step3Complete;
  };

  const isStepUnlocked = (id: StepId) => {
    if (skipJamb) {
      if (id === 1 || id === 2) return false;
      if (id === 3) return true;
      return step3Complete;
    }
    if (id === 1) return true;
    if (id === 2) return step1Complete;
    if (id === 3) return step1Complete && step2Complete;
    return step1Complete && step2Complete && step3Complete;
  };

  const isProfileReady = skipJamb
    ? step3Complete
    : step1Complete && step2Complete && step3Complete;

  // Never strand the user inside a step that became locked after editing, toggling skipJamb, or resetting
  useEffect(() => {
    if (skipJamb) {
      if (step < 3) {
        setStep(3);
      } else if (!step3Complete && step > 3) {
        setStep(3);
      }
      return;
    }
    if (!step1Complete && step > 1) {
      setStep(1);
    } else if (!step2Complete && step > 2) {
      setStep(2);
    } else if (!step3Complete && step > 3) {
      setStep(3);
    }
  }, [skipJamb, step1Complete, step2Complete, step3Complete, step]);

  const handleSkipJambToggle = (checked: boolean) => {
    if (checked) {
      onChange({
        ...profile,
        skipJamb: true,
        jambScore: 0,
        utmeSubjects: [],
      });
      setStep(3);
      return;
    }
    onChange({
      ...profile,
      skipJamb: false,
      jambScore: 0,
      utmeSubjects: [],
    });
    setStep(1);
  };

  const activeStepDef = STEPS[step - 1];

  const updateScore = (raw: number) => {
    const clamped = Math.max(0, Math.min(400, Number.isFinite(raw) ? Math.round(raw) : 0));
    onChange({ ...profile, jambScore: clamped });
  };

  const oLevelSlots = useMemo<Array<{ subject: string; grade: OLevelGrade | '' }>>(
    () =>
      Array.from({ length: 5 }, (_, idx) =>
        profile.oLevels[idx] ?? { subject: '', grade: '' }
      ),
    [profile.oLevels]
  );

  const updateOLevel = (index: number, field: 'subject' | 'grade', value: string) => {
    const nextSlots = oLevelSlots.map((row, idx) => {
      if (idx !== index) return { ...row };
      if (field === 'subject') {
        return {
          subject: value,
          grade: value.trim().length > 0 ? ((row.grade || 'C6') as OLevelGrade) : '',
        };
      }
      return { ...row, grade: value as OLevelGrade | '' };
    });
    onChange({
      ...profile,
      oLevels: nextSlots
        .filter((r) => r.subject.trim().length > 0 && r.grade !== '')
        .map((r) => ({ subject: r.subject, grade: r.grade as OLevelGrade })),
    });
  };

  const updateUtmeSubject = (index: number, code: SubjectCode | '') => {
    const slots: (SubjectCode | '')[] = [
      profile.utmeSubjects[0] ?? '',
      profile.utmeSubjects[1] ?? '',
      profile.utmeSubjects[2] ?? '',
    ];
    slots[index] = code;
    onChange({
      ...profile,
      utmeSubjects: slots.filter((c): c is SubjectCode => c.length > 0),
    });
  };

  const applyPreset = (presetId: string) => {
    const found = SUBJECT_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    onChange({
      ...profile,
      utmeSubjects: [...found.utmeSubjects],
      oLevels: found.subjects.map((s) => ({ ...s })),
    });
  };

  const handleZoneChange = (zone: GeopoliticalZone | 'All') => {
    onChange({
      ...profile,
      preferredZone: zone,
      preferredState: 'All',
    });
  };

  const handleReset = () => {
    onChange(DEFAULT_PROFILE);
    setStep(1);
    setMobileOpen(true);
    onReset?.();
  };

  const handleNext = () => {
    if (step < 4) {
      const nextStep = (step + 1) as StepId;
      if (!isStepUnlocked(nextStep)) return;
      setStep(nextStep);
      return;
    }
    if (!isProfileReady) return;
    // Step 4 completed: collapse on smaller viewports and jump to live results
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileOpen(false);
    }
    onFinishToResults?.();
  };

  const handleBack = () => {
    if (skipJamb) {
      if (step > 3) {
        setStep(3);
      }
      return;
    }
    if (step > 1) {
      setStep((s) => (s - 1) as StepId);
    }
  };

  const statesForSelect =
    profile.preferredZone === 'All'
      ? availableStates
      : availableStates.filter((st) =>
          ZONE_STATES[profile.preferredZone as GeopoliticalZone].includes(st)
        );

  const summaryText = skipJamb
    ? `No JAMB · ${filledOLevels.length}/5 O-Levels`
    : !isProfileReady
    ? `${filledOLevels.length}/5 O-Levels · finish Steps 1–3`
    : isDE
    ? `DE · ${profile.deQualification} · ${creditCount}/5 credits`
    : `UTME ${profile.jambScore} · ${profile.sittings} sitting${profile.sittings > 1 ? 's' : ''} · ${creditCount}/5 credits`;

  const stepHasWarning = (id: StepId) => {
    if (id === 2 && hasDuplicateUtme) return true;
    if (id === 3 && hasDuplicateOLevel) return true;
    return false;
  };

  const canAdvance =
    step < 4 ? isStepUnlocked((step + 1) as StepId) : isProfileReady;

  const lockReason =
    step === 1 && !step1Complete
      ? 'Enter your JAMB score to unlock Step 2'
      : step === 2 && !step2Complete
      ? hasDuplicateUtme
        ? 'Pick 3 distinct UTME electives to unlock Step 3'
        : `Select ${Math.max(1, 3 - chosenUtme.length)} more UTME subject${3 - chosenUtme.length === 1 ? '' : 's'} to unlock Step 3`
      : step === 3 && !step3Complete
      ? hasDuplicateOLevel
        ? 'Remove duplicate O-Level subjects to unlock Step 4'
        : `Enter ${Math.max(1, 5 - filledOLevels.length)} more O-Level subject${5 - filledOLevels.length === 1 ? '' : 's'} to unlock Step 4`
      : null;

  const nextStepLabel =
    step === 1
      ? 'Next: Subjects'
      : step === 2
      ? 'Next: O-Levels'
      : step === 3
      ? 'Next: Budget'
      : isProfileReady
      ? `View ${eligibleCount} eligible`
      : 'Review matches';

  return (
    <section
      aria-label="Step-by-step eligibility matcher"
      className="rounded-xl bg-neutral-50 dark:bg-[#14171A] border border-neutral-200 dark:border-neutral-800 overflow-hidden"
    >
      {/* Top Header + Mobile Collapse Bar */}
      <div className="px-4 sm:px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Candidate Profile
            </h2>
            {!isProfileReady ? (
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Complete Steps 1–3 (including O-Levels) to unlock matches
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums truncate">
                <span className="font-medium text-neutral-900 dark:text-neutral-100">
                  {eligibleCount}
                </span>{' '}
                eligible ·{' '}
                <span className="font-medium text-red-700 dark:text-red-400">
                  {trapCount}
                </span>{' '}
                traps · {matchCount} scanned
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors whitespace-nowrap shrink-0 min-h-[36px] px-2.5 rounded-lg hover:bg-neutral-200/70 dark:hover:bg-neutral-800"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Collapse matcher steps' : 'Expand matcher steps'}
              className="lg:hidden inline-flex items-center gap-1 text-xs font-medium text-[#046A38] dark:text-emerald-400 whitespace-nowrap shrink-0 min-h-[36px] px-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              {mobileOpen ? (
                <>
                  Hide
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  Edit
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Compact Profile Summary when collapsed on mobile/tablet */}
        {!mobileOpen && (
          <div className="mt-2.5 pt-2.5 border-t border-neutral-200/80 dark:border-neutral-800 lg:hidden flex items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-300">
            <span className="truncate tabular-nums">{summaryText}</span>
            <span className="shrink-0 font-medium text-neutral-900 dark:text-neutral-100">
              {profile.institutionType === 'All' ? 'All schools' : profile.institutionType}
            </span>
          </div>
        )}
      </div>

      {/* Collapsible Step-by-Step Body (always visible on lg+) */}
      <div className={`${mobileOpen ? 'block' : 'hidden'} lg:block`}>
        {/* Clickable 4-Step Progress Bar */}
        <nav
          aria-label="Profile setup steps"
          className="px-4 sm:px-5 pt-3.5 pb-3 border-b border-neutral-200 dark:border-neutral-800"
        >
          <div className="grid grid-cols-4 gap-1.5">
            {STEPS.map((s) => {
              const active = step === s.id;
              const unlocked = isStepUnlocked(s.id);
              const completed = isStepComplete(s.id) && !active;
              const warn = stepHasWarning(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={!unlocked}
                  aria-disabled={!unlocked}
                  onClick={() => {
                    if (unlocked) setStep(s.id);
                  }}
                  title={
                    unlocked
                      ? s.shortLabel
                      : `Complete Step ${s.id - 1} to unlock ${s.shortLabel}`
                  }
                  aria-current={active ? 'step' : undefined}
                  className={`group flex flex-col items-start gap-1.5 rounded-lg px-2 py-2 text-left transition-colors min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#046A38] dark:focus-visible:ring-emerald-500 ${
                    !unlocked
                      ? 'opacity-50 cursor-not-allowed text-neutral-400 dark:text-neutral-500'
                      : active
                      ? 'bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/70 hover:text-neutral-900 dark:hover:text-neutral-100'
                  }`}
                >
                  <div className="w-full flex items-center justify-between gap-1">
                    <span
                      className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-semibold tabular-nums shrink-0 ${
                        warn
                          ? 'bg-amber-600 text-white'
                          : active
                          ? 'bg-[#046A38] dark:bg-emerald-600 text-white'
                          : completed
                          ? 'bg-[#046A38]/15 dark:bg-emerald-500/20 text-[#046A38] dark:text-emerald-400'
                          : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                      }`}
                    >
                      {!unlocked ? (
                        <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                      ) : completed && !warn ? (
                        <Check className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        s.id
                      )}
                    </span>
                    {warn && (
                      <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                        Fix
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium whitespace-nowrap truncate max-w-full">
                    {s.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
          {/* Thin overall progress line */}
          <div className="mt-3 h-1 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
            <div
              className="h-full bg-[#046A38] dark:bg-emerald-500 transition-all duration-200"
              style={{ width: `${(step / STEPS.length) * 100}%` }}
            />
          </div>
        </nav>

        {/* Current Step Content */}
        <div className="p-4 sm:p-5 space-y-5">
          {skipJamb && (
            <label className="flex items-start gap-2.5 rounded-lg border border-[#046A38]/40 dark:border-emerald-500/40 bg-[#046A38]/5 dark:bg-emerald-500/10 px-3 py-2.5 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={true}
                onChange={(e) => handleSkipJambToggle(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-neutral-300 dark:border-neutral-600 accent-[#046A38] shrink-0"
              />
              <span className="text-xs font-medium text-neutral-900 dark:text-neutral-100 leading-snug">
                Proceed to O-Levels without JAMB
                <span className="block text-[11px] font-normal text-neutral-600 dark:text-neutral-400 mt-0.5">
                  Steps 1 &amp; 2 are locked. Uncheck to return to Step 1 and enter your JAMB score.
                </span>
              </span>
            </label>
          )}
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {activeStepDef.title}
            </h3>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              {activeStepDef.subtitle}
            </p>
          </div>

          {step === 1 && (
            <div className="space-y-5">
              {/* Admission Mode Switcher */}
              <div>
                <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Admission mode
                </span>
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/80"
                  role="group"
                  aria-label="Admission mode selector"
                >
                  {(
                    [
                      { id: 'UTME', label: 'UTME' },
                      { id: 'DIRECT_ENTRY', label: 'Direct Entry' },
                    ] as { id: AdmissionMode; label: string }[]
                  ).map((m) => {
                    const active = profile.admissionMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChange({ ...profile, admissionMode: m.id })}
                        className={`rounded-md py-2 px-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] ${
                          active
                            ? 'bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100 shadow-xs'
                            : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Institution Track */}
              <div>
                <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Institution track
                </span>
                <div
                  className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/80"
                  role="group"
                  aria-label="Filter by institution track"
                >
                  {CATEGORY_OPTIONS.map((cat) => {
                    const active = profile.institutionCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => onChange({ ...profile, institutionCategory: cat.id })}
                        className={`rounded-md py-2 px-1 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] ${
                          active
                            ? 'bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100 shadow-xs'
                            : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* UTME Score OR Direct Entry Qualification */}
              {isDE ? (
                <div>
                  <label
                    htmlFor="de-qualification-select"
                    className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                  >
                    Direct Entry qualification
                  </label>
                  <select
                    id="de-qualification-select"
                    value={profile.deQualification}
                    onChange={(e) =>
                      onChange({
                        ...profile,
                        deQualification: e.target.value as DEQualification,
                      })
                    }
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#046A38] dark:focus:ring-emerald-500 min-h-[44px]"
                  >
                    {DE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    Filters programs accepting your A-Level, JUPEB, IJMB, ND, NCE, or first-degree credential.
                  </p>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="jamb-score-number"
                      className="text-xs font-medium text-neutral-700 dark:text-neutral-300"
                    >
                      JAMB / UTME Score (0–400)
                    </label>
                    <input
                      id="jamb-score-number"
                      type="number"
                      inputMode="numeric"
                      autoComplete="off"
                      min={0}
                      max={400}
                      placeholder="0"
                      value={profile.jambScore === 0 ? '' : profile.jambScore}
                      onChange={(e) =>
                        updateScore(e.target.value === '' ? 0 : Number(e.target.value))
                      }
                      className="w-20 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-1.5 text-right font-mono text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#046A38] dark:focus:ring-emerald-500 min-h-[40px]"
                    />
                  </div>
                  <input
                    type="range"
                    aria-label="JAMB score slider"
                    min={0}
                    max={400}
                    step={1}
                    value={profile.jambScore}
                    onChange={(e) => updateScore(Number(e.target.value))}
                    className="w-full jamb-slider"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[11px] text-neutral-400 tabular-nums">
                    <span>0</span>
                    <span>100</span>
                    <span>150</span>
                    <span>200</span>
                    <span>300</span>
                    <span>400</span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    2026/27 national floors: 150 (Universities) · 100 (Polytechnics &amp; COEs).
                  </p>
                  <label className="mt-3 flex items-center gap-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-[#0B0D0F] px-3 py-2.5 cursor-pointer min-h-[44px] hover:border-[#046A38] dark:hover:border-emerald-500 transition-colors">
                    <input
                      type="checkbox"
                      checked={Boolean(profile.skipJamb)}
                      onChange={(e) => handleSkipJambToggle(e.target.checked)}
                      className="h-4 w-4 rounded border-neutral-300 dark:border-neutral-600 accent-[#046A38] shrink-0"
                    />
                    <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 leading-snug">
                      Proceed to O-Levels without JAMB
                    </span>
                  </label>
                </div>
              )}

              {/* Target course / institution search */}
              <div>
                <label
                  htmlFor="course-search-input"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                >
                  Target course or institution (optional)
                </label>
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="course-search-input"
                    type="text"
                    value={profile.courseQuery}
                    onChange={(e) => onChange({ ...profile, courseQuery: e.target.value })}
                    placeholder="e.g. Computer Science, Nursing, UI"
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] pl-9 pr-3 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#046A38] dark:focus:ring-emerald-500 min-h-[44px]"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                  Filters {builtInCount ? `${builtInCount} listed schools` : 'listed schools'} — leave blank if undecided.
                  {onOpenAddModal && (
                    <>
                      {' '}
                      <button
                        type="button"
                        onClick={onOpenAddModal}
                        className="font-semibold text-[#046A38] dark:text-emerald-400 hover:underline"
                      >
                        Add missing school
                      </button>
                    </>
                  )}
                </p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              {/* Quick Track Presets */}
              <div>
                <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Quick subject track (sets {isDE ? 'O-Levels' : 'UTME + O-Levels'})
                </span>
                <div
                  className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/80"
                  role="group"
                  aria-label="Quick subject track presets"
                >
                  {SUBJECT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className="rounded-md py-2 px-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-[#0B0D0F] hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors whitespace-nowrap truncate min-h-[38px]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {isDE ? (
                <div className="rounded-lg bg-neutral-100/90 dark:bg-neutral-900/70 p-3.5 text-xs text-neutral-600 dark:text-neutral-300 space-y-1">
                  <p className="font-medium text-neutral-900 dark:text-neutral-100">
                    Direct Entry uses your {profile.deQualification} credential
                  </p>
                  <p>
                    UTME subject selection is skipped in Direct Entry mode. Pick a preset above to pre-fill your O-Level subjects, then continue to Step 3.
                  </p>
                </div>
              ) : (
                <div>
                  <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    JAMB / UTME subjects (Use of English + 3)
                  </span>
                  <div className="space-y-2.5">
                    <div className="rounded-lg bg-neutral-200/60 dark:bg-neutral-800/60 px-3 py-2.5 text-xs text-neutral-600 dark:text-neutral-300">
                      Use of English (compulsory)
                    </div>
                    {[0, 1, 2].map((idx) => (
                      <select
                        key={idx}
                        aria-label={`UTME Subject ${idx + 2}`}
                        value={profile.utmeSubjects[idx] ?? ''}
                        onChange={(e) =>
                          updateUtmeSubject(idx, e.target.value as SubjectCode | '')
                        }
                        className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#046A38] dark:focus:ring-emerald-500 min-h-[44px]"
                      >
                        <option value="">Select subject {idx + 2}…</option>
                        {UTME_ELECTIVE_CODES.map((code) => (
                          <option key={code} value={code}>
                            {SUBJECT_NAMES[code]}
                          </option>
                        ))}
                      </select>
                    ))}
                  </div>
                  {hasDuplicateUtme && (
                    <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                      Duplicate UTME subject selected. Pick 3 distinct electives alongside English.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              {/* O-Level Sittings */}
              <div>
                <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  O-Level sittings (WAEC / NECO)
                </span>
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/80"
                  role="group"
                  aria-label="Number of O-Level sittings"
                >
                  {([1, 2] as const).map((s) => {
                    const active = profile.sittings === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onChange({ ...profile, sittings: s })}
                        className={`rounded-md py-2 px-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] ${
                          active
                            ? 'bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100 shadow-xs'
                            : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                        }`}
                      >
                        {s === 1 ? '1 sitting' : '2 sittings'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5 O-Level Subjects */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    5 O-Level subjects &amp; grades
                  </span>
                  <span
                    className={`text-[11px] font-medium tabular-nums ${
                      creditCount >= 5
                        ? 'text-[#046A38] dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {creditCount}/5 credit passes
                  </span>
                </div>

                <div className="space-y-2">
                  {oLevelSlots.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_76px] gap-2">
                      <select
                        aria-label={`O-Level Subject ${idx + 1}`}
                        value={row.subject}
                        onChange={(e) => updateOLevel(idx, 'subject', e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#046A38] dark:focus:ring-emerald-500 min-h-[44px]"
                      >
                        <option value="">Select subject {idx + 1}…</option>
                        {NIGERIAN_SUBJECTS.map((subj) => (
                          <option key={subj} value={subj}>
                            {subj}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={`Grade for subject ${idx + 1}`}
                        value={row.subject ? row.grade : ''}
                        disabled={!row.subject}
                        onChange={(e) => updateOLevel(idx, 'grade', e.target.value)}
                        className={`w-full rounded-lg border px-2 py-2 font-mono text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#046A38] dark:focus:ring-emerald-500 min-h-[44px] disabled:opacity-50 ${
                          row.subject && ['D7', 'E8', 'F9'].includes(row.grade)
                            ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                            : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100'
                        }`}
                      >
                        {!row.subject && <option value="">—</option>}
                        {O_LEVEL_GRADES.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                  Credit passes are A1–C6. D7, E8, and F9 automatically trigger trap detection warnings.
                </p>
                {hasDuplicateOLevel && (
                  <p className="mt-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                    Duplicate O-Level subject detected — aggregate points count each unique subject once.
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              {/* Ownership Type */}
              <div>
                <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Ownership type
                </span>
                <div
                  className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/80"
                  role="group"
                  aria-label="Filter by institution ownership"
                >
                  {OWNERSHIP_OPTIONS.map((type) => {
                    const active = profile.institutionType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => onChange({ ...profile, institutionType: type })}
                        className={`rounded-md py-2 px-1 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] ${
                          active
                            ? 'bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100 shadow-xs'
                            : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Geopolitical Zone & State */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="zone-select"
                    className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                  >
                    Geopolitical zone
                  </label>
                  <select
                    id="zone-select"
                    value={profile.preferredZone}
                    onChange={(e) =>
                      handleZoneChange(e.target.value as GeopoliticalZone | 'All')
                    }
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#046A38] dark:focus:ring-emerald-500 min-h-[44px]"
                  >
                    <option value="All">All zones</option>
                    {GEOPOLITICAL_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="state-select"
                    className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                  >
                    State
                  </label>
                  <select
                    id="state-select"
                    value={profile.preferredState}
                    onChange={(e) =>
                      onChange({ ...profile, preferredState: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-2 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#046A38] dark:focus:ring-emerald-500 min-h-[44px]"
                  >
                    <option value="All">All states</option>
                    {statesForSelect.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Max Annual Tuition Budget */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="budget-slider"
                    className="text-xs font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    Max annual tuition budget
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {profile.maxAnnualTuitionNgn === 0
                      ? 'No cap'
                      : formatNgnCompact(profile.maxAnnualTuitionNgn)}
                  </span>
                </div>
                <input
                  id="budget-slider"
                  type="range"
                  min={0}
                  max={7000000}
                  step={50000}
                  value={profile.maxAnnualTuitionNgn}
                  onChange={(e) =>
                    onChange({ ...profile, maxAnnualTuitionNgn: Number(e.target.value) })
                  }
                  className="w-full jamb-slider"
                />
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {BUDGET_PRESETS.map((b) => {
                    const active = profile.maxAnnualTuitionNgn === b.value;
                    return (
                      <button
                        key={b.label}
                        type="button"
                        onClick={() =>
                          onChange({ ...profile, maxAnnualTuitionNgn: b.value })
                        }
                        className={`rounded-md border px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap min-h-[36px] ${
                          active
                            ? 'border-[#046A38] dark:border-emerald-500 bg-[#046A38] dark:bg-emerald-600 text-white'
                            : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                        }`}
                      >
                        {b.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accommodation Preference */}
              <div>
                <span className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Accommodation estimate (1st-year total)
                </span>
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/80"
                  role="group"
                  aria-label="Accommodation cost preference"
                >
                  <button
                    type="button"
                    onClick={() => onChange({ ...profile, preferHostel: true })}
                    className={`rounded-md py-2 px-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] ${
                      profile.preferHostel
                        ? 'bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100 shadow-xs'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    Campus hostel
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ ...profile, preferHostel: false })}
                    className={`rounded-md py-2 px-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] ${
                      !profile.preferHostel
                        ? 'bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100 shadow-xs'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    Off-campus rent
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                  True first-year totals add acceptance fee plus 9 months of estimated student living costs.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Step Navigation Footer */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-white/70 dark:bg-[#0B0D0F]/50 space-y-2">
          {lockReason && (
            <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
              <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{lockReason}</span>
            </p>
          )}
          <div className="flex items-center justify-between gap-2.5">
            {step > 1 && !(skipJamb && step === 3) ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back
              </button>
            ) : (
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate tabular-nums">
                {summaryText}
              </span>
            )}

            <button
              type="button"
              onClick={handleNext}
              disabled={!canAdvance}
              aria-disabled={!canAdvance}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#046A38] dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 min-h-[42px] tabular-nums"
            >
              {nextStepLabel}
              {canAdvance ? (
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
