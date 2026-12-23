import React, { useEffect } from 'react';
import { BookOpen, ShieldCheck, FileText, X } from 'lucide-react';

export type InfoModalTab = 'guide' | 'privacy' | 'terms';

interface InfoModalProps {
  open: boolean;
  activeTab: InfoModalTab;
  onSelectTab: (tab: InfoModalTab) => void;
  onClose: () => void;
}

const TABS: { id: InfoModalTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'guide', label: 'How to Use', icon: BookOpen },
  { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
  { id: 'terms', label: 'Terms & Disclaimer', icon: FileText },
];

export const InfoModal: React.FC<InfoModalProps> = ({
  open,
  activeTab,
  onSelectTab,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="UniPick NG guide, privacy policy, and terms"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[86vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171A] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3 bg-neutral-50 dark:bg-[#0B0D0F]">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt="U"
              className="w-6 h-6 rounded-md shrink-0"
            />
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
              About UniPick NG
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center rounded-lg p-2 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors min-h-[38px] min-w-[38px]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="shrink-0 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171A]">
          <div
            className="px-4 sm:px-5 pt-3 pb-2 flex items-center gap-2 overflow-x-auto"
            role="tablist"
            aria-label="Info sections"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 pt-2.5 pb-3.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 min-h-[46px] ${
                    active
                      ? 'border-[#046A38] dark:border-emerald-500 text-[#046A38] dark:text-emerald-400'
                      : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-6 pb-5 space-y-5 text-xs sm:text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300">
          {activeTab === 'guide' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  How to Use UniPick NG
                </h3>
                <p className="mt-1 text-neutral-600 dark:text-neutral-400">
                  UniPick NG helps JAMB/UTME, Direct Entry, and non-JAMB candidates check eligibility, spot subject traps, compare true Year 1 costs, and share clear summaries with parents.
                </p>
              </div>

              <ol className="space-y-3 list-decimal pl-4">
                <li>
                  <strong className="text-neutral-900 dark:text-neutral-100">Step 1 · Track &amp; Score:</strong>{' '}
                  Choose UTME or Direct Entry, pick your target track (University, Polytechnic, COE, or All), and enter your JAMB score (or tick <em>Proceed to O-Levels without JAMB</em> to skip straight to Step 3 and match non-UTME routes like Foundation, Pre-Degree, JUPEB/IJMB, Part-Time, or Distance Learning).
                </li>
                <li>
                  <strong className="text-neutral-900 dark:text-neutral-100">Step 2 · UTME Subjects:</strong>{' '}
                  Pick a quick track preset or choose the 3 distinct elective subjects you wrote alongside Use of English.
                </li>
                <li>
                  <strong className="text-neutral-900 dark:text-neutral-100">Step 3 · O-Level Grades:</strong>{' '}
                  Select your sitting count (1 or 2) and enter all 5 WAEC/NECO subjects and grades. Steps stay locked until the previous step is complete, and you can jump back to edit any unlocked step anytime.
                </li>
                <li>
                  <strong className="text-neutral-900 dark:text-neutral-100">Step 4 · Filters &amp; Budget:</strong>{' '}
                  Optionally narrow by ownership (Federal, State, Private), geopolitical zone, state, annual tuition cap, and hostel vs. off-campus housing.
                </li>
              </ol>

              <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  Key Tools
                </h4>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>
                    <strong className="text-neutral-900 dark:text-neutral-100">Rescue My Slot:</strong>{' '}
                    Open the <em>Rescue My Slot</em> tab on the results screen to find high-value backup courses and lower-competition schools using your existing 4 UTME subjects.
                  </li>
                  <li>
                    <strong className="text-neutral-900 dark:text-neutral-100">Parent Brief:</strong>{' '}
                    Tap <em>Parent Brief</em> (or the WhatsApp icon) inside any course card, detail view, or comparison screen to share Merit/Catchment quota info, zero-trap verification, and the full Year 1 cost breakdown.
                  </li>
                  <li>
                    <strong className="text-neutral-900 dark:text-neutral-100">Assistant Bot:</strong>{' '}
                    Tap the floating robot button to ask brochure questions or quickly input your score, subjects, grades, budget, or navigate screens.
                  </li>
                  <li>
                    <strong className="text-neutral-900 dark:text-neutral-100">Reset:</strong>{' '}
                    Clears your current form inputs and returns to Step 1 without deleting your saved bookmarks, comparisons, reminders, or added schools.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Privacy Policy
                </h3>
                <p className="mt-1 text-neutral-500 dark:text-neutral-400 text-xs">
                  Effective: 2026/2027 Admission Cycle · Plain-language summary
                </p>
              </div>

              <div className="space-y-3">
                <section className="space-y-1">
                  <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    1. Local-First Data Storage
                  </h4>
                  <p>
                    UniPick NG does not require an account or login. Your JAMB score, UTME subjects, O-Level grades, budget preferences, bookmarks, pinned comparisons, deadline reminders, and custom added schools are stored locally on your own device (via IndexedDB and browser storage) so the app works offline.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    2. When Data Leaves Your Device
                  </h4>
                  <p>
                    Information only leaves your browser when you actively use an online feature:
                  </p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>
                      <strong>Live AI Assistant:</strong> Your message, matching brochure excerpts, and current profile summary are sent to the server to generate a grounded response and optional app action.
                    </li>
                    <li>
                      <strong>Live School Lookup:</strong> The institution name and optional course you search are sent to the server to retrieve public web information and source links.
                    </li>
                    <li>
                      <strong>WhatsApp / Clipboard Share:</strong> Opening WhatsApp shares only the brief text you choose to send.
                    </li>
                    <li>
                      <strong>Custom Sync / Report Webhook:</strong> Only used if you manually enter a feed URL or webhook URL inside Data &amp; Sync settings.
                    </li>
                  </ul>
                </section>

                <section className="space-y-1">
                  <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    3. No Ads or Behavioral Tracking
                  </h4>
                  <p>
                    UniPick NG does not sell personal data, run third-party advertising trackers, or store student profiles in a central database.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    4. Your Control &amp; Clearing Data
                  </h4>
                  <p>
                    Tap <strong>Reset</strong> in the matcher to clear your current profile inputs, or clear this site&apos;s storage in your browser settings to remove all saved bookmarks, reminders, comparisons, and custom records permanently.
                  </p>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Terms of Use &amp; Admission Disclaimer
                </h3>
                <p className="mt-1 text-neutral-500 dark:text-neutral-400 text-xs">
                  Please read before paying application fees or locking JAMB choices.
                </p>
              </div>

              <div className="space-y-3">
                <section className="space-y-1">
                  <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    1. Informational Guidance Only
                  </h4>
                  <p>
                    UniPick NG is an independent admission-planning tool designed to help candidates explore Nigerian tertiary institutions. Eligibility statuses, cut-off margins, aggregate projections, living cost estimates, and non-JAMB pathway notes are provided for guidance only and do not guarantee admission.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    2. Always Verify on Official Portals
                  </h4>
                  <p>
                    Cut-off marks, UTME/O-Level requirements, special waivers, tuition fees, acceptance fees, screening formats, and closing deadlines can change at any time during an admission cycle. Always confirm final details on the official JAMB IBASS brochure, CAPS portal, and the specific institution&apos;s official website before paying any fee or submitting a Change of Course/Institution form.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    3. No Official Affiliation
                  </h4>
                  <p>
                    UniPick NG is not affiliated with, endorsed by, or officially operated by JAMB, NUC, NBTE, NCCE, WAEC, NECO, or any listed university, polytechnic, or college of education.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    4. AI &amp; Live Web Lookup Accuracy
                  </h4>
                  <p>
                    Responses generated by the live assistant or web lookup rely on retrieved sources and may occasionally be incomplete or outdated. Review cited links and verify figures before making financial or academic decisions.
                  </p>
                </section>

                <section className="space-y-1">
                  <h4 className="font-semibold text-neutral-900 dark:text-neutral-100">
                    5. Limitation of Liability
                  </h4>
                  <p>
                    UniPick NG is provided &ldquo;as is&rdquo; without warranties of any kind. Its creators are not liable for missed deadlines, incorrect fee payments, or admission outcomes arising from reliance on estimates shown in the app.
                  </p>
                </section>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0B0D0F] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#046A38] dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 transition-colors min-h-[40px]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
