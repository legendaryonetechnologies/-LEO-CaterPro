import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Package,
  Download,
  AlertTriangle,
  ShoppingCart,
  ArrowUpDown,
  CheckCircle2,
} from 'lucide-react';
import { format, addDays } from 'date-fns';
import { useCaterStore } from '@/store/useCaterStore';
import { hasPermission } from '@/config/roles';
import type { IngredientBatch, StockMovement } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { computeIngredientDemand } from '@/utils/calculations';
import { cn, formatDisplayDate, formatINR, roundCurrency } from '@/utils/format';
import { exportToCSV, exportToExcel } from '@/utils/exports';

const ING_CATEGORIES: IngredientBatch['category'][] = [
  'Grains & Pulses',
  'Spices & Masala',
  'Dairy & Ghee',
  'Produce',
  'Meat & Seafood',
  'Oils & Condiments',
  'Packaging & Disposables',
  'Beverages',
];

export const IngredientsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const ingredients = useCaterStore((s) => s.ingredients);
  const events = useCaterStore((s) => s.events);
  const proposals = useCaterStore((s) => s.proposals);
  const dishes = useCaterStore((s) => s.dishes);
  const suppliers = useCaterStore((s) => s.suppliers);
  const branches = useCaterStore((s) => s.branches);
  const purchaseOrders = useCaterStore((s) => s.purchaseOrders);
  const stockMovements = useCaterStore((s) => s.stockMovements);
  const settings = useCaterStore((s) => s.settings);

  const saveIngredient = useCaterStore((s) => s.saveIngredient);
  const recordStockMovement = useCaterStore((s) => s.recordStockMovement);
  const createPurchaseOrder = useCaterStore((s) => s.createPurchaseOrder);
  const receivePurchaseOrder = useCaterStore((s) => s.receivePurchaseOrder);
  const pushToast = useCaterStore((s) => s.pushToast);

  const canCreate = hasPermission(settings.activeRole, 'ingredients', 'create');
  const canEdit = hasPermission(settings.activeRole, 'ingredients', 'edit');
  const canExport = hasPermission(settings.activeRole, 'ingredients', 'export');

  const [tab, setTab] = useState<'batches' | 'demand' | 'pos' | 'ledger'>('batches');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [moveModal, setMoveModal] = useState<IngredientBatch | null>(null);
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState(suppliers[0]?.id ?? '');
  const [poExpectedDate, setPoExpectedDate] = useState(format(addDays(new Date(), 3), 'yyyy-MM-dd'));

  const [moveForm, setMoveForm] = useState<{
    type: StockMovement['type'];
    quantity: number;
    referenceRef: string;
    note: string;
  }>({ type: 'Receipt', quantity: 10, referenceRef: 'MANUAL', note: '' });

  const [batchForm, setBatchForm] = useState({
    name: '',
    category: 'Grains & Pulses' as IngredientBatch['category'],
    unit: 'kg' as IngredientBatch['unit'],
    batchCode: '',
    expiryDate: format(addDays(new Date(), 60), 'yyyy-MM-dd'),
    onHandQty: 25,
    reservedQty: 0,
    reorderLevel: 10,
    unitCost: 100,
    supplierId: suppliers[0]?.id ?? '',
    branchId: branches[0]?.id ?? 'br-chn',
    storageLocation: 'Dry Store Rack A1',
  });

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'demand' || t === 'pos' || t === 'ledger' || t === 'batches') setTab(t);
    const f = searchParams.get('filter');
    if (f) setStatusFilter(f);
  }, [searchParams]);

  const demandRows = useMemo(
    () => computeIngredientDemand(events, proposals, dishes, ingredients),
    [events, proposals, dishes, ingredients]
  );

  const shortfallRows = useMemo(() => demandRows.filter((r) => r.shortfallQty > 0), [demandRows]);

  const filteredBatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ingredients
      .filter((i) => !i.archived)
      .filter((i) => settings.activeBranchId === 'all' || i.branchId === settings.activeBranchId)
      .filter((i) => statusFilter === 'all' || i.status === statusFilter)
      .filter(
        (i) =>
          !q ||
          i.name.toLowerCase().includes(q) ||
          i.batchCode.toLowerCase().includes(q) ||
          i.refId.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q)
      );
  }, [ingredients, query, statusFilter, settings.activeBranchId]);

  const handleSaveBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchForm.name.trim() || !batchForm.batchCode.trim()) {
      pushToast({ type: 'error', title: 'Required fields missing', description: 'Ingredient name and batch code are required.' });
      return;
    }
    const saved = saveIngredient(batchForm);
    setBatchModalOpen(false);
    pushToast({ type: 'success', title: 'Ingredient batch saved', description: `${saved.refId} — ${saved.batchCode}` });
  };

  const handleMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveModal) return;
    const res = recordStockMovement({
      ingredientId: moveModal.id,
      type: moveForm.type,
      quantity: Number(moveForm.quantity),
      referenceType: 'Manual',
      referenceRef: moveForm.referenceRef || 'MANUAL',
      note: moveForm.note || `${moveForm.type} via inventory workspace`,
    });
    if (!res.ok) {
      pushToast({ type: 'error', title: 'Movement blocked', description: res.error });
      return;
    }
    setMoveModal(null);
    pushToast({ type: 'success', title: `Stock ${moveForm.type} recorded`, description: `${moveModal.name} updated.` });
  };

  const handleCreatePOFromShortfalls = (e: React.FormEvent) => {
    e.preventDefault();
    if (shortfallRows.length === 0) return;
    const lines = shortfallRows.map((r) => {
      const ing = ingredients.find((i) => i.id === r.ingredientId);
      return {
        ingredientId: r.ingredientId,
        ingredientName: r.ingredientName,
        quantity: r.shortfallQty,
        unit: r.unit,
        unitCost: ing?.unitCost ?? 100,
      };
    });
    const po = createPurchaseOrder({
      supplierId: poSupplierId,
      branchId: settings.activeBranchId === 'all' ? branches[0]?.id ?? 'br-chn' : settings.activeBranchId,
      expectedDate: poExpectedDate,
      lines,
      notes: 'Auto-generated from confirmed event recipe demand shortfalls.',
    });
    setPoModalOpen(false);
    setTab('pos');
    pushToast({ type: 'success', title: `PO ${po.refId} created`, description: `${po.lines.length} shortfall item(s) ordered.` });
  };

  const handleExport = (type: 'csv' | 'xlsx') => {
    const rows: Record<string, unknown>[] =
      tab === 'demand'
        ? demandRows.map((r) => ({ ingredient: r.ingredientName, unit: r.unit, required: r.requiredQty, onHand: r.onHandQty, reserved: r.reservedQty, shortfall: r.shortfallQty, estCost: r.estShortfallCost }))
        : tab === 'ledger'
          ? stockMovements.map((m) => ({ date: m.date, ingredient: m.ingredientName, batch: m.batchCode, type: m.type, qty: m.quantity, unit: m.unit, ref: m.referenceRef, actor: m.actor, note: m.note }))
          : filteredBatches.map((b) => ({ refId: b.refId, name: b.name, batch: b.batchCode, expiry: b.expiryDate, onHand: b.onHandQty, reserved: b.reservedQty, unit: b.unit, unitCost: b.unitCost, status: b.status }));
    if (type === 'csv') exportToCSV(`leo-caterpro-${tab}`, rows);
    else exportToExcel(`leo-caterpro-${tab}`, tab, rows);
    pushToast({ type: 'success', title: `Exported ${type.toUpperCase()}`, description: `${rows.length} row(s).` });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ingredients & Procurement"
        subtitle="Track batch expiry, recipe-calculated event demand, supplier purchase orders and append-only stock movements."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Ingredients & POs' }]}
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
            {canCreate && shortfallRows.length > 0 && (
              <button
                type="button"
                onClick={() => setPoModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-forest text-cream hover:bg-forest-mid"
              >
                <ShoppingCart className="h-3.5 w-3.5" /> Create PO for {shortfallRows.length} Shortfall(s)
              </button>
            )}
            {canCreate && (
              <button
                type="button"
                onClick={() => setBatchModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-terracotta hover:bg-terracotta-dark text-white"
              >
                <Plus className="h-4 w-4" /> Add Batch
              </button>
            )}
          </>
        }
      />

      {/* Tabs & Toolbar */}
      <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl p-1 bg-cream dark:bg-[#121815] border border-sand dark:border-[#2d3b33]">
            {[
              { id: 'batches' as const, label: `Stock Batches (${filteredBatches.length})` },
              { id: 'demand' as const, label: `Demand Calc (${shortfallRows.length} short)` },
              { id: 'pos' as const, label: `Purchase Orders (${purchaseOrders.length})` },
              { id: 'ledger' as const, label: 'Movement Ledger' },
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

          {tab === 'batches' && (
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by stock status" className="px-3 py-1.5 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
              <option value="all">All Statuses</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Expiring Soon">Expiring Soon</option>
              <option value="Expired">Expired</option>
            </select>
          )}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-bark-muted" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ingredient or batch..." className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
        </div>
      </div>

      {/* STOCK BATCHES */}
      {tab === 'batches' && (
        filteredBatches.length === 0 ? (
          <EmptyState icon={Package} title="No ingredient batches match" description="Adjust your filter or add a new stock batch." />
        ) : (
          <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted border-b border-sand dark:border-[#2d3b33]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Ref / Batch</th>
                    <th className="py-3 px-3 font-semibold">Ingredient</th>
                    <th className="py-3 px-3 font-semibold">Supplier</th>
                    <th className="py-3 px-3 font-semibold">Expiry</th>
                    <th className="py-3 px-3 font-semibold text-right">On-Hand</th>
                    <th className="py-3 px-3 font-semibold text-right">Reserved</th>
                    <th className="py-3 px-3 font-semibold text-right">Available</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Move</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                  {filteredBatches.map((item) => {
                    const supplier = suppliers.find((s) => s.id === item.supplierId);
                    const available = roundCurrency(Math.max(0, item.onHandQty - item.reservedQty));
                    return (
                      <tr key={item.id} className="hover:bg-linen/40 dark:hover:bg-white/5">
                        <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                          <div className="text-forest dark:text-emerald-300">{item.refId}</div>
                          <div className="text-[10px] text-bark-muted">{item.batchCode}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-bark dark:text-cream">{item.name}</div>
                          <div className="text-[11px] text-bark-muted">{item.category} · {formatINR(item.unitCost)}/{item.unit}</div>
                        </td>
                        <td className="py-3 px-3 text-xs text-bark-muted">{supplier?.name ?? '—'}</td>
                        <td className="py-3 px-3 text-xs whitespace-nowrap">{formatDisplayDate(item.expiryDate, settings.dateFormat)}</td>
                        <td className="py-3 px-3 text-right tabular-nums font-medium">{item.onHandQty} {item.unit}</td>
                        <td className="py-3 px-3 text-right tabular-nums text-xs text-bark-muted">{item.reservedQty} {item.unit}</td>
                        <td className="py-3 px-3 text-right tabular-nums font-semibold text-forest dark:text-emerald-300">{available} {item.unit}</td>
                        <td className="py-3 px-3"><StatusBadge status={item.status} /></td>
                        <td className="py-3 px-4 text-right">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => {
                                setMoveModal(item);
                                setMoveForm({ type: 'Receipt', quantity: 10, referenceRef: 'MANUAL', note: '' });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-sand dark:border-[#2d3b33] hover:bg-linen"
                            >
                              <ArrowUpDown className="h-3 w-3" /> Adjust
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* DEMAND CALCULATOR */}
      {tab === 'demand' && (
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-sand dark:border-[#2d3b33] bg-cream/60 dark:bg-black/20 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-bark-muted">
              Calculated live from <strong>Confirmed / In Prep</strong> events × <strong>Approved</strong> proposals × recipe batch quantities (excludes expired batches).
            </div>
            {shortfallRows.length > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-clay-red">
                <AlertTriangle className="h-3.5 w-3.5" />
                Est. Shortfall Value: {formatINR(shortfallRows.reduce((s, r) => s + r.estShortfallCost, 0))}
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted border-b border-sand dark:border-[#2d3b33]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Ingredient</th>
                  <th className="py-3 px-3 font-semibold text-right">Required</th>
                  <th className="py-3 px-3 font-semibold text-right">On-Hand</th>
                  <th className="py-3 px-3 font-semibold text-right">Shortfall</th>
                  <th className="py-3 px-3 font-semibold text-right">Est. PO Cost</th>
                  <th className="py-3 px-4 font-semibold">Linked Events</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                {demandRows.map((r) => (
                  <tr key={r.ingredientId} className={r.shortfallQty > 0 ? 'bg-clay-red-soft/25 dark:bg-red-950/15' : ''}>
                    <td className="py-3 px-4 font-medium">{r.ingredientName}</td>
                    <td className="py-3 px-3 text-right tabular-nums">{r.requiredQty} {r.unit}</td>
                    <td className="py-3 px-3 text-right tabular-nums">{r.onHandQty} {r.unit}</td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold">
                      {r.shortfallQty > 0 ? (
                        <span className="text-clay-red">−{r.shortfallQty} {r.unit}</span>
                      ) : (
                        <span className="text-sage">Covered</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">{r.estShortfallCost > 0 ? formatINR(r.estShortfallCost) : '—'}</td>
                    <td className="py-3 px-4 text-xs text-bark-muted">{r.events.join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PURCHASE ORDERS */}
      {tab === 'pos' && (
        <div className="space-y-3">
          {purchaseOrders.map((po) => (
            <div key={po.id} className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-forest dark:text-emerald-300">{po.refId}</span>
                    <StatusBadge status={po.status} />
                  </div>
                  <div className="font-semibold text-bark dark:text-cream mt-0.5">{po.supplierName}</div>
                  <div className="text-xs text-bark-muted">
                    Ordered {formatDisplayDate(po.orderDate, settings.dateFormat)} · Expected {formatDisplayDate(po.expectedDate, settings.dateFormat)}
                    {po.eventRef && ` · Event ${po.eventRef}`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-lg font-semibold">{formatINR(po.totalAmount)}</div>
                  {canEdit && ['Ordered', 'Partially Received'].includes(po.status) && (
                    <button
                      type="button"
                      onClick={() => {
                        const map: Record<string, number> = {};
                        po.lines.forEach((l) => {
                          const rem = Math.max(0, l.quantity - l.receivedQty);
                          if (rem > 0) map[l.ingredientId] = rem;
                        });
                        receivePurchaseOrder(po.id, map);
                        pushToast({ type: 'success', title: `Received ${po.refId}`, description: 'Stock batches updated & movements logged.' });
                      }}
                      className="mt-1.5 inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold bg-sage text-white hover:opacity-90"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Receive All
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-sand/60 dark:border-[#2d3b33] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {po.lines.map((l) => (
                  <div key={l.ingredientId} className="text-xs p-2 rounded-lg bg-cream/60 dark:bg-black/20 flex justify-between">
                    <span className="truncate font-medium">{l.ingredientName}</span>
                    <span className="tabular-nums text-bark-muted shrink-0 ml-2">{l.receivedQty}/{l.quantity} {l.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MOVEMENT LEDGER */}
      {tab === 'ledger' && (
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted border-b border-sand dark:border-[#2d3b33]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-3 font-semibold">Ingredient</th>
                  <th className="py-3 px-3 font-semibold">Type</th>
                  <th className="py-3 px-3 font-semibold text-right">Quantity</th>
                  <th className="py-3 px-3 font-semibold">Ref</th>
                  <th className="py-3 px-4 font-semibold">Note / Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                {stockMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 px-4 text-xs whitespace-nowrap">{formatDisplayDate(m.date, settings.dateFormat)}</td>
                    <td className="py-2.5 px-3 text-xs font-medium">{m.ingredientName} <span className="text-bark-muted font-mono">({m.batchCode})</span></td>
                    <td className="py-2.5 px-3 text-xs">{m.type}</td>
                    <td className={cn('py-2.5 px-3 text-right text-xs font-semibold tabular-nums', m.quantity > 0 ? 'text-sage' : 'text-clay-red')}>
                      {m.quantity > 0 ? '+' : ''}{m.quantity} {m.unit}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-mono text-bark-muted">{m.referenceRef}</td>
                    <td className="py-2.5 px-4 text-xs text-bark-muted">{m.note} · {m.actor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD BATCH MODAL */}
      <Modal
        open={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        title="Add Ingredient Batch"
        footer={
          <>
            <button type="button" onClick={() => setBatchModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-sand">Cancel</button>
            <button type="submit" form="batch-form" className="px-4 py-2 rounded-xl text-sm font-medium bg-terracotta text-white">Save Batch</button>
          </>
        }
      >
        <form id="batch-form" onSubmit={handleSaveBatch} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium col-span-2">
              Ingredient Name *
              <input type="text" value={batchForm.name} onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Batch Code *
              <input type="text" value={batchForm.batchCode} onChange={(e) => setBatchForm({ ...batchForm, batchCode: e.target.value })} placeholder="e.g. BAS-1226-01" className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Expiry Date
              <input type="date" value={batchForm.expiryDate} onChange={(e) => setBatchForm({ ...batchForm, expiryDate: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Category
              <select value={batchForm.category} onChange={(e) => setBatchForm({ ...batchForm, category: e.target.value as IngredientBatch['category'] })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                {ING_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Unit
              <select value={batchForm.unit} onChange={(e) => setBatchForm({ ...batchForm, unit: e.target.value as IngredientBatch['unit'] })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                {['kg', 'g', 'L', 'ml', 'pcs', 'pack', 'box'].map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">
              On-Hand Qty
              <input type="number" min={0} step="0.1" value={batchForm.onHandQty} onChange={(e) => setBatchForm({ ...batchForm, onHandQty: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Unit Cost (₹)
              <input type="number" min={0} value={batchForm.unitCost} onChange={(e) => setBatchForm({ ...batchForm, unitCost: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
          </div>
        </form>
      </Modal>

      {/* STOCK MOVEMENT MODAL */}
      <Modal
        open={Boolean(moveModal)}
        onClose={() => setMoveModal(null)}
        title={moveModal ? `Stock Movement — ${moveModal.name}` : ''}
        subtitle={moveModal ? `Batch ${moveModal.batchCode} · On-hand: ${moveModal.onHandQty} ${moveModal.unit} · Reserved: ${moveModal.reservedQty} ${moveModal.unit}` : ''}
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setMoveModal(null)} className="px-4 py-2 rounded-xl text-sm border border-sand">Cancel</button>
            <button type="submit" form="move-form" className="px-4 py-2 rounded-xl text-sm font-medium bg-forest text-cream">Record</button>
          </>
        }
      >
        <form id="move-form" onSubmit={handleMovement} className="space-y-3">
          <label className="block text-xs font-medium">
            Movement Type
            <select value={moveForm.type} onChange={(e) => setMoveForm({ ...moveForm, type: e.target.value as StockMovement['type'] })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
              <option value="Receipt">Receipt (+)</option>
              <option value="Reservation">Reservation (lock)</option>
              <option value="Release">Release (unlock)</option>
              <option value="Consumption">Consumption (−)</option>
              <option value="Wastage">Wastage (−)</option>
              <option value="Adjustment">Adjustment (±)</option>
            </select>
          </label>
          <label className="block text-xs font-medium">
            Quantity ({moveModal?.unit})
            <input type="number" step="0.1" value={moveForm.quantity} onChange={(e) => setMoveForm({ ...moveForm, quantity: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
          </label>
          <label className="block text-xs font-medium">
            Note
            <input type="text" value={moveForm.note} onChange={(e) => setMoveForm({ ...moveForm, note: e.target.value })} placeholder="Reason for stock movement" className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
          </label>
        </form>
      </Modal>

      {/* CREATE PO FROM SHORTFALLS MODAL */}
      <Modal
        open={poModalOpen}
        onClose={() => setPoModalOpen(false)}
        title="Generate Purchase Order from Demand Shortfalls"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setPoModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-sand">Cancel</button>
            <button type="submit" form="po-form" className="px-4 py-2 rounded-xl text-sm font-medium bg-forest text-cream">Issue Demo PO</button>
          </>
        }
      >
        <form id="po-form" onSubmit={handleCreatePOFromShortfalls} className="space-y-3">
          <label className="block text-xs font-medium">
            Supplier
            <select value={poSupplierId} onChange={(e) => setPoSupplierId(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.city})</option>)}
            </select>
          </label>
          <label className="block text-xs font-medium">
            Expected Delivery Date
            <input type="date" value={poExpectedDate} onChange={(e) => setPoExpectedDate(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
          </label>
          <div className="border border-sand rounded-xl p-3 max-h-48 overflow-y-auto space-y-1.5 text-xs">
            {shortfallRows.map((r) => (
              <div key={r.ingredientId} className="flex justify-between">
                <span>{r.ingredientName}</span>
                <span className="font-semibold tabular-nums">{r.shortfallQty} {r.unit}</span>
              </div>
            ))}
          </div>
        </form>
      </Modal>
    </div>
  );
};
