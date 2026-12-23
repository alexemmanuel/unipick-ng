import React, { useState } from 'react';
import { Check, Copy, Download, RefreshCw, RotateCcw, Upload, X } from 'lucide-react';
import { validateUniversityDataset } from '../data/universities';
import {
  OutdatedReportPayload,
  SyncSettings,
  University,
  UniversityDatasetMeta,
} from '../types/university';
import {
  DEFAULT_FEED_URL,
  buildFeedEnvelope,
  isValidFeedUrl,
  isValidHttpUrl,
} from '../utils/sync';

interface DataImportModalProps {
  universities: University[];
  datasetMeta: UniversityDatasetMeta;
  queuedReports: OutdatedReportPayload[];
  syncSettings: SyncSettings;
  syncing: boolean;
  syncStatusMessage: string | null;
  onSyncNow: (overrideSettings?: SyncSettings) => Promise<void>;
  onUpdateSyncSettings: (next: SyncSettings) => void;
  onImportDataset: (next: University[]) => void;
  onResetSeed: () => void;
  onClose: () => void;
}

function formatSyncTime(iso?: string): string {
  if (!iso) return 'Not synced yet';
  try {
    return new Date(iso).toLocaleString('en-NG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Saved locally';
  }
}

export const DataImportModal: React.FC<DataImportModalProps> = ({
  universities,
  datasetMeta,
  queuedReports,
  syncSettings,
  syncing,
  syncStatusMessage,
  onSyncNow,
  onUpdateSyncSettings,
  onImportDataset,
  onResetSeed,
  onClose,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [draftFeedUrl, setDraftFeedUrl] = useState(syncSettings.feedUrl);
  const [draftWebhookUrl, setDraftWebhookUrl] = useState(syncSettings.reportWebhookUrl);
  const [draftAutoSync, setDraftAutoSync] = useState(syncSettings.autoSyncEnabled);
  const [copiedFeedUrl, setCopiedFeedUrl] = useState(false);

  const pendingCount = queuedReports.filter((r) => r.status === 'queued_local').length;
  const syncedCount = queuedReports.filter((r) => r.status === 'synced').length;

  const sourceLabel =
    datasetMeta.source === 'remote_sync'
      ? 'Remote JSON feed'
      : datasetMeta.source === 'custom_import'
      ? 'Custom JSON import'
      : 'Built-in seed';

  const handleExport = () => {
    const payload = buildFeedEnvelope(universities);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'unipick-ng-universities.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyBuiltInFeedUrl = async () => {
    try {
      const fullUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}${DEFAULT_FEED_URL}`
          : DEFAULT_FEED_URL;
      await navigator.clipboard.writeText(fullUrl);
      setCopiedFeedUrl(true);
      setTimeout(() => setCopiedFeedUrl(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const list = Array.isArray(parsed)
        ? parsed
        : parsed &&
          typeof parsed === 'object' &&
          'universities' in parsed &&
          Array.isArray((parsed as { universities: unknown }).universities)
        ? (parsed as { universities: unknown[] }).universities
        : null;
      if (!list || !validateUniversityDataset(list)) {
        setError(
          'Invalid JSON schema. Expected an array of University objects or a { universities: [...] } feed envelope.'
        );
        return;
      }
      onImportDataset(list);
      setSuccess(`Loaded ${list.length} records into offline storage.`);
    } catch {
      setError('Could not parse JSON file. Ensure valid UTF-8 JSON format.');
    }
  };

  const handleSaveAndSync = async () => {
    setError(null);
    setSuccess(null);
    const cleanFeed = draftFeedUrl.trim();
    const cleanWebhook = draftWebhookUrl.trim();

    if (cleanFeed && !isValidFeedUrl(cleanFeed)) {
      setError('Feed URL must start with https://, http://, or a relative /path.json');
      return;
    }
    if (cleanWebhook && !isValidHttpUrl(cleanWebhook)) {
      setError('Report webhook URL must start with https:// or http://');
      return;
    }

    const nextSettings: SyncSettings = {
      autoSyncEnabled: draftAutoSync,
      feedUrl: cleanFeed,
      reportWebhookUrl: cleanWebhook,
    };
    onUpdateSyncSettings(nextSettings);
    await onSyncNow(nextSettings);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-modal-title"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-xl bg-white dark:bg-[#14171A] border border-neutral-200 dark:border-neutral-800 p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="data-modal-title"
              className="text-base font-semibold text-neutral-900 dark:text-neutral-100"
            >
              Dataset &amp; Auto-Sync
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              {datasetMeta.recordCount} institutions · {sourceLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dataset and sync modal"
            className="p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Snapshot summary */}
        <dl className="grid grid-cols-2 gap-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0B0D0F] p-3 text-xs">
          <div>
            <dt className="text-neutral-500 dark:text-neutral-400">Last updated</dt>
            <dd className="mt-0.5 font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
              {formatSyncTime(datasetMeta.lastSyncedAt ?? datasetMeta.importedAt)}
            </dd>
          </div>
          <div>
            <dt className="text-neutral-500 dark:text-neutral-400">Cycle</dt>
            <dd className="mt-0.5 font-medium text-neutral-900 dark:text-neutral-100">
              {datasetMeta.verifiedCycle}
            </dd>
          </div>
        </dl>

        {error && (
          <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-800 dark:text-red-200">
            {error}
          </div>
        )}
        {(success || syncStatusMessage) && (
          <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-900 dark:text-emerald-200">
            {success ?? syncStatusMessage}
          </div>
        )}

        {/* Auto-sync settings */}
        <div className="space-y-3 pt-1">
          <label className="flex items-center justify-between gap-3 text-xs font-medium text-neutral-800 dark:text-neutral-200 cursor-pointer">
            <span>Auto-update records &amp; sync queued reports online</span>
            <input
              type="checkbox"
              checked={draftAutoSync}
              onChange={(e) => {
                const checked = e.target.checked;
                setDraftAutoSync(checked);
                onUpdateSyncSettings({
                  autoSyncEnabled: checked,
                  feedUrl: draftFeedUrl.trim(),
                  reportWebhookUrl: draftWebhookUrl.trim(),
                });
              }}
              className="h-4 w-4 accent-[#046A38] dark:accent-emerald-500"
            />
          </label>

          <div>
            <label
              htmlFor="sync-feed-url"
              className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1"
            >
              JSON brochure feed URL (built-in or remote)
            </label>
            <input
              id="sync-feed-url"
              type="text"
              value={draftFeedUrl}
              onChange={(e) => setDraftFeedUrl(e.target.value)}
              placeholder={`${DEFAULT_FEED_URL} or https://example.com/unipick-ng.json`}
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100 min-h-[40px]"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setDraftFeedUrl(DEFAULT_FEED_URL)}
                className="font-medium text-[#046A38] dark:text-emerald-400 hover:underline"
              >
                Use built-in feed ({DEFAULT_FEED_URL})
              </button>
              <button
                type="button"
                onClick={() => void handleCopyBuiltInFeedUrl()}
                className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
              >
                {copiedFeedUrl ? (
                  <>
                    <Check className="w-3 h-3 text-[#046A38] dark:text-emerald-400" aria-hidden="true" />
                    Copied URL
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    Copy feed URL
                  </>
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="sync-webhook-url"
              className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400 mb-1"
            >
              Optional report webhook URL
            </label>
            <input
              id="sync-webhook-url"
              type="url"
              value={draftWebhookUrl}
              onChange={(e) => setDraftWebhookUrl(e.target.value)}
              placeholder="https://example.com/api/reports"
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100 min-h-[40px]"
            />
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={() => void handleSaveAndSync()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#046A38] dark:bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 disabled:opacity-60 min-h-[44px]"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {syncing ? 'Syncing...' : 'Save & sync now'}
          </button>
        </div>

        {/* Manual JSON import / export / reset */}
        <div className="space-y-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
          <label className="w-full cursor-pointer inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[42px]">
            <Upload className="w-4 h-4" aria-hidden="true" />
            Import custom JSON file
            <input type="file" accept=".json,application/json" onChange={handleFile} className="sr-only" />
          </label>

          <button
            type="button"
            onClick={handleExport}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[42px]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Export current dataset (.json)
          </button>

          {datasetMeta.source !== 'seed' && (
            <button
              type="button"
              onClick={() => {
                onResetSeed();
                setError(null);
                setSuccess('Restored latest built-in 2026/2027 seed records.');
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[42px]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Restore default seed records
            </button>
          )}
        </div>

        <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
          <span>Correction reports</span>
          <span className="font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
            {pendingCount} queued · {syncedCount} synced
          </span>
        </div>
      </div>
    </div>
  );
};
