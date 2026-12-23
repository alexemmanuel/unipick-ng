import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  DeadlineReminder,
  InstitutionType,
  PostUtmeStatus,
  University,
} from '../types/university';
import { formatDateShort, formatNgn } from '../utils/format';

const OWNERSHIP_ORDER: InstitutionType[] = ['Federal', 'State', 'Private'];

const OWNERSHIP_TEXT: Record<InstitutionType, string> = {
  Federal: 'text-[#046A38] dark:text-emerald-400',
  State: 'text-blue-700 dark:text-blue-400',
  Private: 'text-indigo-700 dark:text-indigo-400',
};

interface DeadlineTrackerProps {
  universities: University[];
  bookmarkedIds: string[];
  reminders: DeadlineReminder[];
  onToggleBookmark: (universityId: string) => void;
  onAddReminder: (reminder: DeadlineReminder) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onSelectUniversity: (university: University) => void;
}

const STATUS_FILTERS: (PostUtmeStatus | 'All' | 'Saved')[] = [
  'All',
  'Open',
  'Closing Soon',
  'Not Out',
  'Closed',
  'Saved',
];

const STATUS_ORDER: Record<PostUtmeStatus, number> = {
  'Closing Soon': 1,
  Open: 2,
  'Not Out': 3,
  Closed: 4,
};

export const DeadlineTracker: React.FC<DeadlineTrackerProps> = ({
  universities,
  bookmarkedIds,
  reminders,
  onToggleBookmark,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onSelectUniversity,
}) => {
  const [filter, setFilter] = useState<PostUtmeStatus | 'All' | 'Saved'>('All');
  const [selectedUniId, setSelectedUniId] = useState(universities[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('2026-09-15');
  const [note, setNote] = useState('');

  const timeline = useMemo(() => {
    return universities
      .filter((u) => {
        if (filter === 'Saved') return bookmarkedIds.includes(u.id);
        if (filter === 'All') return true;
        return u.postUtme.status === filter;
      })
      .sort((a, b) => {
        const ord =
          (STATUS_ORDER[a.postUtme.status] ?? 9) -
          (STATUS_ORDER[b.postUtme.status] ?? 9);
        if (ord !== 0) return ord;
        return (a.postUtme.deadlineDate ?? '9999').localeCompare(
          b.postUtme.deadlineDate ?? '9999'
        );
      });
  }, [universities, filter, bookmarkedIds]);

  const groupedTimeline = useMemo(() => {
    const groups: Record<InstitutionType, University[]> = {
      Federal: [],
      State: [],
      Private: [],
    };
    for (const uni of timeline) {
      groups[uni.ownership].push(uni);
    }
    return OWNERSHIP_ORDER.map((type) => ({
      type,
      items: groups[type],
    })).filter((g) => g.items.length > 0);
  }, [timeline]);

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const uni = universities.find((u) => u.id === selectedUniId);
    if (!uni || !title.trim()) return;
    onAddReminder({
      id: `rem_${Date.now()}`,
      universityId: uni.id,
      universityShortName: uni.shortName,
      title: title.trim(),
      dueDate,
      note: note.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
    });
    setTitle('');
    setNote('');
  };

  return (
    <section className="space-y-6" aria-label="Deadline and Post-UTME tracker">
      <div className="pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          Deadline &amp; Post-UTME Tracker
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Track screening form windows and save personal reminders offline on this device.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Timeline */}
        <div className="lg:col-span-8 space-y-4">
          <div
            className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#14171A] overflow-x-auto"
            role="tablist"
            aria-label="Filter Post-UTME status"
          >
            {STATUS_FILTERS.map((st) => {
              const active = filter === st;
              return (
                <button
                  key={st}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(st)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors min-h-[36px] ${
                    active
                      ? 'bg-white dark:bg-[#0B0D0F] text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                  }`}
                >
                  {st === 'Saved' ? `Bookmarked (${bookmarkedIds.length})` : st}
                </button>
              );
            })}
          </div>

          {timeline.length === 0 ? (
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#14171A] p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
              No institutions match this status filter.
            </div>
          ) : (
            <div className="space-y-6">
              {groupedTimeline.map(({ type, items }) => (
                <div key={type} className="space-y-2.5">
                  <div className="flex items-baseline gap-2 pb-1.5 border-b border-neutral-200 dark:border-neutral-800">
                    <h2 className={`text-sm font-bold tracking-tight ${OWNERSHIP_TEXT[type]}`}>
                      {type} Institutions
                    </h2>
                    <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
                      ({items.length})
                    </span>
                  </div>
                  <div className="divide-y divide-neutral-200 dark:divide-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0B0D0F] overflow-hidden">
                    {items.map((uni) => {
                      const isSaved = bookmarkedIds.includes(uni.id);
                      return (
                        <div
                          key={uni.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-neutral-50/70 dark:hover:bg-[#14171A]/70 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                              <span
                                className={`font-semibold ${
                                  uni.postUtme.status === 'Open'
                                    ? 'text-[#046A38] dark:text-emerald-400'
                                    : uni.postUtme.status === 'Closing Soon'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : uni.postUtme.status === 'Closed'
                                    ? 'text-red-700 dark:text-red-400'
                                    : 'text-neutral-600 dark:text-neutral-400'
                                }`}
                              >
                                {uni.postUtme.status}
                              </span>
                              <span aria-hidden="true" className="text-neutral-400">
                                ·
                              </span>
                              <span className={`font-semibold ${OWNERSHIP_TEXT[uni.ownership]}`}>
                                {uni.ownership}
                              </span>
                              <span aria-hidden="true" className="text-neutral-400">
                                ·
                              </span>
                              <span className="font-mono tabular-nums text-neutral-600 dark:text-neutral-300">
                                {uni.postUtme.deadlineDate
                                  ? `Closes ${formatDateShort(uni.postUtme.deadlineDate)}`
                                  : uni.postUtme.openingWindow}
                              </span>
                              <span aria-hidden="true" className="text-neutral-400">
                                ·
                              </span>
                              <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                                Form: {formatNgn(uni.postUtme.formFeeNgn)}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectUniversity(uni)}
                              className="mt-1 text-left text-sm font-semibold text-neutral-900 dark:text-neutral-100 hover:text-[#046A38] dark:hover:text-emerald-400 inline-flex items-center gap-1"
                            >
                              {uni.name} ({uni.shortName})
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                            </button>

                            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                              {uni.postUtme.screeningFormat} · {uni.last_verified_cycle}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onToggleBookmark(uni.id)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium min-h-[38px] ${
                                isSaved
                                  ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
                                  : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                              }`}
                            >
                              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                              {isSaved ? 'Saved' : 'Track'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Local Reminders */}
        <aside className="lg:col-span-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#14171A] p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              My Saved Reminders
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              Stored locally in your browser for offline access.
            </p>
          </div>

          <form onSubmit={handleCreateReminder} className="space-y-3">
            <select
              aria-label="Select university for reminder"
              value={selectedUniId}
              onChange={(e) => setSelectedUniId(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100 min-h-[40px]"
            >
              {universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.shortName} — {u.state}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Buy Post-UTME e-PIN"
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100 min-h-[40px]"
            />
            <div className="grid grid-cols-1 gap-2">
              <input
                type="date"
                required
                aria-label="Reminder due date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-xs font-mono text-neutral-900 dark:text-neutral-100 min-h-[40px]"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note (e.g. Remita RRR)"
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100 min-h-[40px]"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#046A38] dark:bg-emerald-600 px-3 py-2.5 text-xs font-medium text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 transition-colors min-h-[42px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add reminder
            </button>
          </form>

          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
            {reminders.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                No custom reminders saved yet.
              </p>
            ) : (
              reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0B0D0F] p-3 flex items-start gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onToggleReminder(rem.id)}
                    aria-label={rem.completed ? 'Mark reminder incomplete' : 'Mark reminder complete'}
                    className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                      rem.completed
                        ? 'bg-[#046A38] dark:bg-emerald-600 border-[#046A38] dark:border-emerald-600 text-white'
                        : 'border-neutral-300 dark:border-neutral-700'
                    }`}
                  >
                    {rem.completed && <Check className="w-3 h-3" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs font-semibold ${
                        rem.completed
                          ? 'line-through text-neutral-400 dark:text-neutral-500'
                          : 'text-neutral-900 dark:text-neutral-100'
                      }`}
                    >
                      {rem.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                      {rem.universityShortName} · {formatDateShort(rem.dueDate)}
                    </div>
                    {rem.note && (
                      <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                        {rem.note}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteReminder(rem.id)}
                    aria-label={`Delete reminder ${rem.title}`}
                    className="p-1 text-neutral-400 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </section>
  );
};
