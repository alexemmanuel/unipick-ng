import {
  GRADE_POINTS,
  SUBJECT_NAME_TO_CODE,
  SUBJECT_NAMES,
  isCreditPass,
} from '../data/subjects';
import {
  AggregateBreakdown,
  CourseRequirement,
  EligibilityResult,
  EligibilityStatus,
  OLevelGrade,
  StudentProfile,
  SubjectCode,
  SubjectTrapFinding,
  TrapFlag,
  University,
} from '../types/university';

const OLEVEL_PCT_SCALE: Record<OLevelGrade, number> = {
  A1: 1.0,
  B2: 0.9,
  B3: 0.8,
  C4: 0.7,
  C5: 0.6,
  C6: 0.5,
  D7: 0.3,
  E8: 0.2,
  F9: 0.0,
};

/**
 * Estimate monthly student living allowance (feeding, transport, data, handouts)
 * by geopolitical zone / city cost tier for a 9-month (2-semester) academic session.
 */
export function getEstimatedMonthlyLivingNgn(university: University): number {
  if (university.state === 'Lagos' || university.state === 'FCT Abuja') return 95000;
  if (university.state === 'Rivers') return 80000;
  if (university.ownership === 'Private') return 75000;
  if (university.zone === 'South-West' || university.zone === 'South-South') return 60000;
  if (university.zone === 'South-East' || university.zone === 'North-Central') return 50000;
  return 45000;
}

/**
 * Computes true first-year cost using either campus hostel or off-campus rent
 * plus 9 months of estimated student living expenses (2 semesters).
 */
export function calculateTrueFirstYearCost(
  university: University,
  annualTuitionNgn: number,
  preferHostel = true
): number {
  const accommodation =
    preferHostel &&
    university.hostelAvailability !== 'Off-Campus Only' &&
    university.costs.hostelFeeNgn > 0
      ? university.costs.hostelFeeNgn
      : university.costs.avgOffCampusLivingNgn > 0
      ? university.costs.avgOffCampusLivingNgn
      : university.costs.hostelFeeNgn;

  const monthlyLiving = getEstimatedMonthlyLivingNgn(university);
  return annualTuitionNgn + university.costs.acceptanceFeeNgn + accommodation + monthlyLiving * 9;
}

export const NO_JAMB_PATHWAY_BY_SCHOOL_ID: Record<string, string> = {
  'ui-ibadan': 'JUPEB / Distance Learning (DLC)',
  'unilag-lagos': 'Foundation / JUPEB / DLI',
  'oau-ife': 'Pre-Degree / CDL',
  'futa-akure': 'UABS / Pre-Degree',
  'unilorin-ilorin': 'Remedial / JUPEB',
  'unn-nsukka': 'JUPEB / Sandwich',
  'abu-zaria': 'SBRS / IJMB / Distance Learning',
  'buk-kano': 'IJMB / Remedial',
  'uniben-benin': 'JUPEB / Part-Time',
  'unimaid-maiduguri': 'Remedial / Distance Learning',
  'lasu-lagos': 'Foundation / JUPEB / Part-Time',
  'lautech-ogbomoso': 'Pre-Degree / JUPEB / Part-Time',
  'esut-enugu': 'JUPEB / Pre-Degree / Part-Time',
  'rsu-portharcourt': 'Basic Studies / Part-Time',
  'kasu-kaduna': 'IJMB / Remedial',
  'covenant-ota': 'Pre-Degree / JUPEB',
  'babcock-ilishan': 'JUPEB / Pre-Degree',
  'nile-abuja': 'JUPEB / IJMB / Foundation',
  'uniport-ph': 'Basic Studies / Certificate',
  'unizik-awka': 'Pre-Science / JUPEB / CEP',
  'unical-calabar': 'JUPEB / Pre-Degree / CES',
  'uniabuja-fct': 'Remedial / Distance Learning (CDL)',
  'unijos-plateau': 'Remedial / Part-Time',
  'futminna-niger': 'IJMB / Pre-Degree',
  'udusok-sokoto': 'Matriculation / IJMB',
  'delsu-abraka': 'Pre-Degree / Weekend',
  'oou-ago': 'Pre-Degree / JUPEB / Part-Time',
  'eksu-ado': 'Pre-Degree / Part-Time',
  'absu-uturu': 'Pre-Degree / IDEA',
  'imsu-owerri': 'Pre-Degree / JUPEB / Weekend',
  'paau-anyigba': 'Remedial / IJMB',
  'pau-lagos': 'Foundation / A-Level Transfer',
  'abuad-ado': 'Degree Foundation / JUPEB / Pre-Degree',
  'landmark-omuaran': 'JUPEB / Pre-Degree',
  'yabatech-lagos': 'Part-Time ND / HND',
  'federal-poly-ilaro': 'Part-Time ND / HND',
  'kadpoly-kaduna': 'Part-Time ND / IJMB',
  'fce-akoka': 'Pre-NCE / Part-Time NCE',
};

export function getNoJambPathway(university: University): string | null {
  const mapped = NO_JAMB_PATHWAY_BY_SCHOOL_ID[university.id];
  if (mapped) return mapped;
  // Support custom or live-added schools that list non-UTME entry pathways (Foundation, JUPEB, IJMB, ND, NCE, Part-Time, Distance)
  const hasAltRoute = university.courses.some((c) => {
    const text = `${c.directEntry ?? ''} ${(c.deRequirements?.acceptedPathways ?? []).join(' ')}`.toLowerCase();
    return /jupeb|ijmb|foundation|pre-degree|pre-nce|part-time|distance|remedial|a-level/.test(text);
  });
  return hasAltRoute ? 'Foundation / JUPEB / Part-Time' : null;
}

/**
 * Computes school-specific aggregate breakdown & required Post-UTME %
 * to beat last cycle's departmental aggregate cut-off.
 */
export function computeAggregateBreakdown(
  university: University,
  course: CourseRequirement,
  profile: StudentProfile
): AggregateBreakdown | null {
  const formula = university.aggregateFormula;
  if (!formula || profile.admissionMode === 'DIRECT_ENTRY' || profile.skipJamb) return null;

  const utmeMax = Number((400 / formula.utmeDivisor).toFixed(1));
  const utmePoints = Number((profile.jambScore / formula.utmeDivisor).toFixed(1));

  // Deduplicate by subject keeping the best grade per unique subject
  const bestBySubject = new Map<string, OLevelGrade>();
  for (const entry of profile.oLevels) {
    const key = entry.subject.trim();
    if (!key) continue;
    const prev = bestBySubject.get(key);
    if (!prev || GRADE_POINTS[entry.grade] > GRADE_POINTS[prev]) {
      bestBySubject.set(key, entry.grade);
    }
  }

  // Best 5 unique O-Level subjects normalized to the school's O-Level weight
  const topGrades = Array.from(bestBySubject.values())
    .sort((a, b) => GRADE_POINTS[b] - GRADE_POINTS[a])
    .slice(0, 5);
  const perSubjMax = formula.oLevelWeightPct / 5;
  const oLevelPoints = Number(
    topGrades
      .reduce((sum, g) => sum + perSubjMax * OLEVEL_PCT_SCALE[g], 0)
      .toFixed(1)
  );

  const targetAggregate = course.aggregateCutoff ?? 60;
  let requiredPostUtmePct: number | null = null;
  if (formula.putmeWeightPct > 0) {
    const neededFromPutme = targetAggregate - utmePoints - oLevelPoints;
    const rawPct = (neededFromPutme / formula.putmeWeightPct) * 100;
    requiredPostUtmePct = Number(Math.max(0, rawPct).toFixed(1));
  }

  return {
    formulaLabel: formula.label,
    utmePoints,
    utmeMax,
    oLevelPoints,
    oLevelMax: formula.oLevelWeightPct,
    putmeMax: formula.putmeWeightPct,
    targetAggregate,
    requiredPostUtmePct,
    projectedAtPct: (putmePct: number) => {
      const clamped = Math.max(0, Math.min(100, putmePct));
      const putmePts = (clamped / 100) * formula.putmeWeightPct;
      return Number((utmePoints + oLevelPoints + putmePts).toFixed(1));
    },
  };
}

/**
 * Evaluates a single candidate against a single university-course pair
 * supporting both UTME (with two-tier cut-offs & aggregate targets)
 * and Direct Entry (DE) modes.
 */
export function evaluateEligibility(
  university: University,
  course: CourseRequirement,
  profile: StudentProfile
): EligibilityResult {
  const traps: TrapFlag[] = [];
  const subjectTraps: SubjectTrapFinding[] = [];
  const trappedSubjects = new Set<string>();
  const missingOLevelSubjects: string[] = [];
  const missingElectiveGroups: string[] = [];
  const isDE = profile.admissionMode === 'DIRECT_ENTRY';
  const nationalFloor =
    university.jambNationalFloor ??
    (university.category === 'Polytechnic' || university.category === 'COE' ? 100 : 150);

  // 1. Sittings check (applies in both UTME & DE)
  if (profile.sittings > course.oLevel.maxSittings) {
    traps.push({
      code: 'TOO_MANY_SITTINGS',
      severity: 'DISQUALIFYING',
      message: `${university.shortName} requires ${course.oLevel.maxSittings} sitting for ${course.name}, but you selected ${profile.sittings} sittings.`,
    });
  }

  // 2. Build lookup map of candidate's best O-Level grades & credit subjects
  const oLevelMap = new Map<string, OLevelGrade>();
  const creditSubjects = new Set<string>();
  for (const entry of profile.oLevels) {
    if (!entry.subject) continue;
    const prev = oLevelMap.get(entry.subject);
    if (!prev || GRADE_POINTS[entry.grade] > GRADE_POINTS[prev]) {
      oLevelMap.set(entry.subject, entry.grade);
    }
  }
  for (const [subj, grade] of oLevelMap.entries()) {
    if (isCreditPass(grade)) {
      creditSubjects.add(subj);
    }
  }

  // 3. Check compulsory O-Level credits
  const trapRuleBySubject = new Map<string, string>();
  for (const rule of course.trapRules) {
    trapRuleBySubject.set(rule.requiredSubject, rule.reason);
  }

  const usedCreditSubjects = new Set<string>();
  for (const subj of course.oLevel.mandatory) {
    const grade = oLevelMap.get(subj);
    const ruleReason = trapRuleBySubject.get(subj);

    if (!grade) {
      missingOLevelSubjects.push(subj);
      trappedSubjects.add(subj);
      const msg = ruleReason
        ? `Missing compulsory O-Level credit in ${subj}. ${ruleReason}`
        : `Missing compulsory O-Level credit in ${subj}.`;
      traps.push({
        code: 'MISSING_COMPULSORY_OLEVEL',
        severity: 'DISQUALIFYING',
        message: msg,
      });
      subjectTraps.push({
        subject: subj,
        issue: 'missing',
        explanation: ruleReason ?? `Required at credit level (C6+) for ${course.name}.`,
      });
    } else if (!isCreditPass(grade)) {
      missingOLevelSubjects.push(subj);
      trappedSubjects.add(subj);
      const msg = ruleReason
        ? `${subj} grade (${grade}) is below credit pass (C6). ${ruleReason}`
        : `Your grade in ${subj} (${grade}) is below the minimum credit pass (C6).`;
      traps.push({
        code: 'OLEVEL_GRADE_TOO_LOW',
        severity: 'DISQUALIFYING',
        message: msg,
      });
      subjectTraps.push({
        subject: subj,
        issue: 'below_credit',
        grade,
        explanation: ruleReason ?? `Grade ${grade} is below C6 minimum for ${course.name}.`,
      });
    } else {
      usedCreditSubjects.add(subj);
    }
  }

  for (const rule of course.trapRules) {
    if (
      trappedSubjects.has(rule.requiredSubject) ||
      course.oLevel.mandatory.includes(rule.requiredSubject)
    ) {
      continue;
    }
    const grade = oLevelMap.get(rule.requiredSubject);
    if (!grade || !isCreditPass(grade)) {
      trappedSubjects.add(rule.requiredSubject);
      traps.push({
        code: grade ? 'OLEVEL_GRADE_TOO_LOW' : 'MISSING_COMPULSORY_OLEVEL',
        severity: 'DISQUALIFYING',
        message: grade
          ? `${rule.requiredSubject} (${grade}) is below C6. ${rule.reason}`
          : `Missing ${rule.requiredSubject}. ${rule.reason}`,
      });
      subjectTraps.push({
        subject: rule.requiredSubject,
        issue: grade ? 'below_credit' : 'missing',
        grade,
        explanation: rule.reason,
      });
    }
  }

  // 4. Check flexible O-level subject groups without double-counting credits
  const filledCount = profile.oLevels.filter((o) => o.subject.trim().length > 0).length;
  for (const group of course.oLevel.electiveGroups) {
    const matches = group.options.filter(
      (subj) => creditSubjects.has(subj) && !usedCreditSubjects.has(subj)
    );
    const lower = group.label.toLowerCase();
    const pickCount = lower.startsWith('three ') ? 3 : lower.startsWith('two ') ? 2 : 1;
    if (matches.length < pickCount && filledCount >= 5) {
      missingElectiveGroups.push(group.label);
      traps.push({
        code: 'MISSING_OLEVEL_GROUP',
        severity: 'DISQUALIFYING',
        message: `O-Level trap: Need ${pickCount} additional credit(s) from [${group.label}]. Found ${matches.length}.`,
      });
    } else {
      matches.slice(0, pickCount).forEach((m) => usedCreditSubjects.add(m));
    }
  }

  // 5. Mode-specific screening: No-JAMB route, UTME combo & cut-offs, OR Direct Entry pathway
  const skipJamb = !isDE && Boolean(profile.skipJamb);
  const noJambPathway = getNoJambPathway(university);
  let utmePassed = true;
  let deQualified = true;
  const scoreMargin = skipJamb ? 0 : profile.jambScore - course.jambCutoff;

  if (skipJamb) {
    // Non-JAMB route: judged strictly on O-Levels and budget (no UTME score or subjects)
    utmePassed = true;
  } else if (isDE) {
    const accepted = course.deRequirements?.acceptedPathways;
    if (accepted && accepted.length > 0 && !accepted.includes(profile.deQualification)) {
      deQualified = false;
      traps.push({
        code: 'DE_QUALIFICATION_GAP',
        severity: 'DISQUALIFYING',
        message: `${university.shortName} ${course.name} Direct Entry accepts ${accepted.join(', ')}. Your selected credential (${profile.deQualification}) does not match.`,
      });
    }
  } else {
    // UTME subject combination check (ENG always compulsory)
    const utmePool = new Set<SubjectCode>(['ENG', ...(profile.utmeSubjects ?? [])]);
    if (profile.utmeSubjects && profile.utmeSubjects.length > 0) {
      const requiredCodes = new Set<SubjectCode>();
      for (const subjName of course.utmeSubjects) {
        const code = SUBJECT_NAME_TO_CODE[subjName];
        if (code) requiredCodes.add(code);
      }
      for (const reqCode of requiredCodes) {
        const hasMatch =
          utmePool.has(reqCode) ||
          (reqCode === 'CRS' && utmePool.has('IRS')) ||
          (reqCode === 'IRS' && utmePool.has('CRS'));
        if (!hasMatch) {
          utmePassed = false;
          const label =
            reqCode === 'CRS' || reqCode === 'IRS' ? 'CRS or IRS' : SUBJECT_NAMES[reqCode];
          traps.push({
            code: 'INVALID_UTME_COMBO',
            severity: 'DISQUALIFYING',
            message: `UTME trap: ${course.name} at ${university.shortName} requires ${label} in JAMB.`,
          });
        }
      }
    }

    // Two-tier cut-off checks
    if (profile.jambScore < nationalFloor) {
      traps.push({
        code: 'SCORE_BELOW_NATIONAL_FLOOR',
        severity: 'DISQUALIFYING',
        message: `Below 2026/2027 JAMB national floor (${nationalFloor}) for ${
          university.category ?? 'University'
        } admission. Consider Polytechnics/COEs (100 baseline) for ND/NCE-to-DE.`,
      });
    } else if (profile.jambScore < university.generalJambMinimum) {
      traps.push({
        code: 'SCORE_BELOW_INTERNAL_FLOOR',
        severity: 'DISQUALIFYING',
        message: `Score (${profile.jambScore}) is below ${university.shortName}'s internal screening floor (${university.generalJambMinimum}), even though it clears the ${nationalFloor} national minimum.`,
      });
    } else if (scoreMargin < 0) {
      traps.push({
        code: 'SCORE_BELOW_CUTOFF',
        severity: 'DISQUALIFYING',
        message: `Your score (${profile.jambScore}) is ${Math.abs(scoreMargin)} points below the departmental cut-off (${course.jambCutoff}).`,
      });
    } else if (scoreMargin < 15) {
      traps.push({
        code: 'SCORE_BELOW_CUTOFF',
        severity: 'WARNING',
        message: `Thin margin (+${scoreMargin} above cut-off). You will need a strong Post-UTME score.`,
      });
    }
  }

  const oLevelPassed =
    missingOLevelSubjects.length === 0 &&
    missingElectiveGroups.length === 0 &&
    !traps.some(
      (t) =>
        t.code === 'TOO_MANY_SITTINGS' ||
        t.code === 'MISSING_COMPULSORY_OLEVEL' ||
        t.code === 'OLEVEL_GRADE_TOO_LOW' ||
        t.code === 'MISSING_OLEVEL_GROUP'
    );

  // 6. True First-Year Cost & Budget
  const annualTuitionNgn =
    course.annualTuitionOverrideNgn ?? university.costs.annualTuitionMinNgn;
  const estimatedLivingMonthlyNgn = getEstimatedMonthlyLivingNgn(university);
  const estimatedFirstYearCostNgn = calculateTrueFirstYearCost(
    university,
    annualTuitionNgn,
    profile.preferHostel
  );
  const accommodation =
    profile.preferHostel &&
    university.hostelAvailability !== 'Off-Campus Only' &&
    university.costs.hostelFeeNgn > 0
      ? university.costs.hostelFeeNgn
      : university.costs.avgOffCampusLivingNgn > 0
      ? university.costs.avgOffCampusLivingNgn
      : university.costs.hostelFeeNgn;
  const totalAnnualRecurringNgn =
    annualTuitionNgn + accommodation + estimatedLivingMonthlyNgn * 9;

  const hasBudgetCap = profile.maxAnnualTuitionNgn > 0;
  const budgetRemainingNgn = hasBudgetCap
    ? profile.maxAnnualTuitionNgn - annualTuitionNgn
    : null;
  const withinBudget = !hasBudgetCap || annualTuitionNgn <= profile.maxAnnualTuitionNgn;

  if (!withinBudget && budgetRemainingNgn !== null) {
    traps.push({
      code: 'OVER_BUDGET',
      severity: 'WARNING',
      message: `Annual tuition (₦${annualTuitionNgn.toLocaleString('en-NG')}) exceeds your budget by ₦${Math.abs(budgetRemainingNgn).toLocaleString('en-NG')}.`,
    });
  }

  // 7. Compute school-specific aggregate breakdown
  const aggregate = computeAggregateBreakdown(university, course, profile);

  // 8. Determine status & internal ranking
  const hasDisqualifyingSubjectTrap = !oLevelPassed || !utmePassed || !deQualified;
  const hasWarning = traps.some((t) => t.severity === 'WARNING');

  let status: EligibilityStatus;
  let summaryReason: string;

  if (hasDisqualifyingSubjectTrap) {
    status = 'Subject Trap';
    const firstTrap = traps.find((t) => t.severity === 'DISQUALIFYING');
    summaryReason = firstTrap ? firstTrap.message : 'Subject, sitting, or DE requirement gap';
  } else if (!isDE && !skipJamb && profile.jambScore < nationalFloor) {
    status = 'Below Cut-Off';
    summaryReason = `Below ${nationalFloor} JAMB national floor`;
  } else if (!isDE && !skipJamb && scoreMargin < 0) {
    status =
      scoreMargin >= -15 && profile.jambScore >= university.generalJambMinimum
        ? 'Borderline'
        : 'Below Cut-Off';
    summaryReason = `${Math.abs(scoreMargin)} marks below departmental cut-off (${course.jambCutoff})`;
  } else if (!withinBudget) {
    status = 'Over Budget';
    summaryReason = `Tuition exceeds cap by ₦${Math.abs(budgetRemainingNgn ?? 0).toLocaleString('en-NG')}`;
  } else if (!isDE && !skipJamb && hasWarning) {
    status = 'Borderline';
    summaryReason = `Thin margin (+${scoreMargin} above cut-off) — strong Post-UTME needed`;
  } else {
    status = 'Eligible';
    summaryReason = skipJamb
      ? `O-Level & budget match · ${noJambPathway ?? 'Non-JAMB route'}`
      : isDE
      ? `Matches ${profile.deQualification} DE pathway`
      : `+${scoreMargin} marks above cut-off`;
  }

  let matchScore = 100;
  const hasDisqualifyingTrap = traps.some((t) => t.severity === 'DISQUALIFYING');
  if (hasDisqualifyingTrap) matchScore -= 60;
  if (!isDE && !skipJamb && scoreMargin < 0) matchScore -= Math.min(30, Math.abs(scoreMargin));
  if (!isDE && !skipJamb && scoreMargin > 0) matchScore += Math.min(10, Math.floor(scoreMargin / 5));
  if (!withinBudget) matchScore -= 15;
  if (university.calendarStability === 'Fast') matchScore += 3;
  matchScore = Math.max(0, Math.min(100, matchScore));

  const statusRank =
    status === 'Eligible'
      ? 500
      : status === 'Borderline'
      ? 360
      : status === 'Over Budget'
      ? 280
      : status === 'Below Cut-Off'
      ? 200
      : 100;

  return {
    key: `${university.id}::${course.id}`,
    university,
    course,
    status,
    scoreMargin,
    annualTuitionNgn,
    estimatedLivingMonthlyNgn,
    estimatedFirstYearCostNgn,
    budgetRemainingNgn,
    totalAnnualRecurringNgn,
    oLevelPassed,
    utmePassed,
    withinBudget,
    missingOLevelSubjects,
    missingElectiveGroups,
    subjectTraps,
    traps,
    aggregate,
    rankWeight: statusRank + matchScore,
    summaryReason,
  };
}

export function matchAllUniversities(
  universities: University[],
  profile: StudentProfile
): EligibilityResult[] {
  const query = profile.courseQuery.trim().toLowerCase();
  const results: EligibilityResult[] = [];

  const requireNoJambRoute =
    profile.admissionMode === 'UTME' && Boolean(profile.skipJamb);

  for (const uni of universities) {
    if (requireNoJambRoute && !getNoJambPathway(uni)) {
      continue;
    }
    const cat = uni.category ?? 'University';
    if (profile.institutionCategory !== 'All' && cat !== profile.institutionCategory) {
      continue;
    }
    if (profile.institutionType !== 'All' && uni.ownership !== profile.institutionType) {
      continue;
    }
    if (profile.preferredZone !== 'All' && uni.zone !== profile.preferredZone) {
      continue;
    }
    if (profile.preferredState !== 'All' && uni.state !== profile.preferredState) {
      continue;
    }

    for (const course of uni.courses) {
      if (query) {
        const hay = `${course.name} ${course.faculty} ${uni.name} ${uni.shortName} ${uni.state} ${cat}`.toLowerCase();
        if (!hay.includes(query)) continue;
      }
      results.push(evaluateEligibility(uni, course, profile));
    }
  }

  return results.sort((a, b) => b.rankWeight - a.rankWeight);
}

export type RescueCategory = 'same_school' | 'high_value_backup' | 'lower_floor_switch';

export interface RescueSuggestion {
  result: EligibilityResult;
  category: RescueCategory;
  badgeLabel: string;
  reason: string;
}

const HIGH_VALUE_BACKUP_KEYWORDS = [
  'software engineering',
  'cyber security',
  'information technology',
  'microbiology',
  'biochemistry',
  'biotechnology',
  'industrial chemistry',
  'data science',
  'estate management',
  'economics',
  'banking',
  'finance',
  'accounting',
  'sociology',
  'psychology',
  'mass communication',
  'english',
  'pharmacy',
  'radiography',
  'physiotherapy',
  'medical laboratory',
  'nursing',
  'computer engineering',
  'electrical',
  'civil',
  'architecture',
  'quantity surveying',
  'survey',
  'agriculture',
  'statistics',
];

/**
 * "Rescue My Slot" Change-of-Course / Change-of-Institution engine.
 * Finds realistic backup courses & lower-competition schools matching the candidate's
 * EXISTING 4 UTME subjects and O-Levels with zero subject changes required.
 */
export function buildRescueMatches(
  results: EligibilityResult[],
  profile: StudentProfile
): RescueSuggestion[] {
  if (results.length === 0) return [];
  const isDE = profile.admissionMode === 'DIRECT_ENTRY';
  const skipJamb = !isDE && Boolean(profile.skipJamb);

  // Determine candidate's top target school (if filtered via search) to label same-school switches
  const queryLower = profile.courseQuery.trim().toLowerCase();

  // Only keep courses with ZERO UTME/O-Level traps that are realistically attainable
  const candidates = results.filter((r) => {
    if (!r.utmePassed || !r.oLevelPassed) return false;
    if (r.status === 'Subject Trap') return false;
    if (isDE || skipJamb) {
      return r.status === 'Eligible';
    }
    return r.status === 'Eligible' || r.status === 'Borderline';
  });

  const scored: { suggestion: RescueSuggestion; priority: number }[] = candidates.map((r) => {
    const courseLower = r.course.name.toLowerCase();
    const matchesTargetSchool =
      queryLower.length > 0 &&
      (r.university.shortName.toLowerCase().includes(queryLower) ||
        r.university.name.toLowerCase().includes(queryLower));
    const isHighValue = HIGH_VALUE_BACKUP_KEYWORDS.some((kw) => courseLower.includes(kw));
    const isLowerCompetition =
      r.course.competitiveness === 'Moderate' || r.course.competitiveness === 'Accessible';
    const isStrongMargin = !isDE && !skipJamb && r.scoreMargin >= 15;
    const isFast = r.university.calendarStability === 'Fast';

    let category: RescueCategory;
    let badgeLabel: string;
    let reason: string;

    if (matchesTargetSchool && r.scoreMargin >= 0) {
      category = 'same_school';
      badgeLabel = 'Same-school switch';
      reason = `Keep ${r.university.shortName} & your current UTME subjects — switch course with +${r.scoreMargin} above cut-off.`;
    } else if (isStrongMargin && isLowerCompetition) {
      category = 'lower_floor_switch';
      badgeLabel = 'Lower-competition slot';
      reason = `Strong +${r.scoreMargin} margin with ${r.course.competitiveness.toLowerCase()} demand — zero UTME subject change needed.`;
    } else if (isHighValue && r.status === 'Eligible') {
      category = 'high_value_backup';
      badgeLabel = 'High-value backup';
      reason = isDE || skipJamb
        ? `Strong accredited backup clearing your O-Levels with zero subject changes.`
        : `High-demand career backup clearing cut-off by +${r.scoreMargin} with your exact 4 UTME subjects.`;
    } else if (isStrongMargin) {
      category = 'lower_floor_switch';
      badgeLabel = 'Safe switch';
      reason = `Comfortable +${r.scoreMargin} buffer above ${r.university.shortName}'s ${r.course.jambCutoff} cut-off.`;
    } else {
      category = 'high_value_backup';
      badgeLabel = r.status === 'Borderline' ? 'Stretch backup' : 'Backup option';
      reason =
        isDE || skipJamb
          ? `Fits your O-Levels with zero subject traps.`
          : r.scoreMargin >= 0
          ? `Clears cut-off by +${r.scoreMargin} with your exact UTME subjects — prepare well for Post-UTME.`
          : `${Math.abs(r.scoreMargin)} marks below last cycle cut-off — viable if Post-UTME goes well.`;
    }

    let priority = 0;
    if (r.status === 'Eligible') priority += 40;
    if (isStrongMargin) priority += 25;
    if (isHighValue) priority += 20;
    if (isLowerCompetition) priority += 15;
    if (matchesTargetSchool) priority += 15;
    if (isFast) priority += 8;
    if (r.withinBudget) priority += 10;
    if (!isDE && !skipJamb) priority += Math.max(-20, Math.min(25, r.scoreMargin));

    return {
      suggestion: {
        result: r,
        category,
        badgeLabel,
        reason,
      },
      priority,
    };
  });

  scored.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.suggestion.result.estimatedFirstYearCostNgn - b.suggestion.result.estimatedFirstYearCostNgn;
  });

  return scored.map((s) => s.suggestion);
}
