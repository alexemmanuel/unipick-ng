import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdmissionMode,
  EligibilityResult,
  StudentProfile,
  University,
} from '../types/university';
import { formatDateShort, formatNgn } from '../utils/format';
import {
  buildComparisonParentBrief,
  buildComparisonShareText,
  buildWhatsAppUrl,
} from '../utils/share';

interface CompareDrawerProps {
  pinnedResults: EligibilityResult[];
  admissionMode?: AdmissionMode;
  profile?: StudentProfile;
  onRemovePin: (key: string) => void;
  onClearAll: () => void;
  onSelectUniversity: (university: University, courseId?: string) => void;
  asModal?: boolean;
  onClose?: () => void;
  onBrowseMatcher?: () => void;
}

export const CompareDrawer: React.FC<CompareDrawerProps> = ({
  pinnedResults,
  admissionMode = 'UTME',
  profile,
  onRemovePin,
  onClearAll,
  onSelectUniversity,
  asModal = false,
  onClose,
  onBrowseMatcher,
}) => {
  const [copied, setCopied] = useState(false);

  const lowestCost =
    pinnedResults.length > 0
      ? Math.min(...pinnedResults.map((r) => r.estimatedFirstYearCostNgn))
      : 0;
  const bestMargin =
    pinnedResults.length > 0
      ? Math.max(...pinnedResults.map((r) => r.scoreMargin))
      : 0;

  const shareText =
    pinnedResults.length > 0
      ? profile
        ? buildComparisonParentBrief(pinnedResults, profile)
        : buildComparisonShareText(pinnedResults, admissionMode)
      : '';

  const handleCopyComparison = async () => {
    if (!shareText) return;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const content = (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            Side-by-Side Comparison
          </h1>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {pinnedResults.length} of 3 slots pinned · Compare true first-year cost, aggregate targets, and calendar stability.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {pinnedResults.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleCopyComparison}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[38px]"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#046A38] dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {copied ? 'Parent summary copied' : 'Generate Parent Summary'}
              </button>
              <a
                href={buildWhatsAppUrl(shareText)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-medium text-[#046A38] dark:text-emerald-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[38px]"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[38px]"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear all
              </button>
            </>
          )}
          {asModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison drawer"
              className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[38px] min-w-[38px] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {pinnedResults.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#14171A] p-10 text-center">
          <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            No courses pinned yet
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
            Click &ldquo;Compare&rdquo; on up to 3 university-course cards in the Matcher or brochure to analyze them side by side.
          </p>
          {onBrowseMatcher && (
            <button
              type="button"
              onClick={onBrowseMatcher}
              className="mt-4 rounded-lg bg-[#046A38] dark:bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:opacity-90 min-h-[40px]"
            >
              Open Eligibility Matcher
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0B0D0F]">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#14171A]">
                <th className="w-44 p-4 font-semibold text-neutral-600 dark:text-neutral-400 align-top">
                  Metric
                </th>
                {pinnedResults.map((r) => (
                  <th
                    key={r.key}
                    className="p-4 align-top border-l border-neutral-200 dark:border-neutral-800"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                          {r.university.shortName} · {r.university.ownership}
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectUniversity(r.university, r.course.id)}
                          className="mt-0.5 text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:text-[#046A38] dark:hover:text-emerald-400 inline-flex items-center gap-1"
                        >
                          {r.course.name}
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemovePin(r.key)}
                        aria-label={`Remove ${r.university.shortName} ${r.course.name}`}
                        className="p-1 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              <tr>
                <td className="p-4 font-medium text-neutral-600 dark:text-neutral-400">
                  Eligibility Status
                </td>
                {pinnedResults.map((r) => (
                  <td
                    key={r.key}
                    className="p-4 border-l border-neutral-200 dark:border-neutral-800 align-top"
                  >
                    <div
                      className={`inline-flex items-center gap-1.5 font-semibold ${
                        r.status === 'Eligible'
                          ? 'text-[#046A38] dark:text-emerald-400'
                          : r.status === 'Borderline'
                          ? 'text-amber-700 dark:text-amber-400'
                          : r.status === 'Subject Trap'
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {r.status === 'Eligible' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {r.status === 'Borderline' && <AlertTriangle className="w-3.5 h-3.5" />}
                      {r.status === 'Subject Trap' && <ShieldAlert className="w-3.5 h-3.5" />}
                      {r.status}
                    </div>
                    <p className="mt-1 text-neutral-500 dark:text-neutral-400">
                      {r.summaryReason}
                    </p>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-medium text-neutral-600 dark:text-neutral-400">
                  {admissionMode === 'UTME' ? 'Post-UTME Target' : 'Direct Entry Standing'}
                </td>
                {pinnedResults.map((r) => (
                  <td
                    key={r.key}
                    className="p-4 border-l border-neutral-200 dark:border-neutral-800 align-top"
                  >
                    {admissionMode === 'UTME' ? (
                      r.aggregate ? (
                        r.aggregate.requiredPostUtmePct !== null ? (
                          <div>
                            <div className="font-mono text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                              {r.aggregate.requiredPostUtmePct <= 0
                                ? 'Clears on UTME'
                                : `Need ≥ ${r.aggregate.requiredPostUtmePct}%`}
                            </div>
                            <div className="mt-0.5 text-neutral-500 dark:text-neutral-400 font-mono tabular-nums text-[11px]">
                              Target agg: {r.aggregate.targetAggregate}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className="font-mono text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                              {r.aggregate.projectedAtPct(0)} / 100
                            </div>
                            <div className="mt-0.5 text-neutral-500 dark:text-neutral-400 font-mono tabular-nums text-[11px]">
                              No Post-UTME · Target {r.aggregate.targetAggregate}
                            </div>
                          </div>
                        )
                      ) : (
                        <span className="text-neutral-500 dark:text-neutral-400">
                          School screening
                        </span>
                      )
                    ) : (
                      <div className="text-neutral-700 dark:text-neutral-300 leading-relaxed">
                        {r.course.deRequirements?.minStanding ?? r.course.directEntry}
                      </div>
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-medium text-neutral-600 dark:text-neutral-400">
                  True First-Year Cost
                  <div className="mt-0.5 font-normal text-[11px] text-neutral-400">
                    Incl. 9-mo living
                  </div>
                </td>
                {pinnedResults.map((r) => (
                  <td
                    key={r.key}
                    className="p-4 border-l border-neutral-200 dark:border-neutral-800 align-top"
                  >
                    <div
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        r.estimatedFirstYearCostNgn === lowestCost && pinnedResults.length > 1
                          ? 'text-[#046A38] dark:text-emerald-400'
                          : 'text-neutral-900 dark:text-neutral-100'
                      }`}
                    >
                      {formatNgn(r.estimatedFirstYearCostNgn)}
                    </div>
                    <div className="mt-0.5 text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                      Tuition: {formatNgn(r.annualTuitionNgn)}
                    </div>
                    <div className="mt-0.5 text-neutral-400 font-mono tabular-nums text-[11px]">
                      Living: {formatNgn(r.estimatedLivingMonthlyNgn)}/mo
                    </div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-medium text-neutral-600 dark:text-neutral-400">
                  Cut-Off Margin
                </td>
                {pinnedResults.map((r) => (
                  <td
                    key={r.key}
                    className="p-4 border-l border-neutral-200 dark:border-neutral-800 align-top"
                  >
                    <div
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        r.scoreMargin === bestMargin && pinnedResults.length > 1 && r.scoreMargin >= 0
                          ? 'text-[#046A38] dark:text-emerald-400'
                          : r.scoreMargin >= 0
                          ? 'text-neutral-900 dark:text-neutral-100'
                          : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {r.scoreMargin >= 0 ? `+${r.scoreMargin}` : r.scoreMargin} marks
                    </div>
                    <div className="mt-0.5 text-neutral-500 dark:text-neutral-400 font-mono tabular-nums text-[11px]">
                      Floor {r.university.jambNationalFloor ?? 150} · School {r.university.generalJambMinimum} · Dept {r.course.jambCutoff}
                    </div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-medium text-neutral-600 dark:text-neutral-400">
                  Calendar Stability
                </td>
                {pinnedResults.map((r) => (
                  <td
                    key={r.key}
                    className="p-4 border-l border-neutral-200 dark:border-neutral-800 align-top"
                  >
                    <div
                      className={`font-semibold ${
                        r.university.calendarStability === 'Fast'
                          ? 'text-[#046A38] dark:text-emerald-400'
                          : r.university.calendarStability === 'Moderate'
                          ? 'text-neutral-900 dark:text-neutral-100'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {r.university.calendarStability}
                    </div>
                    <div className="mt-0.5 text-neutral-500 dark:text-neutral-400">
                      {r.course.durationYears} yrs · {r.university.zone}
                    </div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-medium text-neutral-600 dark:text-neutral-400">
                  Hostel Availability
                </td>
                {pinnedResults.map((r) => (
                  <td
                    key={r.key}
                    className="p-4 border-l border-neutral-200 dark:border-neutral-800 align-top"
                  >
                    <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {r.university.hostelAvailability}
                    </div>
                    <div className="mt-0.5 font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                      {r.university.costs.hostelFeeNgn > 0
                        ? `${formatNgn(r.university.costs.hostelFeeNgn)} / yr`
                        : `Off-campus avg ${formatNgn(r.university.costs.avgOffCampusLivingNgn)}`}
                    </div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-medium text-neutral-600 dark:text-neutral-400">
                  Post-UTME Status
                </td>
                {pinnedResults.map((r) => (
                  <td
                    key={r.key}
                    className="p-4 border-l border-neutral-200 dark:border-neutral-800 align-top"
                  >
                    <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {r.university.postUtme.status}
                    </div>
                    <div className="mt-0.5 font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                      {r.university.postUtme.deadlineDate
                        ? `Closes ${formatDateShort(r.university.postUtme.deadlineDate)}`
                        : r.university.postUtme.openingWindow}
                    </div>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 font-medium text-neutral-600 dark:text-neutral-400">
                  UTME Combination
                </td>
                {pinnedResults.map((r) => (
                  <td
                    key={r.key}
                    className="p-4 border-l border-neutral-200 dark:border-neutral-800 align-top text-neutral-700 dark:text-neutral-300"
                  >
                    {r.course.utmeSubjects.join(', ')}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  if (asModal) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Compare pinned courses"
      >
        <div className="w-full max-w-5xl max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-xl bg-white dark:bg-[#0B0D0F] border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6">
          {content}
        </div>
      </div>
    );
  }

  return <section>{content}</section>;
};
