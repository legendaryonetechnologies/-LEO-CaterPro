import React, { useMemo, useState } from 'react';
import { Download, Printer, BarChart3 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useCaterStore } from '@/store/useCaterStore';
import { computeIngredientDemand, computeInvoiceMargin } from '@/utils/calculations';
import { formatDisplayDate, formatINR, cn } from '@/utils/format';
import { exportToCSV, exportToExcel, printCurrentView } from '@/utils/exports';
import { PageHeader } from '@/components/ui/PageHeader';
import { PrintHeader } from '@/components/ui/PrintHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';

type ReportTab = 'events' | 'proposals' | 'demand' | 'finance';

export const ReportsPage: React.FC = () => {
  const events = useCaterStore((s) => s.events);
  const proposals = useCaterStore((s) => s.proposals);
  const dishes = useCaterStore((s) => s.dishes);
  const ingredients = useCaterStore((s) => s.ingredients);
  const invoices = useCaterStore((s) => s.invoices);
  const settings = useCaterStore((s) => s.settings);
  const pushToast = useCaterStore((s) => s.pushToast);

  const [tab, setTab] = useState<ReportTab>('finance');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const inRange = (dateStr: string) => {
    if (dateFrom && dateStr < dateFrom) return false;
    if (dateTo && dateStr > dateTo) return false;
    return true;
  };

  const filteredEvents = useMemo(
    () =>
      events.filter(
        (e) =>
          !e.archived &&
          (settings.activeBranchId === 'all' || e.branchId === settings.activeBranchId) &&
          inRange(e.eventDate)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, settings.activeBranchId, dateFrom, dateTo]
  );

  const filteredProposals = useMemo(
    () => proposals.filter((p) => !p.archived && inRange(p.createdAt.slice(0, 10))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [proposals, dateFrom, dateTo]
  );

  const demandRows = useMemo(
    () => computeIngredientDemand(filteredEvents, proposals, dishes, ingredients),
    [filteredEvents, proposals, dishes, ingredients]
  );

  const filteredInvoices = useMemo(
    () =>
      invoices.filter(
        (i) =>
          i.status !== 'Void' &&
          (settings.activeBranchId === 'all' || i.branchId === settings.activeBranchId) &&
          inRange(i.issueDate)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [invoices, settings.activeBranchId, dateFrom, dateTo]
  );

  const eventTypeChart = useMemo(() => {
    const map = new Map<string, { type: string; events: number; guests: number }>();
    for (const e of filteredEvents) {
      const prev = map.get(e.eventType) ?? { type: e.eventType, events: 0, guests: 0 };
      prev.events += 1;
      prev.guests += e.guestCount;
      map.set(e.eventType, prev);
    }
    return Array.from(map.values());
  }, [filteredEvents]);

  const proposalStatusChart = useMemo(() => {
    const statuses = ['Draft', 'Sent', 'Revision Requested', 'Approved', 'Rejected'];
    return statuses.map((st) => ({
      status: st,
      count: filteredProposals.filter((p) => p.status === st).length,
      value: Math.round(filteredProposals.filter((p) => p.status === st).reduce((s, p) => s + p.totalAmount, 0)),
    }));
  }, [filteredProposals]);

  const financeSummary = useMemo(() => {
    const billed = filteredInvoices.reduce((s, i) => s + i.totalPayable, 0);
    const paid = filteredInvoices.reduce((s, i) => s + i.paidAmount, 0);
    const balance = filteredInvoices.reduce((s, i) => s + i.balanceAmount, 0);
    const costs = filteredInvoices.reduce((s, i) => s + i.purchaseCosts, 0);
    const revExTax = filteredInvoices.reduce((s, i) => s + (i.totalPayable - i.taxAmount), 0);
    const profit = revExTax - costs;
    const marginPct = revExTax > 0 ? Math.round((profit / revExTax) * 100) : 0;
    return { billed, paid, balance, costs, profit, marginPct };
  }, [filteredInvoices]);

  const handleExport = (type: 'csv' | 'xlsx') => {
    let rows: Record<string, unknown>[] = [];
    if (tab === 'events') {
      rows = filteredEvents.map((e) => ({ Ref: e.refId, Event: e.title, Type: e.eventType, Date: e.eventDate, Guests: e.guestCount, Status: e.status }));
    } else if (tab === 'proposals') {
      rows = filteredProposals.map((p) => ({ Ref: p.refId, Event: p.eventTitle, Meal: p.mealSlot, Servings: p.servings, Total: p.totalAmount, Status: p.status }));
    } else if (tab === 'demand') {
      rows = demandRows.map((d) => ({ Ingredient: d.ingredientName, Unit: d.unit, Required: d.requiredQty, OnHand: d.onHandQty, Shortfall: d.shortfallQty, EstPOCost: d.estShortfallCost }));
    } else {
      rows = filteredInvoices.map((i) => ({ Ref: i.refId, Event: i.eventTitle, Payable: i.totalPayable, Paid: i.paidAmount, Balance: i.balanceAmount, PurchaseCost: i.purchaseCosts, Status: i.status }));
    }
    if (type === 'csv') exportToCSV(`leo-caterpro-report-${tab}`, rows);
    else exportToExcel(`leo-caterpro-report-${tab}`, tab, rows);
    pushToast({ type: 'success', title: `Report exported (${type.toUpperCase()})`, description: `${rows.length} rows using active filters.` });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports Center"
        subtitle="Filterable operational, menu conversion, ingredient demand, and INR margin analytics."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Reports Center' }]}
        actions={
          <>
            <button type="button" onClick={() => handleExport('csv')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-ivory dark:bg-[#1a231e] hover:bg-linen">
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button type="button" onClick={() => handleExport('xlsx')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-ivory dark:bg-[#1a231e] hover:bg-linen">
              <Download className="h-3.5 w-3.5" /> Excel
            </button>
            <button type="button" onClick={printCurrentView} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-forest text-cream hover:bg-forest-mid">
              <Printer className="h-3.5 w-3.5" /> Print / PDF
            </button>
          </>
        }
      />

      <PrintHeader docTitle={`Operational Report — ${tab.toUpperCase()}`} docRef="RPT-DEMO" metaRight={dateFrom || dateTo ? `${dateFrom || 'Start'} to ${dateTo || 'Now'}` : 'All Dates'} />

      {/* Controls */}
      <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
        <div className="inline-flex flex-wrap rounded-xl p-1 bg-cream dark:bg-[#121815] border border-sand dark:border-[#2d3b33]">
          {[
            { id: 'finance' as const, label: 'Revenue & Margins' },
            { id: 'events' as const, label: 'Events & Guests' },
            { id: 'proposals' as const, label: 'Menu Approvals' },
            { id: 'demand' as const, label: 'Ingredient Demand' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                tab === t.id ? 'bg-forest text-cream' : 'text-bark-muted hover:text-bark dark:text-cream/70'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5">
            From <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-2 py-1.5 rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
          </label>
          <label className="flex items-center gap-1.5">
            To <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-2 py-1.5 rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
          </label>
          {(dateFrom || dateTo) && (
            <button type="button" onClick={() => { setDateFrom(''); setDateTo(''); }} className="text-terracotta font-medium hover:underline">
              Clear
            </button>
          )}
        </div>
      </div>

      {/* FINANCE REPORT */}
      {tab === 'finance' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4">
              <div className="text-xs text-bark-muted">Total Payable</div>
              <div className="font-display text-2xl font-semibold mt-1">{formatINR(financeSummary.billed)}</div>
            </div>
            <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4">
              <div className="text-xs text-bark-muted">Collected (Demo)</div>
              <div className="font-display text-2xl font-semibold text-sage mt-1">{formatINR(financeSummary.paid)}</div>
            </div>
            <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4">
              <div className="text-xs text-bark-muted">Purchase Costs</div>
              <div className="font-display text-2xl font-semibold text-terracotta mt-1">{formatINR(financeSummary.costs)}</div>
            </div>
            <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4">
              <div className="text-xs text-bark-muted">Est. Gross Margin</div>
              <div className="font-display text-2xl font-semibold text-forest dark:text-emerald-300 mt-1">{financeSummary.marginPct}%</div>
            </div>
          </div>

          <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted border-b border-sand dark:border-[#2d3b33]">
                <tr>
                  <th className="py-3 px-4">Invoice</th>
                  <th className="py-3 px-3">Event</th>
                  <th className="py-3 px-3 text-right">Payable</th>
                  <th className="py-3 px-3 text-right">Paid</th>
                  <th className="py-3 px-3 text-right">Cost</th>
                  <th className="py-3 px-3 text-right">Margin %</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                {filteredInvoices.map((inv) => {
                  const m = computeInvoiceMargin(inv);
                  return (
                    <tr key={inv.id}>
                      <td className="py-2.5 px-4 font-mono text-xs text-forest dark:text-emerald-300">{inv.refId}</td>
                      <td className="py-2.5 px-3 font-medium">{inv.eventTitle}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{formatINR(inv.totalPayable)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-sage">{formatINR(inv.paidAmount)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-bark-muted">{formatINR(inv.purchaseCosts)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-semibold">{m.marginPercent}%</td>
                      <td className="py-2.5 px-4"><StatusBadge status={inv.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EVENTS REPORT */}
      {tab === 'events' && (
        <div className="space-y-5">
          <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-5">
            <h3 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-terracotta" /> Guest Volume by Event Type
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eventTypeChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(102,92,82,0.16)" vertical={false} />
                  <XAxis dataKey="type" tick={{ fontSize: 11, fill: '#665c52' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#665c52' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#1b3b2d', border: 'none', borderRadius: '12px', color: '#faf6f0' }} />
                  <Bar dataKey="guests" fill="#c45a3b" radius={[8, 8, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted border-b border-sand">
                <tr>
                  <th className="py-3 px-4">Ref</th>
                  <th className="py-3 px-3">Event</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3 text-right">Guests</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                {filteredEvents.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2.5 px-4 font-mono text-xs">{e.refId}</td>
                    <td className="py-2.5 px-3 font-medium">{e.title}</td>
                    <td className="py-2.5 px-3 text-xs">{formatDisplayDate(e.eventDate, settings.dateFormat)}</td>
                    <td className="py-2.5 px-3 text-xs">{e.eventType}</td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{e.guestCount}</td>
                    <td className="py-2.5 px-4"><StatusBadge status={e.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PROPOSALS REPORT */}
      {tab === 'proposals' && (
        <div className="space-y-5">
          <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-5">
            <h3 className="font-display text-lg font-semibold mb-3">Menu Proposal Value by Status</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={proposalStatusChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(102,92,82,0.16)" vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#665c52' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#665c52' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v: number) => formatINR(v)} contentStyle={{ backgroundColor: '#1b3b2d', border: 'none', borderRadius: '12px', color: '#faf6f0' }} />
                  <Bar dataKey="value" fill="#1b3b2d" radius={[8, 8, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* DEMAND REPORT */}
      {tab === 'demand' && (
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted border-b border-sand">
              <tr>
                <th className="py-3 px-4">Ingredient</th>
                <th className="py-3 px-3 text-right">Required</th>
                <th className="py-3 px-3 text-right">On-Hand</th>
                <th className="py-3 px-3 text-right">Shortfall</th>
                <th className="py-3 px-4 text-right">Est. Shortfall Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
              {demandRows.map((d) => (
                <tr key={d.ingredientId}>
                  <td className="py-2.5 px-4 font-medium">{d.ingredientName}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{d.requiredQty} {d.unit}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{d.onHandQty} {d.unit}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold">{d.shortfallQty > 0 ? <span className="text-clay-red">−{d.shortfallQty} {d.unit}</span> : <span className="text-sage">OK</span>}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums">{d.estShortfallCost > 0 ? formatINR(d.estShortfallCost) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
