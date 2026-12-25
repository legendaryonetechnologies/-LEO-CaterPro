import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  FileSpreadsheet,
  Download,
  Copy,
  Archive,
  RotateCcw,
  CheckCircle2,
  Printer,
  Flame,
  Edit3,
} from 'lucide-react';
import { format, addDays } from 'date-fns';
import { useCaterStore } from '@/store/useCaterStore';
import { hasPermission } from '@/config/roles';
import type { MealSlot, MenuProposal, ProposalLineItem } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Drawer } from '@/components/ui/Drawer';
import { EmptyState } from '@/components/ui/EmptyState';
import { PrintHeader } from '@/components/ui/PrintHeader';
import { computeProposalMargin, computeProposalTotals } from '@/utils/calculations';
import { cn, formatDisplayDate, formatINR } from '@/utils/format';
import { exportToCSV, exportToExcel, printCurrentView } from '@/utils/exports';

const MEAL_SLOTS: MealSlot[] = ['Breakfast', 'Morning Tiffin', 'Lunch', 'High Tea', 'Dinner', 'Late Night Snack'];
const PROPOSAL_STATUSES: MenuProposal['status'][] = ['Draft', 'Sent', 'Revision Requested', 'Approved', 'Rejected', 'Superseded'];

export const ProposalsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const proposals = useCaterStore((s) => s.proposals);
  const events = useCaterStore((s) => s.events);
  const dishes = useCaterStore((s) => s.dishes);
  const settings = useCaterStore((s) => s.settings);

  const saveProposal = useCaterStore((s) => s.saveProposal);
  const updateProposalStatus = useCaterStore((s) => s.updateProposalStatus);
  const duplicateProposal = useCaterStore((s) => s.duplicateProposal);
  const toggleArchiveProposal = useCaterStore((s) => s.toggleArchiveProposal);
  const generateKitchenTasksFromProposal = useCaterStore((s) => s.generateKitchenTasksFromProposal);
  const pushToast = useCaterStore((s) => s.pushToast);

  const canCreate = hasPermission(settings.activeRole, 'proposals', 'create');
  const canEdit = hasPermission(settings.activeRole, 'proposals', 'edit');
  const canApprove = hasPermission(settings.activeRole, 'proposals', 'approve');
  const canArchive = hasPermission(settings.activeRole, 'proposals', 'archive');
  const canExport = hasPermission(settings.activeRole, 'proposals', 'export');

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showArchived, setShowArchived] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MenuProposal | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    eventId: events[0]?.id ?? '',
    mealSlot: 'Lunch' as MealSlot,
    selectedDishIds: [] as string[],
    servings: 200,
    pricePerGuest: 520,
    serviceCost: 15000,
    discountPercent: 0,
    taxRatePercent: settings.defaultTaxRate,
    advancePercent: settings.defaultAdvancePercent,
    validUntil: format(addDays(new Date(), 10), 'yyyy-MM-dd'),
    approvalBy: 'Pending Client',
    status: 'Draft' as MenuProposal['status'],
    notes: '',
  });

  useEffect(() => {
    const sel = searchParams.get('select');
    if (sel) setSelectedId(sel);
    if (searchParams.get('new') === '1' && canCreate) {
      openNew(searchParams.get('event') ?? undefined);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return proposals
      .filter((p) => (showArchived ? true : !p.archived))
      .filter((p) => statusFilter === 'all' || p.status === statusFilter)
      .filter(
        (p) =>
          !q ||
          p.refId.toLowerCase().includes(q) ||
          p.eventTitle.toLowerCase().includes(q) ||
          p.approvalBy.toLowerCase().includes(q) ||
          p.mealSlot.toLowerCase().includes(q)
      );
  }, [proposals, query, statusFilter, showArchived]);

  const selectedProposal = useMemo(
    () => proposals.find((p) => p.id === selectedId) ?? null,
    [proposals, selectedId]
  );

  const openNew = (presetEventId?: string) => {
    const targetEv = events.find((e) => e.id === presetEventId) ?? events.find((e) => !e.archived && e.status !== 'Cancelled');
    setEditing(null);
    setFormError(null);
    setForm({
      eventId: targetEv?.id ?? '',
      mealSlot: targetEv?.mealSlots[0] ?? 'Lunch',
      selectedDishIds: [],
      servings: targetEv?.guestCount ?? 150,
      pricePerGuest: 520,
      serviceCost: 15000,
      discountPercent: 0,
      taxRatePercent: settings.defaultTaxRate,
      advancePercent: settings.defaultAdvancePercent,
      validUntil: format(addDays(new Date(), 10), 'yyyy-MM-dd'),
      approvalBy: 'Pending Client',
      status: 'Draft',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: MenuProposal) => {
    setEditing(p);
    setFormError(null);
    setForm({
      eventId: p.eventId,
      mealSlot: p.mealSlot,
      selectedDishIds: p.selectedDishes.map((d) => d.dishId),
      servings: p.servings,
      pricePerGuest: p.pricePerGuest,
      serviceCost: p.serviceCost,
      discountPercent: p.discountPercent,
      taxRatePercent: p.taxRatePercent,
      advancePercent: p.totalAmount > 0 ? Math.round((p.advanceAmount / p.totalAmount) * 100) : settings.defaultAdvancePercent,
      validUntil: p.validUntil,
      approvalBy: p.approvalBy,
      status: p.status,
      notes: p.notes ?? '',
    });
    setModalOpen(true);
  };

  const toggleDish = (dishId: string) => {
    setForm((f) => {
      const exists = f.selectedDishIds.includes(dishId);
      const nextIds = exists
        ? f.selectedDishIds.filter((id) => id !== dishId)
        : [...f.selectedDishIds, dishId];
      // Suggest price per guest from summed dish selling prices
      const suggested = nextIds.reduce((sum, id) => {
        const d = dishes.find((x) => x.id === id);
        return sum + (d?.sellingPricePerServing ?? 0);
      }, 0);
      return {
        ...f,
        selectedDishIds: nextIds,
        pricePerGuest: suggested > 0 ? suggested : f.pricePerGuest,
      };
    });
  };

  const liveTotals = computeProposalTotals({
    servings: form.servings,
    pricePerGuest: form.pricePerGuest,
    serviceCost: form.serviceCost,
    discountPercent: form.discountPercent,
    taxRatePercent: form.taxRatePercent,
    advancePercent: form.advancePercent,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.eventId) return setFormError('Please select an event.');
    if (form.selectedDishIds.length === 0) return setFormError('Select at least one dish for the menu proposal.');
    if (form.servings <= 0) return setFormError('Servings must be greater than zero.');

    const ev = events.find((x) => x.id === form.eventId)!;
    const selectedDishes: ProposalLineItem[] = form.selectedDishIds
      .map((id) => dishes.find((d) => d.id === id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((d) => ({
        dishId: d.id,
        dishName: d.name,
        category: d.category,
        servings: form.servings,
        unitCostSnapshot: d.costPerServing,
        unitPriceSnapshot: d.sellingPricePerServing,
        allergenNoteSnapshot: d.allergenNote,
      }));

    const saved = saveProposal({
      ...(editing ? { id: editing.id, refId: editing.refId, version: editing.version } : { version: 1 }),
      eventId: ev.id,
      eventTitle: ev.title,
      mealSlot: form.mealSlot,
      selectedDishes,
      servings: form.servings,
      pricePerGuest: form.pricePerGuest,
      serviceCost: form.serviceCost,
      discountPercent: form.discountPercent,
      taxRatePercent: form.taxRatePercent,
      advanceAmount: liveTotals.advanceAmount ?? 0,
      advancePercent: form.advancePercent,
      validUntil: form.validUntil,
      approvalBy: form.approvalBy,
      status: form.status,
      notes: form.notes,
    });
    setModalOpen(false);
    setSelectedId(saved.id);
    pushToast({ type: 'success', title: editing ? 'Proposal updated' : 'Menu proposal created', description: `${saved.refId} — ${formatINR(saved.totalAmount)}` });
  };

  const handleExport = (type: 'csv' | 'xlsx') => {
    const rows = filtered.map((p) => ({
      refId: p.refId,
      event: p.eventTitle,
      mealSlot: p.mealSlot,
      dishesCount: p.selectedDishes.length,
      servings: p.servings,
      pricePerGuest: p.pricePerGuest,
      serviceCost: p.serviceCost,
      totalAmount: p.totalAmount,
      advanceAmount: p.advanceAmount,
      approvalBy: p.approvalBy,
      status: p.status,
    }));
    if (type === 'csv') exportToCSV('leo-caterpro-proposals', rows);
    else exportToExcel('leo-caterpro-proposals', 'Proposals', rows);
    pushToast({ type: 'success', title: `Exported ${type.toUpperCase()}`, description: `${rows.length} proposal(s).` });
  };

  const selectedMargin = selectedProposal
    ? computeProposalMargin(selectedProposal.selectedDishes, selectedProposal.serviceCost, selectedProposal.totalAmount, selectedProposal.taxAmount)
    : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Menu Proposals"
        subtitle="Compose menu quotes with locked dish-cost snapshots, approval tracking, and kitchen handoff."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Menu Proposals' }]}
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
              <button type="button" onClick={() => openNew()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-terracotta hover:bg-terracotta-dark text-white">
                <Plus className="h-4 w-4" /> Compose Proposal
              </button>
            )}
          </>
        }
      />

      {/* Toolbar */}
      <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-3.5 flex flex-col md:flex-row md:items-center gap-3 justify-between no-print">
        <div className="flex flex-wrap items-center gap-2">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by proposal status" className="px-3 py-1.5 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
            <option value="all">All Statuses</option>
            {PROPOSAL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <label className="inline-flex items-center gap-1.5 text-xs text-bark-muted px-2 cursor-pointer">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="accent-terracotta" />
            Show archived
          </label>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-bark-muted" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ref, event, approver..." className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState icon={FileSpreadsheet} title="No menu proposals found" description="Compose a new quote snapshot for an upcoming event." />
      ) : (
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted dark:text-cream/65 border-b border-sand dark:border-[#2d3b33]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Ref ID</th>
                  <th className="py-3 px-3 font-semibold">Event</th>
                  <th className="py-3 px-3 font-semibold">Meal Slot</th>
                  <th className="py-3 px-3 font-semibold text-right">Dishes</th>
                  <th className="py-3 px-3 font-semibold text-right">Servings</th>
                  <th className="py-3 px-3 font-semibold text-right">Rate / Guest</th>
                  <th className="py-3 px-3 font-semibold text-right">Total (incl. tax)</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                {filtered.map((p) => (
                  <tr key={p.id} onClick={() => setSelectedId(p.id)} className={cn('hover:bg-linen/40 dark:hover:bg-white/5 cursor-pointer', p.archived && 'opacity-60')}>
                    <td className="py-3 px-4 font-mono text-xs text-forest dark:text-emerald-300 whitespace-nowrap">
                      {p.refId}
                      <span className="text-[10px] text-bark-muted ml-1">v{p.version}</span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-bark dark:text-cream">{p.eventTitle}</div>
                      <div className="text-[11px] text-bark-muted">{p.approvalBy}</div>
                    </td>
                    <td className="py-3 px-3 text-xs">{p.mealSlot}</td>
                    <td className="py-3 px-3 text-right tabular-nums text-xs">{p.selectedDishes.length}</td>
                    <td className="py-3 px-3 text-right tabular-nums font-medium">{p.servings}</td>
                    <td className="py-3 px-3 text-right tabular-nums">{formatINR(p.pricePerGuest)}</td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold text-bark dark:text-cream">
                      {formatINR(p.totalAmount)}
                      <div className="text-[10px] font-normal text-bark-muted">Adv: {formatINR(p.advanceAmount)}</div>
                    </td>
                    <td className="py-3 px-3"><StatusBadge status={p.status} /></td>
                    <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        {canEdit && (
                          <button type="button" onClick={() => openEdit(p)} title="Edit" className="p-1.5 rounded-lg hover:bg-linen dark:hover:bg-white/10 text-bark-muted">
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canCreate && (
                          <button type="button" onClick={() => { duplicateProposal(p.id); pushToast({ type: 'info', title: 'Proposal cloned as new version' }); }} title="Clone revision" className="p-1.5 rounded-lg hover:bg-linen dark:hover:bg-white/10 text-bark-muted">
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canArchive && (
                          <button type="button" onClick={() => toggleArchiveProposal(p.id)} title={p.archived ? 'Restore' : 'Archive'} className="p-1.5 rounded-lg hover:bg-linen dark:hover:bg-white/10 text-bark-muted hover:text-terracotta">
                            {p.archived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DETAIL DRAWER */}
      <Drawer
        open={Boolean(selectedProposal)}
        onClose={() => setSelectedId(null)}
        title={selectedProposal ? `${selectedProposal.refId} — ${selectedProposal.mealSlot}` : ''}
        subtitle={selectedProposal?.eventTitle}
        headerActions={
          selectedProposal && (
            <>
              <button type="button" onClick={printCurrentView} className="p-1.5 rounded-lg border border-sand dark:border-[#2d3b33] hover:bg-linen" title="Print Proposal">
                <Printer className="h-4 w-4" />
              </button>
              {canEdit && (
                <button type="button" onClick={() => openEdit(selectedProposal)} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-forest text-cream">
                  Edit
                </button>
              )}
            </>
          )
        }
      >
        {selectedProposal && selectedMargin && (
          <div className="space-y-5">
            <PrintHeader
              docTitle="Catering Menu Proposal"
              docRef={`${selectedProposal.refId} (v${selectedProposal.version})`}
              metaRight={`Valid until ${formatDisplayDate(selectedProposal.validUntil, settings.dateFormat)}`}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sand dark:border-[#2d3b33]">
              <StatusBadge status={selectedProposal.status} />
              <div className="flex flex-wrap gap-1.5 no-print">
                {canApprove && selectedProposal.status !== 'Approved' && (
                  <button
                    type="button"
                    onClick={() => {
                      updateProposalStatus(selectedProposal.id, 'Approved');
                      pushToast({ type: 'success', title: 'Proposal Approved', description: 'Linked event automatically moved to Confirmed.' });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sage text-white hover:opacity-90"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Confirm Event
                  </button>
                )}
                {canEdit && selectedProposal.status === 'Draft' && (
                  <button
                    type="button"
                    onClick={() => {
                      updateProposalStatus(selectedProposal.id, 'Sent');
                      pushToast({ type: 'info', title: 'Marked Sent (demo)', description: 'No external email was sent.' });
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-teal/40 text-slate-teal"
                  >
                    Mark Sent
                  </button>
                )}
                {selectedProposal.status === 'Approved' && (
                  <button
                    type="button"
                    onClick={() => {
                      const count = generateKitchenTasksFromProposal(selectedProposal.id);
                      pushToast({
                        type: count > 0 ? 'success' : 'info',
                        title: count > 0 ? `Created ${count} kitchen batch(es)` : 'Tasks already exist',
                        description: count > 0 ? 'Open Kitchen & Dispatch to schedule staff.' : 'All dishes from this proposal are already queued.',
                      });
                      if (count > 0) navigate('/kitchen');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-terracotta text-white hover:bg-terracotta-dark"
                  >
                    <Flame className="h-3.5 w-3.5" /> Push to Kitchen
                  </button>
                )}
              </div>
            </div>

            {/* Dish Snapshot Table */}
            <div>
              <h3 className="text-sm font-semibold mb-2">Locked Menu Selection ({selectedProposal.servings} servings each)</h3>
              <div className="border border-sand dark:border-[#2d3b33] rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-linen/70 dark:bg-black/25 text-left text-[10px] uppercase tracking-wider text-bark-muted">
                    <tr>
                      <th className="py-2 px-3">Dish</th>
                      <th className="py-2 px-3">Category</th>
                      <th className="py-2 px-3 text-right">Cost Snap.</th>
                      <th className="py-2 px-3 text-right">Rate Snap.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                    {selectedProposal.selectedDishes.map((d) => (
                      <tr key={d.dishId}>
                        <td className="py-2 px-3">
                          <div className="font-medium">{d.dishName}</div>
                          <div className="text-[10px] text-bark-muted">{d.allergenNoteSnapshot}</div>
                        </td>
                        <td className="py-2 px-3 text-bark-muted">{d.category}</td>
                        <td className="py-2 px-3 text-right tabular-nums">{formatINR(d.unitCostSnapshot, true)}</td>
                        <td className="py-2 px-3 text-right tabular-nums font-medium">{formatINR(d.unitPriceSnapshot)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Commercial Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-cream/60 dark:bg-black/20 border border-sand dark:border-[#2d3b33] space-y-1.5 text-sm">
                <div className="flex justify-between"><span className="text-bark-muted">Guest Menu ({selectedProposal.servings} × {formatINR(selectedProposal.pricePerGuest)})</span><span>{formatINR(selectedProposal.servings * selectedProposal.pricePerGuest)}</span></div>
                <div className="flex justify-between"><span className="text-bark-muted">Service / Setup Cost</span><span>{formatINR(selectedProposal.serviceCost)}</span></div>
                <div className="flex justify-between"><span className="text-bark-muted">Discount ({selectedProposal.discountPercent}%)</span><span>−{formatINR((selectedProposal.subtotal * selectedProposal.discountPercent) / 100)}</span></div>
                <div className="flex justify-between"><span className="text-bark-muted">Demo Tax ({selectedProposal.taxRatePercent}%)</span><span>{formatINR(selectedProposal.taxAmount)}</span></div>
                <div className="flex justify-between pt-2 border-t border-sand dark:border-[#2d3b33] font-display text-lg font-semibold">
                  <span>Total Quote</span><span>{formatINR(selectedProposal.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-xs text-forest dark:text-emerald-300 font-medium">
                  <span>Advance Required</span><span>{formatINR(selectedProposal.advanceAmount)}</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-forest-soft/50 dark:bg-emerald-950/25 border border-forest/20 space-y-2 text-xs">
                <div className="font-semibold text-sm text-bark dark:text-cream">Internal Margin Estimate</div>
                <div className="flex justify-between"><span className="text-bark-muted">Revenue (ex. tax)</span><span className="font-medium">{formatINR(selectedMargin.revenueExTax)}</span></div>
                <div className="flex justify-between"><span className="text-bark-muted">Est. Food Cost (snapshot)</span><span className="font-medium">{formatINR(selectedMargin.foodCost)}</span></div>
                <div className="flex justify-between"><span className="text-bark-muted">Est. Gross Profit</span><span className="font-semibold text-sage">{formatINR(selectedMargin.estProfit)}</span></div>
                <div className="pt-2 border-t border-forest/20 text-base font-display font-semibold text-forest dark:text-emerald-300">
                  {selectedMargin.marginPct}% Est. Margin
                </div>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* MENU COMPOSER MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Proposal — ${editing.refId}` : 'Menu Composer — New Proposal'}
        subtitle="Select dishes from the recipe catalog to build a snapshot quote."
        size="xl"
        footer={
          <>
            <div className="mr-auto text-xs text-bark-muted">
              Quote Total (incl. {form.taxRatePercent}% tax): <strong className="text-base text-bark dark:text-cream ml-1">{formatINR(liveTotals.totalAmount)}</strong>
            </div>
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-sand dark:border-[#2d3b33]">Cancel</button>
            <button type="submit" form="proposal-form" className="px-4 py-2 rounded-xl text-sm font-medium bg-terracotta text-white hover:bg-terracotta-dark">Save Proposal</button>
          </>
        }
      >
        <form id="proposal-form" onSubmit={handleSave} className="space-y-4">
          {formError && <div className="p-3 rounded-xl bg-clay-red-soft text-clay-red text-xs font-medium">{formError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-xs font-medium sm:col-span-2">
              Event *
              <select
                value={form.eventId}
                onChange={(e) => {
                  const ev = events.find((x) => x.id === e.target.value);
                  setForm({
                    ...form,
                    eventId: e.target.value,
                    servings: ev?.guestCount ?? form.servings,
                    mealSlot: ev?.mealSlots[0] ?? form.mealSlot,
                  });
                }}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              >
                <option value="">Select event...</option>
                {events.filter((e) => !e.archived && e.status !== 'Cancelled').map((e) => (
                  <option key={e.id} value={e.id}>{e.refId} — {e.title} ({e.guestCount} guests)</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Meal Slot
              <select value={form.mealSlot} onChange={(e) => setForm({ ...form, mealSlot: e.target.value as MealSlot })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                {MEAL_SLOTS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
          </div>

          {/* Dish Picker Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-bark-muted">
                Compose Dishes ({form.selectedDishIds.length} selected)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto p-2 rounded-xl bg-cream/60 dark:bg-black/15 border border-sand dark:border-[#2d3b33]">
              {dishes.filter((d) => !d.archived).map((d) => {
                const checked = form.selectedDishIds.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDish(d.id)}
                    className={cn(
                      'text-left p-2.5 rounded-xl border transition-all text-xs',
                      checked
                        ? 'bg-forest text-cream border-forest shadow-xs'
                        : 'bg-ivory dark:bg-[#1a231e] border-sand dark:border-[#2d3b33] hover:border-terracotta/60'
                    )}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="font-semibold line-clamp-1">{d.name}</span>
                      <span className="tabular-nums font-bold shrink-0">{formatINR(d.sellingPricePerServing)}</span>
                    </div>
                    <div className={cn('text-[10px] mt-0.5', checked ? 'text-cream/75' : 'text-bark-muted')}>
                      {d.category} · Cost {formatINR(d.costPerServing, true)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <label className="block text-xs font-medium">
              Servings
              <input type="number" min={1} value={form.servings} onChange={(e) => setForm({ ...form, servings: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Rate / Guest (₹)
              <input type="number" min={0} value={form.pricePerGuest} onChange={(e) => setForm({ ...form, pricePerGuest: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Service Cost (₹)
              <input type="number" min={0} value={form.serviceCost} onChange={(e) => setForm({ ...form, serviceCost: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Discount (%)
              <input type="number" min={0} max={100} value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Advance (%)
              <input type="number" min={0} max={100} value={form.advancePercent} onChange={(e) => setForm({ ...form, advancePercent: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
          </div>
        </form>
      </Modal>
    </div>
  );
};
