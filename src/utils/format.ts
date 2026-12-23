export function formatNgn(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '₦0';
  return '₦' + Math.round(amount).toLocaleString('en-NG');
}

export function formatNgnCompact(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '₦0';
  if (amount >= 1_000_000) {
    const val = amount / 1_000_000;
    return `₦${val % 1 === 0 ? val.toFixed(0) : val.toFixed(2).replace(/0$/, '')}m`;
  }
  if (amount >= 1_000) {
    return `₦${Math.round(amount / 1_000)}k`;
  }
  return formatNgn(amount);
}

export function formatDateShort(isoDate?: string): string {
  if (!isoDate) return 'TBA';
  const d = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getFirstYearCostEstimate(
  annualTuition: number,
  acceptanceFee: number,
  hostelFee: number,
  avgOffCampusLiving: number,
  hostelAvailability: string
): number {
  const accommodation =
    hostelAvailability === 'Off-Campus Only'
      ? avgOffCampusLiving
      : hostelFee > 0
      ? hostelFee
      : avgOffCampusLiving;
  return annualTuition + acceptanceFee + accommodation;
}

export function getAnnualRecurringCost(
  annualTuition: number,
  hostelFee: number,
  avgOffCampusLiving: number,
  hostelAvailability: string
): number {
  const accommodation =
    hostelAvailability === 'Off-Campus Only'
      ? avgOffCampusLiving
      : hostelFee > 0
      ? hostelFee
      : avgOffCampusLiving;
  return annualTuition + accommodation;
}
