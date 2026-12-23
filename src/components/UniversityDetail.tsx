import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BellPlus,
  Bookmark,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flag,
  Info,
  MessageCircle,
  Pin,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  DeadlineReminder,
  EligibilityResult,
  OutdatedReportPayload,
  StudentProfile,
  University,
} from '../types/university';
import { formatDateShort, formatNgn } from '../utils/format';
import {
  evaluateEligibility,
  getEstimatedMonthlyLivingNgn,
} from '../utils/matcher';
import { buildParentBriefText, buildWhatsAppUrl } from '../utils/share';
import { ReportModal } from './ReportModal';

interface UniversityDetailProps {
  university: University;
  focusCourseId?: string;
  profile: StudentProfile;
  pinnedKeys: string[];
  isBookmarked: boolean;
  reportWebhookUrl?: string;
  onBack: () => void;
  onToggleBookmark: (universityId: string) => void;
  onTogglePin: (result: EligibilityResult) => void;
  onAddReminder: (reminder: DeadlineReminder) => void;
  onSubmitReport: (payload: OutdatedReportPayload) => void;
  onDeleteCustomUniversity?: (universityId: string) => void;
}

export const UniversityDetail: React.FC<UniversityDetailProps> = ({
  university,
  focusCourseId,
  profile,
  pinnedKeys,
  isBookmarked,
  reportWebhookUrl,
  onBack,
  onToggleBookmark,
  onTogglePin,
  onAddReminder,
  onSubmitReport,
  onDeleteCustomUniversity,
}) => {
  const [courseSearch, setCourseSearch] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportCourseName, setReportCourseName] = useState<string | undefined>(undefined);
  const [reminderSaved, setReminderSaved] = useState(false);
  const [simulatedPutmePct, setSimulatedPutmePct] = useState(65);
  const [copiedCourseKey, setCopiedCourseKey] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const isCustomUniversity = university.id.startsWith('custom-');

  const evaluatedCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return university.courses
      .filter((c) => {
        if (!q) return true;
        return `${c.name} ${c.faculty} ${c.degree}`.toLowerCase().includes(q);
      })
      .map((course) => evaluateEligibility(university, course, profile));
  }, [university, profile, courseSearch]);

  const sampleAggregate = useMemo(() => {
    return evaluatedCourses.find((c) => c.aggregate !== null)?.aggregate ?? null;
  }, [evaluatedCourses]);

  const monthlyLiving = getEstimatedMonthlyLivingNgn(university);
  const sessionLiving = monthlyLiving * 9;
  const accommodationCost =
    profile.preferHostel &&
    university.hostelAvailability !== 'Off-Campus Only' &&
    university.costs.hostelFeeNgn > 0
      ? university.costs.hostelFeeNgn
      : university.costs.avgOffCampusLivingNgn || university.costs.hostelFeeNgn;

  const firstYearMin =
    university.costs.annualTuitionMinNgn +
    university.costs.acceptanceFeeNgn +
    accommodationCost +
    sessionLiving;

  const firstYearMax =
    university.costs.annualTuitionMaxNgn +
    university.costs.acceptanceFeeNgn +
    accommodationCost +
    sessionLiving;

  const categoryLabel =
    university.category === 'Polytechnic'
      ? 'Polytechnic'
      : university.category === 'COE'
      ? 'College of Education'
      : 'University';

  const nationalFloor = university.jambNationalFloor ?? 150;

  const handleQuickReminder = () => {
    onAddReminder({
      id: `rem_${university.id}_${Date.now()}`,
      universityId: university.id,
      universityShortName: university.shortName,
      title: `${university.shortName} Post-UTME Screening`,
      dueDate: university.postUtme.deadlineDate ?? '2026-09-30',
      note: `${university.postUtme.screeningFormat} · Form fee: ${formatNgn(
        university.postUtme.formFeeNgn
      )}`,
      completed: false,
      createdAt: new Date().toISOString(),
    });
    setReminderSaved(true);
    setTimeout(() => setReminderSaved(false), 3000);
  };

  const handleCopyCourse = async (res: EligibilityResult) => {
    try {
      await navigator.clipboard.writeText(buildParentBriefText(res, profile));
      setCopiedCourseKey(res.key);
      setTimeout(() => setCopiedCourseKey((prev) => (prev === res.key ? null : prev)), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-8">
      {/* Back navigation + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to results
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleBookmark(university.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors min-h-[40px] ${
              isBookmarked
                ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
                : 'border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
            {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>

          <button
            type="button"
            onClick={() => {
              setReportCourseName(undefined);
              setShowReportModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors min-h-[40px]"
          >
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
            Report outdated data
          </button>

          {isCustomUniversity && onDeleteCustomUniversity && (
            confirmingDelete ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onDeleteCustomUniversity(university.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 transition-colors min-h-[40px]"
                >
                  Confirm remove
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors min-h-[40px]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors min-h-[40px]"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Remove school
              </button>
            )
          )}
        </div>
      </div>

      {/* University Header */}
      <header className="pb-6 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="font-semibold text-neutral-800 dark:text-neutral-200">
            {university.ownership} {categoryLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {university.city}, {university.state} ({university.zone})
          </span>
          <span aria-hidden="true">·</span>
          <span>{university.foundedYear > 1900 ? `Est. ${university.foundedYear}` : 'Est. year unverified'}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-[#046A38] dark:text-emerald-400 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            {isCustomUniversity
              ? university.groundedSources && university.groundedSources.length > 0
                ? 'Live web lookup'
                : 'Added by you'
              : `${university.category === 'University' || !university.category ? 'NUC' : 'NBTE/NCCE'} ${university.nucStatus}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>Last verified: {university.last_verified_cycle}</span>
        </div>

        <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          {university.name}
        </h1>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-neutral-100 dark:border-neutral-800/80 text-sm">
          <div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Calendar stability
            </div>
            <div
              className={`mt-1 font-semibold ${
                university.calendarStability === 'Fast'
                  ? 'text-[#046A38] dark:text-emerald-400'
                  : university.calendarStability === 'Moderate'
                  ? 'text-neutral-900 dark:text-neutral-100'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {university.calendarStability}
            </div>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {university.calendarNote}
            </p>
          </div>

          <div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Hostel availability
            </div>
            <div className="mt-1 font-semibold text-neutral-900 dark:text-neutral-100">
              {university.hostelAvailability}
            </div>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {university.hostelNote}
            </p>
          </div>

          <div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              Two-tier UTME cut-off &amp; catchment
            </div>
            <div className="mt-1 font-mono text-xs sm:text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
              National floor {nationalFloor} · Internal min {university.generalJambMinimum}
            </div>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {university.catchmentStates && university.catchmentStates.length > 0
                ? `Catchment: ${university.catchmentStates.join(', ')}`
                : 'Open nationwide merit admission'}
            </p>
          </div>
        </div>
      </header>

      {/* Interactive Aggregate Score Calculator */}
      {university.aggregateFormula && profile.admissionMode === 'UTME' && sampleAggregate && (
        <section
          aria-label="Aggregate score calculator"
          className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171A] p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#046A38] dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                Aggregate Score Calculator
              </h2>
            </div>
            <span className="text-xs font-mono text-neutral-600 dark:text-neutral-400">
              {university.aggregateFormula.label}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0B0D0F] p-3">
                <div className="text-neutral-500 dark:text-neutral-400">Your UTME pts</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                  {sampleAggregate.utmePoints} / {sampleAggregate.utmeMax}
                </div>
                <div className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                  Score {profile.jambScore} ÷ {university.aggregateFormula.utmeDivisor}
                </div>
              </div>

              {sampleAggregate.oLevelMax > 0 ? (
                <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0B0D0F] p-3">
                  <div className="text-neutral-500 dark:text-neutral-400">O-Level pts</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {sampleAggregate.oLevelPoints} / {sampleAggregate.oLevelMax}
                  </div>
                  <div className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    Top 5 subjects
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0B0D0F] p-3">
                  <div className="text-neutral-500 dark:text-neutral-400">Post-UTME weight</div>
                  <div className="mt-1 font-mono text-base font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {sampleAggregate.putmeMax} pts
                  </div>
                  <div className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    {university.aggregateFormula.putmeWeightPct}% exam share
                  </div>
                </div>
              )}
            </div>

            <div className="md:col-span-7 space-y-2">
              {sampleAggregate.putmeMax > 0 ? (
                <>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label
                      htmlFor="putme-sim-slider"
                      className="font-medium text-neutral-800 dark:text-neutral-200"
                    >
                      Simulate Post-UTME exam score
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-[#046A38] dark:text-emerald-400">
                      {simulatedPutmePct}% → {sampleAggregate.projectedAtPct(simulatedPutmePct)} / 100 aggregate
                    </span>
                  </div>
                  <input
                    id="putme-sim-slider"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={simulatedPutmePct}
                    onChange={(e) => setSimulatedPutmePct(Number(e.target.value))}
                    className="w-full accent-[#046A38] dark:accent-emerald-500"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-neutral-400">
                    <span>0%</span>
                    <span>50%</span>
                    <span>100%</span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {university.shortName} ranks candidates strictly using UTME + O-Level points with no written Post-UTME test. Your projected screening aggregate is{' '}
                  <strong className="font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                    {sampleAggregate.projectedAtPct(0)} / 100
                  </strong>
                  .
                </p>
              )}

              {university.aggregateFormula.oLevelScaleNote && (
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {university.aggregateFormula.oLevelScaleNote}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Two-Column Cost Breakdown & Post-UTME */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* True Cost Breakdown Table */}
        <section className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#14171A] p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-800">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              True Cost Breakdown (NGN)
            </h2>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {university.last_verified_cycle}
            </span>
          </div>

          <dl className="divide-y divide-neutral-200 dark:divide-neutral-800 text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-neutral-600 dark:text-neutral-400">Annual tuition / charges</dt>
              <dd className="font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
                {formatNgn(university.costs.annualTuitionMinNgn)} –{' '}
                {formatNgn(university.costs.annualTuitionMaxNgn)}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-neutral-600 dark:text-neutral-400">
                Acceptance fee (one-time)
              </dt>
              <dd className="font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
                {formatNgn(university.costs.acceptanceFeeNgn)}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-neutral-600 dark:text-neutral-400">
                Accommodation ({profile.preferHostel && university.costs.hostelFeeNgn > 0 ? 'campus hostel' : 'off-campus rent'})
              </dt>
              <dd className="font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
                {formatNgn(accommodationCost)}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-neutral-600 dark:text-neutral-400">
                Est. living expenses (9 mos × {formatNgn(monthlyLiving)})
              </dt>
              <dd className="font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
                {formatNgn(sessionLiving)}
              </dd>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-4 font-semibold">
              <dt className="text-neutral-900 dark:text-neutral-100">
                True 1st-year total (2 semesters)
              </dt>
              <dd className="font-mono tabular-nums text-[#046A38] dark:text-emerald-400">
                {formatNgn(firstYearMin)} – {formatNgn(firstYearMax)}
              </dd>
            </div>
          </dl>

          {university.costs.notes && (
            <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {university.costs.notes}
            </p>
          )}
        </section>

        {/* Post-UTME Status & Reminder */}
        <section className="lg:col-span-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171A] p-5 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-800">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                Post-UTME Screening
              </h2>
              <span
                className={`text-xs font-semibold ${
                  university.postUtme.status === 'Open'
                    ? 'text-[#046A38] dark:text-emerald-400'
                    : university.postUtme.status === 'Closing Soon'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {university.postUtme.status}
              </span>
            </div>

            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500 dark:text-neutral-400">Window</dt>
                <dd className="font-medium text-neutral-900 dark:text-neutral-100 text-right">
                  {university.postUtme.openingWindow}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500 dark:text-neutral-400">Deadline</dt>
                <dd className="font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                  {formatDateShort(university.postUtme.deadlineDate)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-neutral-500 dark:text-neutral-400">Form fee</dt>
                <dd className="font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
                  {formatNgn(university.postUtme.formFeeNgn)}
                </dd>
              </div>
              <div className="pt-1">
                <dt className="text-neutral-500 dark:text-neutral-400">Format</dt>
                <dd className="mt-0.5 font-medium text-neutral-800 dark:text-neutral-200 leading-relaxed">
                  {university.postUtme.screeningFormat}
                </dd>
              </div>
            </dl>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={handleQuickReminder}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#046A38] dark:bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 transition-colors min-h-[44px]"
            >
              <BellPlus className="w-4 h-4" aria-hidden="true" />
              {reminderSaved ? 'Reminder saved offline' : 'Save deadline reminder'}
            </button>
            {university.postUtme.portalUrl && (
              <a
                href={university.postUtme.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors min-h-[44px]"
              >
                Official admission portal
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
            {university.groundedSources && university.groundedSources.length > 0 && (
              <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-1">
                <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Lookup sources
                </p>
                <div className="flex flex-col gap-1">
                  {university.groundedSources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#046A38] dark:text-emerald-400 hover:underline truncate"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{src.title}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Courses & Requirements Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Courses, Cut-Off History &amp; Subject Requirements
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {profile.admissionMode === 'UTME'
                ? `Matched live against your JAMB score (${profile.jambScore}) and saved O-level subjects.`
                : `Evaluated in Direct Entry mode (${profile.deQualification}) against saved O-level credits.`}
            </p>
          </div>
          <div className="relative sm:w-64">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Filter courses at this institution"
              value={courseSearch}
              onChange={(e) => setCourseSearch(e.target.value)}
              placeholder="Filter courses..."
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#14171A] pl-9 pr-3 py-2 text-xs text-neutral-900 dark:text-neutral-100 min-h-[40px]"
            />
          </div>
        </div>

        <div className="space-y-4">
          {evaluatedCourses.map((res) => {
            const isPinned = pinnedKeys.includes(res.key);
            const isFocused = focusCourseId === res.course.id;
            const isCopied = copiedCourseKey === res.key;
            const shareText = buildParentBriefText(res, profile);
            const projectedAgg = res.aggregate
              ? res.aggregate.projectedAtPct(simulatedPutmePct)
              : null;

            return (
              <article
                key={res.key}
                className={`rounded-xl border p-5 space-y-4 ${
                  isFocused
                    ? 'border-[#046A38] dark:border-emerald-500 bg-neutral-50/70 dark:bg-[#14171A]'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0B0D0F]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          res.status === 'Eligible'
                            ? 'text-[#046A38] dark:text-emerald-400'
                            : res.status === 'Borderline'
                            ? 'text-amber-700 dark:text-amber-400'
                            : res.status === 'Subject Trap'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-neutral-600 dark:text-neutral-400'
                        }`}
                      >
                        {res.status === 'Eligible' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {res.status === 'Borderline' && <AlertTriangle className="w-3.5 h-3.5" />}
                        {res.status === 'Subject Trap' && <ShieldAlert className="w-3.5 h-3.5" />}
                        {res.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{res.course.faculty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{res.course.competitiveness} demand</span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-neutral-900 dark:text-neutral-100">
                      {res.course.name} ({res.course.degree})
                    </h3>
                    {res.aggregate && projectedAgg !== null && (
                      <p className="mt-1 text-xs font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                        {res.aggregate.requiredPostUtmePct !== null ? (
                          <>
                            Target aggregate{' '}
                            <strong className="text-neutral-900 dark:text-neutral-100">
                              {res.aggregate.targetAggregate}
                            </strong>{' '}
                            · Need ≥{' '}
                            <strong className="text-neutral-900 dark:text-neutral-100">
                              {Math.max(0, res.aggregate.requiredPostUtmePct)}%
                            </strong>{' '}
                            Post-UTME · At {simulatedPutmePct}%:{' '}
                            <span
                              className={
                                projectedAgg >= res.aggregate.targetAggregate
                                  ? 'font-semibold text-[#046A38] dark:text-emerald-400'
                                  : 'font-semibold text-amber-700 dark:text-amber-400'
                              }
                            >
                              {projectedAgg}
                            </span>
                          </>
                        ) : (
                          <>
                            Screening aggregate:{' '}
                            <strong className="text-neutral-900 dark:text-neutral-100">
                              {projectedAgg}
                            </strong>{' '}
                            vs {res.aggregate.targetAggregate} last cycle
                          </>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleCopyCourse(res)}
                      aria-label={`Generate WhatsApp-ready parent summary for ${res.course.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[38px]"
                      title="Generate Parent Summary"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-[#046A38] dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {isCopied ? 'Copied Brief' : 'Parent Brief'}
                    </button>
                    <a
                      href={buildWhatsAppUrl(shareText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Share ${res.course.name} on WhatsApp`}
                      className="inline-flex items-center justify-center rounded-lg border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-[#046A38] dark:text-emerald-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[38px]"
                      title="Share on WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onTogglePin(res)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium min-h-[38px] ${
                        isPinned
                          ? 'border-[#046A38] dark:border-emerald-500 bg-[#046A38] dark:bg-emerald-600 text-white'
                          : 'border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                      {isPinned ? 'Pinned' : 'Compare'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReportCourseName(res.course.name);
                        setShowReportModal(true);
                      }}
                      className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 min-h-[38px]"
                      title="Report correction for this course"
                    >
                      Flag
                    </button>
                  </div>
                </div>

                {/* Structured trap & warning flags */}
                {(() => {
                  const disqualifying = res.traps.filter(
                    (t) =>
                      t.severity === 'DISQUALIFYING' &&
                      t.code !== 'SCORE_BELOW_CUTOFF'
                  );
                  const warnings = res.traps.filter((t) => t.severity === 'WARNING');
                  return (
                    <>
                      {disqualifying.length > 0 && (
                        <div className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/30 p-3 text-xs text-red-900 dark:text-red-200 space-y-1">
                          {disqualifying.map((t, i) => (
                            <p key={`${t.code}-${i}`}>{t.message}</p>
                          ))}
                        </div>
                      )}
                      {warnings.length > 0 && (
                        <div className="rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                          {warnings.map((w, i) => (
                            <p key={`${w.code}-${i}`} className="flex items-start gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{w.message}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Official IBASS Special Considerations / Waivers */}
                {res.course.specialWaivers && res.course.specialWaivers.length > 0 && (
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#14171A] p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      <Info className="w-3.5 h-3.5 text-[#046A38] dark:text-emerald-400 shrink-0" aria-hidden="true" />
                      <span>Special Considerations / Waivers (IBASS)</span>
                    </div>
                    <ul className="space-y-1 text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed list-disc pl-5">
                      {res.course.specialWaivers.map((waiver, idx) => (
                        <li key={idx}>{waiver}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Details Grid: Cut-off History | UTME & O-Level | Direct Entry */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 text-xs">
                  <div>
                    <div className="font-semibold text-neutral-800 dark:text-neutral-200 mb-2">
                      3-Year Cut-Off History
                    </div>
                    <div className="space-y-1.5">
                      {res.course.cutoffHistory.map((h) => (
                        <div key={h.cycle} className="flex items-center gap-2">
                          <span className="w-20 font-mono text-neutral-500 dark:text-neutral-400 tabular-nums shrink-0">
                            {h.cycle}
                          </span>
                          <div className="flex-1 h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-neutral-900 dark:bg-emerald-500"
                              style={{ width: `${Math.min(100, (h.score / 400) * 100)}%` }}
                            />
                          </div>
                          <span className="w-8 text-right font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                            {h.score}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5">
                      UTME &amp; O-Level Requirements
                    </div>
                    <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      <strong className="text-neutral-800 dark:text-neutral-200">UTME:</strong>{' '}
                      {res.course.utmeSubjects.join(', ')}
                    </p>
                    <p className="mt-1 text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      <strong className="text-neutral-800 dark:text-neutral-200">
                        O-Level (max {res.course.oLevel.maxSittings}{' '}
                        {res.course.oLevel.maxSittings === 1 ? 'sitting' : 'sittings'}):
                      </strong>{' '}
                      {res.course.oLevel.mandatory.join(', ')}
                      {res.course.oLevel.electiveGroups.length > 0
                        ? ` + ${res.course.oLevel.electiveGroups.map((g) => g.label).join('; ')}`
                        : ''}
                    </p>
                  </div>

                  <div>
                    <div className="font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5">
                      Direct Entry Pathway
                    </div>
                    {res.course.deRequirements ? (
                      <div className="space-y-1 text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        <p>
                          <strong className="text-neutral-800 dark:text-neutral-200">Accepted:</strong>{' '}
                          {res.course.deRequirements.acceptedPathways.join(', ')}
                        </p>
                        <p>{res.course.deRequirements.minStanding}</p>
                        {res.course.deRequirements.bridgeNote && (
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                            {res.course.deRequirements.bridgeNote}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        {res.course.directEntry}
                      </p>
                    )}
                    <p className="mt-1.5 font-mono font-medium tabular-nums text-neutral-800 dark:text-neutral-200">
                      Est. annual tuition: {formatNgn(res.annualTuitionNgn)}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {showReportModal && (
        <ReportModal
          university={university}
          initialCourseName={reportCourseName}
          webhookUrl={reportWebhookUrl}
          onClose={() => setShowReportModal(false)}
          onSubmitReport={onSubmitReport}
        />
      )}
    </div>
  );
};
