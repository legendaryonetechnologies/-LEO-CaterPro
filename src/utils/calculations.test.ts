import { describe, expect, it } from 'vitest';
import {
  computeInvoiceTotals,
  computeProposalTotals,
  computeRecipeCostPerServing,
  deriveIngredientStatus,
  deriveInvoiceStatus,
} from './calculations';

describe('LEO CaterPro core business calculations', () => {
  it('computes recipe cost per serving accurately', () => {
    const cost = computeRecipeCostPerServing(
      [
        { ingredientId: '1', ingredientName: 'Rice', quantityPerBatch: 12, unit: 'kg', unitCost: 118 },
        { ingredientId: '2', ingredientName: 'Ghee', quantityPerBatch: 2, unit: 'L', unitCost: 640 },
      ],
      100
    );
    expect(cost).toBe(26.96);
  });

  it('computes proposal totals with discount, tax, and advance', () => {
    const totals = computeProposalTotals({
      servings: 200,
      pricePerGuest: 500,
      serviceCost: 20000,
      discountPercent: 10,
      taxRatePercent: 5,
      advancePercent: 40,
    });
    expect(totals.guestSubtotal).toBe(100000);
    expect(totals.subtotal).toBe(120000);
    expect(totals.discountAmount).toBe(12000);
    expect(totals.taxable).toBe(108000);
    expect(totals.taxAmount).toBe(5400);
    expect(totals.totalAmount).toBe(113400);
    expect(totals.advanceAmount).toBe(45360);
  });

  it('computes invoice totals respecting deposits, payments, and refunds', () => {
    const totals = computeInvoiceTotals({
      contractedAmount: 100000,
      extras: [{ id: 'e1', description: 'Extra setup', quantity: 2, rate: 5000, amount: 10000 }],
      discountAmount: 5000,
      taxRatePercent: 5,
      payments: [
        { id: 'p1', refId: 'PAY-1', date: '2026-12-01', amount: 40000, method: 'Cash', reference: 'R1', type: 'Deposit', note: '', recordedBy: 'A' },
        { id: 'p2', refId: 'PAY-2', date: '2026-12-05', amount: 25000, method: 'UPI (Simulated)', reference: 'R2', type: 'Payment', note: '', recordedBy: 'A' },
        { id: 'p3', refId: 'PAY-3', date: '2026-12-06', amount: 5000, method: 'UPI (Simulated)', reference: 'R3', type: 'Refund', note: '', recordedBy: 'A' },
      ],
    });
    expect(totals.extrasTotal).toBe(10000);
    expect(totals.taxable).toBe(105000);
    expect(totals.taxAmount).toBe(5250);
    expect(totals.totalPayable).toBe(110250);
    expect(totals.depositAmount).toBe(40000);
    expect(totals.paidAmount).toBe(60000);
    expect(totals.balanceAmount).toBe(50250);
  });

  it('derives ingredient expiry and low-stock statuses accurately', () => {
    expect(
      deriveIngredientStatus({ expiryDate: '2026-12-20', onHandQty: 50, reservedQty: 0, reorderLevel: 10 }, 7, '2026-12-25')
    ).toBe('Expired');
    expect(
      deriveIngredientStatus({ expiryDate: '2026-12-29', onHandQty: 50, reservedQty: 0, reorderLevel: 10 }, 7, '2026-12-25')
    ).toBe('Expiring Soon');
    expect(
      deriveIngredientStatus({ expiryDate: '2027-02-01', onHandQty: 15, reservedQty: 10, reorderLevel: 10 }, 7, '2026-12-25')
    ).toBe('Low Stock');
    expect(
      deriveIngredientStatus({ expiryDate: '2027-02-01', onHandQty: 80, reservedQty: 10, reorderLevel: 10 }, 7, '2026-12-25')
    ).toBe('In Stock');
  });

  it('derives invoice status correctly for paid, partially paid, and overdue', () => {
    expect(deriveInvoiceStatus({ status: 'Issued', totalPayable: 1000, paidAmount: 1000, dueDate: '2026-12-01' }, '2026-12-25')).toBe('Paid');
    expect(deriveInvoiceStatus({ status: 'Issued', totalPayable: 1000, paidAmount: 400, dueDate: '2026-12-30' }, '2026-12-25')).toBe('Partially Paid');
    expect(deriveInvoiceStatus({ status: 'Issued', totalPayable: 1000, paidAmount: 0, dueDate: '2026-12-10' }, '2026-12-25')).toBe('Overdue');
    expect(deriveInvoiceStatus({ status: 'Void', totalPayable: 1000, paidAmount: 0, dueDate: '2026-12-10' }, '2026-12-25')).toBe('Void');
  });
});
