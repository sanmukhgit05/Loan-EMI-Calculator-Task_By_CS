export type TenureUnit = 'years' | 'months';
export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP';

export interface LoanInputValues {
  amount: string;
  interestRate: string;
  tenure: string;
  tenureUnit: TenureUnit;
}

export interface ValidationErrors {
  amount?: string;
  interestRate?: string;
  tenure?: string;
}

export interface ParsedLoanInputs {
  amount: number;
  annualRate: number;
  totalMonths: number;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationErrors;
  parsed?: ParsedLoanInputs;
}

export interface EmiResult {
  principal: number;
  monthlyRate: number;
  totalMonths: number;
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  principalPercentage: number;
  interestPercentage: number;
}

export const LOAN_LIMITS = {
  MIN_AMOUNT: 1,
  MAX_AMOUNT: 100_000_000,
  MIN_RATE: 0,
  MAX_RATE: 100,
  MIN_MONTHS: 1,
  MAX_MONTHS: 480,
  MAX_YEARS: 40,
} as const;

export const CURRENCY_OPTIONS: Record<
  CurrencyCode,
  { symbol: string; locale: string; label: string }
> = {
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($)' },
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  EUR: { symbol: '€', locale: 'en-IE', label: 'EUR (€)' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
};

/**
 * Strictly parses a numeric string without accepting trailing garbage or commas.
 * Returns `null` when empty/whitespace, `NaN` when malformed.
 */
export function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed)) {
    return Number.NaN;
  }
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : Number.NaN;
}

export function roundToTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function validateAmount(raw: string): { value?: number; error?: string } {
  const parsed = parseStrictNumber(raw);
  if (parsed === null) {
    return { error: 'Loan amount is required.' };
  }
  if (Number.isNaN(parsed)) {
    return { error: 'Enter a valid numeric loan amount.' };
  }
  if (parsed <= 0) {
    return { error: 'Loan amount must be greater than 0.' };
  }
  if (parsed < LOAN_LIMITS.MIN_AMOUNT) {
    return { error: `Loan amount must be at least ${LOAN_LIMITS.MIN_AMOUNT}.` };
  }
  if (parsed > LOAN_LIMITS.MAX_AMOUNT) {
    return {
      error: `Loan amount cannot exceed ${LOAN_LIMITS.MAX_AMOUNT.toLocaleString('en-US')}.`,
    };
  }
  return { value: parsed };
}

export function validateInterestRate(raw: string): { value?: number; error?: string } {
  const parsed = parseStrictNumber(raw);
  if (parsed === null) {
    return { error: 'Interest rate is required.' };
  }
  if (Number.isNaN(parsed)) {
    return { error: 'Enter a valid numeric interest rate.' };
  }
  if (parsed < LOAN_LIMITS.MIN_RATE) {
    return { error: 'Interest rate cannot be negative.' };
  }
  if (parsed > LOAN_LIMITS.MAX_RATE) {
    return { error: `Interest rate cannot exceed ${LOAN_LIMITS.MAX_RATE}%.` };
  }
  return { value: parsed };
}

export function validateTenure(
  raw: string,
  unit: TenureUnit
): { totalMonths?: number; error?: string } {
  const parsed = parseStrictNumber(raw);
  if (parsed === null) {
    return { error: 'Loan tenure is required.' };
  }
  if (Number.isNaN(parsed)) {
    return { error: 'Enter a valid numeric tenure.' };
  }
  if (parsed <= 0) {
    return { error: 'Tenure must be greater than 0.' };
  }

  if (unit === 'months') {
    if (!Number.isInteger(parsed)) {
      return { error: 'Tenure in months must be a whole number.' };
    }
    if (parsed > LOAN_LIMITS.MAX_MONTHS) {
      return {
        error: `Tenure cannot exceed ${LOAN_LIMITS.MAX_MONTHS} months (${LOAN_LIMITS.MAX_YEARS} years).`,
      };
    }
    return { totalMonths: parsed };
  }

  if (parsed > LOAN_LIMITS.MAX_YEARS) {
    return { error: `Tenure cannot exceed ${LOAN_LIMITS.MAX_YEARS} years.` };
  }

  const monthsFloat = parsed * 12;
  const roundedMonths = Math.round(monthsFloat);
  if (Math.abs(monthsFloat - roundedMonths) > 1e-6) {
    return { error: 'Tenure in years must equal whole months (e.g. 1, 1.5, 5).' };
  }
  if (roundedMonths < LOAN_LIMITS.MIN_MONTHS) {
    return { error: 'Minimum tenure is 1 month.' };
  }
  return { totalMonths: roundedMonths };
}

export function validateLoanInputs(inputs: LoanInputValues): ValidationResult {
  const amountResult = validateAmount(inputs.amount);
  const rateResult = validateInterestRate(inputs.interestRate);
  const tenureResult = validateTenure(inputs.tenure, inputs.tenureUnit);

  const errors: ValidationErrors = {};
  if (amountResult.error) errors.amount = amountResult.error;
  if (rateResult.error) errors.interestRate = rateResult.error;
  if (tenureResult.error) errors.tenure = tenureResult.error;

  const isValid =
    amountResult.value !== undefined &&
    rateResult.value !== undefined &&
    tenureResult.totalMonths !== undefined;

  if (!isValid) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors,
    parsed: {
      amount: amountResult.value!,
      annualRate: rateResult.value!,
      totalMonths: tenureResult.totalMonths!,
    },
  };
}

/**
 * Computes monthly EMI, total interest, and total payment using the standard
 * reducing-balance formula (handling 0% annual rate cleanly).
 */
export function calculateEmi(
  principal: number,
  annualRate: number,
  totalMonths: number
): EmiResult {
  if (annualRate === 0) {
    const monthlyEmi = roundToTwoDecimals(principal / totalMonths);
    const totalPayment = roundToTwoDecimals(principal);
    return {
      principal,
      monthlyRate: 0,
      totalMonths,
      monthlyEmi,
      totalInterest: 0,
      totalPayment,
      principalPercentage: 100,
      interestPercentage: 0,
    };
  }

  const monthlyRate = annualRate / 12 / 100;
  const compoundFactor = Math.pow(1 + monthlyRate, totalMonths);
  const rawEmi = (principal * monthlyRate * compoundFactor) / (compoundFactor - 1);
  const rawTotalPayment = rawEmi * totalMonths;
  const rawTotalInterest = Math.max(0, rawTotalPayment - principal);

  const monthlyEmi = roundToTwoDecimals(rawEmi);
  const totalInterest = roundToTwoDecimals(rawTotalInterest);
  const totalPayment = roundToTwoDecimals(principal + totalInterest);

  const principalPercentage =
    totalPayment > 0 ? roundToTwoDecimals((principal / totalPayment) * 100) : 100;
  const interestPercentage = roundToTwoDecimals(Math.max(0, 100 - principalPercentage));

  return {
    principal,
    monthlyRate,
    totalMonths,
    monthlyEmi,
    totalInterest,
    totalPayment,
    principalPercentage,
    interestPercentage,
  };
}

export function formatCurrency(value: number, currency: CurrencyCode): string {
  const { locale } = CURRENCY_OPTIONS[currency];
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function convertTenureValue(
  rawTenure: string,
  from: TenureUnit,
  to: TenureUnit
): string {
  if (from === to) return rawTenure;
  const parsed = parseStrictNumber(rawTenure);
  if (parsed === null || Number.isNaN(parsed) || parsed <= 0) {
    return rawTenure;
  }

  if (from === 'years' && to === 'months') {
    const clampedMonths = Math.min(
      LOAN_LIMITS.MAX_MONTHS,
      Math.max(LOAN_LIMITS.MIN_MONTHS, Math.round(parsed * 12))
    );
    return String(clampedMonths);
  }

  // Converting from months to years: preserve exact quarter/half years, else round to nearest whole year
  if (Number.isInteger(parsed) && parsed % 3 === 0) {
    return String(Number((parsed / 12).toFixed(2)));
  }
  const roundedYears = Math.min(
    LOAN_LIMITS.MAX_YEARS,
    Math.max(1, Math.round(parsed / 12))
  );
  return String(roundedYears);
}
