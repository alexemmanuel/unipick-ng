import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  GEOPOLITICAL_ZONES,
  SUBJECT_NAME_TO_CODE,
  SUBJECT_NAMES,
  UTME_ELECTIVE_CODES,
  ZONE_STATES,
} from '../data/subjects';
import {
  NIGERIA_SCHOOL_DIRECTORY,
  NigerianSchoolEntry,
} from '../data/nigeriaSchoolDirectory';
import {
  CalendarStability,
  CourseRequirement,
  GeopoliticalZone,
  HostelAvailability,
  InstitutionCategory,
  InstitutionType,
  StudentProfile,
  SubjectCode,
  University,
} from '../types/university';
import { formatNgn, formatNgnCompact } from '../utils/format';
import { evaluateEligibility } from '../utils/matcher';

interface AddUniversityModalProps {
  profile: StudentProfile;
  initialName?: string;
  onAddUniversity: (university: University, courseId: string) => void;
  onClose: () => void;
}

interface LookupResponse {
  name: string;
  shortName: string;
  ownership: InstitutionType | null;
  category: InstitutionCategory;
  state: string;
  city: string;
  zone: GeopoliticalZone | null;
  foundedYear: number | null;
  nucStatus: 'Full Accreditation' | 'Interim Accreditation';
  websiteUrl: string;
  portalUrl: string;
  jambNationalFloor: number;
  generalJambMinimum: number | null;
  annualTuitionMinNgn: number | null;
  annualTuitionMaxNgn: number | null;
  acceptanceFeeNgn: number | null;
  hostelFeeNgn: number | null;
  avgOffCampusLivingNgn: number | null;
  formFeeNgn: number | null;
  openingWindow: string;
  screeningFormat: string;
  calendarStability: CalendarStability;
  calendarNote: string;
  hostelAvailability: HostelAvailability;
  hostelNote: string;
  feeNotes: string;
  lastVerifiedCycle: string;
  course: {
    name: string;
    faculty: string;
    degree: string;
    durationYears: number | null;
    jambCutoff: number | null;
    annualTuitionOverrideNgn: number | null;
    utmeSubjects: string[];
    mandatoryOLevels: string[];
    maxSittings: 1 | 2;
    directEntry: string;
    specialWaivers: string[];
    admissionNote: string;
  };
  sources: { title: string; url: string }[];
}

interface CourseTemplate {
  id: string;
  label: string;
  courseName: string;
  faculty: string;
  degree: string;
  durationYears: number;
  maxSittings: 1 | 2;
  utmeSubjects: [SubjectCode, SubjectCode, SubjectCode];
  mandatoryOLevels: string[];
  suggestedCutoff: number;
}

const COURSE_TEMPLATES: CourseTemplate[] = [
  {
    id: 'custom',
    label: 'Custom',
    courseName: '',
    faculty: '',
    degree: 'B.Sc',
    durationYears: 4,
    maxSittings: 2,
    utmeSubjects: ['MTH', 'PHY', 'CHM'],
    mandatoryOLevels: ['English Language', 'Mathematics'],
    suggestedCutoff: 180,
  },
  {
    id: 'medicine',
    label: 'Medicine (MBBS)',
    courseName: 'Medicine and Surgery',
    faculty: 'College of Medicine',
    degree: 'MBBS',
    durationYears: 6,
    maxSittings: 1,
    utmeSubjects: ['BIO', 'CHM', 'PHY'],
    mandatoryOLevels: ['English Language', 'Mathematics', 'Biology', 'Chemistry', 'Physics'],
    suggestedCutoff: 250,
  },
  {
    id: 'cs',
    label: 'Computer Science',
    courseName: 'Computer Science',
    faculty: 'Computing / Science',
    degree: 'B.Sc',
    durationYears: 4,
    maxSittings: 2,
    utmeSubjects: ['MTH', 'PHY', 'CHM'],
    mandatoryOLevels: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
    suggestedCutoff: 200,
  },
  {
    id: 'engineering',
    label: 'Engineering',
    courseName: 'Electrical / Electronics Engineering',
    faculty: 'Engineering',
    degree: 'B.Eng',
    durationYears: 5,
    maxSittings: 2,
    utmeSubjects: ['MTH', 'PHY', 'CHM'],
    mandatoryOLevels: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
    suggestedCutoff: 200,
  },
  {
    id: 'law',
    label: 'Law (LL.B)',
    courseName: 'Law',
    faculty: 'Law',
    degree: 'LL.B',
    durationYears: 5,
    maxSittings: 1,
    utmeSubjects: ['LIT', 'GOV', 'CRS'],
    mandatoryOLevels: ['English Language', 'Mathematics', 'Literature in English', 'Government'],
    suggestedCutoff: 220,
  },
  {
    id: 'nursing',
    label: 'Nursing',
    courseName: 'Nursing Science',
    faculty: 'Health Sciences',
    degree: 'B.N.Sc',
    durationYears: 5,
    maxSittings: 1,
    utmeSubjects: ['BIO', 'CHM', 'PHY'],
    mandatoryOLevels: ['English Language', 'Mathematics', 'Biology', 'Chemistry', 'Physics'],
    suggestedCutoff: 210,
  },
  {
    id: 'accounting',
    label: 'Accounting',
    courseName: 'Accounting',
    faculty: 'Management Sciences',
    degree: 'B.Sc',
    durationYears: 4,
    maxSittings: 2,
    utmeSubjects: ['MTH', 'ECO', 'ACC'],
    mandatoryOLevels: ['English Language', 'Mathematics', 'Economics'],
    suggestedCutoff: 180,
  },
  {
    id: 'economics',
    label: 'Economics',
    courseName: 'Economics',
    faculty: 'Social Sciences',
    degree: 'B.Sc',
    durationYears: 4,
    maxSittings: 2,
    utmeSubjects: ['MTH', 'ECO', 'GOV'],
    mandatoryOLevels: ['English Language', 'Mathematics', 'Economics'],
    suggestedCutoff: 180,
  },
  {
    id: 'masscomm',
    label: 'Mass Comm.',
    courseName: 'Mass Communication',
    faculty: 'Social Sciences / Arts',
    degree: 'B.Sc',
    durationYears: 4,
    maxSittings: 2,
    utmeSubjects: ['LIT', 'GOV', 'CRS'],
    mandatoryOLevels: ['English Language', 'Mathematics', 'Literature in English'],
    suggestedCutoff: 180,
  },
];

const OLEVEL_OPTIONS = [
  'English Language',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Economics',
  'Literature in English',
  'Government',
  'CRS',
  'IRS',
  'Financial Accounting',
  'Commerce',
  'Geography',
  'Agricultural Science',
];

const ALL_STATES = GEOPOLITICAL_ZONES.flatMap((zone) => ZONE_STATES[zone]).sort();

function deriveZoneFromState(stateName: string): GeopoliticalZone {
  for (const zone of GEOPOLITICAL_ZONES) {
    if (ZONE_STATES[zone].includes(stateName)) {
      return zone;
    }
  }
  return 'South-West';
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'school'
  );
}

function deriveShortName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return 'CUSTOM';
  const words = trimmed
    .split(/\s+/)
    .filter((w) => !['of', 'and', 'the', 'in', 'for', 'at'].includes(w.toLowerCase()));
  if (words.length === 1) return words[0].slice(0, 6).toUpperCase();
  return words
    .slice(0, 5)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function mapSubjectNameToCode(raw: string): SubjectCode | null {
  const exact = SUBJECT_NAME_TO_CODE[raw];
  if (exact) return exact;
  const lower = raw.toLowerCase();
  for (const [label, code] of Object.entries(SUBJECT_NAME_TO_CODE)) {
    if (label.toLowerCase() === lower || lower.includes(label.toLowerCase())) {
      return code;
    }
  }
  return null;
}

function normalizeOLevelName(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (lower.includes('literature')) return 'Literature in English';
  if (lower.includes('english')) return 'English Language';
  if (lower.includes('math')) return 'Mathematics';
  if (lower.includes('physics')) return 'Physics';
  if (lower.includes('chem')) return 'Chemistry';
  if (lower.includes('bio')) return 'Biology';
  if (lower.includes('econ')) return 'Economics';
  if (lower.includes('gov')) return 'Government';
  if (lower.includes('christian') || lower === 'crs' || lower === 'crk') return 'CRS';
  if (lower.includes('islamic') || lower === 'irs' || lower === 'irk') return 'IRS';
  if (lower.includes('account')) return 'Financial Accounting';
  if (lower.includes('commerce')) return 'Commerce';
  if (lower.includes('geog')) return 'Geography';
  if (lower.includes('agric')) return 'Agricultural Science';
  return raw.trim();
}

export const AddUniversityModal: React.FC<AddUniversityModalProps> = ({
  profile,
  initialName,
  onAddUniversity,
  onClose,
}) => {
  const defaultCategory: InstitutionCategory =
    profile.institutionCategory === 'Polytechnic' || profile.institutionCategory === 'COE'
      ? profile.institutionCategory
      : 'University';
  const defaultFloor = defaultCategory === 'University' ? 150 : 100;

  const [selectedTemplate, setSelectedTemplate] = useState('custom');
  const [directoryQuery, setDirectoryQuery] = useState(initialName ?? '');
  const [name, setName] = useState(initialName ?? '');
  const [shortName, setShortName] = useState('');
  const [ownership, setOwnership] = useState<InstitutionType>(
    profile.institutionType === 'All' ? 'Private' : profile.institutionType
  );
  const [category, setCategory] = useState<InstitutionCategory>(defaultCategory);
  const [state, setState] = useState(
    profile.preferredState !== 'All' && ALL_STATES.includes(profile.preferredState)
      ? profile.preferredState
      : 'Lagos'
  );
  const [city, setCity] = useState('');
  const [foundedYearInput, setFoundedYearInput] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [portalUrl, setPortalUrl] = useState('');
  const [internalFloor, setInternalFloor] = useState<number>(defaultFloor);
  const [courseName, setCourseName] = useState('');
  const [faculty, setFaculty] = useState('');
  const [degree, setDegree] = useState(
    defaultCategory === 'Polytechnic' ? 'ND' : defaultCategory === 'COE' ? 'NCE' : 'B.Sc'
  );
  const [durationYears, setDurationYears] = useState<number>(
    defaultCategory === 'Polytechnic' ? 2 : defaultCategory === 'COE' ? 3 : 4
  );
  const [deptCutoff, setDeptCutoff] = useState<number>(defaultFloor);
  const [utmeSubjects, setUtmeSubjects] = useState<[SubjectCode, SubjectCode, SubjectCode]>([
    profile.utmeSubjects[0] ?? 'MTH',
    profile.utmeSubjects[1] ?? 'PHY',
    profile.utmeSubjects[2] ?? 'CHM',
  ]);
  const [mandatoryOLevels, setMandatoryOLevels] = useState<string[]>([
    'English Language',
    'Mathematics',
  ]);
  const [maxSittings, setMaxSittings] = useState<1 | 2>(2);

  // Start at 0 (unknown / unset) instead of inventing fake fees!
  const [annualTuitionMin, setAnnualTuitionMin] = useState<number>(0);
  const [annualTuitionMax, setAnnualTuitionMax] = useState<number>(0);
  const [courseTuitionOverride, setCourseTuitionOverride] = useState<number>(0);
  const [acceptanceFee, setAcceptanceFee] = useState<number>(0);
  const [hostelFee, setHostelFee] = useState<number>(0);
  const [offCampusLiving, setOffCampusLiving] = useState<number>(0);
  const [formFee, setFormFee] = useState<number>(0);
  const [openingWindow, setOpeningWindow] = useState('');
  const [screeningNote, setScreeningNote] = useState('');
  const [feeNotes, setFeeNotes] = useState('');
  const [directEntryNote, setDirectEntryNote] = useState('');
  const [specialWaivers, setSpecialWaivers] = useState<string[]>([]);
  const [calendarStability, setCalendarStability] = useState<CalendarStability>('Moderate');
  const [calendarNote, setCalendarNote] = useState('');
  const [hostelAvailability, setHostelAvailability] = useState<HostelAvailability>('Balloting / Limited');
  const [hostelNote, setHostelNote] = useState('');
  const [lastVerifiedCycle, setLastVerifiedCycle] = useState('Manual Entry');
  const [nucStatus, setNucStatus] = useState<'Full Accreditation' | 'Interim Accreditation'>('Full Accreditation');

  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<LookupResponse | null>(null);
  const [groundedSources, setGroundedSources] = useState<{ title: string; url: string }[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const directorySuggestions = useMemo(() => {
    const q = directoryQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return NIGERIA_SCHOOL_DIRECTORY.filter((entry) =>
      `${entry.name} ${entry.shortName} ${entry.state} ${entry.ownership} ${entry.category}`
        .toLowerCase()
        .includes(q)
    ).slice(0, 6);
  }, [directoryQuery]);

  const handlePickSchool = (entry: NigerianSchoolEntry) => {
    setName(entry.name);
    setShortName(entry.shortName);
    setOwnership(entry.ownership);
    setCategory(entry.category);
    setState(entry.state);
    setInternalFloor(entry.defaultInternalFloor);
    setDeptCutoff((prev) =>
      Math.max(entry.defaultInternalFloor, entry.category === 'University' ? prev : 120)
    );
    if (entry.category === 'Polytechnic') {
      setDegree('ND');
      setDurationYears(2);
    } else if (entry.category === 'COE') {
      setDegree('NCE');
      setDurationYears(3);
    } else {
      setDegree((prev) => (prev === 'ND' || prev === 'NCE' ? 'B.Sc' : prev));
      setDurationYears((prev) => (prev < 4 ? 4 : prev));
    }
    setDirectoryQuery('');
  };

  const handleLiveLookup = async () => {
    const targetName = name.trim() || directoryQuery.trim();
    if (targetName.length < 2) {
      setLookupError('Enter an institution name first (e.g., Achievers University, Owo).');
      return;
    }

    setLookupLoading(true);
    setLookupError(null);
    setFormError(null);

    try {
      const res = await fetch('/api/lookup-university', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          universityName: targetName,
          courseName: courseName.trim(),
        }),
      });
      const data = (await res.json()) as LookupResponse & { error?: string };

      if (!res.ok) {
        setLookupError(
          data?.error || 'Could not retrieve live details for that institution. Please try again.'
        );
        return;
      }

      setLookupResult(data);
      setName(data.name || targetName);
      if (data.shortName) setShortName(data.shortName);
      if (data.ownership) setOwnership(data.ownership);
      if (data.category) setCategory(data.category);
      if (data.state && ALL_STATES.includes(data.state)) {
        setState(data.state);
      }
      if (data.city) setCity(data.city);
      if (data.foundedYear && data.foundedYear > 1900) {
        setFoundedYearInput(String(data.foundedYear));
      } else {
        setFoundedYearInput('');
      }
      setWebsiteUrl(data.websiteUrl || '');
      setPortalUrl(data.portalUrl || '');
      setNucStatus(data.nucStatus);
      setCalendarStability(data.calendarStability);
      setCalendarNote(data.calendarNote || '');
      setHostelAvailability(data.hostelAvailability);
      setHostelNote(data.hostelNote || '');
      setLastVerifiedCycle(data.lastVerifiedCycle || 'Live Web Lookup');
      setGroundedSources(Array.isArray(data.sources) ? data.sources : []);

      const natFloor = data.category === 'University' ? 150 : 100;
      if (typeof data.generalJambMinimum === 'number') {
        setInternalFloor(Math.max(natFloor, data.generalJambMinimum));
      } else {
        setInternalFloor(natFloor);
      }

      const tuitionMin = data.annualTuitionMinNgn ?? data.course?.annualTuitionOverrideNgn ?? 0;
      const tuitionMax = data.annualTuitionMaxNgn ?? data.course?.annualTuitionOverrideNgn ?? tuitionMin;
      setAnnualTuitionMin(tuitionMin);
      setAnnualTuitionMax(Math.max(tuitionMin, tuitionMax));
      setCourseTuitionOverride(data.course?.annualTuitionOverrideNgn ?? 0);
      setAcceptanceFee(data.acceptanceFeeNgn ?? 0);
      setHostelFee(data.hostelFeeNgn ?? 0);
      setOffCampusLiving(data.avgOffCampusLivingNgn ?? 0);
      setFormFee(data.formFeeNgn ?? 0);
      setOpeningWindow(data.openingWindow || '');
      setScreeningNote(data.screeningFormat || '');
      setFeeNotes(data.feeNotes || '');

      if (data.course) {
        if (data.course.name) setCourseName(data.course.name);
        if (data.course.faculty) setFaculty(data.course.faculty);
        if (data.course.degree) setDegree(data.course.degree);
        if (data.course.durationYears) setDurationYears(data.course.durationYears);
        if (typeof data.course.jambCutoff === 'number') {
          setDeptCutoff(Math.max(natFloor, data.course.jambCutoff));
        } else if (typeof data.generalJambMinimum === 'number') {
          setDeptCutoff(Math.max(natFloor, data.generalJambMinimum));
        }
        setMaxSittings(data.course.maxSittings === 1 ? 1 : 2);
        if (data.course.directEntry) setDirectEntryNote(data.course.directEntry);
        if (Array.isArray(data.course.specialWaivers)) {
          setSpecialWaivers(data.course.specialWaivers);
        }

        const mappedUtme = data.course.utmeSubjects
          .map(mapSubjectNameToCode)
          .filter((c): c is SubjectCode => c !== null && c !== 'ENG');
        const uniqueUtme = Array.from(new Set(mappedUtme));
        if (uniqueUtme.length === 3) {
          setUtmeSubjects([uniqueUtme[0], uniqueUtme[1], uniqueUtme[2]]);
        }

        if (Array.isArray(data.course.mandatoryOLevels) && data.course.mandatoryOLevels.length > 0) {
          const normalized = Array.from(
            new Set(data.course.mandatoryOLevels.map(normalizeOLevelName))
          ).filter(Boolean);
          setMandatoryOLevels(normalized);
        }
      }
      setDirectoryQuery('');
    } catch {
      setLookupError('Network error while looking up school details. Check your connection and retry.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleApplyTemplate = (tpl: CourseTemplate) => {
    setSelectedTemplate(tpl.id);
    if (tpl.id === 'custom') return;
    setCourseName(tpl.courseName);
    setFaculty(tpl.faculty);
    setDegree(
      category === 'Polytechnic' ? 'ND' : category === 'COE' ? 'NCE' : tpl.degree
    );
    setDurationYears(
      category === 'Polytechnic' ? 2 : category === 'COE' ? 3 : tpl.durationYears
    );
    setMaxSittings(tpl.maxSittings);
    setUtmeSubjects([...tpl.utmeSubjects]);
    setMandatoryOLevels([...tpl.mandatoryOLevels]);
    const floor = category === 'University' ? 150 : 100;
    setDeptCutoff(Math.max(floor, category === 'University' ? tpl.suggestedCutoff : 120));
  };

  const handleCategoryChange = (next: InstitutionCategory) => {
    setCategory(next);
    if (next === 'Polytechnic') {
      setInternalFloor((prev) => (prev > 160 ? 100 : prev));
      setDeptCutoff((prev) => (prev > 180 ? 120 : prev));
      setDegree('ND');
      setDurationYears(2);
    } else if (next === 'COE') {
      setInternalFloor((prev) => (prev > 160 ? 100 : prev));
      setDeptCutoff((prev) => (prev > 180 ? 110 : prev));
      setDegree('NCE');
      setDurationYears(3);
    } else {
      setInternalFloor((prev) => (prev < 150 ? 150 : prev));
      setDeptCutoff((prev) => (prev < 150 ? 180 : prev));
      setDegree((prev) => (prev === 'ND' || prev === 'NCE' ? 'B.Sc' : prev));
      setDurationYears((prev) => (prev < 4 ? 4 : prev));
    }
  };

  const handleToggleMandatoryOLevel = (subj: string) => {
    setMandatoryOLevels((prev) =>
      prev.includes(subj) ? prev.filter((s) => s !== subj) : [...prev, subj]
    );
  };

  const handleUtmeChange = (idx: 0 | 1 | 2, code: SubjectCode) => {
    setUtmeSubjects((prev) => {
      const next: [SubjectCode, SubjectCode, SubjectCode] = [...prev];
      next[idx] = code;
      return next;
    });
  };

  const duplicateUtmeWarning =
    new Set(utmeSubjects).size < 3
      ? 'Choose 3 distinct required UTME subjects for accurate checking.'
      : null;

  const { draftUniversity, draftCourse, liveEvaluation } = useMemo(() => {
    const nationalFloor = category === 'University' ? 150 : 100;
    const safeInternal = Math.max(nationalFloor, Math.min(400, Number(internalFloor) || nationalFloor));
    const safeCutoff = Math.max(nationalFloor, Math.min(400, Number(deptCutoff) || safeInternal));
    const safeMinTuition = Math.max(0, Number(annualTuitionMin) || 0);
    const safeMaxTuition = Math.max(safeMinTuition, Number(annualTuitionMax) || safeMinTuition);
    const safeCourseTuition = Math.max(0, Number(courseTuitionOverride) || 0);
    const safeAcceptance = Math.max(0, Number(acceptanceFee) || 0);
    const safeHostel = Math.max(0, Number(hostelFee) || 0);
    const safeOffCampus = Math.max(0, Number(offCampusLiving) || 0);
    const safeFormFee = Math.max(0, Number(formFee) || 0);
    const parsedYear = Number(foundedYearInput);
    const safeFoundedYear =
      Number.isFinite(parsedYear) && parsedYear >= 1900 && parsedYear <= new Date().getFullYear()
        ? Math.round(parsedYear)
        : 0;

    const resolvedName = name.trim() || 'Your Choice Institution';
    const resolvedShort = shortName.trim() || deriveShortName(resolvedName);
    const resolvedCourseName = courseName.trim() || 'Target Course';
    const zone = deriveZoneFromState(state);

    const aggCutoff = Math.min(
      85,
      Math.max(40, Number(((safeCutoff / 8) + 28).toFixed(1)))
    );

    const course: CourseRequirement = {
      id: `course-${slugify(resolvedCourseName)}`,
      name: resolvedCourseName,
      faculty: faculty.trim() || 'General Studies',
      degree:
        degree.trim() ||
        (category === 'Polytechnic' ? 'ND' : category === 'COE' ? 'NCE' : 'B.Sc'),
      durationYears: Math.max(1, Math.min(7, Number(durationYears) || 4)),
      competitiveness:
        safeCutoff >= 260
          ? 'Very High'
          : safeCutoff >= 220
          ? 'High'
          : safeCutoff >= 180
          ? 'Moderate'
          : 'Accessible',
      jambCutoff: safeCutoff,
      aggregateCutoff: category === 'University' ? aggCutoff : undefined,
      cutoffHistory: [
        { cycle: '2024/2025', score: Math.max(nationalFloor, safeCutoff - 5) },
        { cycle: '2025/2026', score: safeCutoff },
        { cycle: '2026/2027', score: safeCutoff },
      ],
      annualTuitionOverrideNgn: safeCourseTuition > 0 ? safeCourseTuition : undefined,
      utmeSubjects: utmeSubjects.map((c) => SUBJECT_NAMES[c]),
      oLevel: {
        mandatory: mandatoryOLevels,
        electiveGroups: [],
        maxSittings,
        notes:
          maxSittings === 1
            ? 'Requires 1 sitting for WAEC/NECO.'
            : 'Accepts maximum of 2 sittings.',
      },
      directEntry:
        directEntryNote.trim() ||
        (category === 'University'
          ? 'Verify Direct Entry requirements (A-Level / JUPEB / IJMB / ND / NCE) on the official portal.'
          : 'Verify transfer or direct entry options on the official portal.'),
      deRequirements:
        category === 'University'
          ? {
              acceptedPathways: ['A-Level / JUPEB', 'IJMB', 'ND Upper Credit', 'NCE'],
              minStanding: 'Minimum of Upper Credit / Merit in relevant subjects.',
            }
          : undefined,
      specialWaivers: specialWaivers.length > 0 ? specialWaivers : undefined,
      trapRules: [],
      admissionNote:
        screeningNote.trim() ||
        (lookupResult?.course?.admissionNote ?? 'Confirm final requirements on the official admissions portal.'),
    };

    const uni: University = {
      id: 'custom-preview',
      shortName: resolvedShort,
      name: resolvedName,
      category,
      ownership,
      state,
      city: city.trim() || state,
      zone,
      foundedYear: safeFoundedYear,
      nucStatus,
      calendarStability,
      calendarNote:
        calendarNote.trim() ||
        'Confirm current academic calendar directly on the official university portal.',
      hostelAvailability: safeHostel > 0 ? hostelAvailability : 'Off-Campus Only',
      hostelNote:
        hostelNote.trim() ||
        (safeHostel > 0
          ? 'On-campus hostel fee recorded.'
          : 'Hostel fee not entered — verify on official portal.'),
      websiteUrl: websiteUrl.trim(),
      jambNationalFloor: nationalFloor,
      generalJambMinimum: safeInternal,
      aggregateFormula:
        category === 'University'
          ? {
              type: 'utme_putme_50_50',
              label: '50% UTME (÷8) + 50% Post-UTME',
              utmeDivisor: 8,
              putmeWeightPct: 50,
              oLevelWeightPct: 0,
            }
          : undefined,
      costs: {
        annualTuitionMinNgn: safeMinTuition,
        annualTuitionMaxNgn: safeMaxTuition,
        acceptanceFeeNgn: safeAcceptance,
        hostelFeeNgn: safeHostel,
        avgOffCampusLivingNgn: safeOffCampus,
        notes:
          feeNotes.trim() ||
          (lookupResult
            ? 'Retrieved from live web sources; confirm current fee schedule before payment.'
            : 'Fees entered manually; verify official schedule before payment.'),
      },
      postUtme: {
        status: 'Not Out',
        openingWindow: openingWindow.trim() || 'Verify on official portal',
        formFeeNgn: safeFormFee,
        screeningFormat: screeningNote.trim() || 'Verify screening format on official portal',
        portalUrl: portalUrl.trim() || websiteUrl.trim(),
      },
      last_verified_cycle: lastVerifiedCycle,
      groundedSources: groundedSources.length > 0 ? groundedSources : undefined,
      courses: [course],
    };

    return {
      draftUniversity: uni,
      draftCourse: course,
      liveEvaluation: evaluateEligibility(uni, course, profile),
    };
  }, [
    category,
    internalFloor,
    deptCutoff,
    annualTuitionMin,
    annualTuitionMax,
    courseTuitionOverride,
    acceptanceFee,
    hostelFee,
    offCampusLiving,
    formFee,
    foundedYearInput,
    name,
    shortName,
    courseName,
    faculty,
    degree,
    durationYears,
    state,
    city,
    ownership,
    nucStatus,
    calendarStability,
    calendarNote,
    hostelAvailability,
    hostelNote,
    websiteUrl,
    portalUrl,
    openingWindow,
    feeNotes,
    directEntryNote,
    specialWaivers,
    lastVerifiedCycle,
    groundedSources,
    lookupResult,
    utmeSubjects,
    mandatoryOLevels,
    maxSittings,
    screeningNote,
    profile,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Enter your choice institution name.');
      return;
    }
    if (!courseName.trim()) {
      setFormError('Enter the course name you want to check.');
      return;
    }
    if (new Set(utmeSubjects).size < 3) {
      setFormError('Select 3 distinct UTME subjects required for this course.');
      return;
    }
    setFormError(null);

    const stamp = Date.now();
    const finalCourse: CourseRequirement = {
      ...draftCourse,
      id: `course-${slugify(courseName)}-${stamp}`,
    };
    const finalUni: University = {
      ...draftUniversity,
      id: `custom-${slugify(name)}-${stamp}`,
      courses: [finalCourse],
    };

    onAddUniversity(finalUni, finalCourse.id);
  };

  const statusMeta = (() => {
    switch (liveEvaluation.status) {
      case 'Eligible':
        return {
          icon: CheckCircle2,
          color: 'text-[#046A38] dark:text-emerald-400',
          box: 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30',
        };
      case 'Borderline':
        return {
          icon: AlertTriangle,
          color: 'text-amber-700 dark:text-amber-400',
          box: 'border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30',
        };
      case 'Subject Trap':
        return {
          icon: ShieldAlert,
          color: 'text-red-700 dark:text-red-400',
          box: 'border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30',
        };
      case 'Over Budget':
        return {
          icon: Wallet,
          color: 'text-amber-700 dark:text-amber-400',
          box: 'border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30',
        };
      default:
        return {
          icon: XCircle,
          color: 'text-red-700 dark:text-red-400',
          box: 'border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30',
        };
    }
  })();
  const StatusIcon = statusMeta.icon;
  const activeTraps = liveEvaluation.traps.filter(
    (t) => !(t.code === 'SCORE_BELOW_CUTOFF' && t.severity === 'WARNING')
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-university-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171A] text-neutral-900 dark:text-neutral-100">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171A] px-5 py-4">
          <div>
            <h2 id="add-university-title" className="text-base font-semibold">
              Add Missing School &amp; Real Breakdown Lookup
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
              Profile: {profile.admissionMode === 'DIRECT_ENTRY' ? `${profile.deQualification} (DE)` : `UTME ${profile.jambScore}`} · {profile.sittings} sitting{profile.sittings === 2 ? 's' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0 min-h-[38px] min-w-[38px] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Quick Lookup Action Bar */}
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0B0D0F] p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  Fetch real school breakdown online
                </h3>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Enter any Nigerian school + course below, then pull its real founding year, tuition fees, admission form fee, cut-off, and subject requirements from live web sources.
                </p>
              </div>
              <button
                type="button"
                disabled={lookupLoading}
                onClick={() => void handleLiveLookup()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] dark:bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
              >
                {lookupLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    Looking up...
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                    Look up real breakdown
                  </>
                )}
              </button>
            </div>

            {lookupError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                {lookupError}
              </div>
            )}

            {lookupResult && (
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171A] p-3.5 space-y-3 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                  <div>
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {lookupResult.name}
                      {lookupResult.shortName ? ` (${lookupResult.shortName})` : ''}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {lookupResult.ownership ?? ownership} {lookupResult.category} · {lookupResult.city || lookupResult.state}, {lookupResult.state || state} ·{' '}
                      <strong className="text-neutral-800 dark:text-neutral-200">
                        {lookupResult.foundedYear ? `Founded ${lookupResult.foundedYear}` : 'Founding year not published'}
                      </strong>
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-[#046A38] dark:text-emerald-400">
                    {lookupResult.lastVerifiedCycle}
                  </span>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
                  <div>
                    <dt className="text-neutral-500 dark:text-neutral-400">Annual tuition</dt>
                    <dd className="mt-0.5 font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                      {courseTuitionOverride > 0
                        ? formatNgn(courseTuitionOverride)
                        : annualTuitionMin > 0
                        ? `${formatNgnCompact(annualTuitionMin)}${annualTuitionMax > annualTuitionMin ? `–${formatNgnCompact(annualTuitionMax)}` : ''}`
                        : 'Not published'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500 dark:text-neutral-400">Admission form</dt>
                    <dd className="mt-0.5 font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                      {formFee > 0 ? formatNgn(formFee) : 'Not published'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500 dark:text-neutral-400">Acceptance fee</dt>
                    <dd className="mt-0.5 font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                      {acceptanceFee > 0 ? formatNgn(acceptanceFee) : 'Not published'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500 dark:text-neutral-400">Hostel fee</dt>
                    <dd className="mt-0.5 font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                      {hostelFee > 0 ? formatNgn(hostelFee) : 'Not published'}
                    </dd>
                  </div>
                </dl>

                {lookupResult.feeNotes && (
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                    {lookupResult.feeNotes}
                  </p>
                )}

                {groundedSources.length > 0 && (
                  <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1">
                    <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      Web sources:
                    </span>
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {groundedSources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[#046A38] dark:text-emerald-400 hover:underline"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span className="max-w-[200px] truncate">{src.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Live Qualification Preview */}
          <div className={`rounded-xl border p-4 ${statusMeta.box}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className={`inline-flex items-center gap-1.5 text-sm font-bold ${statusMeta.color}`}>
                <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                Live check: {liveEvaluation.status}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                {profile.admissionMode === 'UTME' && (
                  <span>
                    Margin:{' '}
                    <strong
                      className={
                        liveEvaluation.scoreMargin >= 0
                          ? 'text-[#046A38] dark:text-emerald-400'
                          : 'text-red-700 dark:text-red-400'
                      }
                    >
                      {liveEvaluation.scoreMargin >= 0
                        ? `+${liveEvaluation.scoreMargin}`
                        : liveEvaluation.scoreMargin}
                    </strong>
                  </span>
                )}
                <span>
                  {annualTuitionMin > 0 || courseTuitionOverride > 0
                    ? `Est. 1st yr: ${formatNgnCompact(liveEvaluation.estimatedFirstYearCostNgn)}`
                    : 'Fees not set yet'}
                </span>
                {liveEvaluation.aggregate?.requiredPostUtmePct !== null &&
                  liveEvaluation.aggregate?.requiredPostUtmePct !== undefined && (
                    <span>
                      Need{' '}
                      {liveEvaluation.aggregate.requiredPostUtmePct > 100
                        ? '>100%'
                        : `${liveEvaluation.aggregate.requiredPostUtmePct}%`}{' '}
                      Post-UTME
                    </span>
                  )}
              </div>
            </div>
            <p className="mt-1.5 text-xs text-neutral-800 dark:text-neutral-200">
              {liveEvaluation.summaryReason}
            </p>
            {activeTraps.length > 0 && (
              <ul className="mt-2 pt-2 border-t border-neutral-200/70 dark:border-neutral-700/70 space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
                {activeTraps.slice(0, 4).map((trap, i) => (
                  <li key={i} className="leading-relaxed">
                    • {trap.message}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {formError}
            </div>
          )}

          {/* Institution Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              1. Institution details
            </h3>

            {/* Quick-pick from accredited directory */}
            <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-[#0B0D0F] p-3 space-y-2">
              <label
                htmlFor="directory-quick-search"
                className="block text-[11px] font-medium text-neutral-600 dark:text-neutral-400"
              >
                Quick-pick from {NIGERIA_SCHOOL_DIRECTORY.length}+ accredited Nigerian schools (e.g. Achievers, FUTO, Bowen)
              </label>
              <input
                id="directory-quick-search"
                type="text"
                value={directoryQuery}
                onChange={(e) => setDirectoryQuery(e.target.value)}
                placeholder="Type school name or acronym"
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#14171A] px-3 py-2 text-xs min-h-[38px]"
              />
              {directorySuggestions.length > 0 && (
                <div className="divide-y divide-neutral-200 dark:divide-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14171A] overflow-hidden">
                  {directorySuggestions.map((entry) => (
                    <button
                      key={`${entry.shortName}-${entry.state}`}
                      type="button"
                      onClick={() => handlePickSchool(entry)}
                      className="w-full text-left px-3 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-800/70 transition-colors flex flex-wrap items-baseline justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                        {entry.name} ({entry.shortName})
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {entry.ownership} {entry.category} · {entry.state}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">
                  Institution name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Achievers University, Owo"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Short name</label>
                <input
                  type="text"
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value)}
                  placeholder={name.trim() ? deriveShortName(name) : 'e.g., AUO'}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Founded year</label>
                <input
                  type="number"
                  min={1900}
                  max={new Date().getFullYear()}
                  value={foundedYearInput}
                  onChange={(e) => setFoundedYearInput(e.target.value)}
                  placeholder="e.g. 2007"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Ownership</label>
                <select
                  value={ownership}
                  onChange={(e) => setOwnership(e.target.value as InstitutionType)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-2 text-sm min-h-[42px]"
                >
                  <option value="Federal">Federal</option>
                  <option value="State">State</option>
                  <option value="Private">Private</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value as InstitutionCategory)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-2 text-sm min-h-[42px]"
                >
                  <option value="University">University</option>
                  <option value="Polytechnic">Polytechnic</option>
                  <option value="COE">COE</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">State</label>
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-2 text-sm min-h-[42px]"
                >
                  {ALL_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  School min UTME
                </label>
                <input
                  type="number"
                  min={category === 'University' ? 150 : 100}
                  max={400}
                  value={internalFloor}
                  onChange={(e) => setInternalFloor(Number(e.target.value))}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
                />
              </div>
            </div>
          </div>

          {/* Course & Quick Template */}
          <div className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                2. Course &amp; cut-off requirements
              </h3>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Quick-fill template:
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {COURSE_TEMPLATES.map((tpl) => {
                const active = selectedTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Course name *</label>
                <input
                  type="text"
                  required
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  placeholder="e.g., Nursing Science"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Degree</label>
                <input
                  type="text"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="B.Sc"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Dept. cut-off
                </label>
                <input
                  type="number"
                  min={category === 'University' ? 150 : 100}
                  max={400}
                  value={deptCutoff}
                  onChange={(e) => setDeptCutoff(Number(e.target.value))}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Faculty (optional)</label>
                <input
                  type="text"
                  value={faculty}
                  onChange={(e) => setFaculty(e.target.value)}
                  placeholder="e.g., College of Health Sciences"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Max O-Level sittings
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {([1, 2] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setMaxSittings(s)}
                      className={`rounded-lg border py-2 text-xs font-semibold min-h-[42px] transition-colors ${
                        maxSittings === s
                          ? 'border-[#046A38] dark:border-emerald-500 bg-[#046A38] dark:bg-emerald-600 text-white'
                          : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {s} {s === 1 ? 'sitting' : 'sittings'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* UTME & O-Level Requirements */}
          <div className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              3. Required UTME subjects (Use of English is compulsory)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {([0, 1, 2] as const).map((idx) => (
                <select
                  key={idx}
                  aria-label={`Required UTME subject ${idx + 1}`}
                  value={utmeSubjects[idx]}
                  onChange={(e) => handleUtmeChange(idx, e.target.value as SubjectCode)}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-2.5 py-2 text-sm min-h-[42px]"
                >
                  {UTME_ELECTIVE_CODES.map((code) => (
                    <option key={code} value={code}>
                      {SUBJECT_NAMES[code]}
                    </option>
                  ))}
                </select>
              ))}
            </div>
            {duplicateUtmeWarning && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                {duplicateUtmeWarning}
              </p>
            )}

            <div className="pt-2">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <span className="text-xs font-medium">
                  Mandatory O-Level credit subjects (C6 or better)
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                  {mandatoryOLevels.length} selected
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {OLEVEL_OPTIONS.map((subj) => {
                  const checked = mandatoryOLevels.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => handleToggleMandatoryOLevel(subj)}
                      className={`rounded-md border px-2 py-1 text-xs transition-colors ${
                        checked
                          ? 'border-[#046A38] dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-[#046A38] dark:text-emerald-300 font-medium'
                          : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Real Fees & Admission Form Breakdown */}
          <div className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              4. Fees &amp; admission form breakdown (NGN — leave 0 if unknown)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Annual tuition (₦)</label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={courseTuitionOverride || annualTuitionMin}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setAnnualTuitionMin(val);
                    setCourseTuitionOverride(val);
                    setAnnualTuitionMax((prev) => Math.max(prev, val));
                  }}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Admission form (₦)</label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={formFee}
                  onChange={(e) => setFormFee(Number(e.target.value))}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Acceptance fee (₦)</label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={acceptanceFee}
                  onChange={(e) => setAcceptanceFee(Number(e.target.value))}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Hostel fee (₦)</label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={hostelFee}
                  onChange={(e) => setHostelFee(Number(e.target.value))}
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm font-mono tabular-nums min-h-[42px]"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Admission window (optional)
                </label>
                <input
                  type="text"
                  value={openingWindow}
                  onChange={(e) => setOpeningWindow(e.target.value)}
                  placeholder="e.g., May – October 2026"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Post-UTME / screening format (optional)
                </label>
                <input
                  type="text"
                  value={screeningNote}
                  onChange={(e) => setScreeningNote(e.target.value)}
                  placeholder="e.g., Online screening or CBT"
                  className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#0B0D0F] px-3 py-2 text-sm min-h-[42px]"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-300 dark:border-neutral-700 px-4 py-2.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] dark:bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#03542C] dark:hover:bg-emerald-500 transition-colors min-h-[40px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Save &amp; View Full Breakdown
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
