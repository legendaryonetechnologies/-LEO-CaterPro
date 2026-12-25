import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Columns3,
  List,
  CheckSquare,
  Square,
  Truck,
  Printer,
  Download,
  AlertCircle,
} from 'lucide-react';
import { format } from 'date-fns';
import { useCaterStore } from '@/store/useCaterStore';
import { hasPermission } from '@/config/roles';
import type { KitchenTask, KitchenTaskStatus } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Drawer } from '@/components/ui/Drawer';
import { PrintHeader } from '@/components/ui/PrintHeader';
import { cn, formatTimeShort, generateId } from '@/utils/format';
import { exportToCSV, printCurrentView } from '@/utils/exports';

const STAGES: KitchenTaskStatus[] = [
  'Queued',
  'Prepping',
  'Cooking',
  'Quality Checked',
  'Packed',
  'Dispatched',
  'Served',
];

const TRANSPORT_MODES: KitchenTask['transportMode'][] = [
  'Insulated Van',
  'Chafing Truck',
  'Hotbox Tempo',
  'On-Site Live',
  'Client Pickup',
];

export const KitchenPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const kitchenTasks = useCaterStore((s) => s.kitchenTasks);
  const events = useCaterStore((s) => s.events);
  const dishes = useCaterStore((s) => s.dishes);
  const staff = useCaterStore((s) => s.staff);
  const settings = useCaterStore((s) => s.settings);

  const saveKitchenTask = useCaterStore((s) => s.saveKitchenTask);
  const updateKitchenTaskStatus = useCaterStore((s) => s.updateKitchenTaskStatus);
  const toggleKitchenChecklist = useCaterStore((s) => s.toggleKitchenChecklist);
  const pushToast = useCaterStore((s) => s.pushToast);

  const canCreate = hasPermission(settings.activeRole, 'kitchen', 'create');
  const canEdit = hasPermission(settings.activeRole, 'kitchen', 'edit');

  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    eventId: events[0]?.id ?? '',
    dishId: dishes[0]?.id ?? '',
    dishBatch: '',
    taskTitle: '',
    stage: 'Prep' as KitchenTask['stage'],
    assignedStaffId: staff.find((s) => s.role === 'chef')?.id ?? staff[0]?.id ?? '',
    scheduledStart: `${format(new Date(), 'yyyy-MM-dd')}T06:00`,
    scheduledEnd: `${format(new Date(), 'yyyy-MM-dd')}T10:00`,
    targetCount: 200,
    preparedCount: 0,
    transportMode: 'Chafing Truck' as KitchenTask['transportMode'],
    vehicleOrTeam: 'TN-09-CE-4410',
    manualCheckNote: 'Manual internal prep check only; no external certification claimed.',
  });

  useEffect(() => {
    const sel = searchParams.get('select');
    if (sel) setSelectedId(sel);
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return kitchenTasks
      .filter((t) => !t.archived)
      .filter(
        (t) =>
          !q ||
          t.refId.toLowerCase().includes(q) ||
          t.dishBatch.toLowerCase().includes(q) ||
          t.eventTitle.toLowerCase().includes(q) ||
          t.assignedStaffName.toLowerCase().includes(q)
      )
      .sort((a, b) => a.scheduledStart.localeCompare(b.scheduledStart));
  }, [kitchenTasks, query]);

  const selectedTask = useMemo(
    () => kitchenTasks.find((t) => t.id === selectedId) ?? null,
    [kitchenTasks, selectedId]
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const ev = events.find((x) => x.id === form.eventId);
    const st = staff.find((x) => x.id === form.assignedStaffId);
    if (!ev || !form.dishBatch.trim()) {
      pushToast({ type: 'error', title: 'Missing fields', description: 'Select an event and enter a batch label.' });
      return;
    }
    const saved = saveKitchenTask({
      eventId: ev.id,
      eventTitle: ev.title,
      dishId: form.dishId || undefined,
      dishBatch: form.dishBatch,
      taskTitle: form.taskTitle || `Prepare ${form.targetCount} servings`,
      stage: form.stage,
      assignedStaffId: st?.id ?? '',
      assignedStaffName: st?.name ?? 'Unassigned',
      scheduledStart: form.scheduledStart,
      scheduledEnd: form.scheduledEnd,
      targetCount: form.targetCount,
      preparedCount: form.preparedCount,
      transportMode: form.transportMode,
      vehicleOrTeam: form.vehicleOrTeam,
      checklist: [
        { id: generateId('ck'), label: 'Ingredients weighed & portioned per batch sheet', checked: false },
        { id: generateId('ck'), label: 'Internal hygiene & utensil cleanliness check', checked: false },
        { id: generateId('ck'), label: 'Taste & spice level verified by chef', checked: false },
        { id: generateId('ck'), label: 'Hotbox sealed & labelled for dispatch', checked: false },
      ],
      manualCheckNote: form.manualCheckNote,
      status: 'Queued',
    });
    setModalOpen(false);
    setSelectedId(saved.id);
    pushToast({ type: 'success', title: 'Kitchen task scheduled', description: saved.refId });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kitchen & Dispatch"
        subtitle="Track preparation batches, manual internal checklists, and dispatch transport timelines."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Kitchen & Dispatch' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                exportToCSV(
                  'leo-caterpro-kitchen',
                  filtered.map((t) => ({
                    refId: t.refId,
                    event: t.eventTitle,
                    dishBatch: t.dishBatch,
                    staff: t.assignedStaffName,
                    start: t.scheduledStart,
                    prepared: t.preparedCount,
                    target: t.targetCount,
                    transport: t.transportMode,
                    status: t.status,
                  }))
                );
                pushToast({ type: 'success', title: 'Kitchen schedule exported' });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-ivory dark:bg-[#1a231e] hover:bg-linen"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            {canCreate && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-terracotta hover:bg-terracotta-dark text-white"
              >
                <Plus className="h-4 w-4" /> New Batch Task
              </button>
            )}
          </>
        }
      />

      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-ochre-soft/70 dark:bg-ochre/15 border border-ochre/25 text-xs text-bark dark:text-amber-100 no-print">
        <AlertCircle className="h-4 w-4 text-ochre shrink-0" />
        <span>
          Kitchen checklists are manual internal workflow logs only. LEO CaterPro does not issue food-safety certifications or regulatory compliance guarantees.
        </span>
      </div>

      {/* Toolbar */}
      <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="inline-flex rounded-xl p-1 bg-cream dark:bg-[#121815] border border-sand dark:border-[#2d3b33] self-start">
          <button type="button" onClick={() => setView('kanban')} className={cn('inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium', view === 'kanban' ? 'bg-forest text-cream' : 'text-bark-muted')}>
            <Columns3 className="h-3.5 w-3.5" /> Workflow Board
          </button>
          <button type="button" onClick={() => setView('list')} className={cn('inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium', view === 'list' ? 'bg-forest text-cream' : 'text-bark-muted')}>
            <List className="h-3.5 w-3.5" /> Timeline Table
          </button>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-bark-muted" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search batch, event, chef..." className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
        </div>
      </div>

      {/* KANBAN VIEW */}
      {view === 'kanban' ? (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {STAGES.map((stage) => {
            const items = filtered.filter((t) => t.status === stage);
            return (
              <div key={stage} className="w-[260px] shrink-0 bg-linen/50 dark:bg-black/20 border border-sand dark:border-[#2d3b33] rounded-2xl p-2.5 flex flex-col gap-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-bark dark:text-cream/85">{stage}</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-ivory dark:bg-white/10 text-bark-muted">{items.length}</span>
                </div>
                {items.length === 0 ? (
                  <div className="text-[11px] text-bark-muted/70 text-center py-6 border border-dashed border-sand dark:border-[#2d3b33] rounded-xl">
                    No batches
                  </div>
                ) : (
                  items.map((t) => {
                    const checked = t.checklist.filter((c) => c.checked).length;
                    const pct = t.targetCount > 0 ? Math.min(100, Math.round((t.preparedCount / t.targetCount) * 100)) : 0;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedId(t.id)}
                        className="text-left bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-xl p-3 hover:border-terracotta/60 transition-colors shadow-2xs space-y-2"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-forest dark:text-emerald-300">
                          <span>{t.refId}</span>
                          <span>{formatTimeShort(t.scheduledStart)}</span>
                        </div>
                        <div className="text-sm font-semibold text-bark dark:text-cream leading-snug">{t.dishBatch}</div>
                        <div className="text-[11px] text-bark-muted line-clamp-1">{t.eventTitle}</div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-sand dark:bg-white/10 overflow-hidden">
                            <div className={cn('h-full rounded-full', pct === 100 ? 'bg-sage' : 'bg-terracotta')} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-[10px] tabular-nums text-bark-muted">{t.preparedCount}/{t.targetCount}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-bark-muted pt-1 border-t border-sand/60 dark:border-[#2d3b33]">
                          <span className="truncate">{t.assignedStaffName}</span>
                          <span className="shrink-0">{checked}/{t.checklist.length} chk</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted border-b border-sand dark:border-[#2d3b33]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Ref</th>
                  <th className="py-3 px-3 font-semibold">Dish Batch</th>
                  <th className="py-3 px-3 font-semibold">Event</th>
                  <th className="py-3 px-3 font-semibold">Staff</th>
                  <th className="py-3 px-3 font-semibold">Scheduled</th>
                  <th className="py-3 px-3 font-semibold text-right">Prepared</th>
                  <th className="py-3 px-3 font-semibold">Transport</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                {filtered.map((t) => (
                  <tr key={t.id} onClick={() => setSelectedId(t.id)} className="hover:bg-linen/40 dark:hover:bg-white/5 cursor-pointer">
                    <td className="py-3 px-4 font-mono text-xs text-forest dark:text-emerald-300">{t.refId}</td>
                    <td className="py-3 px-3 font-medium">{t.dishBatch}</td>
                    <td className="py-3 px-3 text-xs text-bark-muted">{t.eventTitle}</td>
                    <td className="py-3 px-3 text-xs">{t.assignedStaffName}</td>
                    <td className="py-3 px-3 text-xs whitespace-nowrap">{formatTimeShort(t.scheduledStart)} – {formatTimeShort(t.scheduledEnd)}</td>
                    <td className="py-3 px-3 text-right tabular-nums text-xs font-semibold">{t.preparedCount}/{t.targetCount}</td>
                    <td className="py-3 px-3 text-xs">{t.transportMode}</td>
                    <td className="py-3 px-4"><StatusBadge status={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TASK DETAIL DRAWER */}
      <Drawer
        open={Boolean(selectedTask)}
        onClose={() => setSelectedId(null)}
        title={selectedTask?.dishBatch ?? ''}
        subtitle={selectedTask ? `${selectedTask.refId} · ${selectedTask.eventTitle}` : ''}
        headerActions={
          selectedTask && (
            <button type="button" onClick={printCurrentView} className="p-1.5 rounded-lg border border-sand dark:border-[#2d3b33] hover:bg-linen" title="Print Dispatch Sheet">
              <Printer className="h-4 w-4" />
            </button>
          )
        }
      >
        {selectedTask && (
          <div className="space-y-5">
            <PrintHeader docTitle="Kitchen Prep & Dispatch Sheet" docRef={selectedTask.refId} metaRight={selectedTask.vehicleOrTeam} />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={selectedTask.status} />
              <div className="flex items-center gap-1.5 text-xs text-bark-muted">
                <Truck className="h-3.5 w-3.5 text-terracotta" />
                {selectedTask.transportMode} · {selectedTask.vehicleOrTeam}
              </div>
            </div>

            {/* Progress & Prepared Count */}
            <div className="p-4 rounded-xl bg-cream/70 dark:bg-black/20 border border-sand dark:border-[#2d3b33] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Prepared Portion Count</span>
                <span className="tabular-nums">{selectedTask.preparedCount} / {selectedTask.targetCount}</span>
              </div>
              {canEdit && (
                <div className="flex items-center gap-2 no-print">
                  <input
                    type="range"
                    min={0}
                    max={selectedTask.targetCount}
                    value={selectedTask.preparedCount}
                    onChange={(e) => updateKitchenTaskStatus(selectedTask.id, selectedTask.status, Number(e.target.value))}
                    className="flex-1 accent-terracotta"
                  />
                  <button
                    type="button"
                    onClick={() => updateKitchenTaskStatus(selectedTask.id, selectedTask.status, selectedTask.targetCount)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-forest text-cream"
                  >
                    Mark Full
                  </button>
                </div>
              )}
            </div>

            {/* Stage Transitions */}
            {canEdit && (
              <div className="no-print">
                <div className="text-xs font-semibold uppercase tracking-wider text-bark-muted mb-2">Move Stage</div>
                <div className="flex flex-wrap gap-1.5">
                  {STAGES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        updateKitchenTaskStatus(selectedTask.id, st);
                        pushToast({ type: 'success', title: 'Kitchen stage updated', description: `${selectedTask.refId} → ${st}` });
                      }}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-medium border',
                        selectedTask.status === st ? 'bg-terracotta text-white border-terracotta' : 'border-sand dark:border-[#2d3b33] hover:bg-linen'
                      )}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Checklist */}
            <div className="border border-sand dark:border-[#2d3b33] rounded-xl p-4">
              <h3 className="text-sm font-semibold mb-2.5">Manual Internal Checklist</h3>
              <ul className="space-y-2">
                {selectedTask.checklist.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => toggleKitchenChecklist(selectedTask.id, item.id)}
                      className="w-full text-left flex items-start gap-2.5 text-sm py-1 hover:bg-linen/40 rounded-lg px-1"
                    >
                      {item.checked ? (
                        <CheckSquare className="h-4 w-4 text-sage shrink-0 mt-0.5" />
                      ) : (
                        <Square className="h-4 w-4 text-bark-muted shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <span className={cn(item.checked && 'line-through text-bark-muted')}>{item.label}</span>
                        {item.checkedBy && (
                          <div className="text-[10px] text-bark-muted">Checked by {item.checkedBy}</div>
                        )}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-xs text-bark-muted bg-ochre-soft/50 dark:bg-ochre/10 p-3 rounded-xl border border-ochre/20">
              {selectedTask.manualCheckNote}
            </div>
          </div>
        )}
      </Drawer>

      {/* CREATE TASK MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Kitchen Batch Task"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-sand">Cancel</button>
            <button type="submit" form="kt-form" className="px-4 py-2 rounded-xl text-sm font-medium bg-terracotta text-white">Schedule Task</button>
          </>
        }
      >
        <form id="kt-form" onSubmit={handleSave} className="space-y-3">
          <label className="block text-xs font-medium">
            Event *
            <select value={form.eventId} onChange={(e) => setForm({ ...form, eventId: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
              {events.filter((e) => !e.archived && e.status !== 'Cancelled').map((e) => (
                <option key={e.id} value={e.id}>{e.refId} — {e.title}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium">
            Dish Batch Label *
            <input type="text" value={form.dishBatch} onChange={(e) => setForm({ ...form, dishBatch: e.target.value })} placeholder="e.g. Elaneer Payasam — Batch B" className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium">
              Assigned Staff
              <select value={form.assignedStaffId} onChange={(e) => setForm({ ...form, assignedStaffId: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.title})</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Target Portion Count
              <input type="number" min={1} value={form.targetCount} onChange={(e) => setForm({ ...form, targetCount: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Transport Mode
              <select value={form.transportMode} onChange={(e) => setForm({ ...form, transportMode: e.target.value as KitchenTask['transportMode'] })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                {TRANSPORT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Vehicle / Team
              <input type="text" value={form.vehicleOrTeam} onChange={(e) => setForm({ ...form, vehicleOrTeam: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
          </div>
        </form>
      </Modal>
    </div>
  );
};
