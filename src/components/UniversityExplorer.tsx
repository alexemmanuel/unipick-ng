import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Database,
  Plus,
  Search,
} from 'lucide-react';
import { GEOPOLITICAL_ZONES } from '../data/subjects';
import {
  CalendarStability,
  GeopoliticalZone,
  InstitutionType,
  University,
  UniversityDatasetMeta,
} from '../types/university';
import { formatDateShort, formatNgnCompact } from '../utils/format';

const OWNERSHIP_ORDER: InstitutionType[] = ['Federal', 'State', 'Private'];

const OWNERSHIP_META: Record<
  InstitutionType,
  { heading: string; subtitle: string; textClass: string }
> = {
  Federal: {
    heading: 'Federal Institutions',
    subtitle: 'Federal-owned · Subsidized tuition',
    textClass: 'text-[#046A38] dark:text-emerald-400',
  },
  State: {
    heading: 'State Institutions',
    subtitle: 'State-owned · Indigene & non-indigene rates',
    textClass: 'text-blue-700 dark:text-blue-400',
  },
  Private: {
    heading: 'Private Institutions',
    subtitle: 'Private-owned · Independent academic calendar',
    textClass: 'text-indigo-700 dark:text-indigo-400',
  },
};

interface UniversityExplorerProps {
  universities: University[];
  bookmarkedIds: string[];
  onToggleBookmark: (universityId: string) => void;
  onSelectUniversity: (university: University) => void;
  onOpenDataModal: () => void;
  onOpenAddModal?: () => void;
  datasetMeta: UniversityDatasetMeta;
}

export const UniversityExplorer: React.FC<UniversityExplorerProps> = ({
  universities,
  bookmarkedIds,
  onToggleBookmark,
  onSelectUniversity,
  onOpenDataModal,
  onOpenAddModal,
  datasetMeta,
}) => {
  const [query, setQuery] = useState('');
  const [ownership, setOwnership] = useState<InstitutionType | 'All'>('All');
  const [zone, setZone] = useState<GeopoliticalZone | 'All'>('All');
  const [stability, setStability] = useState<CalendarStability | 'All'>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return universities.filter((u) => {
      if (ownership !== 'All' && u.ownership !== ownership) return false;
      if (zone !== 'All' && u.zone !== zone) return false;
      if (stability !== 'All' && u.calendarStability !== stability) return false;
      if (q) {
        const hay = `${u.name} ${u.shortName} ${u.state} ${u.city} ${u.courses
          .map((c) => c.name)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [universities, query, ownership, zone, stability]);

  const groupedByOwnership = useMemo(() => {
    const groups: Record<InstitutionType, University[]> = {
      Federal: [],
      State: [],
      Private: [],
    };
    for (const uni of filtered) {
      groups[uni.ownership].push(uni);
    }
    return OWNERSHIP_ORDER.map((type) => ({
      type,
      items: groups[type],
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  return (
    <section className="space-y-6" aria-label="University brochure explorer">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
            University Explorer
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {universities.length} accredited institutions (universities, polytechnics &amp; COEs) · {datasetMeta.verifiedCycle} ·{' '}
            {datasetMeta.source === 'remote_sync'
              ? 'Synced JSON feed'
              : datasetMeta.source === 'custom_import'
              ? 'Custom JSON dataset'
              : 'Verified seed data'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          {onOpenAddModal && (
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] dark:bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add school
            </button>
          )}
          <button
            type="button"
            onClick={onOpenDataModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            Data &amp; Sync
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Search universities or courses"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search school, state, or course"
            className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#14171A] pl-9 pr-3 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 min-h-[44px]"
          />
        </div>

        <select
          aria-label="Filter by ownership"
          value={ownership}
          onChange={(e) => setOwnership(e.target.value as InstitutionType | 'All')}
          className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#14171A] px-3 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 min-h-[44px]"
        >
          <option value="All">All ownership types</option>
          <option value="Federal">Federal</option>
          <option value="State">State</option>
          <option value="Private">Private</option>
        </select>

        <select
          aria-label="Filter by geopolitical zone"
          value={zone}
          onChange={(e) => setZone(e.target.value as GeopoliticalZone | 'All')}
          className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#14171A] px-3 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 min-h-[44px]"
        >
          <option value="All">All geopolitical zones</option>
          {GEOPOLITICAL_ZONES.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by calendar stability"
          value={stability}
          onChange={(e) => setStability(e.target.value as CalendarStability | 'All')}
          className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#14171A] px-3 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 min-h-[44px]"
        >
          <option value="All">Any calendar stability</option>
          <option value="Fast">Fast calendar</option>
          <option value="Moderate">Moderate calendar</option>
          <option value="Prone to delays">Prone to delays</option>
        </select>
      </div>

      {/* Quick ownership breakdown */}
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
                  const el = document.getElementById(`explorer-group-${type.toLowerCase()}`);
                  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap ${
                  count > 0 ? 'hover:underline cursor-pointer' : 'opacity-40 cursor-default'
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

      {/* Cards grouped by Federal / State / Private */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#14171A] p-10 text-center">
          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            No institutions match these filters
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setOwnership('All');
                setZone('All');
                setStability('All');
              }}
              className="rounded-lg bg-neutral-900 dark:bg-neutral-100 px-4 py-2 text-xs font-medium text-white dark:text-neutral-900"
            >
              Clear filters
            </button>
            {onOpenAddModal && (
              <button
                type="button"
                onClick={onOpenAddModal}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                Add your choice school
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedByOwnership.map(({ type, items }) => {
            const meta = OWNERSHIP_META[type];
            return (
              <div
                key={type}
                id={`explorer-group-${type.toLowerCase()}`}
                className="space-y-3 scroll-mt-24"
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

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((uni) => {
            const isBookmarked = bookmarkedIds.includes(uni.id);
            const highestCutoff = Math.max(...uni.courses.map((c) => c.jambCutoff));
            return (
              <article
                key={uni.id}
                className="flex flex-col rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171A] p-5 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className={`font-semibold ${OWNERSHIP_META[uni.ownership].textClass}`}>
                        {uni.ownership}
                      </span>
                      {uni.category && uni.category !== 'University' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-neutral-800 dark:text-neutral-200">
                            {uni.category}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{uni.state}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#046A38] dark:text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        {uni.id.startsWith('custom-')
                          ? 'Custom'
                          : uni.category === 'University' || !uni.category
                          ? 'NUC Full'
                          : 'NBTE/NCCE Full'}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-base font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                      <button
                        type="button"
                        onClick={() => onSelectUniversity(uni)}
                        className="text-left hover:text-[#046A38] dark:hover:text-emerald-400 transition-colors"
                      >
                        {uni.name}
                      </button>
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(uni.id)}
                    aria-label={isBookmarked ? `Remove ${uni.shortName} bookmark` : `Bookmark ${uni.shortName}`}
                    className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
                  >
                    <Bookmark
                      className={`w-4 h-4 ${isBookmarked ? 'fill-current text-neutral-900 dark:text-neutral-100' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {/* Key Metrics Grid */}
                <dl className="mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-800 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div>
                    <dt className="text-neutral-500 dark:text-neutral-400">Annual tuition</dt>
                    <dd className="mt-0.5 font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                      {formatNgnCompact(uni.costs.annualTuitionMinNgn)}–
                      {formatNgnCompact(uni.costs.annualTuitionMaxNgn)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500 dark:text-neutral-400">Calendar</dt>
                    <dd
                      className={`mt-0.5 font-semibold ${
                        uni.calendarStability === 'Fast'
                          ? 'text-[#046A38] dark:text-emerald-400'
                          : uni.calendarStability === 'Moderate'
                          ? 'text-neutral-800 dark:text-neutral-200'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {uni.calendarStability}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500 dark:text-neutral-400">UTME cut-off</dt>
                    <dd className="mt-0.5 font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                      {uni.generalJambMinimum}–{highestCutoff}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500 dark:text-neutral-400">Post-UTME</dt>
                    <dd
                      className={`mt-0.5 font-semibold ${
                        uni.postUtme.status === 'Open'
                          ? 'text-[#046A38] dark:text-emerald-400'
                          : uni.postUtme.status === 'Closing Soon'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-neutral-600 dark:text-neutral-400'
                      }`}
                    >
                      {uni.postUtme.status}
                      {uni.postUtme.deadlineDate ? ` (${formatDateShort(uni.postUtme.deadlineDate).replace(/ \d{4}$/, '')})` : ''}
                    </dd>
                  </div>
                </dl>

                <div className="mt-auto pt-4 flex items-center justify-between gap-2 text-xs">
                  <span className="text-neutral-500 dark:text-neutral-400">
                    {uni.courses.length} programs · {uni.last_verified_cycle}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectUniversity(uni)}
                    className="inline-flex items-center gap-1 font-semibold text-[#046A38] dark:text-emerald-400 hover:underline whitespace-nowrap"
                  >
                    View brochure
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
