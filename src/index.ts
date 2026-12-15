export { EmiCalculator } from './components/EmiCalculator';
export type { EmiCalculatorProps } from './components/EmiCalculator';
export {
  LoanEmiCalculatorElement,
  registerLoanEmiCalculator,
} from './webComponent';
export {
  CURRENCY_OPTIONS,
  LOAN_LIMITS,
  calculateEmi,
  convertTenureValue,
  formatCurrency,
  validateAmount,
  validateInterestRate,
  validateLoanInputs,
  validateTenure,
} from './utils/emi';
export type {
  CurrencyCode,
  EmiResult,
  LoanInputValues,
  ParsedLoanInputs,
  TenureUnit,
  ValidationErrors,
  ValidationResult,
} from './utils/emi';
