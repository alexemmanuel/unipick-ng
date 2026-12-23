import { SUBJECT_NAME_TO_CODE } from '../data/subjects';
import {
  AdmissionMode,
  EligibilityResult,
  StudentProfile,
} from '../types/university';
import { formatNgn } from './format';
import { getNoJambPathway } from './matcher';

function getAccommodationBreakdown(
  item: EligibilityResult,
  preferHostel: boolean
): { label: string; amountNgn: number } {
  const { university } = item;
  if (
    preferHostel &&
    university.hostelAvailability !== 'Off-Campus Only' &&
    university.costs.hostelFeeNgn > 0
  ) {
    return {
      label: 'Campus hostel',
      amountNgn: university.costs.hostelFeeNgn,
    };
  }
  if (university.costs.avgOffCampusLivingNgn > 0) {
    return {
      label: 'Off-campus rent (est.)',
      amountNgn: university.costs.avgOffCampusLivingNgn,
    };
  }
  return {
    label: 'Campus hostel (est.)',
    amountNgn: university.costs.hostelFeeNgn,
  };
}

function getQuotaLine(item: EligibilityResult, profile: StudentProfile): string {
  const { university } = item;
  if (university.ownership === 'Private') {
    return 'Admission Quota: Open / Merit (no catchment restriction)';
  }
  if (university.ownership === 'State') {
    if (
      profile.preferredState !== 'All' &&
      profile.preferredState.toLowerCase() === university.state.toLowerCase()
    ) {
      return `Admission Quota: Indigene (${university.state}) · Merit + Indigene tier`;
    }
    return `Admission Quota: Merit / Non-Indigene (${university.state} State priority applies)`;
  }
  const catchments = university.catchmentStates ?? [];
  if (catchments.length > 0) {
    const inCatchment =
      profile.preferredState !== 'All' &&
      catchments.some(
        (s) => s.toLowerCase() === profile.preferredState.toLowerCase()
      );
    return inCatchment
      ? `Admission Quota: Catchment eligible (${profile.preferredState}) + Merit`
      : `Admission Quota: Merit (Catchment: ${catchments.join(', ')})`;
  }
  return 'Admission Quota: Merit / Federal catchment applies';
}

export function buildMatchShareText(
  item: EligibilityResult,
  mode: AdmissionMode = 'UTME'
): string {
  const utmeCodes = item.course.utmeSubjects
    .map((s) => SUBJECT_NAME_TO_CODE[s] ?? s)
    .join(', ');

  const lines = [
    `${item.university.shortName} - ${item.course.name} | Status: ${item.status} | Est. Year 1 Cost: ${formatNgn(
      item.estimatedFirstYearCostNgn
    )}`,
  ];

  if (mode === 'UTME') {
    lines.push(`Required UTME: ${utmeCodes}`);
    if (item.aggregate) {
      if (item.aggregate.requiredPostUtmePct !== null) {
        const req = item.aggregate.requiredPostUtmePct;
        lines.push(
          req <= 0
            ? `Post-UTME Target: Clears ${item.aggregate.targetAggregate} aggregate on UTME + O-Level`
            : `Post-UTME Target: Need >= ${req}% to beat ${item.aggregate.targetAggregate} aggregate`
        );
      } else {
        const proj = item.aggregate.projectedAtPct(0);
        lines.push(
          `Screening Aggregate: ${proj} vs ${item.aggregate.targetAggregate} last cycle (${item.aggregate.formulaLabel})`
        );
      }
    }
  } else if (item.course.deRequirements) {
    lines.push(`Direct Entry: ${item.course.deRequirements.minStanding}`);
  }

  lines.push(`Verified: ${item.university.last_verified_cycle} via UniPick NG`);
  return lines.join(' | ');
}

/**
 * Generates a structured, WhatsApp-ready Parent Brief summarizing
 * admission quota, zero-trap verification, and full Year 1 financial commitment.
 */
export function buildParentBriefText(
  item: EligibilityResult,
  profile: StudentProfile
): string {
  const isDE = profile.admissionMode === 'DIRECT_ENTRY';
  const skipJamb = !isDE && Boolean(profile.skipJamb);
  const { university, course } = item;
  const housing = getAccommodationBreakdown(item, profile.preferHostel);
  const sessionLiving = item.estimatedLivingMonthlyNgn * 9;
  const zeroTraps = item.oLevelPassed && item.utmePassed;
  const disqualifying = item.traps.filter(
    (t) => t.severity === 'DISQUALIFYING' && t.code !== 'SCORE_BELOW_CUTOFF'
  );

  const lines: string[] = [
    `*UniPick NG — Parent Admission & Cost Brief*`,
    ``,
    `*Course:* ${course.name} (${course.degree}, ${course.durationYears} yrs)`,
    `*Institution:* ${university.name} (${university.shortName}) · ${university.ownership} · ${university.state}`,
    `*Status:* ${item.status}`,
    `*${getQuotaLine(item, profile).replace('Admission Quota:', 'Quota:')}*`,
  ];

  if (skipJamb) {
    const pathway = getNoJambPathway(university) ?? 'Foundation / JUPEB / Part-Time';
    lines.push(`*Entry Route:* No-JAMB (${pathway})`);
  } else if (isDE) {
    lines.push(`*Entry Route:* Direct Entry (${profile.deQualification})`);
  } else {
    const marginStr =
      item.scoreMargin >= 0 ? `+${item.scoreMargin}` : `${item.scoreMargin}`;
    lines.push(
      `*JAMB Score:* ${profile.jambScore} vs ${course.jambCutoff} dept cut-off (${marginStr}) · School floor ${university.generalJambMinimum}`
    );
    if (item.aggregate?.requiredPostUtmePct !== null && item.aggregate?.requiredPostUtmePct !== undefined) {
      lines.push(
        item.aggregate.requiredPostUtmePct <= 0
          ? `*Post-UTME Target:* Already clears ${item.aggregate.targetAggregate} aggregate`
          : `*Post-UTME Target:* Aim for >= ${item.aggregate.requiredPostUtmePct}% to beat ${item.aggregate.targetAggregate}`
      );
    }
  }

  lines.push(``);
  lines.push(`*Eligibility & Trap Check:*`);
  if (zeroTraps && disqualifying.length === 0) {
    lines.push(
      skipJamb
        ? `• PASS: Zero O-Level or sitting traps detected.`
        : isDE
        ? `• PASS: Zero O-Level, sitting, or Direct Entry traps detected.`
        : `• PASS: Zero O-Level or UTME subject traps detected.`
    );
  } else {
    lines.push(`• REVIEW: ${disqualifying.length || 1} requirement issue(s) flagged:`);
    for (const trap of disqualifying.slice(0, 3)) {
      lines.push(`  - ${trap.message}`);
    }
  }

  lines.push(``);
  lines.push(`*Full Year 1 Financial Estimate:*`);
  lines.push(`• Annual tuition: ${formatNgn(item.annualTuitionNgn)}`);
  lines.push(`• Acceptance fee (one-time): ${formatNgn(university.costs.acceptanceFeeNgn)}`);
  lines.push(`• ${housing.label}: ${formatNgn(housing.amountNgn)}`);
  lines.push(
    `• Feeding & living (~${formatNgn(item.estimatedLivingMonthlyNgn)}/mo × 9 mos): ${formatNgn(sessionLiving)}`
  );
  lines.push(`• *Estimated Year 1 Total: ${formatNgn(item.estimatedFirstYearCostNgn)}*`);
  if (university.postUtme.formFeeNgn > 0) {
    lines.push(
      `• Screening / Post-UTME form (separate): ${formatNgn(university.postUtme.formFeeNgn)}`
    );
  }
  lines.push(
    `• Calendar stability: ${university.calendarStability} · Cycle: ${university.last_verified_cycle}`
  );
  lines.push(`• Portal: ${university.postUtme.portalUrl || university.websiteUrl}`);
  lines.push(``);
  lines.push(`_Generated via UniPick NG — verify final fees & deadlines on the official portal._`);

  return lines.join('\n');
}

export function buildComparisonShareText(
  items: EligibilityResult[],
  mode: AdmissionMode = 'UTME'
): string {
  const header = `UniPick NG Comparison (${items.length} courses, ${mode === 'DIRECT_ENTRY' ? 'Direct Entry' : 'UTME'}):`;
  const rows = items.map((item, idx) => `${idx + 1}. ${buildMatchShareText(item, mode)}`);
  return [header, ...rows].join('\n\n');
}

export function buildComparisonParentBrief(
  items: EligibilityResult[],
  profile: StudentProfile
): string {
  const header = `*UniPick NG — Parent Comparison Brief (${items.length} option${items.length === 1 ? '' : 's'})*`;
  const sections = items.map((item, idx) => {
    const housing = getAccommodationBreakdown(item, profile.preferHostel);
    const sessionLiving = item.estimatedLivingMonthlyNgn * 9;
    const zeroTraps = item.oLevelPassed && item.utmePassed;
    return [
      `*${idx + 1}. ${item.university.shortName} — ${item.course.name} (${item.status})*`,
      `• ${getQuotaLine(item, profile).replace('Admission Quota:', 'Quota:')}`,
      `• Trap check: ${zeroTraps ? 'PASS (Zero O-Level/UTME traps)' : 'REVIEW required'}`,
      `• Tuition: ${formatNgn(item.annualTuitionNgn)} | Acceptance: ${formatNgn(item.university.costs.acceptanceFeeNgn)} | ${housing.label}: ${formatNgn(housing.amountNgn)}`,
      `• Feeding/living (9 mos @ ${formatNgn(item.estimatedLivingMonthlyNgn)}/mo): ${formatNgn(sessionLiving)}`,
      `• *Year 1 Total: ${formatNgn(item.estimatedFirstYearCostNgn)}*`,
      `• Form fee: ${formatNgn(item.university.postUtme.formFeeNgn)} | Calendar: ${item.university.calendarStability}`,
    ].join('\n');
  });

  const footer = `_Please verify final dates and fees on the official portals before payment._`;
  return [header, ...sections, footer].join('\n\n');
}

export function buildWhatsAppUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
