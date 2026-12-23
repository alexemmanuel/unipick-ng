import { NIGERIA_SCHOOL_DIRECTORY } from '../data/nigeriaSchoolDirectory';
import {
  GEOPOLITICAL_ZONES,
  SUBJECT_NAMES,
  SUBJECT_PRESETS,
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
  University,
} from '../types/university';
import { formatNgn, formatNgnCompact } from './format';
import { evaluateEligibility, matchAllUniversities } from './matcher';

export type AssistantView = 'matcher' | 'explorer' | 'deadlines' | 'compare';

export type AssistantAction =
  | { type: 'set_jamb_score'; score: number }
  | {
      type: 'set_admission_mode';
      mode: AdmissionMode;
      deQualification?: DEQualification;
    }
  | { type: 'set_institution_category'; category: InstitutionCategory | 'All' }
  | { type: 'set_ownership'; ownership: InstitutionType | 'All' }
  | { type: 'set_location'; zone?: GeopoliticalZone | 'All'; state?: string }
  | { type: 'set_budget'; maxAnnualTuitionNgn: number }
  | { type: 'set_accommodation'; preferHostel: boolean }
  | { type: 'set_utme_subjects'; subjects: SubjectCode[] }
  | {
      type: 'set_o_levels';
      sittings?: 1 | 2;
      updates?: { subject: string; grade: OLevelGrade }[];
    }
  | { type: 'apply_subject_preset'; presetId: string }
  | { type: 'set_course_query'; query: string }
  | { type: 'navigate'; view: AssistantView }
  | { type: 'open_university'; universityId: string; courseId?: string }
  | { type: 'toggle_bookmark'; universityId: string }
  | { type: 'pin_course'; universityId: string; courseId: string }
  | { type: 'open_add_school_modal'; initialName?: string }
  | { type: 'reset_profile' };

export interface RagSourceItem {
  universityId: string;
  courseId?: string;
  label: string;
  meta: string;
}

export interface LocalAssistantReply {
  reply: string;
  actions: AssistantAction[];
  sources: RagSourceItem[];
  sourceMode: 'offline_rag';
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'what',
  'which',
  'where',
  'when',
  'how',
  'who',
  'does',
  'have',
  'has',
  'are',
  'can',
  'could',
  'will',
  'would',
  'should',
  'about',
  'tell',
  'show',
  'give',
  'find',
  'list',
  'need',
  'want',
  'please',
  'uni',
  'university',
  'school',
  'schools',
  'course',
  'courses',
  'program',
  'study',
  'best',
  'good',
  'my',
  'me',
  'to',
  'in',
  'of',
  'on',
  'at',
  'is',
  'a',
  'an',
  'it',
  'or',
  'be',
  'do',
  'i',
  'am',
]);

const SUBJECT_ALIAS_MAP: Record<string, SubjectCode> = {
  english: 'ENG',
  eng: 'ENG',
  'use of english': 'ENG',
  math: 'MTH',
  maths: 'MTH',
  mathematics: 'MTH',
  mth: 'MTH',
  physics: 'PHY',
  phy: 'PHY',
  chem: 'CHM',
  chemistry: 'CHM',
  chm: 'CHM',
  bio: 'BIO',
  biology: 'BIO',
  agric: 'AGR',
  agriculture: 'AGR',
  'agricultural science': 'AGR',
  agr: 'AGR',
  econ: 'ECO',
  economics: 'ECO',
  econs: 'ECO',
  eco: 'ECO',
  gov: 'GOV',
  govt: 'GOV',
  government: 'GOV',
  lit: 'LIT',
  literature: 'LIT',
  'literature in english': 'LIT',
  crs: 'CRS',
  crk: 'CRS',
  christian: 'CRS',
  irs: 'IRS',
  irk: 'IRS',
  islamic: 'IRS',
  geo: 'GEO',
  geography: 'GEO',
  comm: 'COM',
  commerce: 'COM',
  com: 'COM',
  acct: 'ACC',
  accounting: 'ACC',
  accounts: 'ACC',
  'financial accounting': 'ACC',
  acc: 'ACC',
  civic: 'CIV',
  'civic education': 'CIV',
  civ: 'CIV',
  history: 'HIS',
  his: 'HIS',
  'further math': 'FMT',
  'further maths': 'FMT',
  'further mathematics': 'FMT',
  fmt: 'FMT',
  computer: 'CSC',
  'computer studies': 'CSC',
  csc: 'CSC',
  'data processing': 'CSC',
};

const O_LEVEL_SUBJECT_CANONICAL: Record<string, string> = {
  english: 'English Language',
  eng: 'English Language',
  math: 'Mathematics',
  maths: 'Mathematics',
  mathematics: 'Mathematics',
  physics: 'Physics',
  phy: 'Physics',
  chemistry: 'Chemistry',
  chem: 'Chemistry',
  biology: 'Biology',
  bio: 'Biology',
  'further math': 'Further Mathematics',
  'further maths': 'Further Mathematics',
  'further mathematics': 'Further Mathematics',
  agric: 'Agricultural Science',
  agriculture: 'Agricultural Science',
  'agricultural science': 'Agricultural Science',
  geography: 'Geography',
  geo: 'Geography',
  economics: 'Economics',
  econ: 'Economics',
  econs: 'Economics',
  literature: 'Literature in English',
  lit: 'Literature in English',
  government: 'Government',
  govt: 'Government',
  gov: 'Government',
  crs: 'CRS',
  crk: 'CRS',
  irs: 'IRS',
  irk: 'IRS',
  commerce: 'Commerce',
  accounting: 'Financial Accounting',
  acct: 'Financial Accounting',
  civic: 'Civic Education',
  history: 'History',
  'computer studies': 'Computer Studies',
  'data processing': 'Data Processing',
};

const ALL_STATES: string[] = Array.from(
  new Set(Object.values(ZONE_STATES).flat())
).sort();

const DE_PATTERNS: { pattern: RegExp; value: DEQualification }[] = [
  { pattern: /\bjupeb|a[\s-]?level\b/i, value: 'A-Level / JUPEB' },
  { pattern: /\bijmb\b/i, value: 'IJMB' },
  { pattern: /\bnd\s*(?:upper|distinction)\b/i, value: 'ND Upper Credit' },
  { pattern: /\bnd\s*(?:lower|merit)\b/i, value: 'ND Lower Credit' },
  { pattern: /\bnce\b/i, value: 'NCE' },
  { pattern: /\bfirst\s*degree|b\.?sc|hnd\b/i, value: 'First Degree' },
];

export function resolveSubjectCode(raw: string): SubjectCode | null {
  const key = raw.trim().toLowerCase();
  if (SUBJECT_ALIAS_MAP[key]) return SUBJECT_ALIAS_MAP[key];
  const upper = raw.trim().toUpperCase() as SubjectCode;
  if (SUBJECT_NAMES[upper]) return upper;
  for (const [alias, code] of Object.entries(SUBJECT_ALIAS_MAP)) {
    if (key === alias || (alias.length >= 4 && key.includes(alias))) return code;
  }
  return null;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export interface RetrievedChunk {
  university: University;
  courseId?: string;
  courseName?: string;
  score: number;
  text: string;
  source: RagSourceItem;
}

/**
 * Lightweight client-side RAG retriever across all built-in + custom universities,
 * courses, cut-offs, fees, waivers, Direct Entry rules, and school directory entries.
 */
export function retrieveRelevantChunks(
  query: string,
  universities: University[],
  profile: StudentProfile,
  limit = 6
): { chunks: RetrievedChunk[]; contextText: string; directoryMatches: string[] } {
  const lower = query.toLowerCase();
  const tokens = tokenize(query);
  const scored: RetrievedChunk[] = [];

  for (const uni of universities) {
    const uniNameLower = uni.name.toLowerCase();
    const shortLower = uni.shortName.toLowerCase();
    const stateLower = uni.state.toLowerCase();
    const zoneLower = uni.zone.toLowerCase();
    const ownLower = uni.ownership.toLowerCase();
    const catLower = (uni.category ?? 'University').toLowerCase();

    let uniBaseScore = 0;
    if (shortLower.length >= 2 && new RegExp(`\\b${escapeRegex(shortLower)}\\b`, 'i').test(query)) {
      uniBaseScore += 18;
    }
    if (uniNameLower.includes(lower) && lower.length >= 4) {
      uniBaseScore += 20;
    }
    for (const tok of tokens) {
      if (shortLower === tok) uniBaseScore += 14;
      else if (uniNameLower.includes(tok)) uniBaseScore += 5;
      if (stateLower.includes(tok)) uniBaseScore += 4;
      if (zoneLower.includes(tok)) uniBaseScore += 3;
      if (ownLower === tok) uniBaseScore += 3;
      if (catLower === tok || (tok === 'poly' && catLower === 'polytechnic')) uniBaseScore += 3;
    }

    for (const course of uni.courses) {
      const courseLower = course.name.toLowerCase();
      const facultyLower = course.faculty.toLowerCase();
      const degreeLower = course.degree.toLowerCase();
      let score = uniBaseScore;

      if (courseLower.includes(lower) && lower.length >= 4) score += 16;
      for (const tok of tokens) {
        if (courseLower.includes(tok)) score += 7;
        else if (facultyLower.includes(tok)) score += 3;
        else if (degreeLower.includes(tok)) score += 3;
        if (tok === 'waiver' || tok === 'waivers' || tok === 'consideration') {
          if (course.specialWaivers?.length) score += 5;
        }
        if (tok === 'de' || tok === 'direct' || tok === 'entry' || tok === 'jupeb' || tok === 'ijmb') {
          if (course.deRequirements || course.directEntry) score += 4;
        }
        if (tok === 'fee' || tok === 'fees' || tok === 'tuition' || tok === 'cost' || tok === 'hostel') {
          score += 2;
        }
        if (tok === 'cutoff' || tok === 'cut' || tok === 'score' || tok === 'aggregate') {
          score += 2;
        }
      }

      const evalRes = evaluateEligibility(uni, course, profile);
      if (tokens.includes('eligible') && evalRes.status === 'Eligible') {
        score += 4;
      }

      if (score > 0 || tokens.length === 0) {
        const waivers = course.specialWaivers?.length
          ? `Special waivers: ${course.specialWaivers.join(' | ')}.`
          : '';
        const deText = course.directEntry ? `Direct Entry: ${course.directEntry}.` : '';
        const aggText = evalRes.aggregate
          ? `Aggregate formula: ${evalRes.aggregate.formulaLabel}, target ~${evalRes.aggregate.targetAggregate}, your UTME+OLevel=${(evalRes.aggregate.utmePoints + evalRes.aggregate.oLevelPoints).toFixed(1)}${evalRes.aggregate.requiredPostUtmePct !== null ? `, Post-UTME needed: ${evalRes.aggregate.requiredPostUtmePct.toFixed(1)}%` : ''}.`
          : '';
        const foundedText = uni.foundedYear > 1900 ? `Founded: ${uni.foundedYear}.` : 'Founded: unverified.';

        const text = [
          `${uni.name} (${uni.shortName}) — ${course.name} (${course.degree}, ${course.durationYears} yrs)`,
          `${uni.ownership} ${uni.category ?? 'University'}, ${uni.city}, ${uni.state} (${uni.zone}). ${foundedText}`,
          `Cut-offs: National floor ${uni.jambNationalFloor ?? 150}, School floor ${uni.generalJambMinimum}, Dept cut-off ${course.jambCutoff}.`,
          `Fees: Tuition ${formatNgn(evalRes.annualTuitionNgn)}/yr (range ${formatNgn(uni.costs.annualTuitionMinNgn)}–${formatNgn(uni.costs.annualTuitionMaxNgn)}), Acceptance ${formatNgn(uni.costs.acceptanceFeeNgn)}, Form fee ${formatNgn(uni.postUtme.formFeeNgn)}, Hostel ${formatNgn(uni.costs.hostelFeeNgn)}, Est. Year 1 total ${formatNgn(evalRes.estimatedFirstYearCostNgn)}.`,
          `Screening: ${uni.postUtme.status} (${uni.postUtme.openingWindow}, ${uni.postUtme.screeningFormat}). Calendar: ${uni.calendarStability}. Hostel: ${uni.hostelAvailability}.`,
          `UTME subjects: Use of English + ${course.utmeSubjects.join(', ')}. O-Level: ${course.oLevel.mandatory.join(', ')} (max ${course.oLevel.maxSittings} sitting${course.oLevel.maxSittings > 1 ? 's' : ''}).`,
          `Your live status: ${evalRes.status} (${evalRes.summaryReason}).`,
          aggText,
          deText,
          waivers,
        ]
          .filter(Boolean)
          .join(' ');

        scored.push({
          university: uni,
          courseId: course.id,
          courseName: course.name,
          score,
          text,
          source: {
            universityId: uni.id,
            courseId: course.id,
            label: `${uni.shortName} · ${course.name}`,
            meta: `${uni.ownership} · ${evalRes.status} · Cut-off ${course.jambCutoff}`,
          },
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, limit);

  // If no strong hits, fall back to top eligible matches for current profile
  if (top.length === 0) {
    const matched = matchAllUniversities(universities, profile).slice(0, 5);
    for (const m of matched) {
      top.push({
        university: m.university,
        courseId: m.course.id,
        courseName: m.course.name,
        score: 1,
        text: `${m.university.name} (${m.university.shortName}) — ${m.course.name}: ${m.university.ownership} ${m.university.category ?? 'University'} in ${m.university.state}, cut-off ${m.course.jambCutoff}, tuition ${formatNgn(m.annualTuitionNgn)}/yr, Year 1 est. ${formatNgn(m.estimatedFirstYearCostNgn)}, status ${m.status}.`,
        source: {
          universityId: m.university.id,
          courseId: m.course.id,
          label: `${m.university.shortName} · ${m.course.name}`,
          meta: `${m.university.ownership} · ${m.status} · Cut-off ${m.course.jambCutoff}`,
        },
      });
    }
  }

  // Also check quick-picker directory for schools not yet in built-in feed
  const directoryMatches: string[] = [];
  if (tokens.length > 0) {
    for (const entry of NIGERIA_SCHOOL_DIRECTORY) {
      const hay = `${entry.name} ${entry.shortName} ${entry.state}`.toLowerCase();
      if (
        (entry.shortName.length >= 2 &&
          new RegExp(`\\b${escapeRegex(entry.shortName)}\\b`, 'i').test(query)) ||
        tokens.some((t) => t.length >= 4 && entry.name.toLowerCase().includes(t))
      ) {
        if (!universities.some((u) => u.name.toLowerCase() === entry.name.toLowerCase())) {
          directoryMatches.push(
            `${entry.name} (${entry.shortName}) — ${entry.ownership} ${entry.category}, ${entry.state} (${entry.zone}), typical internal floor ${entry.defaultInternalFloor}`
          );
        }
      }
      if (directoryMatches.length >= 4) break;
    }
  }

  const contextLines = top.map((c, idx) => `[${idx + 1}] ${c.text}`);
  if (directoryMatches.length > 0) {
    contextLines.push(
      `[Directory - not yet added to brochure]: ${directoryMatches.join('; ')}`
    );
  }

  return {
    chunks: top,
    contextText: contextLines.join('\n'),
    directoryMatches,
  };
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findUniversityMatch(text: string, universities: University[]): University | null {
  const lower = text.toLowerCase();
  // Exact acronym match first (longest first to prefer UNILAG over UI)
  const byAcronym = [...universities].sort((a, b) => b.shortName.length - a.shortName.length);
  for (const u of byAcronym) {
    const abbr = u.shortName.trim();
    if (abbr.length >= 2 && new RegExp(`\\b${escapeRegex(abbr)}\\b`, 'i').test(text)) {
      return u;
    }
  }
  for (const u of universities) {
    const nameLower = u.name.toLowerCase();
    if (lower.includes(nameLower)) return u;
    const stripped = nameLower.replace(/^university of\s+/i, '').trim();
    if (stripped.length >= 4 && lower.includes(stripped)) return u;
  }
  return null;
}

function findCourseMatch(text: string, uni: University) {
  const lower = text.toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const c of uni.courses) {
    const cLower = c.name.toLowerCase();
    if (lower.includes(cLower)) {
      return c;
    }
    const words = tokenize(c.name);
    const hits = words.filter((w) => lower.includes(w)).length;
    if (hits > bestScore) {
      bestScore = hits;
      best = c;
    }
  }
  return bestScore > 0 ? best : undefined;
}

function parseNairaAmount(text: string): number | null {
  const match = text.match(
    /(?:₦|ngn\s*)?(\d+(?:\.\d+)?)\s*(m|million|k|thousand)?\b/i
  );
  if (!match) return null;
  const num = parseFloat(match[1]);
  if (!Number.isFinite(num)) return null;
  const unit = (match[2] ?? '').toLowerCase();
  if (unit === 'm' || unit === 'million') return Math.round(num * 1000000);
  if (unit === 'k' || unit === 'thousand') return Math.round(num * 1000);
  if (num >= 1000) return Math.round(num);
  return null;
}

export function describeAction(
  action: AssistantAction,
  universities: University[]
): string {
  switch (action.type) {
    case 'set_jamb_score':
      return `Set JAMB/UTME score to ${action.score}`;
    case 'set_admission_mode':
      return action.mode === 'DIRECT_ENTRY'
        ? `Switched to Direct Entry${action.deQualification ? ` (${action.deQualification})` : ''}`
        : 'Switched to UTME mode';
    case 'set_institution_category':
      return `Filtered track: ${action.category === 'All' ? 'All institutions' : action.category}`;
    case 'set_ownership':
      return `Filtered ownership: ${action.ownership}`;
    case 'set_location': {
      const parts = [
        action.zone && action.zone !== 'All' ? action.zone : null,
        action.state && action.state !== 'All' ? action.state : null,
      ].filter(Boolean);
      return parts.length > 0 ? `Set location: ${parts.join(', ')}` : 'Cleared location filter';
    }
    case 'set_budget':
      return action.maxAnnualTuitionNgn === 0
        ? 'Removed tuition budget cap'
        : `Set max tuition to ${formatNgnCompact(action.maxAnnualTuitionNgn)}/yr`;
    case 'set_accommodation':
      return `Accommodation set to ${action.preferHostel ? 'Campus hostel' : 'Off-campus rent'}`;
    case 'set_utme_subjects':
      return `Set UTME electives: ${action.subjects.map((c) => SUBJECT_NAMES[c] ?? c).join(', ')}`;
    case 'set_o_levels': {
      const bits: string[] = [];
      if (action.sittings) bits.push(`${action.sittings} sitting${action.sittings > 1 ? 's' : ''}`);
      if (action.updates?.length) {
        bits.push(action.updates.map((u) => `${u.subject} ${u.grade}`).join(', '));
      }
      return `Updated O-Levels: ${bits.join(' · ')}`;
    }
    case 'apply_subject_preset': {
      const found = SUBJECT_PRESETS.find((p) => p.id === action.presetId);
      return `Applied ${found?.label ?? action.presetId} subject preset`;
    }
    case 'set_course_query':
      return action.query ? `Filtered search: "${action.query}"` : 'Cleared search filter';
    case 'navigate':
      return `Opened ${action.view.charAt(0).toUpperCase() + action.view.slice(1)}`;
    case 'open_university': {
      const uni = universities.find((u) => u.id === action.universityId);
      const course = action.courseId
        ? uni?.courses.find((c) => c.id === action.courseId)
        : undefined;
      return `Opened ${uni?.shortName ?? 'school'}${course ? ` · ${course.name}` : ''}`;
    }
    case 'toggle_bookmark': {
      const uni = universities.find((u) => u.id === action.universityId);
      return `Toggled bookmark for ${uni?.shortName ?? 'school'}`;
    }
    case 'pin_course': {
      const uni = universities.find((u) => u.id === action.universityId);
      const course = uni?.courses.find((c) => c.id === action.courseId);
      return `Pinned ${uni?.shortName ?? 'school'}${course ? ` · ${course.name}` : ''} to Compare`;
    }
    case 'open_add_school_modal':
      return action.initialName
        ? `Opened Add School for "${action.initialName}"`
        : 'Opened Add Missing School modal';
    case 'reset_profile':
      return 'Reset candidate profile to defaults';
  }
}

/**
 * Deterministic offline RAG + natural-language command parser.
 * Guarantees full functionality on static hosts (GitHub Pages), offline mode,
 * or when live AI quota is unavailable.
 */
export function runLocalRagAssistant(
  rawQuery: string,
  universities: University[],
  profile: StudentProfile
): LocalAssistantReply {
  const query = rawQuery.trim();
  const lower = query.toLowerCase();
  const actions: AssistantAction[] = [];
  const notes: string[] = [];

  // Build simulated profile so answers reflect newly applied actions immediately
  let simProfile: StudentProfile = { ...profile };

  // 1. Reset profile
  if (/\breset\b.*(profile|form|matcher|all|settings)/i.test(lower)) {
    actions.push({ type: 'reset_profile' });
    notes.push('Your candidate profile has been reset to defaults.');
  }

  // 2. JAMB / UTME Score input
  const scoreMatch =
    lower.match(/(?:jamb|utme|score|got|scored)\s*(?:is|to|at|of|=|:)?\s*(\d{2,3})\b/i) ||
    lower.match(/\b(\d{3})\s*(?:in\s*(?:jamb|utme)|score|points)\b/i);
  if (scoreMatch) {
    const val = Number(scoreMatch[1]);
    if (val >= 0 && val <= 400) {
      actions.push({ type: 'set_jamb_score', score: val });
      simProfile = { ...simProfile, jambScore: val, admissionMode: 'UTME' };
      notes.push(`I updated your JAMB/UTME score to **${val}**.`);
      if (val >= 100 && val < 150) {
        notes.push(
          'Since 100–149 is below the university floor (150), consider switching to Polytechnic or College of Education routes.'
        );
      }
    }
  }

  // 3. Admission mode (Direct Entry vs UTME)
  if (/\bdirect\s*entry\b|\bde\s*mode\b/i.test(lower)) {
    const matchedDe = DE_PATTERNS.find((d) => d.pattern.test(lower))?.value;
    actions.push({
      type: 'set_admission_mode',
      mode: 'DIRECT_ENTRY',
      ...(matchedDe ? { deQualification: matchedDe } : {}),
    });
    simProfile = {
      ...simProfile,
      admissionMode: 'DIRECT_ENTRY',
      ...(matchedDe ? { deQualification: matchedDe } : {}),
    };
    notes.push(
      `Switched to **Direct Entry** mode${matchedDe ? ` with **${matchedDe}**` : ''}.`
    );
  } else if (/\butme\s*mode\b|switch\s*(?:back\s*)?to\s*utme/i.test(lower)) {
    actions.push({ type: 'set_admission_mode', mode: 'UTME' });
    simProfile = { ...simProfile, admissionMode: 'UTME' };
    notes.push('Switched back to **UTME** mode.');
  }

  // 4. Subject track presets
  if (/\b(apply|switch|use|set|change)\b/i.test(lower) && /\b(preset|track|subjects?)\b/i.test(lower)) {
    if (/\b(eng|engineering|cs|computer|tech)\b/i.test(lower)) {
      actions.push({ type: 'apply_subject_preset', presetId: 'engineering' });
      const p = SUBJECT_PRESETS.find((x) => x.id === 'engineering')!;
      simProfile = { ...simProfile, utmeSubjects: [...p.utmeSubjects], oLevels: p.subjects };
      notes.push('Applied the **Eng / CS** subject track (`MTH, PHY, CHM`).');
    } else if (/\b(art|arts|law|humanities)\b/i.test(lower)) {
      actions.push({ type: 'apply_subject_preset', presetId: 'arts' });
      const p = SUBJECT_PRESETS.find((x) => x.id === 'arts')!;
      simProfile = { ...simProfile, utmeSubjects: [...p.utmeSubjects], oLevels: p.subjects };
      notes.push('Applied the **Arts / Law** subject track (`LIT, GOV, CRS`).');
    } else if (/\b(commercial|business|accounting|finance)\b/i.test(lower)) {
      actions.push({ type: 'apply_subject_preset', presetId: 'commercial' });
      const p = SUBJECT_PRESETS.find((x) => x.id === 'commercial')!;
      simProfile = { ...simProfile, utmeSubjects: [...p.utmeSubjects], oLevels: p.subjects };
      notes.push('Applied the **Commercial** subject track (`MTH, ECO, ACC`).');
    } else if (/\b(science|medical|medicine|nursing)\b/i.test(lower)) {
      actions.push({ type: 'apply_subject_preset', presetId: 'science' });
      const p = SUBJECT_PRESETS.find((x) => x.id === 'science')!;
      simProfile = { ...simProfile, utmeSubjects: [...p.utmeSubjects], oLevels: p.subjects };
      notes.push('Applied the **Science** subject track (`BIO, CHM, PHY`).');
    }
  }

  // 5. Explicit UTME electives list (only if preset wasn't already applied)
  if (
    !actions.some((a) => a.type === 'apply_subject_preset') &&
    /\b(utme|jamb)?\s*subjects?\b|\bcombination\b|\bcombo\b/i.test(lower) &&
    /\b(set|change|use|input|put|is|are|my)\b/i.test(lower)
  ) {
    const foundCodes: SubjectCode[] = [];
    for (const [alias, code] of Object.entries(SUBJECT_ALIAS_MAP)) {
      if (code === 'ENG' || code === 'FMT' || code === 'CIV') continue;
      const re = new RegExp(`\\b${escapeRegex(alias)}\\b`, 'i');
      if (re.test(lower) && !foundCodes.includes(code)) {
        foundCodes.push(code);
      }
    }
    if (foundCodes.length >= 3) {
      const picked = foundCodes.slice(0, 3);
      actions.push({ type: 'set_utme_subjects', subjects: picked });
      simProfile = { ...simProfile, utmeSubjects: picked };
      notes.push(
        `Updated your UTME electives (plus Use of English) to **${picked.map((c) => SUBJECT_NAMES[c]).join(', ')}**.`
      );
    }
  }

  // 6. O-Level sittings & grade updates
  const sittingMatch = lower.match(/\b([12]|one|two)\s*sittings?\b/i);
  const oLevelUpdates: { subject: string; grade: OLevelGrade }[] = [];
  const gradeRe =
    /\b(english|eng|maths?|mathematics|physics|phy|chemistry|chem|biology|bio|further\s*maths?|agric(?:ulture)?|geography|geo|econ(?:omics|s)?|literature|lit|gov(?:t|ernment)?|crs|crk|irs|irk|commerce|accounting|acct|civic|history)\s*(?:is|to|=|:|-)?\s*([a-f][1-9])\b/gi;
  let gm: RegExpExecArray | null;
  while ((gm = gradeRe.exec(query)) !== null) {
    const subjRaw = gm[1].toLowerCase().trim();
    const grade = gm[2].toUpperCase() as OLevelGrade;
    const validGrades = new Set<string>(['A1', 'B2', 'B3', 'C4', 'C5', 'C6', 'D7', 'E8', 'F9']);
    const canonical = O_LEVEL_SUBJECT_CANONICAL[subjRaw];
    if (canonical && validGrades.has(grade)) {
      oLevelUpdates.push({ subject: canonical, grade });
    }
  }
  if (sittingMatch || oLevelUpdates.length > 0) {
    const sittingsVal = sittingMatch
      ? sittingMatch[1] === '2' || sittingMatch[1].toLowerCase() === 'two'
        ? 2
        : 1
      : undefined;
    actions.push({
      type: 'set_o_levels',
      ...(sittingsVal ? { sittings: sittingsVal } : {}),
      ...(oLevelUpdates.length > 0 ? { updates: oLevelUpdates } : {}),
    });
    if (sittingsVal) simProfile = { ...simProfile, sittings: sittingsVal };
    if (oLevelUpdates.length > 0) {
      notes.push(
        `Updated O-Level grade${oLevelUpdates.length > 1 ? 's' : ''}: **${oLevelUpdates.map((u) => `${u.subject} (${u.grade})`).join(', ')}**.`
      );
    }
    if (sittingsVal) {
      notes.push(`Set O-Level sittings to **${sittingsVal} sitting${sittingsVal > 1 ? 's' : ''}**.`);
    }
  }

  // 7. Ownership filter
  if (/\b(only|show|filter|set|limit|find|list|match)\b/i.test(lower)) {
    if (/\bfederal\b/i.test(lower) && !/\bstate\b/i.test(lower) && !/\bprivate\b/i.test(lower)) {
      actions.push({ type: 'set_ownership', ownership: 'Federal' });
      simProfile = { ...simProfile, institutionType: 'Federal' };
      notes.push('Filtered to **Federal** institutions.');
    } else if (/\bstate\b/i.test(lower) && !/\bfederal\b/i.test(lower) && !/\bprivate\b/i.test(lower)) {
      actions.push({ type: 'set_ownership', ownership: 'State' });
      simProfile = { ...simProfile, institutionType: 'State' };
      notes.push('Filtered to **State** institutions.');
    } else if (/\bprivate\b/i.test(lower) && !/\bfederal\b/i.test(lower) && !/\bstate\b/i.test(lower)) {
      actions.push({ type: 'set_ownership', ownership: 'Private' });
      simProfile = { ...simProfile, institutionType: 'Private' };
      notes.push('Filtered to **Private** institutions.');
    } else if (/\ball\s*(ownership|types|schools|universities)\b/i.test(lower)) {
      actions.push({ type: 'set_ownership', ownership: 'All' });
      simProfile = { ...simProfile, institutionType: 'All' };
      notes.push('Showing **All** ownership types (Federal, State & Private).');
    }
  }

  // 8. Category filter (University / Polytechnic / COE)
  if (/\b(polytechnic|poly|nd\s*track)\b/i.test(lower) && /\b(show|switch|filter|view|set|find|list|only)\b/i.test(lower)) {
    actions.push({ type: 'set_institution_category', category: 'Polytechnic' });
    simProfile = { ...simProfile, institutionCategory: 'Polytechnic' };
    notes.push('Switched institution track to **Polytechnics** (100 national floor).');
  } else if (/\b(coe|college of education|nce)\b/i.test(lower) && /\b(show|switch|filter|view|set|find|list|only)\b/i.test(lower)) {
    actions.push({ type: 'set_institution_category', category: 'COE' });
    simProfile = { ...simProfile, institutionCategory: 'COE' };
    notes.push('Switched institution track to **Colleges of Education** (100 national floor).');
  } else if (/\ball\s*(tracks|categories)\b/i.test(lower)) {
    actions.push({ type: 'set_institution_category', category: 'All' });
    simProfile = { ...simProfile, institutionCategory: 'All' };
  }

  // 9. Budget filter
  if (/\b(budget|under|below|max(?:imum)?\s*tuition|tuition\s*cap|less\s*than)\b/i.test(lower)) {
    if (/\b(no\s*cap|any|clear|remove)\s*(budget|cap)?\b/i.test(lower)) {
      actions.push({ type: 'set_budget', maxAnnualTuitionNgn: 0 });
      simProfile = { ...simProfile, maxAnnualTuitionNgn: 0 };
      notes.push('Removed the tuition budget cap.');
    } else {
      const amount = parseNairaAmount(lower);
      if (amount !== null && amount >= 10000) {
        actions.push({ type: 'set_budget', maxAnnualTuitionNgn: amount });
        simProfile = { ...simProfile, maxAnnualTuitionNgn: amount };
        notes.push(`Set your max annual tuition budget to **${formatNgnCompact(amount)}**.`);
      }
    }
  }

  // 10. Accommodation preference
  if (/\boff[\s-]?campus\b/i.test(lower) && /\b(prefer|switch|use|set|want|choose)\b/i.test(lower)) {
    actions.push({ type: 'set_accommodation', preferHostel: false });
    simProfile = { ...simProfile, preferHostel: false };
    notes.push('Updated first-year estimate to use **Off-campus rent**.');
  } else if (/\bhostel|on[\s-]?campus\b/i.test(lower) && /\b(prefer|switch|use|set|want|choose)\b/i.test(lower)) {
    actions.push({ type: 'set_accommodation', preferHostel: true });
    simProfile = { ...simProfile, preferHostel: true };
    notes.push('Updated first-year estimate to use **Campus hostel**.');
  }

  // 11. State / Zone filter
  if (/\b(in|filter|only|show|set)\b/i.test(lower)) {
    const matchedZone = GEOPOLITICAL_ZONES.find((z) => lower.includes(z.toLowerCase()));
    const matchedState = ALL_STATES.find((st) =>
      new RegExp(`\\b${escapeRegex(st)}\\b`, 'i').test(query)
    );
    if (matchedZone || matchedState) {
      actions.push({
        type: 'set_location',
        ...(matchedZone ? { zone: matchedZone } : {}),
        ...(matchedState ? { state: matchedState } : {}),
      });
      if (matchedZone) simProfile = { ...simProfile, preferredZone: matchedZone };
      if (matchedState) simProfile = { ...simProfile, preferredState: matchedState };
      notes.push(
        `Filtered location to **${[matchedState, matchedZone].filter(Boolean).join(', ')}**.`
      );
    }
  }

  // 12. Navigation commands
  if (/\b(go to|open|show|navigate|take me to|view)\s*(the\s*)?(explorer|all schools|browse)\b/i.test(lower)) {
    actions.push({ type: 'navigate', view: 'explorer' });
    notes.push('Opened **Explorer** so you can browse all accredited institutions.');
  } else if (/\b(go to|open|show|navigate|take me to|view)\s*(the\s*)?(deadlines?|reminders?|calendar)\b/i.test(lower)) {
    actions.push({ type: 'navigate', view: 'deadlines' });
    notes.push('Opened **Deadlines** to track screening windows and reminders.');
  } else if (/\b(go to|open|show|navigate|take me to|view)\s*(the\s*)?(compare|comparison|matrix)\b/i.test(lower)) {
    actions.push({ type: 'navigate', view: 'compare' });
    notes.push('Opened **Compare** to review your pinned courses side-by-side.');
  } else if (/\b(go to|open|back to|take me to|show)\s*(the\s*)?(home|matcher)\b/i.test(lower)) {
    actions.push({ type: 'navigate', view: 'matcher' });
    notes.push('Opened the **Matcher** home screen.');
  }

  // 13. Bookmark / Pin / Open specific university
  const targetUni = findUniversityMatch(query, universities);
  const targetCourse = targetUni ? findCourseMatch(query, targetUni) : undefined;
  if (targetUni) {
    if (/\b(bookmark|save)\b/i.test(lower)) {
      actions.push({ type: 'toggle_bookmark', universityId: targetUni.id });
      notes.push(`Toggled bookmark for **${targetUni.name}**.`);
    } else if (/\bpin\b/i.test(lower) && targetCourse) {
      actions.push({
        type: 'pin_course',
        universityId: targetUni.id,
        courseId: targetCourse.id,
      });
      notes.push(`Pinned **${targetUni.shortName} · ${targetCourse.name}** to Compare.`);
    } else if (/\b(open|view|details?|take me to)\b/i.test(lower)) {
      actions.push({
        type: 'open_university',
        universityId: targetUni.id,
        ...(targetCourse ? { courseId: targetCourse.id } : {}),
      });
      notes.push(
        `Opened **${targetUni.name}**${targetCourse ? ` — **${targetCourse.name}**` : ''}.`
      );
    }
  }

  // 14. Add missing school modal
  if (/\badd\b.*\b(school|university|polytechnic|coe|institution)\b/i.test(lower)) {
    const dirHit = NIGERIA_SCHOOL_DIRECTORY.find(
      (d) =>
        lower.includes(d.name.toLowerCase()) ||
        (d.shortName.length >= 2 &&
          new RegExp(`\\b${escapeRegex(d.shortName)}\\b`, 'i').test(query))
    );
    actions.push({
      type: 'open_add_school_modal',
      ...(dirHit ? { initialName: dirHit.name } : {}),
    });
    notes.push(
      `Opened **Add Missing School**${dirHit ? ` pre-filled with **${dirHit.name}**` : ''}.`
    );
  }

  // 15. RAG Retrieval & grounded answer
  const rag = retrieveRelevantChunks(query, universities, simProfile, 5);
  const sources = rag.chunks.slice(0, 4).map((c) => c.source);

  const isEligibilityQuery =
    /\b(eligible|qualify|match|matches|chance|chances|where can i|which schools|best for me|recommend)\b/i.test(
      lower
    );

  const lines: string[] = [];
  if (notes.length > 0) {
    lines.push(notes.join(' '));
  }

  if (isEligibilityQuery || (actions.length > 0 && !targetUni)) {
    const allMatches = matchAllUniversities(universities, simProfile);
    const eligible = allMatches.filter((m) => m.status === 'Eligible');
    const borderline = allMatches.filter((m) => m.status === 'Borderline');
    lines.push(
      `With your current profile (**${simProfile.admissionMode === 'DIRECT_ENTRY' ? `DE (${simProfile.deQualification})` : `UTME ${simProfile.jambScore}`}**), you have **${eligible.length} eligible** and **${borderline.length} borderline** course matches out of ${allMatches.length} scanned.`
    );
    if (eligible.length > 0) {
      const topList = eligible
        .slice(0, 4)
        .map(
          (m) =>
            `• **${m.university.shortName} · ${m.course.name}** (${m.university.ownership}, cut-off ${m.course.jambCutoff}, tuition ${formatNgnCompact(m.annualTuitionNgn)}/yr)`
        )
        .join('\n');
      lines.push(`Top matches:\n${topList}`);
    }
  } else if (rag.chunks.length > 0) {
    const c = rag.chunks[0];
    const evalRes = evaluateEligibility(
      c.university,
      c.university.courses.find((x) => x.id === c.courseId) ?? c.university.courses[0],
      simProfile
    );
    const extraWaiver = evalRes.course.specialWaivers?.length
      ? `\n• **Waivers:** ${evalRes.course.specialWaivers.join(' ')}`
      : '';
    const aggInfo = evalRes.aggregate
      ? `\n• **Aggregate target:** ~${evalRes.aggregate.targetAggregate} (${evalRes.aggregate.formulaLabel})${evalRes.aggregate.requiredPostUtmePct !== null ? ` — need **${evalRes.aggregate.requiredPostUtmePct.toFixed(1)}%** in Post-UTME` : ''}`
      : '';
    lines.push(
      `**${c.university.name} (${c.university.shortName}) — ${evalRes.course.name}** (${c.university.ownership} · ${c.university.state})\n` +
        `• **Your status:** ${evalRes.status} (${evalRes.summaryReason})\n` +
        `• **Cut-offs:** National floor ${c.university.jambNationalFloor ?? 150} · School floor ${c.university.generalJambMinimum} · Dept ${evalRes.course.jambCutoff}\n` +
        `• **Fees:** Tuition ${formatNgn(evalRes.annualTuitionNgn)}/yr · Acceptance ${formatNgn(c.university.costs.acceptanceFeeNgn)} · Form ${formatNgn(c.university.postUtme.formFeeNgn)} · Year 1 est. ${formatNgn(evalRes.estimatedFirstYearCostNgn)}\n` +
        `• **UTME subjects:** English + ${evalRes.course.utmeSubjects.join(', ')}\n` +
        `• **O-Level:** ${evalRes.course.oLevel.mandatory.join(', ')} (max ${evalRes.course.oLevel.maxSittings} sitting${evalRes.course.oLevel.maxSittings > 1 ? 's' : ''})${aggInfo}${extraWaiver}`
    );
  }

  if (rag.directoryMatches.length > 0 && !targetUni) {
    lines.push(
      `Note: I also spotted in the quick-picker directory (not yet added to your brochure): ${rag.directoryMatches[0]}. Ask me to "add [school name]" to open the form.`
    );
  }

  if (lines.length === 0) {
    lines.push(
      'I can answer questions about any school’s cut-off, fees, Post-UTME window, UTME/O-Level requirements, or special waivers — and perform tasks like *"Set my JAMB score to…"*, *"Enter my UTME subjects…"*, *"Filter Federal schools under ₦…"*, or *"Open Deadlines"*.'
    );
  }

  return {
    reply: lines.join('\n\n'),
    actions,
    sources,
    sourceMode: 'offline_rag',
  };
}
