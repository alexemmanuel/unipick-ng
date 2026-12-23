import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { SUBJECT_NAMES } from '../data/subjects';
import { StudentProfile, University } from '../types/university';
import { formatNgnCompact } from '../utils/format';
import {
  AssistantAction,
  RagSourceItem,
  describeAction,
  resolveSubjectCode,
  retrieveRelevantChunks,
  runLocalRagAssistant,
} from '../utils/rag';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: AssistantAction[];
  sources?: RagSourceItem[];
  mode?: 'gemini' | 'offline_rag';
}

interface AssistantChatProps {
  universities: University[];
  profile: StudentProfile;
  onExecuteActions: (actions: AssistantAction[]) => void;
  onOpenUniversity: (university: University, courseId?: string) => void;
}

type PendingField = 'jamb' | 'budget' | 'utme' | 'olevel' | null;

interface StarterPrompt {
  label: string;
  promptField?: Exclude<PendingField, null>;
  botAsk?: string;
  placeholder?: string;
  directMessage?: string;
}

const STARTER_PROMPTS: StarterPrompt[] = [
  {
    label: 'Set my JAMB score to…',
    promptField: 'jamb',
    botAsk: 'Input your JAMB / UTME score (0–400):',
    placeholder: 'Type your JAMB score (0–400)…',
  },
  {
    label: 'Enter my UTME subjects…',
    promptField: 'utme',
    botAsk:
      'Input your 3 UTME elective subjects alongside Use of English (or name a track: Science, Arts, Commercial, or Engineering):',
    placeholder: 'Type 3 subjects or a track…',
  },
  {
    label: 'Enter my O-Level grades…',
    promptField: 'olevel',
    botAsk: 'Input your WAEC / NECO subjects and grades (for example, English, Math, and your other subjects with grades):',
    placeholder: 'Type your O-Level subjects & grades…',
  },
  {
    label: 'Federal schools under ₦…',
    promptField: 'budget',
    botAsk: 'Input your maximum annual tuition budget in naira (or 0 for no cap), and I will filter Federal schools for you:',
    placeholder: 'Type your budget amount or 0…',
  },
  {
    label: 'Which schools am I eligible for?',
    directMessage: 'Which schools am I eligible for?',
  },
  {
    label: 'Open Deadlines',
    directMessage: 'Open Deadlines',
  },
];

function expandPendingReply(
  pendingField: PendingField,
  rawText: string
): string {
  const trimmed = rawText.trim();
  if (!pendingField) return trimmed;

  if (pendingField === 'jamb') {
    const scoreMatch = trimmed.match(/^\s*(\d{1,3})(?:\s*\/\s*400)?\s*$/);
    if (scoreMatch) {
      return `Set my JAMB score to ${scoreMatch[1]}`;
    }
    return trimmed;
  }

  if (pendingField === 'budget') {
    const clean = trimmed.replace(/[₦,\s]/g, '');
    if (/^0$/.test(clean) || /^(none|no\s*cap|any)$/i.test(trimmed)) {
      return 'Filter Federal schools with no tuition budget cap';
    }
    if (/^\d+(?:\.\d+)?[km]?$/i.test(clean)) {
      return `Filter Federal schools under ₦${clean}`;
    }
    return trimmed;
  }

  if (pendingField === 'utme') {
    if (!/\b(set|switch|change|use|show|open|which|what)\b/i.test(trimmed)) {
      return `Set my UTME subjects to ${trimmed}`;
    }
    return trimmed;
  }

  if (pendingField === 'olevel') {
    if (!/\b(set|update|change|show|open|which|what)\b/i.test(trimmed)) {
      return `Set my O-Level grades: ${trimmed}`;
    }
    return trimmed;
  }

  return trimmed;
}

const VALID_VIEWS = new Set(['matcher', 'explorer', 'deadlines', 'compare']);
const VALID_CATEGORIES = new Set(['University', 'Polytechnic', 'COE', 'All']);
const VALID_OWNERSHIP = new Set(['All', 'Federal', 'State', 'Private']);
const VALID_GRADES = new Set(['A1', 'B2', 'B3', 'C4', 'C5', 'C6', 'D7', 'E8', 'F9']);
const VALID_DE = new Set([
  'A-Level / JUPEB',
  'IJMB',
  'ND Upper Credit',
  'ND Lower Credit',
  'NCE',
  'First Degree',
]);

function normalizeServerActions(
  raw: unknown,
  universities: University[]
): AssistantAction[] {
  if (!Array.isArray(raw)) return [];
  const out: AssistantAction[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const type = typeof rec.type === 'string' ? rec.type : '';

    switch (type) {
      case 'set_jamb_score': {
        const s = Number(rec.score);
        if (Number.isFinite(s)) {
          out.push({ type: 'set_jamb_score', score: Math.max(0, Math.min(400, Math.round(s))) });
        }
        break;
      }
      case 'set_admission_mode': {
        if (rec.mode === 'UTME' || rec.mode === 'DIRECT_ENTRY') {
          const de =
            typeof rec.deQualification === 'string' && VALID_DE.has(rec.deQualification)
              ? (rec.deQualification as Extract<AssistantAction, { type: 'set_admission_mode' }>['deQualification'])
              : undefined;
          out.push({ type: 'set_admission_mode', mode: rec.mode, deQualification: de });
        }
        break;
      }
      case 'set_institution_category': {
        if (typeof rec.category === 'string' && VALID_CATEGORIES.has(rec.category)) {
          out.push({
            type: 'set_institution_category',
            category: rec.category as Extract<AssistantAction, { type: 'set_institution_category' }>['category'],
          });
        }
        break;
      }
      case 'set_ownership': {
        if (typeof rec.ownership === 'string' && VALID_OWNERSHIP.has(rec.ownership)) {
          out.push({
            type: 'set_ownership',
            ownership: rec.ownership as Extract<AssistantAction, { type: 'set_ownership' }>['ownership'],
          });
        }
        break;
      }
      case 'set_location': {
        out.push({
          type: 'set_location',
          zone:
            typeof rec.zone === 'string'
              ? (rec.zone as Extract<AssistantAction, { type: 'set_location' }>['zone'])
              : undefined,
          state: typeof rec.state === 'string' ? rec.state : undefined,
        });
        break;
      }
      case 'set_budget': {
        const b = Number(rec.maxAnnualTuitionNgn);
        if (Number.isFinite(b) && b >= 0) {
          out.push({ type: 'set_budget', maxAnnualTuitionNgn: Math.round(b) });
        }
        break;
      }
      case 'set_accommodation': {
        if (typeof rec.preferHostel === 'boolean') {
          out.push({ type: 'set_accommodation', preferHostel: rec.preferHostel });
        }
        break;
      }
      case 'set_utme_subjects': {
        if (Array.isArray(rec.subjects)) {
          const codes = Array.from(
            new Set(
              rec.subjects
                .map((s) => (typeof s === 'string' ? resolveSubjectCode(s) : null))
                .filter((c): c is NonNullable<typeof c> => c !== null && c !== 'ENG')
            )
          ).slice(0, 3);
          if (codes.length === 3) {
            out.push({ type: 'set_utme_subjects', subjects: codes });
          }
        }
        break;
      }
      case 'set_o_levels': {
        const sittings = rec.sittings === 1 || rec.sittings === 2 ? rec.sittings : undefined;
        const updates = Array.isArray(rec.updates)
          ? rec.updates
              .map((u) => {
                if (!u || typeof u !== 'object') return null;
                const ur = u as { subject?: unknown; grade?: unknown };
                if (
                  typeof ur.subject === 'string' &&
                  typeof ur.grade === 'string' &&
                  VALID_GRADES.has(ur.grade.toUpperCase())
                ) {
                  return {
                    subject: ur.subject,
                    grade: ur.grade.toUpperCase() as Extract<
                      AssistantAction,
                      { type: 'set_o_levels' }
                    >['updates'] extends (infer T)[] | undefined
                      ? T extends { grade: infer G }
                        ? G
                        : never
                      : never,
                  };
                }
                return null;
              })
              .filter((x): x is NonNullable<typeof x> => x !== null)
          : undefined;
        if (sittings || (updates && updates.length > 0)) {
          out.push({ type: 'set_o_levels', sittings, updates });
        }
        break;
      }
      case 'apply_subject_preset': {
        if (typeof rec.presetId === 'string') {
          out.push({ type: 'apply_subject_preset', presetId: rec.presetId });
        }
        break;
      }
      case 'set_course_query': {
        if (typeof rec.query === 'string') {
          out.push({ type: 'set_course_query', query: rec.query });
        }
        break;
      }
      case 'navigate': {
        if (typeof rec.view === 'string' && VALID_VIEWS.has(rec.view)) {
          out.push({
            type: 'navigate',
            view: rec.view as Extract<AssistantAction, { type: 'navigate' }>['view'],
          });
        }
        break;
      }
      case 'open_university': {
        if (typeof rec.universityId === 'string') {
          const uni = universities.find((u) => u.id === rec.universityId);
          if (uni) {
            out.push({
              type: 'open_university',
              universityId: uni.id,
              courseId: typeof rec.courseId === 'string' ? rec.courseId : undefined,
            });
          }
        }
        break;
      }
      case 'toggle_bookmark': {
        if (
          typeof rec.universityId === 'string' &&
          universities.some((u) => u.id === rec.universityId)
        ) {
          out.push({ type: 'toggle_bookmark', universityId: rec.universityId });
        }
        break;
      }
      case 'pin_course': {
        if (typeof rec.universityId === 'string' && typeof rec.courseId === 'string') {
          const uni = universities.find((u) => u.id === rec.universityId);
          if (uni && uni.courses.some((c) => c.id === rec.courseId)) {
            out.push({
              type: 'pin_course',
              universityId: uni.id,
              courseId: rec.courseId,
            });
          }
        }
        break;
      }
      case 'open_add_school_modal': {
        out.push({
          type: 'open_add_school_modal',
          initialName: typeof rec.initialName === 'string' ? rec.initialName : undefined,
        });
        break;
      }
      case 'reset_profile':
        out.push({ type: 'reset_profile' });
        break;
    }
  }

  return out;
}

/** Safe inline bold formatter without raw HTML injection */
function renderFormattedLine(line: string, keyPrefix: string) {
  const segments = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span key={keyPrefix}>
      {segments.map((seg, i) => {
        if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
          return (
            <strong key={i} className="font-semibold text-neutral-900 dark:text-neutral-100">
              {seg.slice(2, -2)}
            </strong>
          );
        }
        return <React.Fragment key={i}>{seg}</React.Fragment>;
      })}
    </span>
  );
}

export const AssistantChat: React.FC<AssistantChatProps> = ({
  universities,
  profile,
  onExecuteActions,
  onOpenUniversity,
}) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pendingField, setPendingField] = useState<PendingField>(null);
  const [composerPlaceholder, setComposerPlaceholder] = useState(
    'Ask a question or give a command…'
  );
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open, messages.length]);

  const handleStarterPrompt = (item: StarterPrompt) => {
    const askText = item.botAsk;
    if (item.promptField && askText) {
      setPendingField(item.promptField);
      setComposerPlaceholder(item.placeholder ?? 'Type your answer…');
      setMessages((prev) => [
        ...prev,
        {
          id: `u-${Date.now()}`,
          role: 'user',
          text: item.label,
        },
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          text: askText,
        },
      ]);
      setInput('');
      window.setTimeout(() => inputRef.current?.focus(), 80);
      return;
    }
    if (item.directMessage) {
      void sendMessage(item.directMessage);
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const effectiveText = expandPendingReply(pendingField, trimmed);
    setPendingField(null);
    setComposerPlaceholder('Ask a question or give a command…');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    const rag = retrieveRelevantChunks(effectiveText, universities, profile, 6);
    const sources = rag.chunks.slice(0, 4).map((c) => c.source);

    const profileSummary = [
      `Mode: ${profile.admissionMode}${profile.admissionMode === 'DIRECT_ENTRY' ? ` (${profile.deQualification})` : ''}`,
      `JAMB/UTME Score: ${profile.jambScore}`,
      `UTME Electives: ${profile.utmeSubjects.map((c) => SUBJECT_NAMES[c] ?? c).join(', ')}`,
      `O-Levels (${profile.sittings} sitting${profile.sittings > 1 ? 's' : ''}): ${profile.oLevels.map((o) => `${o.subject} ${o.grade}`).join(', ')}`,
      `Track: ${profile.institutionCategory} | Ownership: ${profile.institutionType}`,
      `Location: ${profile.preferredState !== 'All' ? profile.preferredState : 'All states'} (${profile.preferredZone})`,
      `Max Annual Tuition: ${profile.maxAnnualTuitionNgn === 0 ? 'No cap' : formatNgnCompact(profile.maxAnnualTuitionNgn)}`,
      `Housing: ${profile.preferHostel ? 'Campus hostel' : 'Off-campus rent'}`,
    ].join('\n');

    const catalogSummary = universities
      .slice(0, 60)
      .map(
        (u) =>
          `${u.id} | ${u.shortName} | ${u.name} | ${u.ownership} | ${u.state} | courses: ${u.courses
            .slice(0, 8)
            .map((c) => `${c.id}:${c.name}`)
            .join(', ')}`
      )
      .join('\n');

    try {
      const apiBase = (import.meta.env?.BASE_URL ?? '/').replace(/\/?$/, '/');
      const chatEndpoint = apiBase === '/' ? '/api/chat' : '/api/chat';
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 18000);

      const res = await fetch(chatEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: effectiveText,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          retrievedContext: rag.contextText,
          catalogSummary,
          profileSummary,
        }),
        signal: controller.signal,
      });
      window.clearTimeout(timeout);

      if (res.ok) {
        const data = (await res.json()) as {
          reply?: string;
          actions?: unknown;
        };
        const actions = normalizeServerActions(data.actions, universities);
        if (actions.length > 0) {
          onExecuteActions(actions);
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply?.trim() || 'Done!',
            actions,
            sources,
            mode: 'gemini',
          },
        ]);
        setLoading(false);
        return;
      }
    } catch {
      // Static host (e.g. GitHub Pages), offline mode, or server unreachable — fall through to local RAG
    }

    // Fallback to deterministic client-side RAG + command controller
    const local = runLocalRagAssistant(effectiveText, universities, profile);
    if (local.actions.length > 0) {
      onExecuteActions(local.actions);
    }
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: local.reply,
        actions: local.actions,
        sources: local.sources,
        mode: 'offline_rag',
      },
    ]);
    setLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <>
      {/* Floating Chat Trigger (compact robot icon, clear of mobile bottom nav) */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open assistant chat"
          className="fixed bottom-[72px] md:bottom-6 right-4 md:right-6 z-40 inline-flex items-center justify-center rounded-full bg-[#046A38] dark:bg-emerald-600 text-white shadow-lg hover:bg-[#03542C] dark:hover:bg-emerald-500 transition-transform active:scale-95 w-11 h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#046A38]"
        >
          <Bot className="w-5 h-5" aria-hidden="true" />
        </button>
      )}

      {/* Slide-up Chat Panel */}
      {open && (
        <section
          role="dialog"
          aria-label="Assistant chat"
          className="fixed bottom-[68px] md:bottom-6 right-3 sm:right-6 z-50 w-[calc(100vw-1.5rem)] sm:w-[400px] max-h-[72vh] sm:max-h-[580px] flex flex-col rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171A] shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 bg-neutral-50 dark:bg-[#0B0D0F]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#046A38] dark:bg-emerald-600 text-white shrink-0">
                <Bot className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300 truncate">
                Questions &amp; quick actions
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setPendingField(null);
                    setComposerPlaceholder('Ask a question or give a command…');
                  }}
                  aria-label="Clear chat history"
                  className="inline-flex items-center justify-center rounded-lg p-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors min-h-[38px] min-w-[38px]"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="inline-flex items-center justify-center rounded-lg p-2 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors min-h-[38px] min-w-[38px]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <div className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                  Ask anything about Nigerian universities, cut-offs, tuition, waivers, or tell me what to do—for example, entering your JAMB score, changing UTME subjects, filtering Federal schools, or opening any screen.
                </div>
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    Try asking
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {STARTER_PROMPTS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => handleStarterPrompt(item)}
                        className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0B0D0F] px-3 py-2 text-left text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-[#046A38] dark:hover:border-emerald-500 hover:text-[#046A38] dark:hover:text-emerald-400 transition-colors min-h-[38px]"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#046A38] dark:bg-emerald-600 text-white'
                        : 'bg-neutral-100 dark:bg-[#0B0D0F] text-neutral-800 dark:text-neutral-200'
                    }`}
                  >
                    {msg.role === 'assistant'
                      ? msg.text.split('\n').map((line, i) => (
                          <React.Fragment key={i}>
                            {i > 0 && '\n'}
                            {renderFormattedLine(line, `${msg.id}-${i}`)}
                          </React.Fragment>
                        ))
                      : msg.text}
                  </div>

                  {/* Executed actions */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="space-y-1 max-w-[92%]">
                      {msg.actions.map((act, idx) => (
                        <div
                          key={idx}
                          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#046A38] dark:text-emerald-400 mr-2"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{describeAction(act, universities)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Clickable brochure sources */}
                  {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 max-w-[95%] pt-0.5">
                      {msg.sources.slice(0, 3).map((src, idx) => (
                        <button
                          key={`${src.universityId}-${src.courseId ?? idx}`}
                          type="button"
                          onClick={() => {
                            const uni = universities.find((u) => u.id === src.universityId);
                            if (uni) {
                              onOpenUniversity(uni, src.courseId);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-200 dark:border-neutral-800 px-2 py-1 text-[11px] text-neutral-600 dark:text-neutral-300 hover:border-[#046A38] dark:hover:border-emerald-500 hover:text-[#046A38] dark:hover:text-emerald-400 transition-colors"
                        >
                          <span className="truncate max-w-[160px]">{src.label}</span>
                          <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quiet source attribution */}
                  {msg.role === 'assistant' && msg.mode && (
                    <span className="text-[10px] text-neutral-400 dark:text-neutral-500">
                      {msg.mode === 'gemini' ? 'Live AI · Brochure RAG' : 'Offline Brochure RAG'}
                    </span>
                  )}
                </div>
              ))
            )}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-neutral-100 dark:bg-[#0B0D0F] px-3.5 py-2.5 text-xs text-neutral-500 dark:text-neutral-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Checking brochure &amp; updating…
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0B0D0F] flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={composerPlaceholder}
              className="flex-1 min-w-0 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#14171A] px-3 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#046A38] dark:focus:ring-emerald-500 min-h-[44px]"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="inline-flex items-center justify-center rounded-lg bg-[#046A38] dark:bg-emerald-600 text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 disabled:opacity-40 transition-colors min-h-[44px] min-w-[44px] shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
};
