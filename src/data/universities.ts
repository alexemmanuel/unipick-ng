import {
  CourseRequirement,
  University,
  UniversityDatasetMeta,
} from '../types/university';

/**
 * Reusable course templates tailored to real Nigerian JAMB/NUC requirements.
 * Each university customizes cut-off marks, history, and tuition overrides.
 */
function makeCourse(
  id: string,
  overrides: Omit<CourseRequirement, 'id'>
): CourseRequirement {
  return { id, ...overrides };
}

function medicineCourse(
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; maxSittings?: 1 | 2; note?: string; de?: string }
): CourseRequirement {
  return makeCourse('medicine-surgery', {
    name: 'Medicine and Surgery',
    faculty: 'College of Medicine',
    degree: 'MBBS',
    durationYears: 6,
    competitiveness: 'Very High',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Biology', 'Chemistry', 'Physics'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Biology', 'Chemistry', 'Physics'],
      electiveGroups: [],
      maxSittings: opts?.maxSittings ?? 1,
      notes: 'Strict one-sitting policy for merit consideration at most federal medical schools.',
    },
    directEntry:
      opts?.de ??
      'First Class / Second Class Upper in Anatomy, Physiology, Biochemistry, or JUPEB/A-Level with minimum 13–15 points in Biology, Chemistry, and Physics.',
    trapRules: [
      {
        requiredSubject: 'Biology',
        commonWrongSubs: ['Agricultural Science', 'Health Science'],
        reason:
          'Medicine requires Biology at credit level (C6+) and in UTME. Substituting Agricultural Science or Health Science triggers automatic disqualification.',
      },
      {
        requiredSubject: 'Chemistry',
        reason:
          'Chemistry is strictly compulsory for Medicine & Surgery across all NUC-accredited medical colleges.',
      },
      {
        requiredSubject: 'Physics',
        reason:
          'Physics is mandatory alongside Biology and Chemistry; lacking a credit pass disqualifies your JAMB application immediately.',
      },
    ],
    admissionNote: opts?.note,
  });
}

function compSciCourse(
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; name?: string; id?: string; note?: string }
): CourseRequirement {
  return makeCourse(opts?.id ?? 'computer-science', {
    name: opts?.name ?? 'Computer Science',
    faculty: 'Computing & Informatics',
    degree: 'B.Sc',
    durationYears: 4,
    competitiveness: cutoff >= 260 ? 'Very High' : cutoff >= 230 ? 'High' : 'Moderate',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
      electiveGroups: [
        {
          label: 'One Science / Technical subject',
          options: ['Biology', 'Further Mathematics', 'Data Processing', 'Computer Studies', 'Technical Drawing', 'Agricultural Science'],
        },
      ],
      maxSittings: 2,
      notes: 'Some universities accept Economics in place of Chemistry, though Physics + Mathematics remain non-negotiable.',
    },
    directEntry:
      'A-Level/JUPEB passes in Mathematics and Physics, or Upper Credit ND/HND in Computer Science or Software Engineering.',
    trapRules: [
      {
        requiredSubject: 'Mathematics',
        reason:
          'Computer Science strictly requires credit in Mathematics. Without Mathematics at C6 or better, candidates cannot pass central CAPS screening.',
      },
      {
        requiredSubject: 'Physics',
        commonWrongSubs: ['Biology', 'Economics', 'Geography'],
        reason:
          'Most Nigerian universities disqualify Computer Science candidates missing Physics. Selecting Biology or Economics without Physics forfeits the slot.',
      },
    ],
    admissionNote: opts?.note,
  });
}

function lawCourse(
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; maxSittings?: 1 | 2; note?: string }
): CourseRequirement {
  return makeCourse('law', {
    name: 'Law',
    faculty: 'Faculty of Law',
    degree: 'LL.B',
    durationYears: 5,
    competitiveness: 'Very High',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Literature in English', 'Government', 'CRS'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Literature in English'],
      electiveGroups: [
        {
          label: 'Two Arts / Social Science subjects',
          options: ['Government', 'CRS', 'IRS', 'History', 'Economics', 'Civic Education', 'Yoruba', 'Igbo', 'Hausa'],
        },
      ],
      maxSittings: opts?.maxSittings ?? 2,
      notes: 'Literature in English is mandatory in both O-Level and UTME. CRS/IRS or Government are standard UTME pairs.',
    },
    directEntry:
      'JUPEB/IJMB/A-Level passes in Literature in English and two Arts/Social Science subjects, or Second Class Upper degree in Arts/Humanities.',
    trapRules: [
      {
        requiredSubject: 'Literature in English',
        commonWrongSubs: ['English Language alone', 'Civic Education', 'History'],
        reason:
          'Law disqualifies candidates without Literature in English. English Language alone does NOT satisfy the Literature requirement.',
      },
      {
        requiredSubject: 'English Language',
        reason:
          'A credit pass in English Language (C6+) is compulsory for admission into every Nigerian Faculty of Law.',
      },
    ],
    admissionNote: opts?.note,
  });
}

function accountingCourse(
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; note?: string }
): CourseRequirement {
  return makeCourse('accounting', {
    name: 'Accounting',
    faculty: 'Management Sciences',
    degree: 'B.Sc',
    durationYears: 4,
    competitiveness: cutoff >= 250 ? 'High' : 'Moderate',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Mathematics', 'Economics', 'Financial Accounting'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Economics'],
      electiveGroups: [
        {
          label: 'Two Commercial / Social Science subjects',
          options: ['Financial Accounting', 'Commerce', 'Government', 'Geography', 'Data Processing'],
        },
      ],
      maxSittings: 2,
    },
    directEntry:
      'ICAN/ATS foundation or JUPEB/IJMB passes in Economics, Accounting, and Mathematics, or Upper Credit ND in Accounting.',
    trapRules: [
      {
        requiredSubject: 'Mathematics',
        reason:
          'Accounting requires credit in Mathematics. D7/E8/F9 leads to immediate disqualification regardless of UTME score.',
      },
      {
        requiredSubject: 'Economics',
        commonWrongSubs: ['Civic Education', 'Marketing'],
        reason:
          'Economics is mandatory in O-Level and UTME for Accounting; missing it commonly blocks CAPS admission offers.',
      },
    ],
    admissionNote: opts?.note,
  });
}

function economicsCourse(
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; note?: string }
): CourseRequirement {
  return makeCourse('economics', {
    name: 'Economics',
    faculty: 'Social Sciences',
    degree: 'B.Sc',
    durationYears: 4,
    competitiveness: cutoff >= 250 ? 'High' : 'Moderate',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Mathematics', 'Economics', 'Government'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Economics'],
      electiveGroups: [
        {
          label: 'Two Arts / Social Science / Commercial subjects',
          options: ['Government', 'Financial Accounting', 'Commerce', 'Geography', 'Literature in English', 'History'],
        },
      ],
      maxSittings: 2,
    },
    directEntry:
      'A-Level/JUPEB passes in Economics and Mathematics plus one social science subject, or Upper Credit ND in Banking/Finance.',
    trapRules: [
      {
        requiredSubject: 'Mathematics',
        commonWrongSubs: ['Civic Education'],
        reason:
          'Economics programs require Mathematics at both O-Level credit and UTME level. Omitting Mathematics is a frequent disqualifier.',
      },
      {
        requiredSubject: 'Economics',
        reason:
          'A credit pass in Economics is required for admission into B.Sc Economics.',
      },
    ],
    admissionNote: opts?.note,
  });
}

function engineeringCourse(
  id: string,
  name: string,
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; note?: string }
): CourseRequirement {
  return makeCourse(id, {
    name,
    faculty: 'Faculty of Engineering',
    degree: 'B.Eng',
    durationYears: 5,
    competitiveness: cutoff >= 255 ? 'Very High' : cutoff >= 225 ? 'High' : 'Moderate',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
      electiveGroups: [
        {
          label: 'One Science / Technical subject',
          options: ['Further Mathematics', 'Technical Drawing', 'Biology', 'Agricultural Science', 'Geography'],
        },
      ],
      maxSittings: 2,
    },
    directEntry:
      'A-Level/JUPEB passes in Physics, Chemistry, and Mathematics, or Upper Credit ND in the corresponding Engineering discipline.',
    trapRules: [
      {
        requiredSubject: 'Physics',
        commonWrongSubs: ['Biology', 'Technical Drawing'],
        reason:
          'Physics is compulsory for all COREN-accredited B.Eng programs. Substituting Technical Drawing or Biology triggers automatic disqualification.',
      },
      {
        requiredSubject: 'Chemistry',
        reason:
          'Chemistry is strictly required for Engineering admission in both UTME and O-Level across Nigerian universities.',
      },
      {
        requiredSubject: 'Mathematics',
        reason:
          'Mathematics at credit level (C6+) is non-negotiable for all Engineering tracks.',
      },
    ],
    admissionNote: opts?.note,
  });
}

function nursingCourse(
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; note?: string }
): CourseRequirement {
  return makeCourse('nursing-science', {
    name: 'Nursing Science',
    faculty: 'Allied Health Sciences',
    degree: 'B.NSc',
    durationYears: 5,
    competitiveness: 'Very High',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Biology', 'Chemistry', 'Physics'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Biology', 'Chemistry', 'Physics'],
      electiveGroups: [],
      maxSittings: 1,
      notes: 'Competitive cut-offs have surged; most schools strictly prefer one sitting.',
    },
    directEntry:
      'Registered Nurse (RN) certificate plus credit passes in core science subjects, or JUPEB/A-Level in Biology, Chemistry, and Physics.',
    trapRules: [
      {
        requiredSubject: 'Biology',
        commonWrongSubs: ['Health Science', 'Agricultural Science'],
        reason:
          'Nursing Science requires Biology (C6+) and will reject Health Science or Agricultural Science substitutions.',
      },
      {
        requiredSubject: 'Physics',
        reason:
          'Physics is mandatory for B.NSc screening alongside Chemistry and Biology.',
      },
    ],
    admissionNote: opts?.note,
  });
}

function pharmacyCourse(
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; note?: string }
): CourseRequirement {
  return makeCourse('pharmacy', {
    name: 'Pharmacy',
    faculty: 'Faculty of Pharmacy',
    degree: 'Pharm.D',
    durationYears: 6,
    competitiveness: 'Very High',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Biology', 'Chemistry', 'Physics'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Biology', 'Chemistry', 'Physics'],
      electiveGroups: [],
      maxSittings: 1,
    },
    directEntry:
      'A-Level/JUPEB passes in Biology, Chemistry, and Physics, or First Class/Second Class Upper in Pharmacology/Biochemistry.',
    trapRules: [
      {
        requiredSubject: 'Chemistry',
        reason:
          'Pharmacy requires strong credit passes in Chemistry, Biology, and Physics; lacking Chemistry causes instant disqualification.',
      },
      {
        requiredSubject: 'Biology',
        commonWrongSubs: ['Agricultural Science'],
        reason:
          'Biology is compulsory for Pharmacy; Agricultural Science is not accepted as a replacement.',
      },
    ],
    admissionNote: opts?.note,
  });
}

function massCommCourse(
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; note?: string }
): CourseRequirement {
  return makeCourse('mass-communication', {
    name: 'Mass Communication',
    faculty: 'Communication & Media',
    degree: 'B.Sc',
    durationYears: 4,
    competitiveness: cutoff >= 245 ? 'High' : 'Moderate',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Literature in English', 'Government', 'Economics'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Literature in English'],
      electiveGroups: [
        {
          label: 'Two Arts / Social Science subjects',
          options: ['Government', 'CRS', 'IRS', 'Economics', 'History', 'Civic Education', 'Commerce'],
        },
      ],
      maxSittings: 2,
    },
    directEntry:
      'Upper Credit ND in Mass Communication or JUPEB/A-Level passes in Literature in English and Government/CRS.',
    trapRules: [
      {
        requiredSubject: 'Literature in English',
        commonWrongSubs: ['Civic Education', 'Government'],
        reason:
          'Many top universities (e.g. UNILAG, UI, LASU) disqualify Mass Communication candidates missing Literature in English.',
      },
      {
        requiredSubject: 'English Language',
        reason:
          'Credit pass in English Language (C6+) is compulsory for Mass Communication.',
      },
    ],
    admissionNote: opts?.note,
  });
}

function biochemistryCourse(
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; note?: string }
): CourseRequirement {
  return makeCourse('biochemistry', {
    name: 'Biochemistry',
    faculty: 'Life Sciences',
    degree: 'B.Sc',
    durationYears: 4,
    competitiveness: 'Moderate',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Biology', 'Chemistry', 'Physics'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Biology', 'Chemistry', 'Physics'],
      electiveGroups: [],
      maxSittings: 2,
    },
    directEntry:
      'A-Level/JUPEB passes in Chemistry and Biology/Physics, or Upper Credit ND in Science Laboratory Technology.',
    trapRules: [
      {
        requiredSubject: 'Chemistry',
        reason:
          'Chemistry is strictly compulsory for Biochemistry at both O-Level and UTME levels.',
      },
      {
        requiredSubject: 'Biology',
        reason:
          'Biology is required for Biochemistry; omitting it leads to disqualification during departmental clearance.',
      },
    ],
    admissionNote: opts?.note,
  });
}

function architectureCourse(
  cutoff: number,
  hist: [number, number, number],
  opts?: { tuition?: number; note?: string }
): CourseRequirement {
  return makeCourse('architecture', {
    name: 'Architecture',
    faculty: 'Environmental Sciences',
    degree: 'B.Sc',
    durationYears: 4,
    competitiveness: cutoff >= 245 ? 'High' : 'Moderate',
    jambCutoff: cutoff,
    cutoffHistory: [
      { cycle: '2024/2025', score: hist[0] },
      { cycle: '2025/2026', score: hist[1] },
      { cycle: '2026/2027', score: hist[2] },
    ],
    annualTuitionOverrideNgn: opts?.tuition,
    utmeSubjects: ['English Language', 'Mathematics', 'Physics', 'Geography'],
    oLevel: {
      mandatory: ['English Language', 'Mathematics', 'Physics'],
      electiveGroups: [
        {
          label: 'Two Technical / Science / Design subjects',
          options: ['Chemistry', 'Technical Drawing', 'Visual Arts', 'Geography', 'Biology', 'Economics'],
        },
      ],
      maxSittings: 2,
    },
    directEntry:
      'Upper Credit ND in Architecture or A-Level/JUPEB passes in Mathematics and Physics plus Technical Drawing or Visual Arts.',
    trapRules: [
      {
        requiredSubject: 'Physics',
        commonWrongSubs: ['Visual Arts alone'],
        reason:
          'Physics is mandatory for Architecture; strong drawing subjects do not waive the Physics credit requirement.',
      },
      {
        requiredSubject: 'Mathematics',
        reason:
          'Credit pass in Mathematics is strictly required for Architecture admission.',
      },
    ],
    admissionNote: opts?.note,
  });
}

const SEED_UNIVERSITIES_RAW: University[] = [
  // 1. UI (Federal - South-West)
  {
    id: 'ui-ibadan',
    shortName: 'UI',
    name: 'University of Ibadan',
    ownership: 'Federal',
    state: 'Oyo',
    city: 'Ibadan',
    zone: 'South-West',
    foundedYear: 1948,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Steady post-2023 recovery; occasional ASUU-linked delays remain possible across federal schools.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Priority given to 100L and final-year students; strong off-campus options around Agbowo and Orogun.',
    websiteUrl: 'https://ui.edu.ng',
    catchmentStates: ['Oyo', 'Ogun', 'Ondo', 'Osun', 'Ekiti', 'Lagos'],
    generalJambMinimum: 200,
    costs: {
      annualTuitionMinNgn: 85000,
      annualTuitionMaxNgn: 185000,
      acceptanceFeeNgn: 50000,
      hostelFeeNgn: 60000,
      avgOffCampusLivingNgn: 380000,
      notes: 'Federal tuition is free; figures cover mandatory levies, lab/studio charges, and medical fees.',
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-18',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'CBT Post-UTME Exam (50% UTME + 50% Post-UTME)',
      portalUrl: 'https://admissions.ui.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(310, [298, 305, 310], { tuition: 185000, note: 'Highest cut-off mark in Nigeria for merit slot.' }),
      compSciCourse(275, [262, 270, 275], { tuition: 145000 }),
      lawCourse(282, [272, 278, 282], { tuition: 120000, maxSittings: 1 }),
      pharmacyCourse(288, [276, 282, 288], { tuition: 165000 }),
      economicsCourse(262, [250, 256, 262], { tuition: 105000 }),
      engineeringCourse('mechanical-eng', 'Mechanical Engineering', 268, [255, 262, 268], { tuition: 155000 }),
      biochemistryCourse(242, [230, 236, 242], { tuition: 135000 }),
    ],
  },

  // 2. UNILAG (Federal - South-West)
  {
    id: 'unilag-lagos',
    shortName: 'UNILAG',
    name: 'University of Lagos',
    ownership: 'Federal',
    state: 'Lagos',
    city: 'Akoka, Lagos',
    zone: 'South-West',
    foundedYear: 1962,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Consistent academic calendar recently, though large urban enrollment requires tight registration discipline.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Competitive online balloting; off-campus rents in Akoka, Bariga, and Yaba are among the highest nationally.',
    websiteUrl: 'https://unilag.edu.ng',
    catchmentStates: ['Lagos', 'Ogun', 'Oyo', 'Ondo', 'Osun', 'Ekiti'],
    generalJambMinimum: 200,
    costs: {
      annualTuitionMinNgn: 116000,
      annualTuitionMaxNgn: 226000,
      acceptanceFeeNgn: 45000,
      hostelFeeNgn: 65000,
      avgOffCampusLivingNgn: 750000,
      notes: 'Annual obligatory charges vary between humanities, science/lab, and clinical programs.',
    },
    postUtme: {
      status: 'Closing Soon',
      deadlineDate: '2026-08-31',
      openingWindow: 'August 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online CBT (50% UTME + 30% Post-UTME + 20% O-Level)',
      portalUrl: 'https://applications.unilag.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(308, [296, 302, 308], { tuition: 226000 }),
      compSciCourse(282, [270, 276, 282], { tuition: 176000 }),
      lawCourse(288, [278, 284, 288], { tuition: 136000, maxSittings: 1 }),
      accountingCourse(268, [255, 262, 268], { tuition: 126000 }),
      massCommCourse(264, [252, 258, 264], { tuition: 126000 }),
      nursingCourse(292, [280, 286, 292], { tuition: 205000 }),
      engineeringCourse('civil-eng', 'Civil and Environmental Engineering', 265, [254, 260, 265], { tuition: 176000 }),
      architectureCourse(260, [248, 254, 260], { tuition: 170000 }),
    ],
  },

  // 3. OAU (Federal - South-West)
  {
    id: 'oau-ife',
    shortName: 'OAU',
    name: 'Obafemi Awolowo University',
    ownership: 'Federal',
    state: 'Osun',
    city: 'Ile-Ife',
    zone: 'South-West',
    foundedYear: 1961,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Prone to delays',
    calendarNote: 'Strong academic prestige, though historically more sensitive to industrial actions and semester extensions.',
    hostelAvailability: 'Guaranteed',
    hostelNote: 'One of the largest public campus hostel systems in Nigeria; affordable off-campus lodges in Lagere/Mayfair.',
    websiteUrl: 'https://oauife.edu.ng',
    catchmentStates: ['Osun', 'Oyo', 'Ogun', 'Ondo', 'Ekiti', 'Lagos'],
    generalJambMinimum: 200,
    costs: {
      annualTuitionMinNgn: 112000,
      annualTuitionMaxNgn: 195000,
      acceptanceFeeNgn: 30000,
      hostelFeeNgn: 32000,
      avgOffCampusLivingNgn: 300000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-12',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online Aptitude Test (50% UTME + 40% Post-UTME + 10% O-Level)',
      portalUrl: 'https://admissions.oauife.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(304, [292, 298, 304], { tuition: 195000 }),
      pharmacyCourse(282, [270, 276, 282], { tuition: 175000 }),
      lawCourse(284, [274, 280, 284], { tuition: 118000, maxSittings: 1 }),
      compSciCourse(270, [258, 265, 270], { tuition: 155000 }),
      engineeringCourse('electrical-eng', 'Electronic and Electrical Engineering', 268, [256, 262, 268], { tuition: 162000 }),
      accountingCourse(255, [242, 248, 255], { tuition: 112000 }),
      architectureCourse(252, [240, 246, 252], { tuition: 155000 }),
    ],
  },

  // 4. FUTA (Federal - South-West)
  {
    id: 'futa-akure',
    shortName: 'FUTA',
    name: 'Federal University of Technology, Akure',
    ownership: 'Federal',
    state: 'Ondo',
    city: 'Akure',
    zone: 'South-West',
    foundedYear: 1981,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Consistently among the fastest-running federal universities of technology in Nigeria.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Active student housing corridor in South Gate and North Gate with moderate annual rent.',
    websiteUrl: 'https://futa.edu.ng',
    catchmentStates: ['Ondo', 'Ekiti', 'Osun', 'Oyo', 'Ogun', 'Lagos'],
    generalJambMinimum: 180,
    costs: {
      annualTuitionMinNgn: 145000,
      annualTuitionMaxNgn: 215000,
      acceptanceFeeNgn: 50000,
      hostelFeeNgn: 48000,
      avgOffCampusLivingNgn: 290000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-25',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'O-Level + UTME Aggregate Screening (No CBT)',
      portalUrl: 'https://futa.edu.ng/admissions',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      compSciCourse(258, [246, 252, 258], { tuition: 175000 }),
      compSciCourse(254, [242, 248, 254], { id: 'software-engineering', name: 'Software Engineering', tuition: 185000 }),
      engineeringCourse('civil-eng', 'Civil Engineering', 240, [228, 234, 240], { tuition: 178000 }),
      engineeringCourse('mechanical-eng', 'Mechanical Engineering', 238, [226, 232, 238], { tuition: 178000 }),
      architectureCourse(244, [232, 238, 244], { tuition: 170000 }),
      biochemistryCourse(215, [202, 208, 215], { tuition: 155000 }),
    ],
  },

  // 5. UNILORIN (Federal - North-Central)
  {
    id: 'unilorin-ilorin',
    shortName: 'UNILORIN',
    name: 'University of Ilorin',
    ownership: 'Federal',
    state: 'Kwara',
    city: 'Ilorin',
    zone: 'North-Central',
    foundedYear: 1975,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Renowned for predictable, uninterrupted academic sessions and timely graduation cycles.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Mix of school hostels and private hostels inside campus plus affordable Tanke/Oke-Odo apartments.',
    websiteUrl: 'https://unilorin.edu.ng',
    catchmentStates: ['Kwara', 'Kogi', 'Niger', 'Benue', 'Plateau', 'Nasarawa', 'FCT Abuja'],
    generalJambMinimum: 180,
    costs: {
      annualTuitionMinNgn: 118000,
      annualTuitionMaxNgn: 210000,
      acceptanceFeeNgn: 25000,
      hostelFeeNgn: 55000,
      avgOffCampusLivingNgn: 260000,
    },
    postUtme: {
      status: 'Closing Soon',
      deadlineDate: '2026-08-29',
      openingWindow: 'July – August 2026',
      formFeeNgn: 2000,
      screeningFormat: 'CBT Post-UTME + O-Level Grading',
      portalUrl: 'https://portal.unilorin.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(295, [282, 289, 295], { tuition: 210000 }),
      nursingCourse(272, [258, 265, 272], { tuition: 185000 }),
      compSciCourse(255, [242, 249, 255], { tuition: 145000 }),
      lawCourse(268, [256, 262, 268], { tuition: 122000 }),
      accountingCourse(238, [225, 232, 238], { tuition: 118000 }),
      engineeringCourse('electrical-eng', 'Electrical and Electronics Engineering', 248, [235, 242, 248], { tuition: 155000 }),
      massCommCourse(236, [224, 230, 236], { tuition: 120000 }),
    ],
  },

  // 6. UNN (Federal - South-East)
  {
    id: 'unn-nsukka',
    shortName: 'UNN',
    name: 'University of Nigeria, Nsukka',
    ownership: 'Federal',
    state: 'Enugu',
    city: 'Nsukka',
    zone: 'South-East',
    foundedYear: 1955,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Historically solid calendar; medical/law campuses run at Enugu Campus (UNEC).',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'On-campus hostels available at Nsukka and Enugu campuses; low-cost student lodges nearby.',
    websiteUrl: 'https://unn.edu.ng',
    catchmentStates: ['Enugu', 'Anambra', 'Imo', 'Abia', 'Ebonyi'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 110000,
      annualTuitionMaxNgn: 195000,
      acceptanceFeeNgn: 30000,
      hostelFeeNgn: 40000,
      avgOffCampusLivingNgn: 270000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-20',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'O-Level + UTME Point Screening (60% UTME + 40% O-Level)',
      portalUrl: 'https://unnportal.unn.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(298, [285, 292, 298], { tuition: 195000, note: 'Clinical & Pre-clinical housed at Enugu Campus.' }),
      pharmacyCourse(276, [264, 270, 276], { tuition: 165000 }),
      lawCourse(278, [268, 273, 278], { tuition: 120000 }),
      nursingCourse(274, [260, 268, 274], { tuition: 175000 }),
      compSciCourse(248, [234, 242, 248], { tuition: 138000 }),
      engineeringCourse('mechanical-eng', 'Mechanical Engineering', 238, [224, 231, 238], { tuition: 145000 }),
      economicsCourse(228, [215, 222, 228], { tuition: 110000 }),
    ],
  },

  // 7. ABU Zaria (Federal - North-West)
  {
    id: 'abu-zaria',
    shortName: 'ABU',
    name: 'Ahmadu Bello University, Zaria',
    ownership: 'Federal',
    state: 'Kaduna',
    city: 'Zaria',
    zone: 'North-West',
    foundedYear: 1962,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Prone to delays',
    calendarNote: 'Largest federal university by enrollment; administrative schedules occasionally stretch past targets.',
    hostelAvailability: 'Guaranteed',
    hostelNote: 'Extensive hostel infrastructure across Samaru and Kongo campuses at very affordable rates.',
    websiteUrl: 'https://abu.edu.ng',
    catchmentStates: ['Kaduna', 'Kano', 'Katsina', 'Jigawa', 'Sokoto', 'Kebbi', 'Zamfara'],
    generalJambMinimum: 180,
    costs: {
      annualTuitionMinNgn: 72000,
      annualTuitionMaxNgn: 148000,
      acceptanceFeeNgn: 20000,
      hostelFeeNgn: 30000,
      avgOffCampusLivingNgn: 200000,
    },
    postUtme: {
      status: 'Not Out',
      openingWindow: 'Expected September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'CBT Post-UTME Screening',
      portalUrl: 'https://putme.abu.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(288, [275, 282, 288], { tuition: 148000 }),
      lawCourse(262, [250, 256, 262], { tuition: 95000 }),
      compSciCourse(238, [226, 232, 238], { tuition: 112000 }),
      engineeringCourse('civil-eng', 'Civil Engineering', 234, [222, 228, 234], { tuition: 118000 }),
      accountingCourse(226, [214, 220, 226], { tuition: 82000 }),
      architectureCourse(230, [218, 224, 230], { tuition: 115000 }),
      biochemistryCourse(210, [198, 204, 210], { tuition: 105000 }),
    ],
  },

  // 8. BUK (Federal - North-West)
  {
    id: 'buk-kano',
    shortName: 'BUK',
    name: 'Bayero University, Kano',
    ownership: 'Federal',
    state: 'Kano',
    city: 'Kano',
    zone: 'North-West',
    foundedYear: 1975,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'One of northern Nigeria’s most stable federal universities with steady postgraduate and medical tracks.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Separate male/female hostels across Old & New Sites; affordable surrounding student housing.',
    websiteUrl: 'https://buk.edu.ng',
    catchmentStates: ['Kano', 'Jigawa', 'Katsina', 'Kaduna', 'Bauchi', 'Zamfara'],
    generalJambMinimum: 180,
    costs: {
      annualTuitionMinNgn: 92000,
      annualTuitionMaxNgn: 165000,
      acceptanceFeeNgn: 15000,
      hostelFeeNgn: 28000,
      avgOffCampusLivingNgn: 210000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-28',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'CBT Post-UTME Exam',
      portalUrl: 'https://mybuk.buk.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(282, [268, 276, 282], { tuition: 165000 }),
      compSciCourse(232, [218, 226, 232], { tuition: 120000 }),
      lawCourse(252, [240, 246, 252], { tuition: 98000 }),
      nursingCourse(256, [244, 250, 256], { tuition: 148000 }),
      economicsCourse(210, [196, 204, 210], { tuition: 92000 }),
      engineeringCourse('electrical-eng', 'Electrical Engineering', 228, [215, 222, 228], { tuition: 125000 }),
    ],
  },

  // 9. UNIBEN (Federal - South-South)
  {
    id: 'uniben-benin',
    shortName: 'UNIBEN',
    name: 'University of Benin',
    ownership: 'Federal',
    state: 'Edo',
    city: 'Benin City',
    zone: 'South-South',
    foundedYear: 1970,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Strong clinical and engineering output with moderate seasonal calendar shifts.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Active off-campus student community around Ekosodin, Bdpa, and Ugbowo.',
    websiteUrl: 'https://uniben.edu',
    catchmentStates: ['Edo', 'Delta', 'Bayelsa', 'Rivers', 'Akwa Ibom', 'Cross River'],
    generalJambMinimum: 200,
    costs: {
      annualTuitionMinNgn: 115000,
      annualTuitionMaxNgn: 205000,
      acceptanceFeeNgn: 60000,
      hostelFeeNgn: 45000,
      avgOffCampusLivingNgn: 300000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-10',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'CBT Post-UTME Screening',
      portalUrl: 'https://waeup.uniben.edu',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(294, [282, 288, 294], { tuition: 205000 }),
      pharmacyCourse(272, [260, 266, 272], { tuition: 172000 }),
      lawCourse(276, [264, 270, 276], { tuition: 122000 }),
      compSciCourse(248, [235, 242, 248], { tuition: 148000 }),
      engineeringCourse('mechanical-eng', 'Mechanical Engineering', 240, [228, 234, 240], { tuition: 152000 }),
      accountingCourse(232, [220, 226, 232], { tuition: 118000 }),
    ],
  },

  // 10. UNIMAID (Federal - North-East)
  {
    id: 'unimaid-maiduguri',
    shortName: 'UNIMAID',
    name: 'University of Maiduguri',
    ownership: 'Federal',
    state: 'Borno',
    city: 'Maiduguri',
    zone: 'North-East',
    foundedYear: 1975,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Steady federal campus serving the entire North-East zone with affordable tuition.',
    hostelAvailability: 'Guaranteed',
    hostelNote: 'Spacious campus housing at subsidized federal rates.',
    websiteUrl: 'https://unimaid.edu.ng',
    catchmentStates: ['Borno', 'Yobe', 'Adamawa', 'Bauchi', 'Gombe', 'Taraba'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 68000,
      annualTuitionMaxNgn: 135000,
      acceptanceFeeNgn: 20000,
      hostelFeeNgn: 25000,
      avgOffCampusLivingNgn: 170000,
    },
    postUtme: {
      status: 'Not Out',
      openingWindow: 'Expected October 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Screening',
      portalUrl: 'https://putme.unimaid.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(256, [242, 250, 256], { tuition: 135000 }),
      pharmacyCourse(232, [218, 226, 232], { tuition: 120000 }),
      lawCourse(228, [215, 222, 228], { tuition: 85000 }),
      compSciCourse(198, [186, 192, 198], { tuition: 98000 }),
      engineeringCourse('civil-eng', 'Civil and Water Resources Engineering', 196, [184, 190, 196], { tuition: 102000 }),
      economicsCourse(182, [170, 176, 182], { tuition: 68000 }),
    ],
  },

  // 11. LASU (State - South-West)
  {
    id: 'lasu-lagos',
    shortName: 'LASU',
    name: 'Lagos State University',
    ownership: 'State',
    state: 'Lagos',
    city: 'Ojo, Lagos',
    zone: 'South-West',
    foundedYear: 1983,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Top-rated state university for uninterrupted academic calendar and timely NYSC mobilization.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Newer PPP-built campus hostels available; major off-campus hub along PPL/Okokomaiko/Iba.',
    websiteUrl: 'https://lasu.edu.ng',
    catchmentStates: ['Lagos'],
    generalJambMinimum: 195,
    costs: {
      annualTuitionMinNgn: 115000,
      annualTuitionMaxNgn: 215000,
      acceptanceFeeNgn: 30000,
      hostelFeeNgn: 180000,
      avgOffCampusLivingNgn: 420000,
      notes: 'Non-stream/regular tracks sit lower; medical and certain special tracks are higher.',
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-14',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online Point Grading (60% UTME + 40% O-Level)',
      portalUrl: 'https://lasu.edu.ng/admissions',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(288, [274, 282, 288], { tuition: 215000, note: 'High demand; Lagos indigene preference applies on catchment quota.' }),
      compSciCourse(258, [244, 252, 258], { tuition: 165000 }),
      lawCourse(268, [255, 262, 268], { tuition: 135000 }),
      massCommCourse(248, [235, 242, 248], { tuition: 128000 }),
      accountingCourse(236, [224, 230, 236], { tuition: 122000 }),
      nursingCourse(270, [256, 264, 270], { tuition: 195000 }),
      engineeringCourse('mechanical-eng', 'Mechanical Engineering', 238, [225, 232, 238], { tuition: 165000 }),
    ],
  },

  // 12. LAUTECH (State - South-West)
  {
    id: 'lautech-ogbomoso',
    shortName: 'LAUTECH',
    name: 'Ladoke Akintola University of Technology',
    ownership: 'State',
    state: 'Oyo',
    city: 'Ogbomoso',
    zone: 'South-West',
    foundedYear: 1990,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Stabilized significantly after single-state ownership transition under Oyo State.',
    hostelAvailability: 'Off-Campus Only',
    hostelNote: 'Almost entirely private student hostels around Under-G, Adenike, and Aroje.',
    websiteUrl: 'https://lautech.edu.ng',
    catchmentStates: ['Oyo'],
    generalJambMinimum: 170,
    costs: {
      annualTuitionMinNgn: 165000,
      annualTuitionMaxNgn: 295000,
      acceptanceFeeNgn: 50000,
      hostelFeeNgn: 0,
      avgOffCampusLivingNgn: 250000,
      notes: 'Oyo indigenes pay lower subsidized fees compared to non-indigenes.',
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-30',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'O-Level + UTME Online Screening',
      portalUrl: 'https://apply.lautech.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(276, [264, 270, 276], { tuition: 295000 }),
      nursingCourse(258, [246, 252, 258], { tuition: 245000 }),
      compSciCourse(232, [218, 226, 232], { tuition: 210000 }),
      engineeringCourse('civil-eng', 'Civil Engineering', 218, [205, 212, 218], { tuition: 210000 }),
      architectureCourse(216, [204, 210, 216], { tuition: 205000 }),
      biochemistryCourse(198, [186, 192, 198], { tuition: 185000 }),
    ],
  },

  // 13. ESUT (State - South-East)
  {
    id: 'esut-enugu',
    shortName: 'ESUT',
    name: 'Enugu State University of Science & Tech',
    ownership: 'State',
    state: 'Enugu',
    city: 'Agbani / Enugu',
    zone: 'South-East',
    foundedYear: 1980,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Maintains a steady, predictable calendar across Agbani main campus and Enugu faculties.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Mix of campus hostels and thriving private lodges in Agbani and Independence Layout.',
    websiteUrl: 'https://esut.edu.ng',
    catchmentStates: ['Enugu'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 145000,
      annualTuitionMaxNgn: 280000,
      acceptanceFeeNgn: 25000,
      hostelFeeNgn: 75000,
      avgOffCampusLivingNgn: 260000,
    },
    postUtme: {
      status: 'Closed',
      deadlineDate: '2026-08-18',
      openingWindow: 'July – August 2026',
      formFeeNgn: 2000,
      screeningFormat: 'O-Level + UTME Screening (No Exam)',
      portalUrl: 'https://portal.esut.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(266, [252, 260, 266], { tuition: 280000 }),
      lawCourse(244, [230, 238, 244], { tuition: 175000 }),
      compSciCourse(212, [198, 206, 212], { tuition: 168000 }),
      engineeringCourse('electrical-eng', 'Electrical and Electronics Engineering', 208, [195, 202, 208], { tuition: 168000 }),
      accountingCourse(196, [184, 190, 196], { tuition: 145000 }),
      massCommCourse(202, [190, 196, 202], { tuition: 148000 }),
    ],
  },

  // 14. RSU (State - South-South)
  {
    id: 'rsu-portharcourt',
    shortName: 'RSU',
    name: 'Rivers State University',
    ownership: 'State',
    state: 'Rivers',
    city: 'Port Harcourt',
    zone: 'South-South',
    foundedYear: 1980,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Fast, uninterrupted state university calendar with modern law and engineering hubs.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'On-campus hostels available; busy off-campus market in Diobu, Azikiwe, and Mile 3.',
    websiteUrl: 'https://rsu.edu.ng',
    catchmentStates: ['Rivers'],
    generalJambMinimum: 190,
    costs: {
      annualTuitionMinNgn: 160000,
      annualTuitionMaxNgn: 310000,
      acceptanceFeeNgn: 45000,
      hostelFeeNgn: 85000,
      avgOffCampusLivingNgn: 380000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-16',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'CBT Post-UTME Screening',
      portalUrl: 'https://ecampus.rsu.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(274, [260, 268, 274], { tuition: 310000 }),
      lawCourse(256, [242, 250, 256], { tuition: 210000 }),
      compSciCourse(230, [216, 224, 230], { tuition: 185000 }),
      engineeringCourse('mechanical-eng', 'Mechanical Engineering', 226, [212, 220, 226], { tuition: 195000 }),
      accountingCourse(216, [202, 210, 216], { tuition: 165000 }),
      massCommCourse(220, [206, 214, 220], { tuition: 168000 }),
    ],
  },

  // 15. KASU (State - North-West)
  {
    id: 'kasu-kaduna',
    shortName: 'KASU',
    name: 'Kaduna State University',
    ownership: 'State',
    state: 'Kaduna',
    city: 'Kaduna',
    zone: 'North-West',
    foundedYear: 2004,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Clean urban campus calendar with growing tech and health science demand.',
    hostelAvailability: 'Off-Campus Only',
    hostelNote: 'Primarily non-residential; accessible private hostels in Tafawa Balewa Way and Barnawa.',
    websiteUrl: 'https://kasu.edu.ng',
    catchmentStates: ['Kaduna'],
    generalJambMinimum: 170,
    costs: {
      annualTuitionMinNgn: 150000,
      annualTuitionMaxNgn: 290000,
      acceptanceFeeNgn: 25000,
      hostelFeeNgn: 0,
      avgOffCampusLivingNgn: 240000,
    },
    postUtme: {
      status: 'Not Out',
      openingWindow: 'Expected September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Verification',
      portalUrl: 'https://forms.kasu.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(258, [244, 252, 258], { tuition: 290000 }),
      pharmacyCourse(236, [224, 230, 236], { tuition: 245000 }),
      compSciCourse(210, [196, 204, 210], { tuition: 175000 }),
      economicsCourse(188, [175, 182, 188], { tuition: 150000 }),
      accountingCourse(192, [180, 186, 192], { tuition: 150000 }),
      biochemistryCourse(190, [178, 184, 190], { tuition: 168000 }),
    ],
  },

  // 16. Covenant University (Private - South-West)
  {
    id: 'covenant-ota',
    shortName: 'Covenant',
    name: 'Covenant University',
    ownership: 'Private',
    state: 'Ogun',
    city: 'Ota',
    zone: 'South-West',
    foundedYear: 2002,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Zero strike history; strict 4-year / 5-year exact graduation timeline.',
    hostelAvailability: 'Mandatory On-Campus',
    hostelNote: '100% residential campus with structured halls of residence and reliable power/internet.',
    websiteUrl: 'https://covenantuniversity.edu.ng',
    generalJambMinimum: 190,
    costs: {
      annualTuitionMinNgn: 1650000,
      annualTuitionMaxNgn: 2450000,
      acceptanceFeeNgn: 150000,
      hostelFeeNgn: 320000,
      avgOffCampusLivingNgn: 0,
      notes: 'All students reside on campus. Tuition covers utilities, ICT levies, and lab access.',
    },
    postUtme: {
      status: 'Closing Soon',
      deadlineDate: '2026-08-28',
      openingWindow: 'May – August 2026',
      formFeeNgn: 15000,
      screeningFormat: 'CUSAS Computer Screening + Interview',
      portalUrl: 'https://admission.covenantuniversity.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      compSciCourse(230, [216, 224, 230], { tuition: 2150000 }),
      engineeringCourse('electrical-eng', 'Electrical and Electronics Engineering', 220, [206, 214, 220], { tuition: 2250000 }),
      engineeringCourse('civil-eng', 'Civil Engineering', 214, [200, 208, 214], { tuition: 2180000 }),
      accountingCourse(210, [198, 205, 210], { tuition: 1750000 }),
      economicsCourse(206, [194, 200, 206], { tuition: 1720000 }),
      architectureCourse(218, [205, 212, 218], { tuition: 2100000 }),
      massCommCourse(204, [192, 198, 204], { tuition: 1680000 }),
    ],
  },

  // 17. Babcock University (Private - South-West)
  {
    id: 'babcock-ilishan',
    shortName: 'Babcock',
    name: 'Babcock University',
    ownership: 'Private',
    state: 'Ogun',
    city: 'Ilishan-Remo',
    zone: 'South-West',
    foundedYear: 1999,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Uninterrupted private academic calendar with strong teaching hospital facilities.',
    hostelAvailability: 'Mandatory On-Campus',
    hostelNote: 'Fully residential with meal plan tiers bundled into annual billing.',
    websiteUrl: 'https://babcock.edu.ng',
    generalJambMinimum: 170,
    costs: {
      annualTuitionMinNgn: 1450000,
      annualTuitionMaxNgn: 4800000,
      acceptanceFeeNgn: 150000,
      hostelFeeNgn: 480000,
      avgOffCampusLivingNgn: 0,
      notes: 'Includes feeding plan options; Medicine sits at the top of the tuition range.',
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-22',
      openingWindow: 'April – September 2026',
      formFeeNgn: 10000,
      screeningFormat: 'Online Admission Screening + O-Level Review',
      portalUrl: 'https://admissions.babcock.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(240, [226, 234, 240], { tuition: 4800000, maxSittings: 2 }),
      nursingCourse(220, [206, 214, 220], { tuition: 2650000 }),
      lawCourse(216, [204, 210, 216], { tuition: 2250000 }),
      compSciCourse(204, [192, 198, 204], { tuition: 1850000 }),
      compSciCourse(208, [195, 202, 208], { id: 'software-engineering', name: 'Software Engineering', tuition: 1950000 }),
      accountingCourse(190, [178, 184, 190], { tuition: 1520000 }),
      massCommCourse(192, [180, 186, 192], { tuition: 1480000 }),
    ],
  },

  // 18. Nile University of Nigeria (Private - North-Central)
  {
    id: 'nile-abuja',
    shortName: 'Nile Univ.',
    name: 'Nile University of Nigeria',
    ownership: 'Private',
    state: 'FCT Abuja',
    city: 'Abuja',
    zone: 'North-Central',
    foundedYear: 2009,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Consistent private calendar backed by Honoris United Universities; strong Abuja corporate access.',
    hostelAvailability: 'Guaranteed',
    hostelNote: 'Modern on-campus residence halls available, plus optional off-campus residency for Abuja residents.',
    websiteUrl: 'https://nileuniversity.edu.ng',
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 2950000,
      annualTuitionMaxNgn: 6200000,
      acceptanceFeeNgn: 200000,
      hostelFeeNgn: 1150000,
      avgOffCampusLivingNgn: 850000,
      notes: 'Merit scholarships (10%–100%) offered based on high JAMB & WAEC scores.',
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-10-05',
      openingWindow: 'Rolling (March – October 2026)',
      formFeeNgn: 20000,
      screeningFormat: 'Direct Application Review + Credential Verification',
      portalUrl: 'https://application.nileuniversity.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(245, [230, 238, 245], { tuition: 6200000, maxSittings: 2 }),
      lawCourse(214, [202, 208, 214], { tuition: 3500000 }),
      compSciCourse(198, [186, 192, 198], { tuition: 3350000 }),
      compSciCourse(204, [190, 198, 204], { id: 'software-engineering', name: 'Software Engineering', tuition: 3550000 }),
      engineeringCourse('civil-eng', 'Civil Engineering', 194, [182, 188, 194], { tuition: 3250000 }),
      economicsCourse(182, [170, 176, 182], { tuition: 2950000 }),
      accountingCourse(184, [172, 178, 184], { tuition: 2950000 }),
    ],
  },
  {
    id: 'uniport-ph',
    shortName: 'UNIPORT',
    name: 'University of Port Harcourt',
    ownership: 'Federal',
    state: 'Rivers',
    city: 'Choba, Port Harcourt',
    zone: 'South-South',
    foundedYear: 1975,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Top South-South federal university with strong petroleum, engineering, and medical tracks.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Campus hostels fill quickly; Choba/Aluu off-campus lodges widely used.',
    websiteUrl: 'https://www.uniport.edu.ng',
    catchmentStates: ['Rivers', 'Bayelsa', 'Delta', 'Edo', 'Cross River', 'Akwa Ibom'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 105000,
      annualTuitionMaxNgn: 210000,
      acceptanceFeeNgn: 30000,
      hostelFeeNgn: 45000,
      avgOffCampusLivingNgn: 280000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-18',
      openingWindow: 'July – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Computer-Based Post-UTME Test',
      portalUrl: 'https://utmedetails.uniport.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(274, [262, 268, 274], { tuition: 210000 }),
      pharmacyCourse(252, [240, 246, 252], { tuition: 195000 }),
      engineeringCourse('pet-eng', 'Petroleum Engineering', 248, [236, 242, 248], { tuition: 185000 }),
      compSciCourse(238, [225, 232, 238], { tuition: 165000 }),
      lawCourse(256, [244, 250, 256], { tuition: 155000 }),
      accountingCourse(216, [202, 209, 216], { tuition: 115000 }),
      economicsCourse(212, [198, 205, 212], { tuition: 110000 }),
    ],
  },
  {
    id: 'unizik-awka',
    shortName: 'UNIZIK',
    name: 'Nnamdi Azikiwe University, Awka',
    ownership: 'Federal',
    state: 'Anambra',
    city: 'Awka',
    zone: 'South-East',
    foundedYear: 1991,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Major South-East federal institution with strong Law, Medicine, and Engineering programs.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Ifite off-campus lodges host a large share of undergraduates.',
    websiteUrl: 'https://unizik.edu.ng',
    catchmentStates: ['Anambra', 'Enugu', 'Imo', 'Abia', 'Ebonyi'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 115000,
      annualTuitionMaxNgn: 220000,
      acceptanceFeeNgn: 50000,
      hostelFeeNgn: 55000,
      avgOffCampusLivingNgn: 260000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-25',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'UTME + O-Level Aggregate Screening',
      portalUrl: 'https://apply.unizik.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(278, [266, 272, 278], { tuition: 220000 }),
      nursingCourse(256, [244, 250, 256], { tuition: 185000 }),
      lawCourse(260, [248, 254, 260], { tuition: 160000 }),
      compSciCourse(228, [215, 222, 228], { tuition: 145000 }),
      engineeringCourse('mech-eng', 'Mechanical Engineering', 222, [210, 216, 222], { tuition: 155000 }),
      accountingCourse(210, [198, 204, 210], { tuition: 120000 }),
      massCommCourse(218, [205, 212, 218], { tuition: 120000 }),
    ],
  },
  {
    id: 'unical-calabar',
    shortName: 'UNICAL',
    name: 'University of Calabar',
    ownership: 'Federal',
    state: 'Cross River',
    city: 'Calabar',
    zone: 'South-South',
    foundedYear: 1975,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Established South-South federal university with accessible general screening floors.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Mix of Malabo Republic hostels and affordable Calabar off-campus housing.',
    websiteUrl: 'https://www.unical.edu.ng',
    catchmentStates: ['Cross River', 'Akwa Ibom', 'Rivers', 'Bayelsa', 'Edo', 'Delta'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 98000,
      annualTuitionMaxNgn: 185000,
      acceptanceFeeNgn: 35000,
      hostelFeeNgn: 40000,
      avgOffCampusLivingNgn: 190000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-22',
      openingWindow: 'July – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Computer-Based Post-UTME Test',
      portalUrl: 'https://myunical.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(266, [252, 260, 266], { tuition: 185000 }),
      nursingCourse(244, [230, 238, 244], { tuition: 160000 }),
      lawCourse(248, [236, 242, 248], { tuition: 145000 }),
      compSciCourse(216, [202, 210, 216], { tuition: 125000 }),
      accountingCourse(200, [186, 194, 200], { tuition: 105000 }),
      economicsCourse(196, [182, 190, 196], { tuition: 105000 }),
    ],
  },
  {
    id: 'uniabuja-fct',
    shortName: 'UNIABUJA',
    name: 'University of Abuja',
    ownership: 'Federal',
    state: 'FCT Abuja',
    city: 'Gwagwalada, Abuja',
    zone: 'North-Central',
    foundedYear: 1988,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Fast-growing federal university in the FCT with high demand for Law, Medicine, and Computing.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Gwagwalada off-campus apartments serve most students outside balloted hostels.',
    websiteUrl: 'https://www.uniabuja.edu.ng',
    catchmentStates: ['FCT Abuja', 'Niger', 'Nasarawa', 'Kogi', 'Benue', 'Kwara', 'Plateau'],
    generalJambMinimum: 180,
    costs: {
      annualTuitionMinNgn: 130000,
      annualTuitionMaxNgn: 265000,
      acceptanceFeeNgn: 30000,
      hostelFeeNgn: 60000,
      avgOffCampusLivingNgn: 320000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-30',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Aggregate Screening',
      portalUrl: 'https://portal.uniabuja.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(276, [264, 270, 276], { tuition: 265000 }),
      lawCourse(262, [250, 256, 262], { tuition: 185000 }),
      compSciCourse(236, [224, 230, 236], { tuition: 165000 }),
      engineeringCourse('civil-eng', 'Civil Engineering', 228, [215, 222, 228], { tuition: 175000 }),
      accountingCourse(216, [202, 210, 216], { tuition: 135000 }),
      economicsCourse(214, [200, 208, 214], { tuition: 135000 }),
    ],
  },
  {
    id: 'unijos-plateau',
    shortName: 'UNIJOS',
    name: 'University of Jos',
    ownership: 'Federal',
    state: 'Plateau',
    city: 'Jos',
    zone: 'North-Central',
    foundedYear: 1975,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Renowned Pharmacy, Medicine, Architecture, and Law faculties with affordable cost of living.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Bauchi Road and Naraguta hostels complemented by affordable local rentals.',
    websiteUrl: 'https://www.unijos.edu.ng',
    catchmentStates: ['Plateau', 'Nasarawa', 'Benue', 'Kogi', 'Bauchi', 'Taraba'],
    generalJambMinimum: 180,
    costs: {
      annualTuitionMinNgn: 92000,
      annualTuitionMaxNgn: 175000,
      acceptanceFeeNgn: 25000,
      hostelFeeNgn: 35000,
      avgOffCampusLivingNgn: 150000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-20',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Screening',
      portalUrl: 'https://portal.unijos.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(268, [255, 262, 268], { tuition: 175000 }),
      pharmacyCourse(244, [232, 238, 244], { tuition: 155000 }),
      lawCourse(248, [235, 242, 248], { tuition: 135000 }),
      architectureCourse(216, [202, 210, 216], { tuition: 120000 }),
      compSciCourse(218, [204, 212, 218], { tuition: 118000 }),
      accountingCourse(200, [188, 194, 200], { tuition: 98000 }),
    ],
  },
  {
    id: 'futminna-niger',
    shortName: 'FUTMINNA',
    name: 'Federal University of Technology, Minna',
    ownership: 'Federal',
    state: 'Niger',
    city: 'Minna',
    zone: 'North-Central',
    foundedYear: 1983,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Consistent academic calendar for technology, computing, and engineering tracks.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Gidan Kwano and Bosso campuses offer low-cost living expenses.',
    websiteUrl: 'https://futminna.edu.ng',
    catchmentStates: ['Niger', 'Kwara', 'Kogi', 'FCT Abuja', 'Kaduna', 'Nasarawa'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 118000,
      annualTuitionMaxNgn: 195000,
      acceptanceFeeNgn: 20000,
      hostelFeeNgn: 38000,
      avgOffCampusLivingNgn: 140000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-28',
      openingWindow: 'July – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online UTME + O-Level Screening',
      portalUrl: 'https://eportal.futminna.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      compSciCourse(228, [215, 222, 228], { tuition: 165000 }),
      engineeringCourse('mech-eng', 'Mechanical Engineering', 216, [202, 210, 216], { tuition: 175000 }),
      engineeringCourse('elect-eng', 'Electrical & Electronics Engineering', 224, [212, 218, 224], { tuition: 175000 }),
      architectureCourse(210, [196, 204, 210], { tuition: 155000 }),
      biochemistryCourse(186, [174, 180, 186], { tuition: 125000 }),
    ],
  },
  {
    id: 'udusok-sokoto',
    shortName: 'UDUSOK',
    name: 'Usmanu Danfodiyo University, Sokoto',
    ownership: 'Federal',
    state: 'Sokoto',
    city: 'Sokoto',
    zone: 'North-West',
    foundedYear: 1975,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'One of the most stable and affordable federal universities in Northern Nigeria.',
    hostelAvailability: 'Guaranteed',
    hostelNote: 'Campus hostels remain widely available at minimal annual cost.',
    websiteUrl: 'https://www.udusok.edu.ng',
    catchmentStates: ['Sokoto', 'Kebbi', 'Zamfara', 'Katsina', 'Kano', 'Kaduna'],
    generalJambMinimum: 150,
    costs: {
      annualTuitionMinNgn: 78000,
      annualTuitionMaxNgn: 145000,
      acceptanceFeeNgn: 15000,
      hostelFeeNgn: 28000,
      avgOffCampusLivingNgn: 110000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-29',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Verification',
      portalUrl: 'https://admissions.udusok.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(258, [244, 250, 258], { tuition: 145000, maxSittings: 2 }),
      pharmacyCourse(232, [218, 226, 232], { tuition: 132000 }),
      lawCourse(234, [220, 228, 234], { tuition: 105000 }),
      compSciCourse(196, [182, 190, 196], { tuition: 98000 }),
      accountingCourse(182, [170, 176, 182], { tuition: 82000 }),
      economicsCourse(178, [166, 172, 178], { tuition: 80000 }),
    ],
  },
  {
    id: 'delsu-abraka',
    shortName: 'DELSU',
    name: 'Delta State University, Abraka',
    ownership: 'State',
    state: 'Delta',
    city: 'Abraka',
    zone: 'South-South',
    foundedYear: 1992,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Fast, steady South-South state university with competitive Medicine and Pharmacy.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Abraka student town offers abundant affordable lodges near campus.',
    websiteUrl: 'https://www.delsu.edu.ng',
    catchmentStates: ['Delta'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 145000,
      annualTuitionMaxNgn: 295000,
      acceptanceFeeNgn: 60000,
      hostelFeeNgn: 50000,
      avgOffCampusLivingNgn: 210000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-24',
      openingWindow: 'July – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'CBT Post-UTME + O-Level Aggregate',
      portalUrl: 'https://www.delsu.edu.ng/admissions',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(270, [256, 262, 270], { tuition: 295000 }),
      nursingCourse(246, [232, 240, 246], { tuition: 230000 }),
      lawCourse(244, [230, 238, 244], { tuition: 210000 }),
      compSciCourse(216, [202, 210, 216], { tuition: 175000 }),
      accountingCourse(196, [182, 190, 196], { tuition: 150000 }),
      massCommCourse(206, [192, 200, 206], { tuition: 155000 }),
    ],
  },
  {
    id: 'oou-ago',
    shortName: 'OOU',
    name: 'Olabisi Onabanjo University, Ago-Iwoye',
    ownership: 'State',
    state: 'Ogun',
    city: 'Ago-Iwoye',
    zone: 'South-West',
    foundedYear: 1982,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Highly stable South-West state university close to Lagos and Ogun industrial hubs.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Ago-Iwoye off-campus apartments serve the majority of undergraduates.',
    websiteUrl: 'https://www.oouagoiwoye.edu.ng',
    catchmentStates: ['Ogun'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 165000,
      annualTuitionMaxNgn: 380000,
      acceptanceFeeNgn: 60000,
      hostelFeeNgn: 70000,
      avgOffCampusLivingNgn: 220000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-21',
      openingWindow: 'July – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'CBT Post-UTME Screening',
      portalUrl: 'https://putme.oouagoiwoye.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(266, [252, 260, 266], { tuition: 380000 }),
      lawCourse(244, [230, 238, 244], { tuition: 240000 }),
      compSciCourse(216, [202, 210, 216], { tuition: 215000 }),
      accountingCourse(196, [182, 190, 196], { tuition: 175000 }),
      economicsCourse(192, [178, 185, 192], { tuition: 170000 }),
      massCommCourse(208, [195, 202, 208], { tuition: 185000 }),
    ],
  },
  {
    id: 'eksu-ado',
    shortName: 'EKSU',
    name: 'Ekiti State University, Ado-Ekiti',
    ownership: 'State',
    state: 'Ekiti',
    city: 'Ado-Ekiti',
    zone: 'South-West',
    foundedYear: 1982,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Broad course offerings with accessible cut-offs and moderate living costs.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Iworoko off-campus housing is the most common option for students.',
    websiteUrl: 'https://eksu.edu.ng',
    catchmentStates: ['Ekiti'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 155000,
      annualTuitionMaxNgn: 360000,
      acceptanceFeeNgn: 55000,
      hostelFeeNgn: 55000,
      avgOffCampusLivingNgn: 175000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-27',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Screening',
      portalUrl: 'https://eksuportal.eksu.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(258, [246, 252, 258], { tuition: 360000, maxSittings: 2 }),
      lawCourse(236, [224, 230, 236], { tuition: 245000 }),
      compSciCourse(206, [192, 200, 206], { tuition: 185000 }),
      accountingCourse(186, [172, 180, 186], { tuition: 160000 }),
      economicsCourse(184, [170, 178, 184], { tuition: 158000 }),
    ],
  },
  {
    id: 'absu-uturu',
    shortName: 'ABSU',
    name: 'Abia State University, Uturu',
    ownership: 'State',
    state: 'Abia',
    city: 'Uturu',
    zone: 'South-East',
    foundedYear: 1981,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Well-regarded South-East state university for Law, Medicine, and Optometry.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Mix of campus hostels and Uturu town student lodges.',
    websiteUrl: 'https://abiastateuniversity.edu.ng',
    catchmentStates: ['Abia'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 165000,
      annualTuitionMaxNgn: 380000,
      acceptanceFeeNgn: 60000,
      hostelFeeNgn: 50000,
      avgOffCampusLivingNgn: 180000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-26',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Screening',
      portalUrl: 'https://portal.abiastateuniversity.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(258, [245, 252, 258], { tuition: 380000, maxSittings: 2 }),
      lawCourse(236, [224, 230, 236], { tuition: 245000 }),
      nursingCourse(232, [218, 226, 232], { tuition: 260000 }),
      compSciCourse(198, [185, 192, 198], { tuition: 185000 }),
      accountingCourse(182, [170, 176, 182], { tuition: 168000 }),
    ],
  },
  {
    id: 'imsu-owerri',
    shortName: 'IMSU',
    name: 'Imo State University, Owerri',
    ownership: 'State',
    state: 'Imo',
    city: 'Owerri',
    zone: 'South-East',
    foundedYear: 1981,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Popular South-East state university with tuition waivers historically offered to Imo indigenes.',
    hostelAvailability: 'Off-Campus Only',
    hostelNote: 'Primarily off-campus student lodges in Works Layout and Prefab.',
    websiteUrl: 'https://www.imsu.edu.ng',
    catchmentStates: ['Imo'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 150000,
      annualTuitionMaxNgn: 310000,
      acceptanceFeeNgn: 50000,
      hostelFeeNgn: 0,
      avgOffCampusLivingNgn: 220000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-29',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Screening',
      portalUrl: 'https://imsuonline.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(262, [248, 255, 262], { tuition: 310000 }),
      lawCourse(240, [228, 234, 240], { tuition: 225000 }),
      compSciCourse(204, [192, 198, 204], { tuition: 175000 }),
      accountingCourse(186, [174, 180, 186], { tuition: 155000 }),
      massCommCourse(198, [186, 192, 198], { tuition: 160000 }),
    ],
  },
  {
    id: 'paau-anyigba',
    shortName: 'PAAU',
    name: 'Prince Abubakar Audu University, Anyigba',
    ownership: 'State',
    state: 'Kogi',
    city: 'Anyigba',
    zone: 'North-Central',
    foundedYear: 1999,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'North-Central state university known for low living costs and accessible screening thresholds.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Low-cost student lodges surrounding the Anyigba campus.',
    websiteUrl: 'https://paau.edu.ng',
    catchmentStates: ['Kogi'],
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 115000,
      annualTuitionMaxNgn: 245000,
      acceptanceFeeNgn: 30000,
      hostelFeeNgn: 35000,
      avgOffCampusLivingNgn: 120000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-30',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Screening',
      portalUrl: 'https://portal.paau.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(250, [238, 244, 250], { tuition: 245000, maxSittings: 2 }),
      lawCourse(226, [212, 220, 226], { tuition: 185000 }),
      compSciCourse(188, [175, 182, 188], { tuition: 145000 }),
      accountingCourse(174, [162, 168, 174], { tuition: 118000 }),
      economicsCourse(172, [160, 166, 172], { tuition: 115000 }),
    ],
  },
  {
    id: 'pau-lagos',
    shortName: 'PAU',
    name: 'Pan-Atlantic University, Lagos',
    ownership: 'Private',
    state: 'Lagos',
    city: 'Ibeju-Lekki, Lagos',
    zone: 'South-West',
    foundedYear: 2002,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Top-tier private business, media, and computing university with strict 220 UTME screening floor.',
    hostelAvailability: 'Guaranteed',
    hostelNote: 'Purpose-built residential halls located near Lekki-Epe Expressway.',
    websiteUrl: 'https://pau.edu.ng',
    generalJambMinimum: 220,
    costs: {
      annualTuitionMinNgn: 3100000,
      annualTuitionMaxNgn: 4200000,
      acceptanceFeeNgn: 250000,
      hostelFeeNgn: 1400000,
      avgOffCampusLivingNgn: 1200000,
      notes: 'Merit and financial-aid scholarships available for top UTME/WAEC applicants.',
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-25',
      openingWindow: 'March – September 2026',
      formFeeNgn: 20000,
      screeningFormat: 'PAU Scholastic Test + Interview',
      portalUrl: 'https://admissions.pau.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      compSciCourse(230, [220, 225, 230], { tuition: 4200000 }),
      economicsCourse(222, [215, 220, 222], { tuition: 3450000 }),
      accountingCourse(222, [215, 220, 222], { tuition: 3350000 }),
      massCommCourse(222, [215, 220, 222], { tuition: 3250000 }),
    ],
  },
  {
    id: 'abuad-ado',
    shortName: 'ABUAD',
    name: 'Afe Babalola University, Ado-Ekiti',
    ownership: 'Private',
    state: 'Ekiti',
    city: 'Ado-Ekiti',
    zone: 'South-West',
    foundedYear: 2009,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Fast, uninterrupted private university famous for Medicine, Law, Nursing, and Engineering.',
    hostelAvailability: 'Mandatory On-Campus',
    hostelNote: 'All undergraduates reside on campus with modern hostel tiers.',
    websiteUrl: 'https://www.abuad.edu.ng',
    generalJambMinimum: 180,
    costs: {
      annualTuitionMinNgn: 1450000,
      annualTuitionMaxNgn: 4800000,
      acceptanceFeeNgn: 200000,
      hostelFeeNgn: 550000,
      avgOffCampusLivingNgn: 0,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-10-08',
      openingWindow: 'March – October 2026',
      formFeeNgn: 15000,
      screeningFormat: 'Direct Application + Credential Review',
      portalUrl: 'https://admissions.abuad.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      medicineCourse(252, [238, 245, 252], { tuition: 4800000, maxSittings: 2 }),
      lawCourse(226, [212, 218, 226], { tuition: 2650000 }),
      nursingCourse(220, [205, 212, 220], { tuition: 2450000 }),
      compSciCourse(202, [190, 196, 202], { tuition: 1950000 }),
      engineeringCourse('mech-eng', 'Mechanical Engineering', 198, [186, 192, 198], { tuition: 2250000 }),
      accountingCourse(186, [175, 180, 186], { tuition: 1450000 }),
    ],
  },
  {
    id: 'landmark-omuaran',
    shortName: 'LMU',
    name: 'Landmark University, Omu-Aran',
    ownership: 'Private',
    state: 'Kwara',
    city: 'Omu-Aran',
    zone: 'North-Central',
    foundedYear: 2011,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Uninterrupted residential private university with strong Engineering, Computing, and Business.',
    hostelAvailability: 'Mandatory On-Campus',
    hostelNote: 'Mandatory residential living included in annual school package.',
    websiteUrl: 'https://lmu.edu.ng',
    generalJambMinimum: 160,
    costs: {
      annualTuitionMinNgn: 1200000,
      annualTuitionMaxNgn: 2150000,
      acceptanceFeeNgn: 150000,
      hostelFeeNgn: 450000,
      avgOffCampusLivingNgn: 0,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-10-02',
      openingWindow: 'April – October 2026',
      formFeeNgn: 10000,
      screeningFormat: 'Online Screening + Credential Review',
      portalUrl: 'https://admission.lmu.edu.ng',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      compSciCourse(196, [184, 190, 196], { tuition: 1850000 }),
      engineeringCourse('civil-eng', 'Civil Engineering', 192, [180, 186, 192], { tuition: 2150000 }),
      accountingCourse(180, [168, 174, 180], { tuition: 1350000 }),
      economicsCourse(178, [166, 172, 178], { tuition: 1200000 }),
      biochemistryCourse(176, [165, 170, 176], { tuition: 1250000 }),
    ],
  },
];

const AGGREGATE_FORMULAS: Record<string, NonNullable<University['aggregateFormula']>> = {
  'ui-ibadan': {
    type: 'utme_putme_50_50',
    label: '50% UTME + 50% Post-UTME',
    utmeDivisor: 8,
    putmeWeightPct: 50,
    oLevelWeightPct: 0,
  },
  'unilag-lagos': {
    type: 'utme_putme_olevel',
    label: '50% UTME + 30% Post-UTME + 20% O-Level',
    utmeDivisor: 8,
    putmeWeightPct: 30,
    oLevelWeightPct: 20,
    oLevelScaleNote: 'A1=4.0, B2=3.6, B3=3.2, C4=2.8, C5=2.4, C6=2.0 (1 sitting only)',
  },
  'oau-ife': {
    type: 'utme_putme_olevel',
    label: '50% UTME + 40% Post-UTME + 10% O-Level',
    utmeDivisor: 8,
    putmeWeightPct: 40,
    oLevelWeightPct: 10,
    oLevelScaleNote: 'A1=2.0, B2=1.8, B3=1.6, C4=1.4, C5=1.2, C6=1.0',
  },
  'unilorin-ilorin': {
    type: 'utme_putme_olevel',
    label: '50% UTME + 30% Post-UTME + 20% O-Level',
    utmeDivisor: 8,
    putmeWeightPct: 30,
    oLevelWeightPct: 20,
    oLevelScaleNote: 'A1=4.0, B2=3.6, B3=3.2, C4=2.8, C5=2.4, C6=2.0',
  },
  'unn-nsukka': {
    type: 'utme_olevel_only',
    label: '60% UTME + 40% O-Level Screening',
    utmeDivisor: 400 / 60,
    putmeWeightPct: 0,
    oLevelWeightPct: 40,
    oLevelScaleNote: 'A1=8, B2=7.2, B3=6.4, C4=5.6, C5=4.8, C6=4.0 (5 relevant subjects)',
  },
  'lasu-lagos': {
    type: 'utme_olevel_only',
    label: '60% UTME + 40% O-Level Screening',
    utmeDivisor: 400 / 60,
    putmeWeightPct: 0,
    oLevelWeightPct: 40,
    oLevelScaleNote: 'A1=8, B2=7.2, B3=6.4, C4=5.6, C5=4.8, C6=4.0 (5 core subjects)',
  },
  'futa-akure': {
    type: 'utme_olevel_only',
    label: '50% UTME + 50% O-Level Screening',
    utmeDivisor: 8,
    putmeWeightPct: 0,
    oLevelWeightPct: 50,
    oLevelScaleNote: 'A1=10, B2=9, B3=8, C4=7, C5=6, C6=5 (5 relevant subjects)',
  },
  'lautech-ogbomoso': {
    type: 'utme_olevel_only',
    label: '60% UTME + 40% O-Level Screening',
    utmeDivisor: 400 / 60,
    putmeWeightPct: 0,
    oLevelWeightPct: 40,
    oLevelScaleNote: 'O-Level point grading blended with UTME score',
  },
};

function defaultAggregateFor(u: University): NonNullable<University['aggregateFormula']> {
  if (AGGREGATE_FORMULAS[u.id]) return AGGREGATE_FORMULAS[u.id];
  if (u.ownership === 'Private') {
    return {
      type: 'utme_putme_olevel',
      label: '50% UTME + 30% Screening + 20% O-Level',
      utmeDivisor: 8,
      putmeWeightPct: 30,
      oLevelWeightPct: 20,
      oLevelScaleNote: 'A1=4.0, B2=3.6, B3=3.2, C4=2.8, C5=2.4, C6=2.0',
    };
  }
  return {
    type: 'utme_putme_50_50',
    label: '50% UTME + 50% Post-UTME',
    utmeDivisor: 8,
    putmeWeightPct: 50,
    oLevelWeightPct: 0,
  };
}

function defaultDERequirements(courseId: string, maxSittings: 1 | 2): NonNullable<CourseRequirement['deRequirements']> {
  if (courseId === 'medicine-surgery' || courseId === 'pharmacy' || courseId === 'nursing-science') {
    return {
      acceptedPathways: ['A-Level / JUPEB', 'IJMB', 'First Degree'],
      minStanding: 'Minimum 13–15 JUPEB/IJMB points in Bio, Chm & Phy, or 2:1 B.Sc in a life science (plus RN for Nursing).',
      bridgeNote: 'ND/NCE is typically not accepted for direct entry into MBBS or Pharmacy.',
    };
  }
  if (courseId === 'law') {
    return {
      acceptedPathways: ['A-Level / JUPEB', 'IJMB', 'First Degree'],
      minStanding: 'Minimum 11–13 JUPEB/A-Level points including Literature-in-English, or 2:1 degree in Humanities/Social Sciences.',
    };
  }
  if (courseId.includes('eng') || courseId === 'computer-science' || courseId === 'software-engineering' || courseId === 'architecture') {
    return {
      acceptedPathways: ['A-Level / JUPEB', 'IJMB', 'ND Upper Credit', 'First Degree'],
      minStanding: 'ND Upper Credit in relevant technical discipline or JUPEB/A-Level passes in Math & Physics.',
      bridgeNote: maxSittings === 1 ? 'Single-sitting O-level preferred for merit DE review.' : 'Two O-level sittings accepted for DE candidates.',
    };
  }
  return {
    acceptedPathways: ['A-Level / JUPEB', 'IJMB', 'ND Upper Credit', 'ND Lower Credit', 'NCE', 'First Degree'],
    minStanding: 'ND Upper Credit / NCE Merit or 2 A-Level / JUPEB passes in relevant subjects.',
  };
}

function defaultSpecialWaivers(u: University, courseId: string, maxSittings: 1 | 2): string[] {
  const waivers: string[] = [];
  if (courseId === 'computer-science' || courseId === 'software-engineering') {
    waivers.push(
      u.id === 'ui-ibadan' || u.id === 'unilag-lagos'
        ? 'Chemistry is mandatory at UNILAG/UI; Biology is NOT accepted in place of Physics.'
        : 'May accept Economics or Geography in place of Chemistry where Mathematics & Physics are strong credits (A1–B3).'
    );
  } else if (courseId === 'medicine-surgery' || courseId === 'nursing-science') {
    waivers.push(
      maxSittings === 1
        ? 'Strict one-sitting policy for merit consideration; awaiting O-Level results are disqualified during screening.'
        : 'Accepts two O-Level sittings (WAEC + NECO) if Biology, Chemistry, Physics, Math, and English are all C6 or better.'
    );
  } else if (courseId === 'law') {
    waivers.push('Does NOT waive Literature-in-English under any circumstance. English Language alone does not substitute.');
  } else if (courseId === 'economics' || courseId === 'accounting') {
    waivers.push('Accepts two sittings combining WAEC and NECO. Mathematics credit is non-negotiable for CAPS clearance.');
  } else if (courseId === 'mass-communication') {
    waivers.push('Some institutions accept Government or CRS as the 3rd UTME pair alongside Literature-in-English.');
  } else if (courseId.includes('eng')) {
    waivers.push('Further Mathematics is strongly advantageous; Technical Drawing alone cannot waive Physics.');
  } else {
    waivers.push(
      maxSittings === 1
        ? 'One sitting preferred for competitive merit slots; check portal circular for supplementary intake waivers.'
        : 'Accepts two O-Level sittings combining WAEC/NECO/NABTEB where approved.'
    );
  }

  if (u.catchmentStates && u.catchmentStates.length > 0 && u.ownership !== 'Private') {
    waivers.push(
      `Catchment quota (${u.catchmentStates.slice(0, 3).join(', ')}${u.catchmentStates.length > 3 ? '...' : ''}) typically lowers departmental aggregate by 3–6 points.`
    );
  }
  return waivers;
}

function computeDefaultAggregateCutoff(u: University, course: CourseRequirement): number {
  const formula = defaultAggregateFor(u);
  const utmeShare = course.jambCutoff / formula.utmeDivisor;
  const assumedPutmePct =
    course.competitiveness === 'Very High'
      ? 68
      : course.competitiveness === 'High'
      ? 60
      : course.competitiveness === 'Moderate'
      ? 52
      : 45;
  const assumedOLevelPct =
    course.competitiveness === 'Very High'
      ? 84
      : course.competitiveness === 'High'
      ? 74
      : 66;
  const putmeShare = (assumedPutmePct / 100) * formula.putmeWeightPct;
  const oLevelShare = (assumedOLevelPct / 100) * formula.oLevelWeightPct;
  return Number((utmeShare + putmeShare + oLevelShare).toFixed(1));
}

const POLY_AND_COE_FALLBACKS: University[] = [
  {
    id: 'yabatech-lagos',
    shortName: 'YABATECH',
    name: 'Yaba College of Technology',
    category: 'Polytechnic',
    ownership: 'Federal',
    state: 'Lagos',
    city: 'Yaba, Lagos',
    zone: 'South-West',
    foundedYear: 1947,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Top-tier federal polytechnic with clear ND-to-HND and UNILAG Direct Entry bridge routes.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'On-campus hostels available; dense student housing around Yaba and Surulere.',
    websiteUrl: 'https://yabatech.edu.ng',
    jambNationalFloor: 100,
    generalJambMinimum: 150,
    costs: {
      annualTuitionMinNgn: 68000,
      annualTuitionMaxNgn: 98000,
      acceptanceFeeNgn: 25000,
      hostelFeeNgn: 35000,
      avgOffCampusLivingNgn: 420000,
      notes: 'NBTE-accredited National Diploma (ND) pathway enabling Direct Entry into 200L university programs.',
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-25',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Screening',
      portalUrl: 'https://yabatech.edu.ng/portal',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      makeCourse('nd-computer-science', {
        name: 'Computer Science (ND)',
        faculty: 'School of Technology',
        degree: 'ND',
        durationYears: 2,
        competitiveness: 'High',
        jambCutoff: 150,
        cutoffHistory: [
          { cycle: '2024/2025', score: 150 },
          { cycle: '2025/2026', score: 150 },
          { cycle: '2026/2027', score: 150 },
        ],
        utmeSubjects: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
        oLevel: {
          mandatory: ['English Language', 'Mathematics', 'Physics'],
          electiveGroups: [
            { label: 'Two Science subjects', options: ['Chemistry', 'Biology', 'Agricultural Science', 'Geography', 'Computer Studies', 'Data Processing'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'Graduates with ND Upper Credit can transfer directly into 200L Computer Science at Nigerian universities.',
        specialWaivers: ['Strong ND-to-Direct Entry bridge: graduates with Upper Credit routinely gain 200L entry into UNILAG, OAU, and LASU.'],
        trapRules: [
          { requiredSubject: 'Mathematics', reason: 'Credit in Mathematics is compulsory for ND Computer Science.' },
          { requiredSubject: 'Physics', reason: 'Physics is required at credit level for technology and computing programs.' },
        ],
      }),
      makeCourse('nd-accountancy', {
        name: 'Accountancy (ND)',
        faculty: 'Management & Business Studies',
        degree: 'ND',
        durationYears: 2,
        competitiveness: 'Moderate',
        jambCutoff: 135,
        cutoffHistory: [
          { cycle: '2024/2025', score: 125 },
          { cycle: '2025/2026', score: 130 },
          { cycle: '2026/2027', score: 135 },
        ],
        utmeSubjects: ['English Language', 'Mathematics', 'Economics', 'Financial Accounting'],
        oLevel: {
          mandatory: ['English Language', 'Mathematics', 'Economics'],
          electiveGroups: [
            { label: 'Two Commercial subjects', options: ['Financial Accounting', 'Commerce', 'Government', 'Geography'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'ND Upper Credit prepares candidates for 200L B.Sc Accounting via JAMB Direct Entry.',
        specialWaivers: ['Accepts Commerce or Government in place of Financial Accounting in UTME.'],
        trapRules: [
          { requiredSubject: 'Mathematics', reason: 'Credit pass in Mathematics is required for NBTE Accountancy programs.' },
        ],
      }),
    ],
  },
  {
    id: 'federal-poly-ilaro',
    shortName: 'FPI Ilaro',
    name: 'Federal Polytechnic, Ilaro',
    category: 'Polytechnic',
    ownership: 'Federal',
    state: 'Ogun',
    city: 'Ilaro',
    zone: 'South-West',
    foundedYear: 1979,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Fast, disciplined academic sessions known for strong engineering and business diploma outputs.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Affordable student housing across Orita and Express road corridor.',
    websiteUrl: 'https://federalpolyilaro.edu.ng',
    jambNationalFloor: 100,
    generalJambMinimum: 120,
    costs: {
      annualTuitionMinNgn: 62000,
      annualTuitionMaxNgn: 92000,
      acceptanceFeeNgn: 20000,
      hostelFeeNgn: 28000,
      avgOffCampusLivingNgn: 190000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-09-30',
      openingWindow: 'August – September 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online Screening + O-Level Check',
      portalUrl: 'https://federalpolyilaro.edu.ng/admissions',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      makeCourse('nd-electrical-eng', {
        name: 'Electrical/Electronics Eng. (ND)',
        faculty: 'Engineering',
        degree: 'ND',
        durationYears: 2,
        competitiveness: 'Moderate',
        jambCutoff: 120,
        cutoffHistory: [
          { cycle: '2024/2025', score: 120 },
          { cycle: '2025/2026', score: 120 },
          { cycle: '2026/2027', score: 120 },
        ],
        utmeSubjects: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
        oLevel: {
          mandatory: ['English Language', 'Mathematics', 'Physics'],
          electiveGroups: [
            { label: 'Two Science/Technical subjects', options: ['Chemistry', 'Technical Drawing', 'Further Mathematics', 'Biology'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'Direct route to 200L B.Eng Electrical Engineering with ND Upper Credit.',
        specialWaivers: ['Accepts candidates scoring 120–149 UTME who miss the 150 national university floor.'],
        trapRules: [
          { requiredSubject: 'Physics', reason: 'Physics is required at credit level for Engineering ND programs.' },
        ],
      }),
      makeCourse('nd-mass-comm', {
        name: 'Mass Communication (ND)',
        faculty: 'Communication & Information Tech',
        degree: 'ND',
        durationYears: 2,
        competitiveness: 'Moderate',
        jambCutoff: 125,
        cutoffHistory: [
          { cycle: '2024/2025', score: 120 },
          { cycle: '2025/2026', score: 120 },
          { cycle: '2026/2027', score: 125 },
        ],
        utmeSubjects: ['English Language', 'Literature in English', 'Government', 'Economics'],
        oLevel: {
          mandatory: ['English Language', 'Mathematics', 'Literature in English'],
          electiveGroups: [
            { label: 'Two Arts/Social Science subjects', options: ['Government', 'CRS', 'IRS', 'Economics', 'History', 'Commerce'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'ND Upper Credit transfers cleanly to 200L Mass Communication via DE.',
        specialWaivers: ['Two sittings accepted across WAEC/NECO/NABTEB.'],
        trapRules: [
          { requiredSubject: 'Literature in English', reason: 'Literature in English is compulsory for Mass Communication.' },
        ],
      }),
    ],
  },
  {
    id: 'kadpoly-kaduna',
    shortName: 'KadPoly',
    name: 'Kaduna Polytechnic',
    category: 'Polytechnic',
    ownership: 'Federal',
    state: 'Kaduna',
    city: 'Kaduna',
    zone: 'North-West',
    foundedYear: 1956,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Moderate',
    calendarNote: 'Largest polytechnic in northern Nigeria with broad NBTE-accredited diploma tracks.',
    hostelAvailability: 'Guaranteed',
    hostelNote: 'Subsidized federal campus hostels across Tudun Wada and Barnawa.',
    websiteUrl: 'https://kadunapoly.edu.ng',
    jambNationalFloor: 100,
    generalJambMinimum: 110,
    costs: {
      annualTuitionMinNgn: 48000,
      annualTuitionMaxNgn: 78000,
      acceptanceFeeNgn: 15000,
      hostelFeeNgn: 22000,
      avgOffCampusLivingNgn: 180000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-10-08',
      openingWindow: 'August – October 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online Screening',
      portalUrl: 'https://kadunapoly.edu.ng/admissions',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      makeCourse('nd-civil-eng', {
        name: 'Civil Engineering Tech. (ND)',
        faculty: 'College of Engineering',
        degree: 'ND',
        durationYears: 2,
        competitiveness: 'Accessible',
        jambCutoff: 110,
        cutoffHistory: [
          { cycle: '2024/2025', score: 100 },
          { cycle: '2025/2026', score: 110 },
          { cycle: '2026/2027', score: 110 },
        ],
        utmeSubjects: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
        oLevel: {
          mandatory: ['English Language', 'Mathematics', 'Physics'],
          electiveGroups: [
            { label: 'Two Science/Technical subjects', options: ['Chemistry', 'Technical Drawing', 'Geography', 'Biology'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'Provides a 2-year ND pathway into ABU/ATBU 200L Civil Engineering via Direct Entry.',
        specialWaivers: ['Open to candidates scoring 110+ in UTME under NBTE guidelines.'],
        trapRules: [
          { requiredSubject: 'Mathematics', reason: 'Mathematics credit is required for ND Engineering Tech.' },
        ],
      }),
    ],
  },
  {
    id: 'fce-akoka',
    shortName: 'FCE Akoka',
    name: 'Federal College of Education (Technical), Akoka',
    category: 'COE',
    ownership: 'Federal',
    state: 'Lagos',
    city: 'Akoka, Lagos',
    zone: 'South-West',
    foundedYear: 1967,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Steady NCCE calendar offering direct NCE-to-200L university Education entry.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Shared urban proximity with UNILAG Akoka housing market.',
    websiteUrl: 'https://fcet-akoka.edu.ng',
    jambNationalFloor: 100,
    generalJambMinimum: 100,
    costs: {
      annualTuitionMinNgn: 42000,
      annualTuitionMaxNgn: 68000,
      acceptanceFeeNgn: 15000,
      hostelFeeNgn: 25000,
      avgOffCampusLivingNgn: 380000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-10-12',
      openingWindow: 'August – October 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Verification',
      portalUrl: 'https://fcet-akoka.edu.ng/admissions',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      makeCourse('nce-comp-math', {
        name: 'Computer Science / Mathematics (NCE)',
        faculty: 'School of Science Education',
        degree: 'NCE',
        durationYears: 3,
        competitiveness: 'Accessible',
        jambCutoff: 100,
        cutoffHistory: [
          { cycle: '2024/2025', score: 100 },
          { cycle: '2025/2026', score: 100 },
          { cycle: '2026/2027', score: 100 },
        ],
        utmeSubjects: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
        oLevel: {
          mandatory: ['English Language', 'Mathematics'],
          electiveGroups: [
            { label: 'Three Science/Tech subjects', options: ['Physics', 'Chemistry', 'Biology', 'Computer Studies', 'Data Processing', 'Further Mathematics'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'NCE Merit pass enables direct transfer into 200L B.Sc(Ed) Computer Science or Mathematics.',
        specialWaivers: ['Accepts candidates scoring 100–149 UTME as an accredited pathway to university degrees.'],
        trapRules: [
          { requiredSubject: 'Mathematics', reason: 'Mathematics is required for Computer Science/Mathematics Education.' },
        ],
      }),
      makeCourse('nce-accounting-ed', {
        name: 'Business Education / Accounting (NCE)',
        faculty: 'School of Business Education',
        degree: 'NCE',
        durationYears: 3,
        competitiveness: 'Accessible',
        jambCutoff: 100,
        cutoffHistory: [
          { cycle: '2024/2025', score: 100 },
          { cycle: '2025/2026', score: 100 },
          { cycle: '2026/2027', score: 100 },
        ],
        utmeSubjects: ['English Language', 'Mathematics', 'Economics', 'Commerce'],
        oLevel: {
          mandatory: ['English Language', 'Mathematics'],
          electiveGroups: [
            { label: 'Three Commercial subjects', options: ['Economics', 'Commerce', 'Financial Accounting', 'Government', 'Civic Education'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'NCE Merit unlocks Direct Entry into 200L Business Education or Economics programs.',
        specialWaivers: ['Accepts two sittings; lower entry baseline of 100 UTME score.'],
        trapRules: [
          { requiredSubject: 'Mathematics', reason: 'Credit pass in Mathematics is required for Business Education.' },
        ],
      }),
    ],
  },
  {
    id: 'auchi-poly-edo',
    shortName: 'AUCHIPOLY',
    name: 'Auchi Polytechnic, Auchi',
    category: 'Polytechnic',
    ownership: 'Federal',
    state: 'Edo',
    city: 'Auchi',
    zone: 'South-South',
    foundedYear: 1963,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'Top South-South federal polytechnic with ND-to-HND and 200L Direct Entry pathways.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Affordable Auchi off-campus student apartments near the campus gates.',
    websiteUrl: 'https://auchipoly.edu.ng',
    jambNationalFloor: 100,
    generalJambMinimum: 120,
    costs: {
      annualTuitionMinNgn: 48000,
      annualTuitionMaxNgn: 78000,
      acceptanceFeeNgn: 20000,
      hostelFeeNgn: 28000,
      avgOffCampusLivingNgn: 140000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-10-10',
      openingWindow: 'August – October 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Verification',
      portalUrl: 'https://auchipoly-online.com',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      makeCourse('nd-comp-sci', {
        name: 'Computer Science (ND)',
        faculty: 'School of ICT',
        degree: 'ND',
        durationYears: 2,
        competitiveness: 'Moderate',
        jambCutoff: 130,
        cutoffHistory: [
          { cycle: '2024/2025', score: 120 },
          { cycle: '2025/2026', score: 125 },
          { cycle: '2026/2027', score: 130 },
        ],
        utmeSubjects: ['English Language', 'Mathematics', 'Physics', 'Chemistry'],
        oLevel: {
          mandatory: ['English Language', 'Mathematics', 'Physics'],
          electiveGroups: [
            { label: 'Two Science subjects', options: ['Chemistry', 'Biology', 'Economics', 'Computer Studies', 'Data Processing'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'ND Upper Credit qualifies for 200L B.Sc Computer Science Direct Entry.',
        trapRules: [{ requiredSubject: 'Mathematics', reason: 'Mathematics is compulsory for Computer Science (ND).' }],
      }),
      makeCourse('nd-accountancy', {
        name: 'Accountancy (ND)',
        faculty: 'School of Business Studies',
        degree: 'ND',
        durationYears: 2,
        competitiveness: 'Accessible',
        jambCutoff: 120,
        cutoffHistory: [
          { cycle: '2024/2025', score: 115 },
          { cycle: '2025/2026', score: 120 },
          { cycle: '2026/2027', score: 120 },
        ],
        utmeSubjects: ['English Language', 'Mathematics', 'Economics', 'Commerce'],
        oLevel: {
          mandatory: ['English Language', 'Mathematics'],
          electiveGroups: [
            { label: 'Three Commercial subjects', options: ['Economics', 'Commerce', 'Financial Accounting', 'Government', 'Civic Education'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'ND Upper Credit opens 200L Accounting Direct Entry across universities.',
        trapRules: [{ requiredSubject: 'Mathematics', reason: 'Mathematics credit is required for Accountancy (ND).' }],
      }),
    ],
  },
  {
    id: 'alvan-ikoku-owerri',
    shortName: 'ALVAN',
    name: 'Alvan Ikoku Federal University of Education',
    category: 'COE',
    ownership: 'Federal',
    state: 'Imo',
    city: 'Owerri',
    zone: 'South-East',
    foundedYear: 1963,
    nucStatus: 'Full Accreditation',
    calendarStability: 'Fast',
    calendarNote: 'South-East teacher-education institution offering accessible NCE-to-200L pathways.',
    hostelAvailability: 'Balloting / Limited',
    hostelNote: 'Mix of campus hostels and affordable Owerri student lodges.',
    websiteUrl: 'https://alvanikoku.edu.ng',
    jambNationalFloor: 100,
    generalJambMinimum: 100,
    costs: {
      annualTuitionMinNgn: 45000,
      annualTuitionMaxNgn: 72000,
      acceptanceFeeNgn: 18000,
      hostelFeeNgn: 28000,
      avgOffCampusLivingNgn: 180000,
    },
    postUtme: {
      status: 'Open',
      deadlineDate: '2026-10-15',
      openingWindow: 'August – October 2026',
      formFeeNgn: 2000,
      screeningFormat: 'Online O-Level + UTME Verification',
      portalUrl: 'https://alvanikoku.edu.ng/admissions',
    },
    last_verified_cycle: '2026/2027 Cycle',
    courses: [
      makeCourse('nce-bio-chem', {
        name: 'Biology / Chemistry Education (NCE)',
        faculty: 'School of Natural Sciences',
        degree: 'NCE',
        durationYears: 3,
        competitiveness: 'Accessible',
        jambCutoff: 100,
        cutoffHistory: [
          { cycle: '2024/2025', score: 100 },
          { cycle: '2025/2026', score: 100 },
          { cycle: '2026/2027', score: 100 },
        ],
        utmeSubjects: ['English Language', 'Biology', 'Chemistry', 'Physics'],
        oLevel: {
          mandatory: ['English Language', 'Mathematics', 'Biology', 'Chemistry'],
          electiveGroups: [
            { label: 'One Science subject', options: ['Physics', 'Agricultural Science', 'Geography'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'NCE Merit qualifies for 200L Biology or Chemistry Education Direct Entry.',
        trapRules: [{ requiredSubject: 'Biology', reason: 'Biology credit is compulsory for Biology/Chemistry Education.' }],
      }),
      makeCourse('nce-eng-lit', {
        name: 'English / Literature Education (NCE)',
        faculty: 'School of Languages',
        degree: 'NCE',
        durationYears: 3,
        competitiveness: 'Accessible',
        jambCutoff: 100,
        cutoffHistory: [
          { cycle: '2024/2025', score: 100 },
          { cycle: '2025/2026', score: 100 },
          { cycle: '2026/2027', score: 100 },
        ],
        utmeSubjects: ['English Language', 'Literature in English', 'Government', 'CRS'],
        oLevel: {
          mandatory: ['English Language', 'Literature in English'],
          electiveGroups: [
            { label: 'Three Arts/Social Science subjects', options: ['Government', 'CRS', 'IRS', 'History', 'Economics', 'Civic Education'] },
          ],
          maxSittings: 2,
        },
        directEntry: 'NCE Merit opens 200L English/Education Direct Entry.',
        trapRules: [{ requiredSubject: 'Literature in English', reason: 'Literature in English is required for English/Literature (NCE).' }],
      }),
    ],
  },
];

const ENRICHED_UNIVERSITIES: University[] = SEED_UNIVERSITIES_RAW.map((u) => {
  const formula = defaultAggregateFor(u);
  return {
    ...u,
    category: u.category ?? 'University',
    jambNationalFloor: u.jambNationalFloor ?? 150,
    aggregateFormula: u.aggregateFormula ?? formula,
    courses: u.courses.map((c) => ({
      ...c,
      aggregateCutoff: c.aggregateCutoff ?? computeDefaultAggregateCutoff(u, c),
      deRequirements: c.deRequirements ?? defaultDERequirements(c.id, c.oLevel.maxSittings),
      specialWaivers: c.specialWaivers ?? defaultSpecialWaivers(u, c.id, c.oLevel.maxSittings),
    })),
  };
});

export const SEED_UNIVERSITIES: University[] = [
  ...ENRICHED_UNIVERSITIES,
  ...POLY_AND_COE_FALLBACKS,
];

export const DEFAULT_DATASET_META: UniversityDatasetMeta = {
  source: 'seed',
  recordCount: SEED_UNIVERSITIES.length,
  verifiedCycle: '2026/2027 Cycle',
};

/**
 * Data repository abstraction layer so seed data can later be replaced
 * with a Supabase / REST API fetch without touching UI components.
 */
export async function fetchUniversitiesRepository(): Promise<University[]> {
  return SEED_UNIVERSITIES;
}

export function validateUniversityDataset(raw: unknown): raw is University[] {
  if (!Array.isArray(raw) || raw.length === 0) return false;
  return raw.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const u = item as Record<string, unknown>;
    return (
      typeof u.id === 'string' &&
      typeof u.name === 'string' &&
      typeof u.shortName === 'string' &&
      (u.ownership === 'Federal' || u.ownership === 'State' || u.ownership === 'Private') &&
      typeof u.state === 'string' &&
      typeof u.last_verified_cycle === 'string' &&
      Array.isArray(u.courses) &&
      typeof u.costs === 'object' &&
      u.costs !== null &&
      typeof u.postUtme === 'object' &&
      u.postUtme !== null
    );
  });
}
