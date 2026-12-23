import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { OutdatedReportPayload, University } from '../types/university';

interface ReportModalProps {
  university: University;
  initialCourseName?: string;
  webhookUrl?: string;
  onClose: () => void;
  onSubmitReport: (payload: OutdatedReportPayload) => void;
}

const CATEGORIES: OutdatedReportPayload['category'][] = [
  'Tuition / Fees',
  'Cut-Off Mark',
  'Subject Requirement',
  'Post-UTME Date',
  'Hostel / Calendar',
];

export const ReportModal: React.FC<ReportModalProps> = ({
  university,
  initialCourseName,
  webhookUrl,
  onClose,
  onSubmitReport,
}) => {
  const [category, setCategory] =
    useState<OutdatedReportPayload['category']>('Tuition / Fees');
  const [courseName, setCourseName] = useState(initialCourseName ?? '');
  const [currentValueShown, setCurrentValueShown] = useState('');
  const [suggestedCorrection, setSuggestedCorrection] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [generated, setGenerated] = useState<OutdatedReportPayload | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deliveryMessage, setDeliveryMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggestedCorrection.trim()) return;
    setSubmitting(true);
    setDeliveryMessage(null);

    const payload: OutdatedReportPayload = {
      reportId: `rpt_${university.id}_${Date.now()}`,
      submittedAt: new Date().toISOString(),
      universityId: university.id,
      universityName: university.name,
      lastVerifiedCycle: university.last_verified_cycle,
      category,
      courseName: courseName.trim() || undefined,
      currentValueShown: currentValueShown.trim() || undefined,
      suggestedCorrection: suggestedCorrection.trim(),
      sourceUrl: sourceUrl.trim() || undefined,
      reporterEmail: reporterEmail.trim() || undefined,
      status: 'queued_local',
    };

    const cleanWebhook = webhookUrl?.trim() ?? '';
    if (cleanWebhook.length > 0 && navigator.onLine) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      try {
        const res = await fetch(cleanWebhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        if (res.ok) {
          payload.status = 'synced';
          payload.syncedAt = new Date().toISOString();
          setDeliveryMessage('Sent to your verification endpoint and saved in your synced history.');
        } else {
          setDeliveryMessage('Endpoint unavailable — queued locally and will retry automatically when online.');
        }
      } catch {
        setDeliveryMessage('Offline or blocked — queued locally and will retry automatically when online.');
      } finally {
        clearTimeout(timer);
      }
    } else if (cleanWebhook.length > 0) {
      setDeliveryMessage('You are offline — queued locally and will auto-send when your connection returns.');
    } else {
      setDeliveryMessage('Saved locally in your offline queue and ready to copy or download as JSON.');
    }

    onSubmitReport(payload);
    setGenerated(payload);
    setSubmitting(false);
  };

  const handleCopy = async () => {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(generated, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownload = () => {
    if (!generated) return;
    const blob = new Blob([JSON.stringify(generated, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${generated.reportId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-xl bg-white dark:bg-[#14171A] border border-neutral-200 dark:border-neutral-800 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <h2
              id="report-modal-title"
              className="text-base font-semibold text-neutral-900 dark:text-neutral-100"
            >
              Report Outdated Fee or Requirement
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              {university.name} · Current record: {university.last_verified_cycle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {generated ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 p-3.5 text-xs text-emerald-900 dark:text-emerald-200">
              {deliveryMessage ?? 'Saved locally and formatted as a structured JSON payload ready for backend verification or webhook submission.'}
            </div>
            <pre className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0B0D0F] p-3.5 text-[11px] font-mono text-neutral-800 dark:text-neutral-200 overflow-x-auto max-h-64">
              {JSON.stringify(generated, null, 2)}
            </pre>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[40px]"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied JSON' : 'Copy JSON'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[40px]"
              >
                <Download className="w-3.5 h-3.5" />
                Download JSON
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#046A38] dark:bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:opacity-90 min-h-[40px]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="report-category"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                >
                  Data category
                </label>
                <select
                  id="report-category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as OutdatedReportPayload['category'])
                  }
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 min-h-[42px]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="report-course"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                >
                  Course (optional)
                </label>
                <input
                  id="report-course"
                  type="text"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  placeholder="e.g. Medicine and Surgery"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 min-h-[42px]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="report-current"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Current value shown (optional)
              </label>
              <input
                id="report-current"
                type="text"
                value={currentValueShown}
                onChange={(e) => setCurrentValueShown(e.target.value)}
                placeholder="e.g. ₦145,000 tuition or 255 cut-off"
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 min-h-[42px]"
              />
            </div>

            <div>
              <label
                htmlFor="report-correction"
                className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
              >
                Updated fee, date, or requirement *
              </label>
              <textarea
                id="report-correction"
                required
                rows={3}
                value={suggestedCorrection}
                onChange={(e) => setSuggestedCorrection(e.target.value)}
                placeholder="State the verified change clearly for the 2026/2027 cycle..."
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="report-source"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                >
                  Official circular URL (optional)
                </label>
                <input
                  id="report-source"
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 min-h-[42px]"
                />
              </div>
              <div>
                <label
                  htmlFor="report-email"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5"
                >
                  Email for follow-up (optional)
                </label>
                <input
                  id="report-email"
                  type="email"
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm text-neutral-900 dark:text-neutral-100 min-h-[42px]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[42px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#046A38] dark:bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed min-h-[42px]"
              >
                {submitting ? 'Submitting...' : 'Generate Payload & Queue'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
