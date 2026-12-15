import { describe, expect, it } from 'vitest';
import {
  calculateEmi,
  convertTenureValue,
  validateLoanInputs,
} from './emi';

describe('calculateEmi', () => {
  it('calculates monthly EMI and total interest for a standard loan', () => {
    const result = calculateEmi(100_000, 10, 12);
    expect(result.monthlyEmi).toBe(8791.59);
    expect(result.totalInterest).toBe(5499.06);
    expect(result.totalPayment).toBe(105499.06);
  });

  it('calculates multi-year loan accurately', () => {
    const result = calculateEmi(500_000, 8.5, 60);
    expect(result.monthlyEmi).toBe(10258.27);
    expect(result.totalInterest).toBe(115495.94);
    expect(result.totalPayment).toBe(615495.94);
    expect(result.principalPercentage + result.interestPercentage).toBeCloseTo(
      100,
      2
    );
  });

  it('handles 0% interest rate without division by zero', () => {
    const result = calculateEmi(12_000, 0, 12);
    expect(result.monthlyEmi).toBe(1000);
    expect(result.totalInterest).toBe(0);
    expect(result.totalPayment).toBe(12_000);
    expect(result.principalPercentage).toBe(100);
    expect(result.interestPercentage).toBe(0);
  });

  it('handles single-month tenure', () => {
    const result = calculateEmi(10_000, 12, 1);
    expect(result.monthlyEmi).toBe(10_100);
    expect(result.totalInterest).toBe(100);
    expect(result.totalPayment).toBe(10_100);
  });
});

describe('validateLoanInputs', () => {
  const validInputs = {
    amount: '50000',
    interestRate: '8.5',
    tenure: '3',
    tenureUnit: 'years' as const,
  };

  it('accepts valid inputs including half-year tenures', () => {
    const res = validateLoanInputs({ ...validInputs, tenure: '1.5' });
    expect(res.isValid).toBe(true);
    expect(res.errors).toEqual({});
    expect(res.parsed).toEqual({
      amount: 50_000,
      annualRate: 8.5,
      totalMonths: 18,
    });
  });

  it('rejects empty fields', () => {
    const res = validateLoanInputs({
      amount: '',
      interestRate: '  ',
      tenure: '',
      tenureUnit: 'years',
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.amount).toMatch(/required/i);
    expect(res.errors.interestRate).toMatch(/required/i);
    expect(res.errors.tenure).toMatch(/required/i);
  });

  it('rejects non-numeric and formatted strings with letters or commas', () => {
    const res = validateLoanInputs({
      amount: '50,000',
      interestRate: '8.5%',
      tenure: '3y',
      tenureUnit: 'years',
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.amount).toMatch(/valid numeric/i);
    expect(res.errors.interestRate).toMatch(/valid numeric/i);
    expect(res.errors.tenure).toMatch(/valid numeric/i);
  });

  it('rejects zero/negative amounts and out-of-range bounds', () => {
    expect(
      validateLoanInputs({ ...validInputs, amount: '0' }).errors.amount
    ).toMatch(/greater than 0/i);
    expect(
      validateLoanInputs({ ...validInputs, amount: '-100' }).errors.amount
    ).toMatch(/greater than 0/i);
    expect(
      validateLoanInputs({ ...validInputs, amount: '100000001' }).errors.amount
    ).toMatch(/cannot exceed/i);

    expect(
      validateLoanInputs({ ...validInputs, interestRate: '-0.5' }).errors
        .interestRate
    ).toMatch(/cannot be negative/i);
    expect(
      validateLoanInputs({ ...validInputs, interestRate: '101' }).errors
        .interestRate
    ).toMatch(/cannot exceed/i);
  });

  it('validates month integer rules and year whole-month rules', () => {
    expect(
      validateLoanInputs({
        ...validInputs,
        tenure: '12.5',
        tenureUnit: 'months',
      }).errors.tenure
    ).toMatch(/whole number/i);

    expect(
      validateLoanInputs({
        ...validInputs,
        tenure: '481',
        tenureUnit: 'months',
      }).errors.tenure
    ).toMatch(/480 months/i);

    expect(
      validateLoanInputs({
        ...validInputs,
        tenure: '1.3',
        tenureUnit: 'years',
      }).errors.tenure
    ).toMatch(/whole months/i);

    expect(
      validateLoanInputs({
        ...validInputs,
        tenure: '41',
        tenureUnit: 'years',
      }).errors.tenure
    ).toMatch(/40 years/i);
  });
});

describe('convertTenureValue', () => {
  it('converts years to months and clean months back to years', () => {
    expect(convertTenureValue('3', 'years', 'months')).toBe('36');
    expect(convertTenureValue('18', 'months', 'years')).toBe('1.5');
    expect(convertTenureValue('14', 'months', 'years')).toBe('1');
  });
});
