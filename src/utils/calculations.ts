import { differenceInCalendarDays, parseISO, isValid } from 'date-fns';
import type {
  CateringEvent,
  DishRecipe,
  IngredientBatch,
  IngredientStatus,
  Invoice,
  InvoiceExtraLine,
  MenuProposal,
  PaymentEntry,
  ProposalLineItem,
  PurchaseOrderLine,
  RecipeIngredientLine,
} from '@/types';
import { roundCurrency } from './format';

export function computeRecipeCostPerServing(
  ingredients: RecipeIngredientLine[],
  baseServings: number
): number {
  const safeServings = Math.max(1, baseServings);
  const totalCost = ingredients.reduce(
    (sum, line) => sum + Math.max(0, line.quantityPerBatch) * Math.max(0, line.unitCost),
    0
  );
  return roundCurrency(totalCost / safeServings);
}

export function scaleRecipeIngredients(
  dish: DishRecipe,
  targetServings: number
): Array<RecipeIngredientLine & { scaledQuantity: number; scaledCost: number }> {
  const factor = Math.max(0, targetServings) / Math.max(1, dish.baseServings);
  return dish.ingredients.map((line) => {
    const scaledQuantity = roundCurrency(line.quantityPerBatch * factor);
    const scaledCost = roundCurrency(scaledQuantity * line.unitCost);
    return {
      ...line,
      scaledQuantity,
      scaledCost,
    };
  });
}

export function computeProposalTotals(params: {
  servings: number;
  pricePerGuest: number;
  serviceCost: number;
  discountPercent: number;
  taxRatePercent: number;
  advancePercent?: number;
}) {
  const guestSubtotal = Math.max(0, params.servings) * Math.max(0, params.pricePerGuest);
  const grossSubtotal = guestSubtotal + Math.max(0, params.serviceCost);
  const discountAmount = roundCurrency(
    grossSubtotal * (Math.min(100, Math.max(0, params.discountPercent)) / 100)
  );
  const taxable = Math.max(0, grossSubtotal - discountAmount);
  const taxAmount = roundCurrency(taxable * (Math.max(0, params.taxRatePercent) / 100));
  const totalAmount = roundCurrency(taxable + taxAmount);
  const advanceAmount =
    params.advancePercent !== undefined
      ? roundCurrency(totalAmount * (Math.min(100, Math.max(0, params.advancePercent)) / 100))
      : undefined;

  return {
    guestSubtotal: roundCurrency(guestSubtotal),
    subtotal: roundCurrency(grossSubtotal),
    discountAmount,
    taxable: roundCurrency(taxable),
    taxAmount,
    totalAmount,
    advanceAmount,
  };
}

export function computeProposalMargin(lines: ProposalLineItem[], serviceCost: number, totalAmount: number, taxAmount: number) {
  const foodCost = lines.reduce((sum, l) => sum + l.unitCostSnapshot * l.servings, 0);
  const revenueExTax = Math.max(0, totalAmount - taxAmount);
  const estProfit = roundCurrency(revenueExTax - foodCost - serviceCost * 0.6);
  const marginPct = revenueExTax > 0 ? roundCurrency((estProfit / revenueExTax) * 100) : 0;
  return {
    foodCost: roundCurrency(foodCost),
    revenueExTax: roundCurrency(revenueExTax),
    estProfit,
    marginPct,
  };
}

export function computeInvoiceTotals(params: {
  contractedAmount: number;
  extras: InvoiceExtraLine[];
  discountAmount: number;
  taxRatePercent: number;
  payments: PaymentEntry[];
}) {
  const extrasTotal = roundCurrency(
    params.extras.reduce((sum, e) => sum + Math.max(0, e.quantity) * Math.max(0, e.rate), 0)
  );
  const gross = Math.max(0, params.contractedAmount) + extrasTotal;
  const discount = Math.min(gross, Math.max(0, params.discountAmount));
  const taxable = Math.max(0, gross - discount);
  const taxAmount = roundCurrency(taxable * (Math.max(0, params.taxRatePercent) / 100));
  const totalPayable = roundCurrency(taxable + taxAmount);

  const depositAmount = roundCurrency(
    params.payments
      .filter((p) => p.type === 'Deposit')
      .reduce((sum, p) => sum + Math.max(0, p.amount), 0)
  );
  const directPayments = roundCurrency(
    params.payments
      .filter((p) => p.type === 'Payment')
      .reduce((sum, p) => sum + Math.max(0, p.amount), 0)
  );
  const refunds = roundCurrency(
    params.payments
      .filter((p) => p.type === 'Refund')
      .reduce((sum, p) => sum + Math.max(0, p.amount), 0)
  );

  const paidAmount = roundCurrency(Math.max(0, depositAmount + directPayments - refunds));
  const balanceAmount = roundCurrency(Math.max(0, totalPayable - paidAmount));

  return {
    extrasTotal,
    taxable: roundCurrency(taxable),
    taxAmount,
    totalPayable,
    depositAmount,
    paidAmount,
    balanceAmount,
    refunds,
  };
}

export function computeInvoiceMargin(invoice: Invoice) {
  const revenueExTax = Math.max(0, invoice.totalPayable - invoice.taxAmount);
  const profit = roundCurrency(revenueExTax - invoice.purchaseCosts);
  const marginPercent = revenueExTax > 0 ? roundCurrency((profit / revenueExTax) * 100) : 0;
  return {
    revenueExTax: roundCurrency(revenueExTax),
    profit,
    marginPercent,
  };
}

export function computePurchaseOrderTotals(lines: PurchaseOrderLine[], taxPercent: number) {
  const subtotal = roundCurrency(
    lines.reduce((sum, l) => sum + Math.max(0, l.quantity) * Math.max(0, l.unitCost), 0)
  );
  const taxAmount = roundCurrency(subtotal * (Math.max(0, taxPercent) / 100));
  const totalAmount = roundCurrency(subtotal + taxAmount);
  return { subtotal, taxAmount, totalAmount };
}

export function deriveIngredientStatus(
  batch: Pick<IngredientBatch, 'expiryDate' | 'onHandQty' | 'reservedQty' | 'reorderLevel'>,
  expiryWarningDays = 7,
  todayStr?: string
): IngredientStatus {
  const today = todayStr ? parseISO(todayStr) : new Date();
  const exp = parseISO(batch.expiryDate);
  if (isValid(exp)) {
    const daysLeft = differenceInCalendarDays(exp, today);
    if (daysLeft < 0) return 'Expired';
    if (daysLeft <= expiryWarningDays) return 'Expiring Soon';
  }
  const available = batch.onHandQty - batch.reservedQty;
  if (available <= batch.reorderLevel) return 'Low Stock';
  return 'In Stock';
}

export interface IngredientDemandRow {
  ingredientId: string;
  ingredientName: string;
  unit: string;
  requiredQty: number;
  onHandQty: number;
  reservedQty: number;
  availableQty: number;
  shortfallQty: number;
  estShortfallCost: number;
  events: string[];
}

export function computeIngredientDemand(
  events: CateringEvent[],
  proposals: MenuProposal[],
  dishes: DishRecipe[],
  ingredients: IngredientBatch[]
): IngredientDemandRow[] {
  const activeEventIds = new Set(
    events
      .filter((e) => !e.archived && ['Confirmed', 'In Prep'].includes(e.status))
      .map((e) => e.id)
  );
  const approvedProposals = proposals.filter(
    (p) => !p.archived && p.status === 'Approved' && activeEventIds.has(p.eventId)
  );

  const demandMap = new Map<
    string,
    { name: string; unit: string; qty: number; unitCost: number; events: Set<string> }
  >();

  for (const prop of approvedProposals) {
    for (const item of prop.selectedDishes) {
      const dish = dishes.find((d) => d.id === item.dishId);
      if (!dish) continue;
      const scaled = scaleRecipeIngredients(dish, item.servings);
      for (const line of scaled) {
        const key = line.ingredientId;
        const existing = demandMap.get(key);
        if (existing) {
          existing.qty = roundCurrency(existing.qty + line.scaledQuantity);
          existing.events.add(prop.eventTitle);
        } else {
          demandMap.set(key, {
            name: line.ingredientName,
            unit: line.unit,
            qty: line.scaledQuantity,
            unitCost: line.unitCost,
            events: new Set([prop.eventTitle]),
          });
        }
      }
    }
  }

  // Sum stock per ingredient id (fallback to name matching for flexibility)
  const stockById = new Map<string, { onHand: number; reserved: number; unitCost: number }>();
  for (const b of ingredients) {
    if (b.archived || b.status === 'Expired') continue;
    const prev = stockById.get(b.id) ?? { onHand: 0, reserved: 0, unitCost: b.unitCost };
    stockById.set(b.id, {
      onHand: roundCurrency(prev.onHand + b.onHandQty),
      reserved: roundCurrency(prev.reserved + b.reservedQty),
      unitCost: b.unitCost || prev.unitCost,
    });
  }

  const rows: IngredientDemandRow[] = [];
  for (const [ingredientId, data] of demandMap.entries()) {
    // Match by id or exact name
    let stock = stockById.get(ingredientId);
    if (!stock) {
      const matchingBatches = ingredients.filter(
        (b) => !b.archived && b.status !== 'Expired' && b.name.toLowerCase() === data.name.toLowerCase()
      );
      if (matchingBatches.length > 0) {
        stock = {
          onHand: roundCurrency(matchingBatches.reduce((s, b) => s + b.onHandQty, 0)),
          reserved: roundCurrency(matchingBatches.reduce((s, b) => s + b.reservedQty, 0)),
          unitCost: matchingBatches[0].unitCost,
        };
      } else {
        stock = { onHand: 0, reserved: 0, unitCost: data.unitCost };
      }
    }
    const availableQty = roundCurrency(Math.max(0, stock.onHand - stock.reserved));
    const shortfallQty = roundCurrency(Math.max(0, data.qty - stock.onHand));
    rows.push({
      ingredientId,
      ingredientName: data.name,
      unit: data.unit,
      requiredQty: data.qty,
      onHandQty: stock.onHand,
      reservedQty: stock.reserved,
      availableQty,
      shortfallQty,
      estShortfallCost: roundCurrency(shortfallQty * stock.unitCost),
      events: Array.from(data.events),
    });
  }

  return rows.sort((a, b) => b.shortfallQty - a.shortfallQty || a.ingredientName.localeCompare(b.ingredientName));
}

export function deriveInvoiceStatus(
  invoice: Pick<Invoice, 'status' | 'totalPayable' | 'paidAmount' | 'dueDate'>,
  todayStr?: string
): Invoice['status'] {
  if (invoice.status === 'Void' || invoice.status === 'Draft') return invoice.status;
  if (invoice.paidAmount >= invoice.totalPayable && invoice.totalPayable > 0) return 'Paid';
  if (invoice.paidAmount > 0 && invoice.paidAmount < invoice.totalPayable) {
    const today = todayStr ? parseISO(todayStr) : new Date();
    const due = parseISO(invoice.dueDate);
    if (isValid(due) && differenceInCalendarDays(today, due) > 0) return 'Overdue';
    return 'Partially Paid';
  }
  const today = todayStr ? parseISO(todayStr) : new Date();
  const due = parseISO(invoice.dueDate);
  if (isValid(due) && differenceInCalendarDays(today, due) > 0) return 'Overdue';
  return 'Issued';
}
