import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CURRENCY_OPTIONS,
  CurrencyCode,
  EmiResult,
  LOAN_LIMITS,
  TenureUnit,
  calculateEmi,
  convertTenureValue,
  formatCurrency,
  parseStrictNumber,
  validateLoanInputs,
} from '../utils/emi';
import './EmiCalculator.css';

export interface EmiCalculatorProps {
  defaultAmount?: number;
  defaultInterestRate?: number;
  defaultTenure?: number;
  defaultTenureUnit?: TenureUnit;
  defaultCurrency?: CurrencyCode;
  title?: string;
  onCalculate?: (result: EmiResult | null) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export const EmiCalculator: React.FC<EmiCalculatorProps> = ({
  defaultAmount = 50000,
  defaultInterestRate = 8.5,
  defaultTenure = 3,
  defaultTenureUnit = 'years',
  defaultCurrency = 'INR',
  title = 'Loan EMI Calculator',
  onCalculate,
}) => {
  const baseId = useId();
  const amountInputId = `${baseId}-amount`;
  const amountErrorId = `${baseId}-amount-error`;
  const rateInputId = `${baseId}-rate`;
  const rateErrorId = `${baseId}-rate-error`;
  const tenureInputId = `${baseId}-tenure`;
  const tenureErrorId = `${baseId}-tenure-error`;
  const currencySelectId = `${baseId}-currency`;

  const [amount, setAmount] = useState<string>(String(defaultAmount));
  const [interestRate, setInterestRate] = useState<string>(
    String(defaultInterestRate)
  );
  const [tenure, setTenure] = useState<string>(String(defaultTenure));
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>(defaultTenureUnit);
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);

  useEffect(() => {
    setAmount(String(defaultAmount));
  }, [defaultAmount]);

  useEffect(() => {
    setInterestRate(String(defaultInterestRate));
  }, [defaultInterestRate]);

  useEffect(() => {
    setTenure(String(defaultTenure));
  }, [defaultTenure]);

  useEffect(() => {
    setTenureUnit(defaultTenureUnit);
  }, [defaultTenureUnit]);

  useEffect(() => {
    setCurrency(defaultCurrency);
  }, [defaultCurrency]);

  const validation = useMemo(
    () =>
      validateLoanInputs({
        amount,
        interestRate,
        tenure,
        tenureUnit,
      }),
    [amount, interestRate, tenure, tenureUnit]
  );

  const result = useMemo<EmiResult | null>(() => {
    if (!validation.isValid || !validation.parsed) {
      return null;
    }
    return calculateEmi(
      validation.parsed.amount,
      validation.parsed.annualRate,
      validation.parsed.totalMonths
    );
  }, [validation]);

  const onCalculateRef = useRef(onCalculate);
  onCalculateRef.current = onCalculate;

  useEffect(() => {
    onCalculateRef.current?.(result);
  }, [result]);

  const handleTenureUnitChange = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) return;
    setTenure((prev) => convertTenureValue(prev, tenureUnit, nextUnit));
    setTenureUnit(nextUnit);
  };

  const handleReset = () => {
    setAmount(String(defaultAmount));
    setInterestRate(String(defaultInterestRate));
    setTenure(String(defaultTenure));
    setTenureUnit(defaultTenureUnit);
    setCurrency(defaultCurrency);
  };

  const amountSliderMax = 1_000_000;
  const amountSliderMin = 1_000;
  const parsedAmount = parseStrictNumber(amount);
  const amountSliderValue =
    parsedAmount !== null && !Number.isNaN(parsedAmount)
      ? clamp(parsedAmount, amountSliderMin, amountSliderMax)
      : amountSliderMin;

  const rateSliderMax = 36;
  const parsedRate = parseStrictNumber(interestRate);
  const rateSliderValue =
    parsedRate !== null && !Number.isNaN(parsedRate)
      ? clamp(parsedRate, 0, rateSliderMax)
      : 0;

  const tenureSliderMin = 1;
  const tenureSliderMax = tenureUnit === 'years' ? 30 : 360;
  const parsedTenure = parseStrictNumber(tenure);
  const tenureSliderValue =
    parsedTenure !== null && !Number.isNaN(parsedTenure)
      ? clamp(Math.round(parsedTenure), tenureSliderMin, tenureSliderMax)
      : tenureSliderMin;

  const currencySymbol = CURRENCY_OPTIONS[currency].symbol;
  const { errors } = validation;

  return (
    <section className="emi-calc" aria-label={title}>
      <header className="emi-calc__header">
        <div className="emi-calc__title-group">
          <h2 className="emi-calc__title">{title}</h2>
          <p className="emi-calc__subtitle">
            Estimate monthly repayments and total interest cost
          </p>
        </div>

        <div className="emi-calc__header-actions">
          <select
            id={currencySelectId}
            aria-label="Currency"
            className="emi-calc__currency-select"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
          >
            {(Object.keys(CURRENCY_OPTIONS) as CurrencyCode[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCY_OPTIONS[code].label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="emi-calc__reset-btn"
            onClick={handleReset}
          >
            Reset
          </button>
        </div>
      </header>

      <div className="emi-calc__body">
        <div className="emi-calc__inputs">
          {/* Loan Amount */}
          <div className="emi-calc__field">
            <div className="emi-calc__field-header">
              <label htmlFor={amountInputId} className="emi-calc__label">
                Loan Amount
              </label>
              <span className="emi-calc__hint">
                {currencySymbol}
                {LOAN_LIMITS.MIN_AMOUNT} – {currencySymbol}
                {LOAN_LIMITS.MAX_AMOUNT.toLocaleString('en-US')}
              </span>
            </div>

            <div
              className={`emi-calc__input-wrap${
                errors.amount ? ' emi-calc__input-wrap--error' : ''
              }`}
            >
              <span className="emi-calc__affix" aria-hidden="true">
                {currencySymbol}
              </span>
              <input
                id={amountInputId}
                type="text"
                inputMode="decimal"
                className="emi-calc__input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 50000"
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? amountErrorId : undefined}
              />
            </div>

            <input
              type="range"
              aria-label="Loan Amount slider"
              className="emi-calc__slider"
              min={amountSliderMin}
              max={amountSliderMax}
              step={500}
              value={amountSliderValue}
              onChange={(e) => setAmount(e.target.value)}
            />

            {errors.amount && (
              <p id={amountErrorId} className="emi-calc__error" role="alert">
                {errors.amount}
              </p>
            )}
          </div>

          {/* Interest Rate */}
          <div className="emi-calc__field">
            <div className="emi-calc__field-header">
              <label htmlFor={rateInputId} className="emi-calc__label">
                Annual Interest Rate
              </label>
              <span className="emi-calc__hint">
                {LOAN_LIMITS.MIN_RATE}% – {LOAN_LIMITS.MAX_RATE}% p.a.
              </span>
            </div>

            <div
              className={`emi-calc__input-wrap${
                errors.interestRate ? ' emi-calc__input-wrap--error' : ''
              }`}
            >
              <input
                id={rateInputId}
                type="text"
                inputMode="decimal"
                className="emi-calc__input"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
                placeholder="e.g. 8.5"
                aria-invalid={Boolean(errors.interestRate)}
                aria-describedby={errors.interestRate ? rateErrorId : undefined}
              />
              <span
                className="emi-calc__affix emi-calc__affix--suffix"
                aria-hidden="true"
              >
                %
              </span>
            </div>

            <input
              type="range"
              aria-label="Annual Interest Rate slider"
              className="emi-calc__slider"
              min={0}
              max={rateSliderMax}
              step={0.1}
              value={rateSliderValue}
              onChange={(e) => setInterestRate(e.target.value)}
            />

            {errors.interestRate && (
              <p id={rateErrorId} className="emi-calc__error" role="alert">
                {errors.interestRate}
              </p>
            )}
          </div>

          {/* Tenure */}
          <div className="emi-calc__field">
            <div className="emi-calc__field-header">
              <label htmlFor={tenureInputId} className="emi-calc__label">
                Loan Tenure
              </label>
              <span className="emi-calc__hint">
                {tenureUnit === 'years'
                  ? `1 – ${LOAN_LIMITS.MAX_YEARS} years`
                  : `1 – ${LOAN_LIMITS.MAX_MONTHS} months`}
              </span>
            </div>

            <div className="emi-calc__input-row">
              <div
                className={`emi-calc__input-wrap${
                  errors.tenure ? ' emi-calc__input-wrap--error' : ''
                }`}
              >
                <input
                  id={tenureInputId}
                  type="text"
                  inputMode="decimal"
                  className="emi-calc__input"
                  value={tenure}
                  onChange={(e) => setTenure(e.target.value)}
                  placeholder={tenureUnit === 'years' ? 'e.g. 3' : 'e.g. 36'}
                  aria-invalid={Boolean(errors.tenure)}
                  aria-describedby={errors.tenure ? tenureErrorId : undefined}
                />
              </div>

              <div
                className="emi-calc__unit-toggle"
                role="group"
                aria-label="Tenure unit"
              >
                <button
                  type="button"
                  className={`emi-calc__unit-btn${
                    tenureUnit === 'years' ? ' emi-calc__unit-btn--active' : ''
                  }`}
                  aria-pressed={tenureUnit === 'years'}
                  onClick={() => handleTenureUnitChange('years')}
                >
                  Years
                </button>
                <button
                  type="button"
                  className={`emi-calc__unit-btn${
                    tenureUnit === 'months'
                      ? ' emi-calc__unit-btn--active'
                      : ''
                  }`}
                  aria-pressed={tenureUnit === 'months'}
                  onClick={() => handleTenureUnitChange('months')}
                >
                  Months
                </button>
              </div>
            </div>

            <input
              type="range"
              aria-label="Loan Tenure slider"
              className="emi-calc__slider"
              min={tenureSliderMin}
              max={tenureSliderMax}
              step={1}
              value={tenureSliderValue}
              onChange={(e) => setTenure(e.target.value)}
            />

            {errors.tenure && (
              <p id={tenureErrorId} className="emi-calc__error" role="alert">
                {errors.tenure}
              </p>
            )}
          </div>
        </div>

        {/* Outputs */}
        <div className="emi-calc__results" aria-live="polite">
          <div>
            <div
              className={`emi-calc__primary-card${
                result ? '' : ' emi-calc__primary-card--invalid'
              }`}
            >
              <span className="emi-calc__primary-label">Monthly EMI</span>
              <span
                className="emi-calc__primary-value"
                data-testid="monthly-emi-value"
              >
                {result ? formatCurrency(result.monthlyEmi, currency) : '—'}
              </span>
              <span className="emi-calc__primary-meta">
                {result
                  ? `For ${result.totalMonths} ${
                      result.totalMonths === 1 ? 'month' : 'months'
                    }`
                  : 'Waiting for valid loan details'}
              </span>
            </div>

            {!result && (
              <p className="emi-calc__notice" style={{ marginTop: 14 }}>
                Fix the highlighted input(s) to calculate your monthly EMI and
                total interest.
              </p>
            )}

            {result && result.monthlyRate === 0 && (
              <p className="emi-calc__zero-rate-note" style={{ marginTop: 14 }}>
                0% interest applied — principal is divided equally across{' '}
                {result.totalMonths}{' '}
                {result.totalMonths === 1 ? 'month' : 'months'}.
              </p>
            )}
          </div>

          <div className="emi-calc__metrics">
            <div className="emi-calc__metric-row">
              <span className="emi-calc__metric-label">
                <span className="emi-calc__dot emi-calc__dot--principal" />
                Principal Amount
              </span>
              <span
                className="emi-calc__metric-value"
                data-testid="principal-value"
              >
                {result ? formatCurrency(result.principal, currency) : '—'}
              </span>
            </div>

            <div className="emi-calc__metric-row">
              <span className="emi-calc__metric-label">
                <span className="emi-calc__dot emi-calc__dot--interest" />
                Total Interest
              </span>
              <span
                className="emi-calc__metric-value"
                data-testid="total-interest-value"
              >
                {result ? formatCurrency(result.totalInterest, currency) : '—'}
              </span>
            </div>

            <div className="emi-calc__metric-row">
              <span className="emi-calc__metric-label">Total Payment</span>
              <span
                className="emi-calc__metric-value emi-calc__metric-value--total"
                data-testid="total-payment-value"
              >
                {result ? formatCurrency(result.totalPayment, currency) : '—'}
              </span>
            </div>
          </div>

          <div className="emi-calc__breakdown">
            <div
              className="emi-calc__bar"
              role="img"
              aria-label={
                result
                  ? `Principal ${result.principalPercentage}% and Interest ${result.interestPercentage}%`
                  : 'Principal and interest breakdown'
              }
            >
              <div
                className="emi-calc__bar-principal"
                style={{
                  width: `${result ? result.principalPercentage : 0}%`,
                }}
              />
              <div
                className="emi-calc__bar-interest"
                style={{
                  width: `${result ? result.interestPercentage : 0}%`,
                }}
              />
            </div>
            <div className="emi-calc__bar-legend">
              <span>
                Principal: {result ? `${result.principalPercentage}%` : '—'}
              </span>
              <span>
                Interest: {result ? `${result.interestPercentage}%` : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
