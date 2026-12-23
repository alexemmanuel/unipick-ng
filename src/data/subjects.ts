import { GeopoliticalZone, OLevelGrade, SubjectCode } from '../types/university';

export const O_LEVEL_GRADES: OLevelGrade[] = [
  'A1',
  'B2',
  'B3',
  'C4',
  'C5',
  'C6',
  'D7',
  'E8',
  'F9',
];

const CREDIT_GRADES = new Set<OLevelGrade>(['A1', 'B2', 'B3', 'C4', 'C5', 'C6']);

export function isCreditPass(grade: OLevelGrade): boolean {
  return CREDIT_GRADES.has(grade);
}

export const GRADE_POINTS: Record<OLevelGrade, number> = {
  A1: 9,
  B2: 8,
  B3: 7,
  C4: 6,
  C5: 5,
  C6: 4,
  D7: 3,
  E8: 2,
  F9: 1,
};

export const SUBJECT_NAMES: Record<SubjectCode, string> = {
  ENG: 'English Language',
  MTH: 'Mathematics',
  PHY: 'Physics',
  CHM: 'Chemistry',
  BIO: 'Biology',
  AGR: 'Agricultural Science',
  ECO: 'Economics',
  GOV: 'Government',
  LIT: 'Literature in English',
  CRS: 'CRS',
  IRS: 'IRS',
  GEO: 'Geography',
  COM: 'Commerce',
  ACC: 'Financial Accounting',
  CIV: 'Civic Education',
  HIS: 'History',
  FMT: 'Further Mathematics',
  CSC: 'Computer Studies',
};

export const SUBJECT_NAME_TO_CODE: Record<string, SubjectCode> = {
  'English Language': 'ENG',
  Mathematics: 'MTH',
  Physics: 'PHY',
  Chemistry: 'CHM',
  Biology: 'BIO',
  'Agricultural Science': 'AGR',
  Economics: 'ECO',
  Government: 'GOV',
  'Literature in English': 'LIT',
  'Literature-in-English': 'LIT',
  CRS: 'CRS',
  IRS: 'IRS',
  Geography: 'GEO',
  Commerce: 'COM',
  'Financial Accounting': 'ACC',
  'Civic Education': 'CIV',
  History: 'HIS',
  'Further Mathematics': 'FMT',
  'Computer Studies': 'CSC',
  'Data Processing': 'CSC',
};

export const UTME_ELECTIVE_CODES: SubjectCode[] = [
  'MTH',
  'PHY',
  'CHM',
  'BIO',
  'AGR',
  'ECO',
  'GOV',
  'LIT',
  'CRS',
  'IRS',
  'GEO',
  'COM',
  'ACC',
  'HIS',
  'CSC',
];

export const NIGERIAN_SUBJECTS: string[] = [
  'English Language',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Further Mathematics',
  'Agricultural Science',
  'Geography',
  'Economics',
  'Literature in English',
  'Government',
  'CRS',
  'IRS',
  'Commerce',
  'Financial Accounting',
  'Civic Education',
  'History',
  'Visual Arts',
  'Technical Drawing',
  'Computer Studies',
  'Data Processing',
  'Yoruba',
  'Igbo',
  'Hausa',
  'French',
  'Food and Nutrition',
];

export const SUBJECT_PRESETS: {
  id: string;
  label: string;
  utmeSubjects: SubjectCode[];
  subjects: { subject: string; grade: OLevelGrade }[];
}[] = [
  {
    id: 'science',
    label: 'Science',
    utmeSubjects: ['BIO', 'CHM', 'PHY'],
    subjects: [
      { subject: 'English Language', grade: 'B2' },
      { subject: 'Mathematics', grade: 'B3' },
      { subject: 'Physics', grade: 'B3' },
      { subject: 'Chemistry', grade: 'C4' },
      { subject: 'Biology', grade: 'B2' },
    ],
  },
  {
    id: 'engineering',
    label: 'Eng / CS',
    utmeSubjects: ['MTH', 'PHY', 'CHM'],
    subjects: [
      { subject: 'English Language', grade: 'B2' },
      { subject: 'Mathematics', grade: 'A1' },
      { subject: 'Physics', grade: 'B2' },
      { subject: 'Chemistry', grade: 'B3' },
      { subject: 'Further Mathematics', grade: 'C4' },
    ],
  },
  {
    id: 'commercial',
    label: 'Commercial',
    utmeSubjects: ['MTH', 'ECO', 'ACC'],
    subjects: [
      { subject: 'English Language', grade: 'B3' },
      { subject: 'Mathematics', grade: 'B3' },
      { subject: 'Economics', grade: 'B2' },
      { subject: 'Financial Accounting', grade: 'C4' },
      { subject: 'Commerce', grade: 'C4' },
    ],
  },
  {
    id: 'arts',
    label: 'Arts / Law',
    utmeSubjects: ['LIT', 'GOV', 'CRS'],
    subjects: [
      { subject: 'English Language', grade: 'A1' },
      { subject: 'Mathematics', grade: 'C5' },
      { subject: 'Literature in English', grade: 'B2' },
      { subject: 'Government', grade: 'B2' },
      { subject: 'CRS', grade: 'B3' },
    ],
  },
];

export const GEOPOLITICAL_ZONES: GeopoliticalZone[] = [
  'South-West',
  'South-East',
  'South-South',
  'North-Central',
  'North-West',
  'North-East',
];

export const ZONE_STATES: Record<GeopoliticalZone, string[]> = {
  'South-West': ['Ekiti', 'Lagos', 'Ogun', 'Ondo', 'Osun', 'Oyo'],
  'South-East': ['Abia', 'Anambra', 'Ebonyi', 'Enugu', 'Imo'],
  'South-South': ['Akwa Ibom', 'Bayelsa', 'Cross River', 'Delta', 'Edo', 'Rivers'],
  'North-Central': ['Benue', 'FCT Abuja', 'Kogi', 'Kwara', 'Nasarawa', 'Niger', 'Plateau'],
  'North-West': ['Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Sokoto', 'Zamfara'],
  'North-East': ['Adamawa', 'Bauchi', 'Borno', 'Gombe', 'Taraba', 'Yobe'],
};
