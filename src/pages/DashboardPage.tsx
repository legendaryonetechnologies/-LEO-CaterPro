import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Users,
  FileSpreadsheet,
  Package,
  ReceiptIndianRupee,
  ArrowUpRight,
  Flame,
  AlertTriangle,
  Clock,
  Plus,
  ChefHat,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { useCaterStore } from '@/store/useCaterStore';
import { computeIngredientDemand } from '@/utils/calculations';
import { formatDisplayDate, formatINR, formatDateTime, cn } from '@/utils/format';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRoleMeta } from '@/config/roles';

const STAGE_COLORS: Record<string, string> = {
  Inquiry: '#b7791f',
  Quoted: '#2b5f6f',
  Confirmed: '#2f6f4e',
  'In Prep': '#c45a3b',
  Delivered: '#1b3b2d',
  Completed: '#356952',
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const events = useCaterStore((s) => s.events);
  const proposals = useCaterStore((s) => s.proposals);
  const dishes = useCaterStore((s) => s.dishes);
  const ingredients = useCaterStore((s) => s.ingredients);
  const kitchenTasks = useCaterStore((s) => s.kitchenTasks);
  const invoices = useCaterStore((s) => s.invoices);
  const activityLog = useCaterStore((s) => s.activityLog);
  const settings = useCaterStore((s) => s.settings);
  const branches = useCaterStore((s) => s.branches);

  const branchId = settings.activeBranchId;
  const roleMeta = getRoleMeta(settings.activeRole);

  const filteredEvents = useMemo(
    () => events.filter((e) => !e.archived && (branchId === 'all' || e.branchId === branchId)),
    [events, branchId]
  );

  const filteredEventIds = useMemo(() => new Set(filteredEvents.map((e) => e.id)), [filteredEvents]);

  const filteredProposals = useMemo(
    () => proposals.filter((p) => !p.archived && filteredEventIds.has(p.eventId)),
    [proposals, filteredEventIds]
  );

  const filteredIngredients = useMemo(
    () => ingredients.filter((i) => !i.archived && (branchId === 'all' || i.branchId === branchId)),
    [ingredients, branchId]
  );

  const filteredInvoices = useMemo(
    () => invoices.filter((i) => i.status !== 'Void' && (branchId === 'all' || i.branchId === branchId)),
    [invoices, branchId]
  );

  const upcomingEvents = useMemo(
    () =>
      filteredEvents
        .filter((e) => !['Completed', 'Cancelled'].includes(e.status))
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate)),
    [filteredEvents]
  );

  const upcomingGuests = useMemo(
    () => upcomingEvents.reduce((sum, e) => sum + e.guestCount, 0),
    [upcomingEvents]
  );

  const pendingApprovals = useMemo(
    () => filteredProposals.filter((p) => ['Draft', 'Sent', 'Revision Requested'].includes(p.status)),
    [filteredProposals]
  );

  const demandRows = useMemo(
    () => computeIngredientDemand(filteredEvents, filteredProposals, dishes, filteredIngredients),
    [filteredEvents, filteredProposals, dishes, filteredIngredients]
  );

  const shortfallItems = useMemo(
    () => demandRows.filter((r) => r.shortfallQty > 0),
    [demandRows]
  );

  const stockAlerts = useMemo(
    () => filteredIngredients.filter((i) => ['Expired', 'Expiring Soon', 'Low Stock'].includes(i.status)),
    [filteredIngredients]
  );

  const totalCollected = useMemo(
    () => filteredInvoices.reduce((s, i) => s + i.paidAmount, 0),
    [filteredInvoices]
  );
  const totalBalance = useMemo(
    () => filteredInvoices.reduce((s, i) => s + i.balanceAmount, 0),
    [filteredInvoices]
  );

  const stageChartData = useMemo(() => {
    const stages = ['Inquiry', 'Quoted', 'Confirmed', 'In Prep', 'Delivered', 'Completed'];
    return stages.map((st) => ({
      stage: st,
      count: filteredEvents.filter((e) => e.status === st).length,
      guests: filteredEvents.filter((e) => e.status === st).reduce((s, e) => s + e.guestCount, 0),
    }));
  }, [filteredEvents]);

  const financeChartData = useMemo(() => {
    return filteredInvoices.slice(0, 6).map((inv) => ({
      name: inv.refId.replace('INV-26-', '#'),
      Billed: Math.round(inv.totalPayable),
      Paid: Math.round(inv.paidAmount),
      Cost: Math.round(inv.purchaseCosts),
    }));
  }, [filteredInvoices]);

  const activeKitchenTasks = useMemo(
    () =>
      kitchenTasks
        .filter((t) => !t.archived && !['Served', 'Cancelled'].includes(t.status) && filteredEventIds.has(t.eventId))
        .sort((a, b) => a.scheduledStart.localeCompare(b.scheduledStart))
        .slice(0, 5),
    [kitchenTasks, filteredEventIds]
  );

  const branchName =
    branchId === 'all'
      ? 'All Kitchen Hubs'
      : branches.find((b) => b.id === branchId)?.name ?? 'Selected Branch';

  return (
    <div className="space-y-6">
      {/* Welcome / Role Banner */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 bg-forest dark:bg-[#172820] text-cream rounded-2xl p-6 border border-forest-mid/40">
        <div>
          <div className="text-xs uppercase tracking-widest text-terracotta-light font-semibold mb-1">
            {branchName} · Active Demo Role: {roleMeta.label}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            Vanakkam, {roleMeta.personaName.split(' ')[0]}
          </h1>
          <p className="text-sm text-cream/75 mt-1 max-w-2xl">
            Live snapshot of your catering pipeline, menu proposals, recipe-driven ingredient demand, kitchen prep batches, and simulated INR billing.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to="/events?new=1"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-terracotta hover:bg-terracotta-dark text-white transition-colors"
          >
            <Plus className="h-4 w-4" /> New Event
          </Link>
          <Link
            to="/proposals?new=1"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/10 hover:bg-white/20 text-cream border border-white/15 transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4" /> Compose Menu
          </Link>
          <Link
            to="/kitchen"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-white/10 hover:bg-white/20 text-cream border border-white/15 transition-colors"
          >
            <Flame className="h-4 w-4" /> Kitchen Timeline
          </Link>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => navigate('/events')}
          className="text-left group bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4 hover:border-terracotta/50 transition-all shadow-xs"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="p-2 rounded-xl bg-forest-soft text-forest dark:bg-emerald-900/40 dark:text-emerald-300">
              <CalendarDays className="h-4 w-4" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-bark-muted opacity-50 group-hover:opacity-100 group-hover:text-terracotta transition-all" />
          </div>
          <div className="font-display text-2xl font-semibold text-bark dark:text-cream">
            {upcomingEvents.length}
          </div>
          <div className="text-xs font-medium text-bark-muted dark:text-cream/65 mt-0.5">
            Upcoming Events
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/events')}
          className="text-left group bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4 hover:border-terracotta/50 transition-all shadow-xs"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="p-2 rounded-xl bg-terracotta-soft text-terracotta dark:bg-terracotta/25 dark:text-orange-200">
              <Users className="h-4 w-4" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-bark-muted opacity-50 group-hover:opacity-100 group-hover:text-terracotta transition-all" />
          </div>
          <div className="font-display text-2xl font-semibold text-bark dark:text-cream">
            {upcomingGuests.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-medium text-bark-muted dark:text-cream/65 mt-0.5">
            Scheduled Guests
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/proposals')}
          className="text-left group bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4 hover:border-terracotta/50 transition-all shadow-xs"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="p-2 rounded-xl bg-ochre-soft text-ochre dark:bg-ochre/25 dark:text-amber-200">
              <FileSpreadsheet className="h-4 w-4" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-bark-muted opacity-50 group-hover:opacity-100 group-hover:text-terracotta transition-all" />
          </div>
          <div className="font-display text-2xl font-semibold text-bark dark:text-cream">
            {pendingApprovals.length}
          </div>
          <div className="text-xs font-medium text-bark-muted dark:text-cream/65 mt-0.5">
            Menu Approvals Pending
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/ingredients?tab=demand')}
          className="text-left group bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4 hover:border-terracotta/50 transition-all shadow-xs"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="p-2 rounded-xl bg-clay-red-soft text-clay-red dark:bg-red-950/50 dark:text-red-200">
              <Package className="h-4 w-4" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-bark-muted opacity-50 group-hover:opacity-100 group-hover:text-terracotta transition-all" />
          </div>
          <div className="font-display text-2xl font-semibold text-bark dark:text-cream">
            {shortfallItems.length}
            <span className="text-sm font-sans font-normal text-bark-muted dark:text-cream/55 ml-1.5">
              / {demandRows.length} items
            </span>
          </div>
          <div className="text-xs font-medium text-bark-muted dark:text-cream/65 mt-0.5">
            Ingredient Shortfalls
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/invoices')}
          className="text-left group bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4 hover:border-terracotta/50 transition-all shadow-xs"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="p-2 rounded-xl bg-sage-soft text-sage dark:bg-sage/25 dark:text-emerald-200">
              <ReceiptIndianRupee className="h-4 w-4" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-bark-muted opacity-50 group-hover:opacity-100 group-hover:text-terracotta transition-all" />
          </div>
          <div className="font-display text-2xl font-semibold text-bark dark:text-cream">
            {formatINR(totalCollected)}
          </div>
          <div className="text-xs font-medium text-bark-muted dark:text-cream/65 mt-0.5">
            Collected · {formatINR(totalBalance)} due
          </div>
        </button>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-bark dark:text-cream">
                Event Pipeline by Stage
              </h2>
              <p className="text-xs text-bark-muted dark:text-cream/65">
                Live count from Events & Bookings
              </p>
            </div>
            <Link to="/events" className="text-xs font-medium text-terracotta hover:underline">
              View all
            </Link>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(102,92,82,0.16)" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#665c52' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#665c52' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1b3b2d',
                    border: 'none',
                    borderRadius: '12px',
                    color: '#faf6f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={42}>
                  {stageChartData.map((entry) => (
                    <Cell key={entry.stage} fill={STAGE_COLORS[entry.stage] ?? '#c45a3b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-bark dark:text-cream">
                Billing vs. Collections & Costs (INR)
              </h2>
              <p className="text-xs text-bark-muted dark:text-cream/65">
                Active non-void invoices with purchase cost comparison
              </p>
            </div>
            <Link to="/reports" className="text-xs font-medium text-terracotta hover:underline">
              Full reports
            </Link>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financeChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(102,92,82,0.16)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#665c52' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#665c52' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value: number) => formatINR(value)}
                  contentStyle={{
                    backgroundColor: '#1b3b2d',
                    border: 'none',
                    borderRadius: '12px',
                    color: '#faf6f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Billed" fill="#1b3b2d" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Paid" fill="#2f6f4e" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Cost" fill="#c45a3b" radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming events & Kitchen Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-bark dark:text-cream">
              Upcoming Event Schedule
            </h2>
            <Link to="/events" className="text-xs font-medium text-terracotta hover:underline">
              Open Calendar
            </Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <div className="py-8 text-center text-sm text-bark-muted">
              No upcoming events in this branch filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider text-bark-muted dark:text-cream/60 border-b border-sand dark:border-[#2d3b33]">
                    <th className="pb-2.5 pr-3 font-semibold">Event / Client</th>
                    <th className="pb-2.5 pr-3 font-semibold">Date</th>
                    <th className="pb-2.5 pr-3 font-semibold text-right">Guests</th>
                    <th className="pb-2.5 font-semibold">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                  {upcomingEvents.slice(0, 6).map((ev) => (
                    <tr
                      key={ev.id}
                      onClick={() => navigate(`/events?select=${ev.id}`)}
                      className="hover:bg-linen/50 dark:hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      <td className="py-3 pr-3">
                        <div className="font-medium text-bark dark:text-cream">{ev.title}</div>
                        <div className="text-xs text-bark-muted dark:text-cream/60">
                          {ev.refId} · {ev.clientName} · {ev.venue}
                        </div>
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap text-xs text-bark-muted dark:text-cream/75">
                        {formatDisplayDate(ev.eventDate, settings.dateFormat)}
                      </td>
                      <td className="py-3 pr-3 text-right font-semibold text-bark dark:text-cream">
                        {ev.guestCount}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={ev.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Kitchen Batch Timeline */}
        <div className="lg:col-span-5 bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-bark dark:text-cream flex items-center gap-2">
              <ChefHat className="h-4 w-4 text-terracotta" />
              Active Kitchen Timeline
            </h2>
            <Link to="/kitchen" className="text-xs font-medium text-terracotta hover:underline">
              Dispatch board
            </Link>
          </div>
          {activeKitchenTasks.length === 0 ? (
            <div className="py-8 text-center text-sm text-bark-muted">
              No active kitchen tasks scheduled.
            </div>
          ) : (
            <div className="space-y-3">
              {activeKitchenTasks.map((t) => {
                const pct = t.targetCount > 0 ? Math.min(100, Math.round((t.preparedCount / t.targetCount) * 100)) : 0;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => navigate(`/kitchen?select=${t.id}`)}
                    className="w-full text-left p-3 rounded-xl border border-sand dark:border-[#2d3b33] bg-cream/50 dark:bg-black/15 hover:border-terracotta/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-bark dark:text-cream truncate">
                          {t.dishBatch}
                        </div>
                        <div className="text-xs text-bark-muted dark:text-cream/60 truncate">
                          {t.assignedStaffName} · {t.transportMode}
                        </div>
                      </div>
                      <StatusBadge status={t.status} />
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-sand dark:bg-white/10 overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            pct === 100 ? 'bg-sage' : 'bg-terracotta'
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-bark-muted dark:text-cream/70 tabular-nums">
                        {t.preparedCount}/{t.targetCount}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom row: Alerts + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-5">
          <h2 className="font-display text-lg font-semibold text-bark dark:text-cream mb-3">
            Actionable Stock & Expiry Alerts
          </h2>
          {stockAlerts.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-sage py-4">
              <CheckCircle2 className="h-5 w-5" /> All ingredient batches are healthy.
            </div>
          ) : (
            <div className="space-y-2.5">
              {stockAlerts.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  to={`/ingredients?select=${item.id}`}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-sand/80 dark:border-[#2d3b33] hover:bg-linen/50 dark:hover:bg-white/5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.status === 'Expired' ? (
                      <AlertTriangle className="h-4 w-4 text-clay-red shrink-0" />
                    ) : (
                      <Clock className="h-4 w-4 text-ochre shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-bark dark:text-cream truncate">
                        {item.name}
                      </div>
                      <div className="text-xs text-bark-muted dark:text-cream/60">
                        {item.batchCode} · Exp {formatDisplayDate(item.expiryDate, settings.dateFormat)}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={item.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-5">
          <h2 className="font-display text-lg font-semibold text-bark dark:text-cream mb-3">
            Recent Operational Activity
          </h2>
          <div className="space-y-3">
            {activityLog.slice(0, 6).map((act) => (
              <div
                key={act.id}
                className="flex items-start gap-3 pb-3 border-b border-sand/60 dark:border-[#2d3b33] last:border-0 last:pb-0"
              >
                <span className="mt-1 h-2 w-2 rounded-full bg-terracotta shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-bark dark:text-cream">
                      {act.action}
                    </span>
                    <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-linen dark:bg-white/10 text-bark-muted dark:text-cream/70">
                      {act.entityRef}
                    </span>
                  </div>
                  <p className="text-xs text-bark-muted dark:text-cream/70 mt-0.5">{act.summary}</p>
                  <div className="text-[10px] text-bark-muted/80 dark:text-cream/50 mt-0.5">
                    {act.actor} · {formatDateTime(act.timestamp)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
