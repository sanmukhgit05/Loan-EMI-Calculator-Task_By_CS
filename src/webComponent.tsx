import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { EmiCalculator, EmiCalculatorProps } from './components/EmiCalculator';
import calculatorStyles from './components/EmiCalculator.css?inline';
import { CurrencyCode, TenureUnit } from './utils/emi';

const OBSERVED_ATTRIBUTES = [
  'default-amount',
  'default-rate',
  'default-tenure',
  'default-tenure-unit',
  'default-currency',
  'heading',
] as const;

export class LoanEmiCalculatorElement extends HTMLElement {
  private root: Root | null = null;
  private mountPoint: HTMLDivElement | null = null;

  static get observedAttributes(): readonly string[] {
    return OBSERVED_ATTRIBUTES;
  }

  connectedCallback(): void {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = `:host { display: block; }\n${calculatorStyles}`;
      this.mountPoint = document.createElement('div');
      shadow.append(style, this.mountPoint);
    }

    if (!this.root && this.mountPoint) {
      this.root = createRoot(this.mountPoint);
    }

    this.render();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  disconnectedCallback(): void {
    this.root?.unmount();
    this.root = null;
  }

  private getProps(): EmiCalculatorProps {
    const parsePositiveAttr = (name: string): number | undefined => {
      const raw = this.getAttribute(name);
      if (raw === null || raw.trim() === '') return undefined;
      const num = Number(raw);
      return Number.isFinite(num) ? num : undefined;
    };

    const unitAttr = this.getAttribute('default-tenure-unit');
    const defaultTenureUnit: TenureUnit | undefined =
      unitAttr === 'years' || unitAttr === 'months' ? unitAttr : undefined;

    const currencyAttr = this.getAttribute('default-currency')?.toUpperCase();
    const defaultCurrency: CurrencyCode | undefined =
      currencyAttr === 'USD' ||
      currencyAttr === 'INR' ||
      currencyAttr === 'EUR' ||
      currencyAttr === 'GBP'
        ? currencyAttr
        : undefined;

    return {
      defaultAmount: parsePositiveAttr('default-amount'),
      defaultInterestRate: parsePositiveAttr('default-rate'),
      defaultTenure: parsePositiveAttr('default-tenure'),
      defaultTenureUnit,
      defaultCurrency,
      title: this.getAttribute('heading') || undefined,
    };
  }

  private render(): void {
    if (!this.root) return;
    const props = this.getProps();
    this.root.render(
      <React.StrictMode>
        <EmiCalculator
          {...props}
          onCalculate={(result) => {
            this.dispatchEvent(
              new CustomEvent('emi-change', {
                detail: result,
                bubbles: true,
                composed: true,
              })
            );
          }}
        />
      </React.StrictMode>
    );
  }
}

export function registerLoanEmiCalculator(
  tagName = 'loan-emi-calculator'
): void {
  if (typeof window !== 'undefined' && 'customElements' in window) {
    if (!customElements.get(tagName)) {
      customElements.define(tagName, LoanEmiCalculatorElement);
    }
  }
}
