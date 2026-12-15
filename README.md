# Loan EMI Calculator

A responsive loan EMI (Equated Monthly Installment) calculator built with **React + TypeScript + Vite**, usable both as a reusable React component (`<EmiCalculator />`) and as a standard Shadow-DOM Web Component (`<loan-emi-calculator>`).

## Features

- **Inputs**: Loan Amount, Annual Interest Rate (`% p.a.`), and Loan Tenure with a `Years` / `Months` toggle and synchronized range sliders.
- **Validation**:
  - Required, strict numeric validation (rejects empty values, letters, and malformed strings).
  - Range validation:
    - Loan Amount: `1` to `100,000,000`
    - Annual Interest Rate: `0%` to `100%` (`0%` divides principal equally without `NaN`)
    - Tenure: `1` to `40` years (must align with whole months, e.g. `1`, `1.5`) or `1` to `480` whole months
  - Inline accessible error alerts (`aria-invalid`, `role="alert"`) and safe output clearing (`—`) whenever any input is invalid.
- **Outputs**:
  - **Monthly EMI**
  - **Total Interest**
  - **Total Payment** (`Principal + Total Interest`) with a Principal vs. Interest breakdown bar
  - Multi-currency formatting (`USD`, `INR`, `EUR`, `GBP`) and one-click **Reset**.

## EMI Formula

For principal $P$, monthly interest rate $r = \frac{R}{12 \times 100}$, and tenure $n$ months:

- When $r > 0$:

  $$\text{EMI} = \frac{P \cdot r \cdot (1 + r)^n}{(1 + r)^n - 1}$$

- When $r = 0$:

  $$\text{EMI} = \frac{P}{n}, \quad \text{Total Interest} = 0$$

- Total Payment $= \text{EMI} \times n$ and Total Interest $= \text{Total Payment} - P$.

## Getting Started

```bash
npm install
npm run dev
```

### Run Tests & Build

```bash
npm test
npm run build
```

## Component Usage

### As a React Component

```tsx
import { EmiCalculator } from './components/EmiCalculator';

export function Example() {
  return (
    <EmiCalculator
      defaultAmount={50000}
      defaultInterestRate={8.5}
      defaultTenure={3}
      defaultTenureUnit="years"
      defaultCurrency="USD"
      onCalculate={(result) => console.log(result)}
    />
  );
}
```

### As a Standard Web Component

```ts
import { registerLoanEmiCalculator } from './webComponent';

registerLoanEmiCalculator();
```

```html
<loan-emi-calculator
  default-amount="50000"
  default-rate="8.5"
  default-tenure="3"
  default-tenure-unit="years"
  default-currency="USD"
></loan-emi-calculator>
```

## Project Structure

```text
src/
├── components/
│   ├── EmiCalculator.tsx       # Main React calculator component
│   ├── EmiCalculator.css       # Scoped component styles (Shadow-DOM compatible)
│   └── EmiCalculator.test.tsx  # Component & Web Component tests
├── utils/
│   ├── emi.ts                  # Validation, EMI math, currency & unit helpers
│   └── emi.test.ts             # Unit tests for math & validation edge cases
├── webComponent.tsx            # <loan-emi-calculator> Custom Element wrapper
├── App.tsx
└── main.tsx
```
