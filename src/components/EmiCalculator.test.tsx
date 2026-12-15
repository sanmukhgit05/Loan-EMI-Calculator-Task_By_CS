import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EmiCalculator } from './EmiCalculator';
import { registerLoanEmiCalculator } from '../webComponent';

describe('EmiCalculator', () => {
  it('renders default inputs and calculates monthly EMI and total interest', () => {
    render(<EmiCalculator />);

    expect(screen.getByLabelText(/^Loan Amount$/i)).toHaveValue('50000');
    expect(screen.getByLabelText(/^Annual Interest Rate$/i)).toHaveValue('8.5');
    expect(screen.getByLabelText(/^Loan Tenure$/i)).toHaveValue('3');

    expect(screen.getByTestId('monthly-emi-value')).toHaveTextContent(
      '$1,578.38'
    );
    expect(screen.getByTestId('total-interest-value')).toHaveTextContent(
      '$6,821.57'
    );
    expect(screen.getByTestId('total-payment-value')).toHaveTextContent(
      '$56,821.57'
    );
  });

  it('recalculates when user updates loan inputs', () => {
    const onCalculate = vi.fn();
    render(<EmiCalculator onCalculate={onCalculate} />);

    fireEvent.change(screen.getByLabelText(/^Loan Amount$/i), {
      target: { value: '100000' },
    });
    fireEvent.change(screen.getByLabelText(/^Annual Interest Rate$/i), {
      target: { value: '10' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Months' }));
    fireEvent.change(screen.getByLabelText(/^Loan Tenure$/i), {
      target: { value: '12' },
    });

    expect(screen.getByTestId('monthly-emi-value')).toHaveTextContent(
      '$8,791.59'
    );
    expect(screen.getByTestId('total-interest-value')).toHaveTextContent(
      '$5,499.06'
    );
    expect(onCalculate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        monthlyEmi: 8791.59,
        totalInterest: 5499.06,
      })
    );
  });

  it('converts tenure seamlessly between years and months', () => {
    render(<EmiCalculator defaultTenure={5} defaultTenureUnit="years" />);

    fireEvent.click(screen.getByRole('button', { name: 'Months' }));
    expect(screen.getByLabelText(/^Loan Tenure$/i)).toHaveValue('60');

    fireEvent.click(screen.getByRole('button', { name: 'Years' }));
    expect(screen.getByLabelText(/^Loan Tenure$/i)).toHaveValue('5');
  });

  it('shows validation errors and hides computed output when inputs are invalid', () => {
    render(<EmiCalculator />);

    const amountInput = screen.getByLabelText(/^Loan Amount$/i);
    fireEvent.change(amountInput, { target: { value: '-100' } });

    expect(amountInput).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getByText(/Loan amount must be greater than 0/i)
    ).toBeInTheDocument();
    expect(screen.getByTestId('monthly-emi-value')).toHaveTextContent('—');
    expect(screen.getByTestId('total-interest-value')).toHaveTextContent('—');
  });

  it('formats output in selected currency and supports Reset', () => {
    render(<EmiCalculator />);

    fireEvent.change(screen.getByLabelText(/Currency/i), {
      target: { value: 'INR' },
    });
    expect(screen.getByTestId('monthly-emi-value').textContent).toContain('₹');

    fireEvent.change(screen.getByLabelText(/^Loan Amount$/i), {
      target: { value: '' },
    });
    expect(screen.getByText(/Loan amount is required/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(screen.getByLabelText(/^Loan Amount$/i)).toHaveValue('50000');
    expect(screen.getByTestId('monthly-emi-value')).toHaveTextContent(
      '$1,578.38'
    );
  });

  it('supports mounting as a <loan-emi-calculator> Custom Element', () => {
    registerLoanEmiCalculator();
    const element = document.createElement('loan-emi-calculator');
    element.setAttribute('default-amount', '12000');
    element.setAttribute('default-rate', '0');
    element.setAttribute('default-tenure', '12');
    element.setAttribute('default-tenure-unit', 'months');

    act(() => {
      document.body.appendChild(element);
    });

    expect(customElements.get('loan-emi-calculator')).toBeDefined();
    expect(element.shadowRoot).not.toBeNull();
    expect(
      element.shadowRoot?.querySelector('[data-testid="monthly-emi-value"]')
        ?.textContent
    ).toBe('$1,000.00');
    expect(
      element.shadowRoot?.querySelector('[data-testid="total-interest-value"]')
        ?.textContent
    ).toBe('$0.00');

    act(() => {
      element.remove();
    });
  });
});
