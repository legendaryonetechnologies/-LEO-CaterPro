import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Download,
  Printer,
  Trash2,
  CreditCard,
  AlertCircle,
  Ban,
} from 'lucide-react';
import { format } from 'date-fns';
import { useCaterStore } from '@/store/useCaterStore';
import { hasPermission } from '@/config/roles';
import type { Invoice, PaymentEntry } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Drawer } from '@/components/ui/Drawer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PrintHeader } from '@/components/ui/PrintHeader';
import { computeInvoiceMargin } from '@/utils/calculations';
import { cn, formatDisplayDate, formatINR } from '@/utils/format';
import { exportToCSV, exportToExcel, printCurrentView } from '@/utils/exports';

export const InvoicesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const invoices = useCaterStore((s) => s.invoices);
  const events = useCaterStore((s) => s.events);
  const settings = useCaterStore((s) => s.settings);

  const generateInvoiceFromEvent = useCaterStore((s) => s.generateInvoiceFromEvent);
  const addInvoiceExtra = useCaterStore((s) => s.addInvoiceExtra);
  const removeInvoiceExtra = useCaterStore((s) => s.removeInvoiceExtra);
  const recordInvoicePayment = useCaterStore((s) => s.recordInvoicePayment);
  const updateInvoiceStatus = useCaterStore((s) => s.updateInvoiceStatus);
  const pushToast = useCaterStore((s) => s.pushToast);

  const canCreate = hasPermission(settings.activeRole, 'invoices', 'create');
  const canEdit = hasPermission(settings.activeRole, 'invoices', 'edit');
  const canExport = hasPermission(settings.activeRole, 'invoices', 'export');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [targetEventId, setTargetEventId] = useState(events[0]?.id ?? '');
  const [voidTarget, setVoidTarget] = useState<Invoice | null>(null);

  // Extra line form
  const [extraDesc, setExtraDesc] = useState('');
  const [extraQty, setExtraQty] = useState(1);
  const [extraRate, setExtraRate] = useState(0);

  // Payment form
  const [payAmount, setPayAmount] = useState('');
  const [payType, setPayType] = useState<PaymentEntry['type']>('Payment');
  const [payMethod, setPayMethod] = useState<PaymentEntry['method']>('UPI (Simulated)');
  const [payRef, setPayRef] = useState('');
  const [payNote, setPayNote] = useState('');

  useEffect(() => {
    const sel = searchParams.get('select');
    if (sel) setSelectedId(sel);
    const f = searchParams.get('filter');
    if (f) setStatusFilter(f);
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices
      .filter((i) => settings.activeBranchId === 'all' || i.branchId === settings.activeBranchId)
      .filter((i) => statusFilter === 'all' || i.status === statusFilter)
      .filter(
        (i) =>
          !q ||
          i.refId.toLowerCase().includes(q) ||
          i.eventTitle.toLowerCase().includes(q) ||
          i.clientName.toLowerCase().includes(q)
      );
  }, [invoices, query, statusFilter, settings.activeBranchId]);

  const activeNonVoid = useMemo(() => filtered.filter((i) => i.status !== 'Void'), [filtered]);
  const totals = useMemo(() => {
    const billed = activeNonVoid.reduce((s, i) => s + i.totalPayable, 0);
    const paid = activeNonVoid.reduce((s, i) => s + i.paidAmount, 0);
    const balance = activeNonVoid.reduce((s, i) => s + i.balanceAmount, 0);
    const costs = activeNonVoid.reduce((s, i) => s + i.purchaseCosts, 0);
    const revExTax = activeNonVoid.reduce((s, i) => s + (i.totalPayable - i.taxAmount), 0);
    const marginPct = revExTax > 0 ? Math.round(((revExTax - costs) / revExTax) * 100) : 0;
    return { billed, paid, balance, costs, marginPct };
  }, [activeNonVoid]);

  const selectedInvoice = useMemo(
    () => invoices.find((i) => i.id === selectedId) ?? null,
    [invoices, selectedId]
  );

  const selectedMargin = selectedInvoice ? computeInvoiceMargin(selectedInvoice) : null;

  const handleAddExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice || !extraDesc.trim() || extraRate <= 0) return;
    addInvoiceExtra(selectedInvoice.id, { description: extraDesc, quantity: extraQty, rate: extraRate });
    setExtraDesc('');
    setExtraQty(1);
    setExtraRate(0);
    pushToast({ type: 'success', title: 'Extra line added', description: 'Invoice total & balance recomputed.' });
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    const amt = Number(payAmount);
    const res = recordInvoicePayment(selectedInvoice.id, {
      date: format(new Date(), 'yyyy-MM-dd'),
      amount: amt,
      method: payMethod,
      reference: payRef || `DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
      type: payType,
      note: payNote || 'Simulated local entry',
    });
    if (!res.ok) {
      pushToast({ type: 'error', title: 'Payment rejected', description: res.error });
      return;
    }
    setPayAmount('');
    setPayRef('');
    setPayNote('');
    pushToast({
      type: 'success',
      title: `Simulated ${payType} recorded`,
      description: `${formatINR(amt)} logged locally (no real transaction).`,
    });
  };

  const handleExport = (type: 'csv' | 'xlsx') => {
    const rows = filtered.map((i) => ({
      refId: i.refId,
      event: i.eventTitle,
      client: i.clientName,
      contractedAmount: i.contractedAmount,
      extrasTotal: i.extrasTotal,
      purchaseCosts: i.purchaseCosts,
      taxAmount: i.taxAmount,
      totalPayable: i.totalPayable,
      deposit: i.depositAmount,
      paid: i.paidAmount,
      balance: i.balanceAmount,
      status: i.status,
    }));
    if (type === 'csv') exportToCSV('leo-caterpro-invoices', rows);
    else exportToExcel('leo-caterpro-invoices', 'Invoices', rows);
    pushToast({ type: 'success', title: `Exported ${type.toUpperCase()}`, description: `${rows.length} invoice(s).` });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Invoices & Reconciliation"
        subtitle="Final billing, extra charges, simulated INR payment tracking, and event margin reconciliation."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Invoices & Margins' }]}
        actions={
          <>
            {canExport && (
              <>
                <button type="button" onClick={() => handleExport('csv')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-ivory dark:bg-[#1a231e] hover:bg-linen">
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
                <button type="button" onClick={() => handleExport('xlsx')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-ivory dark:bg-[#1a231e] hover:bg-linen">
                  <Download className="h-3.5 w-3.5" /> Excel
                </button>
              </>
            )}
            {canCreate && (
              <button type="button" onClick={() => setNewModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-terracotta hover:bg-terracotta-dark text-white">
                <Plus className="h-4 w-4" /> New Invoice
              </button>
            )}
          </>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4">
          <div className="text-xs text-bark-muted">Total Billed (Active)</div>
          <div className="font-display text-2xl font-semibold mt-1">{formatINR(totals.billed)}</div>
        </div>
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4">
          <div className="text-xs text-bark-muted">Collected (Simulated)</div>
          <div className="font-display text-2xl font-semibold mt-1 text-sage">{formatINR(totals.paid)}</div>
        </div>
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4">
          <div className="text-xs text-bark-muted">Outstanding Balance</div>
          <div className="font-display text-2xl font-semibold mt-1 text-terracotta">{formatINR(totals.balance)}</div>
        </div>
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4">
          <div className="text-xs text-bark-muted">Est. Gross Margin</div>
          <div className="font-display text-2xl font-semibold mt-1 text-forest dark:text-emerald-300">{totals.marginPct}%</div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-ochre-soft/70 dark:bg-ochre/15 border border-ochre/25 text-xs text-bark dark:text-amber-100 no-print">
        <AlertCircle className="h-4 w-4 text-ochre shrink-0" />
        <span>
          <strong>Demo notice:</strong> All tax rates, GSTIN references, and payment entries (UPI/NEFT/Card) are local simulations only. No real money or statutory filings are processed.
        </span>
      </div>

      {/* Filters */}
      <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by invoice status" className="px-3 py-1.5 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815] self-start">
          <option value="all">All Statuses</option>
          {['Draft', 'Issued', 'Partially Paid', 'Paid', 'Overdue', 'Void'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-bark-muted" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search invoice ref, event, client..." className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted border-b border-sand dark:border-[#2d3b33]">
              <tr>
                <th className="py-3 px-4 font-semibold">Ref ID</th>
                <th className="py-3 px-3 font-semibold">Event / Client</th>
                <th className="py-3 px-3 font-semibold text-right">Contracted</th>
                <th className="py-3 px-3 font-semibold text-right">Extras</th>
                <th className="py-3 px-3 font-semibold text-right">Costs</th>
                <th className="py-3 px-3 font-semibold text-right">Payable</th>
                <th className="py-3 px-3 font-semibold text-right">Paid</th>
                <th className="py-3 px-3 font-semibold text-right">Balance</th>
                <th className="py-3 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
              {filtered.map((inv) => (
                <tr key={inv.id} onClick={() => setSelectedId(inv.id)} className={cn('hover:bg-linen/40 dark:hover:bg-white/5 cursor-pointer', inv.status === 'Void' && 'opacity-60')}>
                  <td className="py-3 px-4 font-mono text-xs text-forest dark:text-emerald-300 whitespace-nowrap">{inv.refId}</td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-bark dark:text-cream">{inv.eventTitle}</div>
                    <div className="text-[11px] text-bark-muted">{inv.clientName}</div>
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-xs">{formatINR(inv.contractedAmount)}</td>
                  <td className="py-3 px-3 text-right tabular-nums text-xs">{inv.extrasTotal > 0 ? formatINR(inv.extrasTotal) : '—'}</td>
                  <td className="py-3 px-3 text-right tabular-nums text-xs text-bark-muted">{formatINR(inv.purchaseCosts)}</td>
                  <td className="py-3 px-3 text-right tabular-nums font-semibold">{formatINR(inv.totalPayable)}</td>
                  <td className="py-3 px-3 text-right tabular-nums text-sage font-medium">{formatINR(inv.paidAmount)}</td>
                  <td className="py-3 px-3 text-right tabular-nums text-terracotta font-semibold">{formatINR(inv.balanceAmount)}</td>
                  <td className="py-3 px-4"><StatusBadge status={inv.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* INVOICE DETAIL DRAWER */}
      <Drawer
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedId(null)}
        title={selectedInvoice ? `${selectedInvoice.refId}` : ''}
        subtitle={selectedInvoice ? `${selectedInvoice.eventTitle} · ${selectedInvoice.clientName}` : ''}
        width="xl"
        headerActions={
          selectedInvoice && (
            <>
              <button type="button" onClick={printCurrentView} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-sand dark:border-[#2d3b33] hover:bg-linen">
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
              {canEdit && selectedInvoice.status === 'Draft' && (
                <button
                  type="button"
                  onClick={() => {
                    updateInvoiceStatus(selectedInvoice.id, 'Issued');
                    pushToast({ type: 'success', title: 'Invoice issued' });
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-forest text-cream"
                >
                  Issue Invoice
                </button>
              )}
              {canEdit && selectedInvoice.status !== 'Void' && (
                <button
                  type="button"
                  onClick={() => setVoidTarget(selectedInvoice)}
                  className="p-1.5 rounded-lg border border-clay-red/30 text-clay-red hover:bg-clay-red-soft"
                  title="Void invoice"
                >
                  <Ban className="h-4 w-4" />
                </button>
              )}
            </>
          )
        }
      >
        {selectedInvoice && selectedMargin && (
          <div className="space-y-5">
            <PrintHeader
              docTitle="Catering Invoice (Demo)"
              docRef={selectedInvoice.refId}
              metaRight={`Due ${formatDisplayDate(selectedInvoice.dueDate, settings.dateFormat)}`}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={selectedInvoice.status} />
              <div className="text-xs text-bark-muted">
                Issued: {formatDisplayDate(selectedInvoice.issueDate, settings.dateFormat)} · Due: {formatDisplayDate(selectedInvoice.dueDate, settings.dateFormat)}
              </div>
            </div>

            {/* Summary & Margin */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-cream/60 dark:bg-black/20 border border-sand dark:border-[#2d3b33] space-y-1.5 text-sm">
                <div className="flex justify-between"><span className="text-bark-muted">Contracted Amount</span><span>{formatINR(selectedInvoice.contractedAmount)}</span></div>
                <div className="flex justify-between"><span className="text-bark-muted">Extras</span><span>{formatINR(selectedInvoice.extrasTotal)}</span></div>
                <div className="flex justify-between"><span className="text-bark-muted">Discount</span><span>−{formatINR(selectedInvoice.discountAmount)}</span></div>
                <div className="flex justify-between"><span className="text-bark-muted">Demo Tax ({selectedInvoice.taxRatePercent}%)</span><span>{formatINR(selectedInvoice.taxAmount)}</span></div>
                <div className="flex justify-between pt-2 border-t border-sand dark:border-[#2d3b33] font-display text-lg font-semibold">
                  <span>Total Payable</span><span>{formatINR(selectedInvoice.totalPayable)}</span>
                </div>
                <div className="flex justify-between text-xs text-sage font-medium"><span>Paid (Deposit: {formatINR(selectedInvoice.depositAmount)})</span><span>{formatINR(selectedInvoice.paidAmount)}</span></div>
                <div className="flex justify-between text-sm text-terracotta font-semibold"><span>Balance Due</span><span>{formatINR(selectedInvoice.balanceAmount)}</span></div>
              </div>

              <div className="p-4 rounded-xl bg-forest-soft/50 dark:bg-emerald-950/25 border border-forest/20 space-y-2 text-xs">
                <div className="font-semibold text-sm">Event Margin Reconciliation</div>
                <div className="flex justify-between"><span className="text-bark-muted">Revenue (ex. tax)</span><span className="font-medium">{formatINR(selectedMargin.revenueExTax)}</span></div>
                <div className="flex justify-between"><span className="text-bark-muted">Recorded Purchase Costs</span><span className="font-medium">{formatINR(selectedInvoice.purchaseCosts)}</span></div>
                <div className="flex justify-between pt-2 border-t border-forest/20 text-base font-display font-semibold text-forest dark:text-emerald-300">
                  <span>Net Margin</span>
                  <span>{formatINR(selectedMargin.profit)} ({selectedMargin.marginPercent}%)</span>
                </div>
              </div>
            </div>

            {/* Extras */}
            <div className="border border-sand dark:border-[#2d3b33] rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold">Extra Charges</h3>
              {selectedInvoice.extras.length === 0 ? (
                <p className="text-xs text-bark-muted">No extra charges added.</p>
              ) : (
                <ul className="divide-y divide-sand/60 dark:divide-[#2d3b33] text-xs">
                  {selectedInvoice.extras.map((ex) => (
                    <li key={ex.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-medium">{ex.description}</span>
                        <span className="text-bark-muted ml-2">({ex.quantity} × {formatINR(ex.rate)})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold tabular-nums">{formatINR(ex.amount)}</span>
                        {canEdit && selectedInvoice.status !== 'Void' && (
                          <button type="button" onClick={() => removeInvoiceExtra(selectedInvoice.id, ex.id)} className="text-bark-muted hover:text-clay-red no-print" aria-label="Remove extra">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {canEdit && selectedInvoice.status !== 'Void' && (
                <form onSubmit={handleAddExtra} className="grid grid-cols-12 gap-2 no-print">
                  <input type="text" value={extraDesc} onChange={(e) => setExtraDesc(e.target.value)} placeholder="Description (e.g. Extra server)" className="col-span-6 px-2.5 py-1.5 text-xs rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
                  <input type="number" min={1} value={extraQty} onChange={(e) => setExtraQty(Number(e.target.value))} className="col-span-2 px-2 py-1.5 text-xs rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
                  <input type="number" min={0} value={extraRate} onChange={(e) => setExtraRate(Number(e.target.value))} placeholder="Rate ₹" className="col-span-2 px-2 py-1.5 text-xs rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
                  <button type="submit" className="col-span-2 px-2 py-1.5 rounded-lg text-xs font-semibold bg-forest text-cream">Add</button>
                </form>
              )}
            </div>

            {/* Payments Ledger */}
            <div className="border border-sand dark:border-[#2d3b33] rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-terracotta" />
                <h3 className="text-sm font-semibold">Payment & Deposit Ledger (Simulated)</h3>
              </div>
              {selectedInvoice.payments.length === 0 ? (
                <p className="text-xs text-bark-muted">No payments recorded yet.</p>
              ) : (
                <ul className="divide-y divide-sand/60 dark:divide-[#2d3b33] text-xs">
                  {selectedInvoice.payments.map((p) => (
                    <li key={p.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-forest dark:text-emerald-300 mr-2">{p.refId}</span>
                        <span className="font-medium">{p.type}</span> · {p.method}
                        <div className="text-[10px] text-bark-muted">{formatDisplayDate(p.date, settings.dateFormat)} · Ref {p.reference} · {p.note}</div>
                      </div>
                      <span className={cn('font-semibold tabular-nums', p.type === 'Refund' ? 'text-clay-red' : 'text-sage')}>
                        {p.type === 'Refund' ? '−' : '+'}{formatINR(p.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {canEdit && selectedInvoice.status !== 'Void' && (
                <form onSubmit={handleRecordPayment} className="pt-2 border-t border-sand/60 dark:border-[#2d3b33] grid grid-cols-2 sm:grid-cols-4 gap-2 no-print">
                  <select value={payType} onChange={(e) => setPayType(e.target.value as PaymentEntry['type'])} className="px-2 py-1.5 text-xs rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                    <option value="Deposit">Deposit</option>
                    <option value="Payment">Payment</option>
                    <option value="Refund">Refund</option>
                  </select>
                  <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentEntry['method'])} className="px-2 py-1.5 text-xs rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                    <option value="UPI (Simulated)">UPI (Simulated)</option>
                    <option value="NEFT / RTGS (Simulated)">NEFT / RTGS (Simulated)</option>
                    <option value="Card (Simulated)">Card (Simulated)</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                  <input type="number" min={1} step="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="Amount ₹" className="px-2.5 py-1.5 text-xs rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
                  <button type="submit" className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-terracotta text-white hover:bg-terracotta-dark">Record Entry</button>
                </form>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* GENERATE INVOICE MODAL */}
      <Modal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Generate Draft Invoice from Event"
        subtitle="Automatically pulls contracted totals & food costs from approved menu proposals."
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setNewModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-sand">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const inv = generateInvoiceFromEvent(targetEventId);
                if (inv) {
                  setNewModalOpen(false);
                  setSelectedId(inv.id);
                  pushToast({ type: 'success', title: `Draft ${inv.refId} created` });
                }
              }}
              className="px-4 py-2 rounded-xl text-sm font-medium bg-terracotta text-white"
            >
              Generate
            </button>
          </>
        }
      >
        <label className="block text-xs font-medium">
          Select Event
          <select value={targetEventId} onChange={(e) => setTargetEventId(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
            {events.filter((e) => !e.archived && e.status !== 'Cancelled').map((e) => (
              <option key={e.id} value={e.id}>{e.refId} — {e.title} ({e.guestCount} guests)</option>
            ))}
          </select>
        </label>
      </Modal>

      <ConfirmDialog
        open={Boolean(voidTarget)}
        onClose={() => setVoidTarget(null)}
        onConfirm={() => {
          if (voidTarget) {
            updateInvoiceStatus(voidTarget.id, 'Void');
            pushToast({ type: 'warning', title: `Invoice ${voidTarget.refId} voided`, description: 'Record retained in ledger history.' });
          }
        }}
        title="Void this invoice?"
        description="Voided invoices remain in the audit history and cannot accept new payments. This does not delete linked event records."
        confirmLabel="Void Invoice"
        danger
      />
    </div>
  );
};
