const MISSING_VALUE_PATTERN = /^(unknown|n\/a|na|none|not\s*available|information\s*not\s*detected|not\s*detected|-+)$/i;

export const isMissingExtractedValue = (val: unknown): boolean => {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val) || val <= 0;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' || MISSING_VALUE_PATTERN.test(trimmed);
  }
  return false;
};

export const normalizeExtractedData = (analysis: Record<string, unknown> = {}): Record<string, unknown> => {
  const norm = { ...analysis };

  if (isMissingExtractedValue(norm.provider) && norm.institution) {
    norm.provider = norm.institution;
  }

  if (isMissingExtractedValue(norm.policyNumber) && !isMissingExtractedValue(norm.accountNumber)) {
    norm.policyNumber = norm.accountNumber;
  }
  if (isMissingExtractedValue(norm.accountNumber) && !isMissingExtractedValue(norm.policyNumber)) {
    norm.accountNumber = norm.policyNumber;
  }

  if (isMissingExtractedValue(norm.nominee) && !isMissingExtractedValue(norm.nomineeName)) {
    norm.nominee = norm.nomineeName;
  }
  if (isMissingExtractedValue(norm.nomineeName) && !isMissingExtractedValue(norm.nominee)) {
    norm.nomineeName = norm.nominee;
  }

  if (isMissingExtractedValue(norm.importantDates) && !isMissingExtractedValue(norm.expiryDate)) {
    norm.importantDates = norm.expiryDate;
  }
  if (isMissingExtractedValue(norm.expiryDate) && !isMissingExtractedValue(norm.importantDates)) {
    norm.expiryDate = norm.importantDates;
  }

  const amountCandidates = [
    norm.coverageAmount,
    norm.value,
    norm.currentBalance,
    norm.estimatedPropertyValue,
    norm.monthlyCost,
  ].filter((v) => !isMissingExtractedValue(v));

  if (amountCandidates.length > 0) {
    const amount = Number(amountCandidates[0]);
    if (!Number.isNaN(amount) && amount > 0) {
      if (isMissingExtractedValue(norm.coverageAmount)) norm.coverageAmount = amount;
      if (isMissingExtractedValue(norm.value)) norm.value = amount;
    }
  }

  if (isMissingExtractedValue(norm.provider)) norm.provider = '';
  if (isMissingExtractedValue(norm.policyNumber)) norm.policyNumber = '';
  if (isMissingExtractedValue(norm.nominee)) norm.nominee = '';
  if (isMissingExtractedValue(norm.nomineeName)) norm.nomineeName = '';
  if (isMissingExtractedValue(norm.expiryDate)) norm.expiryDate = '';
  if (isMissingExtractedValue(norm.importantDates)) norm.importantDates = '';

  return norm;
};
