export type InstitutionType = 'Federal' | 'State' | 'Private';

export type InstitutionCategory = 'University' | 'Polytechnic' | 'COE';

export type AdmissionMode = 'UTME' | 'DIRECT_ENTRY';

export type DEQualification =
  | 'A-Level / JUPEB'
  | 'IJMB'
  | 'ND Upper Credit'
  | 'ND Lower Credit'
  | 'NCE'
  | 'First Degree';

export type GeopoliticalZone =
  | 'South-West'
  | 'South-East'
  | 'South-South'
  | 'North-Central'
  | 'North-West'
  | 'North-East';

export type OLevelGrade = 'A1' | 'B2' | 'B3' | 'C4' | 'C5' | 'C6' | 'D7' | 'E8' | 'F9';

export type CalendarStability = 'Fast' | 'Moderate' | 'Prone to delays';

export type PostUtmeStatus = 'Open' | 'Closing Soon' | 'Not Out' | 'Closed';

export type Competitiveness = 'Very High' | 'High' | 'Moderate' | 'Accessible';

export type HostelAvailability =
  | 'Mandatory On-Campus'
  | 'Guaranteed'
  | 'Balloting / Limited'
  | 'Off-Campus Only';

export type AccreditationStatus = 'Full Accreditation' | 'Interim Accreditation';

export interface AggregateFormula {
  type: 'utme_putme_50_50' | 'utme_putme_olevel' | 'utme_olevel_only';
  label: string;
  /** e.g. 8 means jambScore / 8 (max 50 pts) */
  utmeDivisor: number;
  /** Percentage weight of Post-UTME exam score (0–100) */
  putmeWeightPct: number;
  /** Percentage weight of 5 O-Level subjects (0–100) */
  oLevelWeightPct: number;
  /** Plain-English note describing point mapping */
  oLevelScaleNote?: string;
}

export interface DERequirement {
  acceptedPathways: DEQualification[];
  minStanding: string;
  bridgeNote?: string;
}

export interface CutoffHistoryEntry {
  cycle: string; // e.g. '2024/2025'
  score: number;
}

export interface OLevelRequirement {
  /** Mandatory credit-pass (C6 or better) subjects */
  mandatory: string[];
  /** Groups where candidate needs at least one credit pass from the list */
  electiveGroups: {
    label: string;
    options: string[];
  }[];
  /** Maximum number of WAEC/NECO sittings accepted */
  maxSittings: 1 | 2;
  /** Additional rule notes (e.g., "No awaiting result for Medicine") */
  notes?: string;
}

export interface TrapRule {
  /** Subject name that triggers disqualification if missing or below C6 */
  requiredSubject: string;
  /** Optional list of common wrong substitutions to highlight */
  commonWrongSubs?: string[];
  /** Clear explanation of why the candidate would be disqualified */
  reason: string;
}

export interface CourseRequirement {
  id: string;
  name: string;
  faculty: string;
  degree: string; // e.g., 'B.Sc', 'B.Eng', 'MBBS', 'LL.B', 'ND', 'NCE'
  durationYears: number;
  competitiveness: Competitiveness;
  /** Departmental JAMB/UTME cut-off mark (tier 2) */
  jambCutoff: number;
  /** Last known departmental aggregate cut-off (0–100 scale) */
  aggregateCutoff?: number;
  /** Multi-year cut-off mark history */
  cutoffHistory: CutoffHistoryEntry[];
  /** Estimated annual tuition override for premium/medical/engineering tracks */
  annualTuitionOverrideNgn?: number;
  /** Exact UTME subjects required alongside Use of English */
  utmeSubjects: string[];
  /** Structured O-Level subject requirements */
  oLevel: OLevelRequirement;
  /** Direct Entry admission requirements (prose) */
  directEntry: string;
  /** Structured Direct Entry requirements for DE mode matching */
  deRequirements?: DERequirement;
  /** Official IBASS-style Special Considerations / Waivers */
  specialWaivers?: string[];
  /** Subject-combination disqualification rules */
  trapRules: TrapRule[];
  /** Short departmental admission note */
  admissionNote?: string;
}

export interface CostBreakdown {
  annualTuitionMinNgn: number;
  annualTuitionMaxNgn: number;
  acceptanceFeeNgn: number;
  hostelFeeNgn: number;
  avgOffCampusLivingNgn: number;
  notes?: string;
}

export interface PostUtmeInfo {
  status: PostUtmeStatus;
  deadlineDate?: string; // ISO YYYY-MM-DD when known
  openingWindow: string; // e.g., 'August – September 2026'
  formFeeNgn: number;
  screeningFormat: string; // e.g., 'Online CBT Screening', 'O-Level + UTME Aggregate'
  portalUrl: string;
}

export interface University {
  id: string;
  shortName: string;
  name: string;
  /** Institution class: University (150 floor) vs Polytechnic/COE (100 floor) */
  category?: InstitutionCategory;
  ownership: InstitutionType;
  state: string;
  city: string;
  zone: GeopoliticalZone;
  foundedYear: number;
  nucStatus: AccreditationStatus;
  calendarStability: CalendarStability;
  calendarNote: string;
  hostelAvailability: HostelAvailability;
  hostelNote: string;
  websiteUrl: string;
  catchmentStates?: string[];
  /** JAMB national minimum floor (150 universities, 100 polytechnics/COEs) */
  jambNationalFloor?: number;
  /** Institution's own internal minimum screening floor (e.g. 200 UI/OAU/UNILAG, 220 PAU) */
  generalJambMinimum: number;
  /** School-specific aggregate formula blending UTME, Post-UTME, and/or O-Level */
  aggregateFormula?: AggregateFormula;
  costs: CostBreakdown;
  postUtme: PostUtmeInfo;
  /** Mandatory freshness indicator e.g. '2026/2027 Cycle' */
  last_verified_cycle: string;
  /** Optional grounded web source citations attached when fetched via live lookup */
  groundedSources?: { title: string; url: string }[];
  courses: CourseRequirement[];
}

export interface CandidateOLevel {
  subject: string;
  grade: OLevelGrade;
}

export type SubjectCode =
  | 'ENG'
  | 'MTH'
  | 'PHY'
  | 'CHM'
  | 'BIO'
  | 'AGR'
  | 'ECO'
  | 'GOV'
  | 'LIT'
  | 'CRS'
  | 'IRS'
  | 'GEO'
  | 'COM'
  | 'ACC'
  | 'CIV'
  | 'HIS'
  | 'FMT'
  | 'CSC';

export type TrapCode =
  | 'TOO_MANY_SITTINGS'
  | 'MISSING_COMPULSORY_OLEVEL'
  | 'OLEVEL_GRADE_TOO_LOW'
  | 'MISSING_OLEVEL_GROUP'
  | 'INVALID_UTME_COMBO'
  | 'SCORE_BELOW_NATIONAL_FLOOR'
  | 'SCORE_BELOW_INTERNAL_FLOOR'
  | 'SCORE_BELOW_CUTOFF'
  | 'DE_QUALIFICATION_GAP'
  | 'OVER_BUDGET';

export type TrapSeverity = 'DISQUALIFYING' | 'WARNING';

export interface TrapFlag {
  code: TrapCode;
  severity: TrapSeverity;
  message: string;
}

export interface StudentProfile {
  admissionMode: AdmissionMode;
  deQualification: DEQualification;
  jambScore: number;
  /** Skip UTME/JAMB score and subjects to match O-Levels + budget against non-JAMB pathways */
  skipJamb?: boolean;
  sittings: 1 | 2;
  /** 3 UTME subjects selected alongside compulsory Use of English (ENG) */
  utmeSubjects: SubjectCode[];
  oLevels: CandidateOLevel[];
  institutionCategory: InstitutionCategory | 'All';
  institutionType: InstitutionType | 'All';
  preferredZone: GeopoliticalZone | 'All';
  preferredState: string; // 'All' or exact state name
  maxAnnualTuitionNgn: number; // 0 means no budget cap
  preferHostel: boolean;
  courseQuery: string;
}

export type EligibilityStatus =
  | 'Eligible'
  | 'Borderline'
  | 'Subject Trap'
  | 'Below Cut-Off'
  | 'Over Budget';

export interface SubjectTrapFinding {
  subject: string;
  issue: 'missing' | 'below_credit';
  grade?: OLevelGrade;
  explanation: string;
}

export interface AggregateBreakdown {
  formulaLabel: string;
  utmePoints: number;
  utmeMax: number;
  oLevelPoints: number;
  oLevelMax: number;
  putmeMax: number;
  targetAggregate: number;
  /** Minimum Post-UTME percentage (0–100) needed to beat last cycle's aggregate; null if O-level/UTME only */
  requiredPostUtmePct: number | null;
  /** Achieved aggregate when simulated with a specific Post-UTME score */
  projectedAtPct: (putmePct: number) => number;
}

export interface EligibilityResult {
  key: string; // `${university.id}::${course.id}`
  university: University;
  course: CourseRequirement;
  status: EligibilityStatus;
  /** student JAMB score minus course cut-off */
  scoreMargin: number;
  /** Annual tuition estimate for this specific course */
  annualTuitionNgn: number;
  /** Estimated monthly student living cost used for 9-month (2 semester) total */
  estimatedLivingMonthlyNgn: number;
  /** Tuition + acceptance + accommodation + 9 months of estimated living expenses */
  estimatedFirstYearCostNgn: number;
  /** Remaining tuition budget (positive = under cap, negative = over cap, null = no cap) */
  budgetRemainingNgn: number | null;
  /** Estimated annual recurring cost (tuition + hostel or living) */
  totalAnnualRecurringNgn: number;
  /** Whether the candidate's O-level credits satisfy the course requirements */
  oLevelPassed: boolean;
  /** Whether the candidate's UTME combination matches the course */
  utmePassed: boolean;
  /** Whether the candidate meets the budget cap (true if cap is 0) */
  withinBudget: boolean;
  /** Missing or sub-credit mandatory subjects */
  missingOLevelSubjects: string[];
  /** Unsatisfied elective groups */
  missingElectiveGroups: string[];
  /** Detailed subject-combination trap explanations */
  subjectTraps: SubjectTrapFinding[];
  /** Structured engine trap flags (DISQUALIFYING and WARNING) */
  traps: TrapFlag[];
  /** University-specific aggregate score breakdown (UTME mode) */
  aggregate: AggregateBreakdown | null;
  /** Ranking score used internally for sorting best fits first */
  rankWeight: number;
  /** Brief plain-language summary of why this status was assigned */
  summaryReason: string;
}

export interface PinnedComparison {
  key: string;
  universityId: string;
  courseId: string;
  pinnedAt: string;
}

export interface DeadlineReminder {
  id: string;
  universityId: string;
  universityShortName: string;
  title: string;
  dueDate: string; // ISO YYYY-MM-DD
  note: string;
  completed: boolean;
  createdAt: string;
}

export interface OutdatedReportPayload {
  reportId: string;
  submittedAt: string;
  universityId: string;
  universityName: string;
  lastVerifiedCycle: string;
  category: 'Tuition / Fees' | 'Cut-Off Mark' | 'Subject Requirement' | 'Post-UTME Date' | 'Hostel / Calendar';
  courseName?: string;
  currentValueShown?: string;
  suggestedCorrection: string;
  sourceUrl?: string;
  reporterEmail?: string;
  status: 'queued_local' | 'synced';
  syncedAt?: string;
}

export interface SyncSettings {
  autoSyncEnabled: boolean;
  feedUrl: string;
  reportWebhookUrl: string;
}

export interface UniversityDatasetMeta {
  source: 'seed' | 'custom_import' | 'remote_sync';
  importedAt?: string;
  lastSyncedAt?: string;
  datasetVersion?: string;
  feedUrl?: string;
  recordCount: number;
  verifiedCycle: string;
}
