import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  CalendarDays,
  List,
  Users,
  Download,
  Copy,
  Archive,
  RotateCcw,
  Edit3,
  Printer,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
  parseISO,
  isSameMonth,
} from 'date-fns';
import { useCaterStore } from '@/store/useCaterStore';
import { hasPermission } from '@/config/roles';
import type { CateringEvent, Client, EventStatus, MealSlot } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Drawer } from '@/components/ui/Drawer';
import { EmptyState } from '@/components/ui/EmptyState';
import { PrintHeader } from '@/components/ui/PrintHeader';
import { cn, formatDisplayDate, formatINR } from '@/utils/format';
import { exportToCSV, exportToExcel, printCurrentView } from '@/utils/exports';

const EVENT_STATUSES: EventStatus[] = [
  'Inquiry',
  'Quoted',
  'Confirmed',
  'In Prep',
  'Delivered',
  'Completed',
  'Cancelled',
];

const MEAL_SLOTS: MealSlot[] = [
  'Breakfast',
  'Morning Tiffin',
  'Lunch',
  'High Tea',
  'Dinner',
  'Late Night Snack',
];

const EVENT_TYPES: CateringEvent['eventType'][] = [
  'Wedding',
  'Reception',
  'Corporate',
  'Housewarming',
  'Conference',
  'Birthday',
  'Festival',
];

export const EventsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const events = useCaterStore((s) => s.events);
  const clients = useCaterStore((s) => s.clients);
  const branches = useCaterStore((s) => s.branches);
  const staff = useCaterStore((s) => s.staff);
  const proposals = useCaterStore((s) => s.proposals);
  const kitchenTasks = useCaterStore((s) => s.kitchenTasks);
  const invoices = useCaterStore((s) => s.invoices);
  const settings = useCaterStore((s) => s.settings);

  const saveEvent = useCaterStore((s) => s.saveEvent);
  const saveClient = useCaterStore((s) => s.saveClient);
  const reviseGuestCount = useCaterStore((s) => s.reviseGuestCount);
  const updateEventStatus = useCaterStore((s) => s.updateEventStatus);
  const toggleArchiveEvent = useCaterStore((s) => s.toggleArchiveEvent);
  const toggleArchiveClient = useCaterStore((s) => s.toggleArchiveClient);
  const duplicateEvent = useCaterStore((s) => s.duplicateEvent);
  const generateInvoiceFromEvent = useCaterStore((s) => s.generateInvoiceFromEvent);
  const pushToast = useCaterStore((s) => s.pushToast);

  const canCreate = hasPermission(settings.activeRole, 'events', 'create');
  const canEdit = hasPermission(settings.activeRole, 'events', 'edit');
  const canArchive = hasPermission(settings.activeRole, 'events', 'archive');
  const canExport = hasPermission(settings.activeRole, 'events', 'export');

  const [view, setView] = useState<'list' | 'calendar' | 'clients'>('list');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [sortBy, setSortBy] = useState<'date_asc' | 'date_desc' | 'guests_desc'>('date_asc');
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CateringEvent | null>(null);
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Guest revision inline form
  const [revCount, setRevCount] = useState('');
  const [revReason, setRevReason] = useState('');

  // Form states
  const [evForm, setEvForm] = useState({
    clientId: clients[0]?.id ?? '',
    title: '',
    eventDate: format(new Date(), 'yyyy-MM-dd'),
    startTime: '11:00',
    endTime: '15:00',
    venue: '',
    city: 'Chennai',
    branchId: branches[0]?.id ?? 'br-chn',
    guestCount: 150,
    mealSlots: ['Lunch'] as MealSlot[],
    dietaryRequests: '',
    eventType: 'Wedding' as CateringEvent['eventType'],
    coordinatorId: staff[1]?.id ?? staff[0]?.id ?? '',
    status: 'Inquiry' as EventStatus,
  });
  const [evError, setEvError] = useState<string | null>(null);

  const [clForm, setClForm] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    city: 'Chennai',
    address: '',
    clientType: 'Wedding / Family' as Client['clientType'],
    notes: '',
  });
  const [clError, setClError] = useState<string | null>(null);

  useEffect(() => {
    const sel = searchParams.get('select');
    if (sel) {
      setSelectedEventId(sel);
    }
    if (searchParams.get('new') === '1' && canCreate) {
      openNewEventModal();
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((e) => (showArchived ? true : !e.archived))
      .filter((e) => settings.activeBranchId === 'all' || e.branchId === settings.activeBranchId)
      .filter((e) => statusFilter === 'all' || e.status === statusFilter)
      .filter(
        (e) =>
          !q ||
          e.refId.toLowerCase().includes(q) ||
          e.title.toLowerCase().includes(q) ||
          e.clientName.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q) ||
          e.city.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === 'date_asc') return a.eventDate.localeCompare(b.eventDate);
        if (sortBy === 'date_desc') return b.eventDate.localeCompare(a.eventDate);
        return b.guestCount - a.guestCount;
      });
  }, [events, query, statusFilter, showArchived, sortBy, settings.activeBranchId]);

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients
      .filter((c) => (showArchived ? true : !c.archived))
      .filter(
        (c) =>
          !q ||
          c.refId.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.phone.includes(q)
      );
  }, [clients, query, showArchived]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  const openNewEventModal = () => {
    setEditingEvent(null);
    setEvError(null);
    setEvForm({
      clientId: clients.find((c) => !c.archived)?.id ?? '',
      title: '',
      eventDate: format(new Date(), 'yyyy-MM-dd'),
      startTime: '11:00',
      endTime: '15:00',
      venue: '',
      city: 'Chennai',
      branchId: settings.activeBranchId === 'all' ? branches[0]?.id ?? 'br-chn' : settings.activeBranchId,
      guestCount: 150,
      mealSlots: ['Lunch'],
      dietaryRequests: '',
      eventType: 'Wedding',
      coordinatorId: staff.find((s) => s.role === 'coordinator')?.id ?? staff[0]?.id ?? '',
      status: 'Inquiry',
    });
    setEventModalOpen(true);
  };

  const openEditEventModal = (ev: CateringEvent) => {
    setEditingEvent(ev);
    setEvError(null);
    setEvForm({
      clientId: ev.clientId,
      title: ev.title,
      eventDate: ev.eventDate,
      startTime: ev.startTime,
      endTime: ev.endTime,
      venue: ev.venue,
      city: ev.city,
      branchId: ev.branchId,
      guestCount: ev.guestCount,
      mealSlots: ev.mealSlots,
      dietaryRequests: ev.dietaryRequests,
      eventType: ev.eventType,
      coordinatorId: ev.coordinatorId,
      status: ev.status,
    });
    setEventModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evForm.clientId) return setEvError('Please select a client.');
    if (!evForm.title.trim()) return setEvError('Event title is required.');
    if (!evForm.venue.trim()) return setEvError('Venue is required.');
    if (!evForm.eventDate) return setEvError('Event date is required.');
    if (evForm.guestCount <= 0) return setEvError('Guest count must be greater than 0.');
    if (evForm.mealSlots.length === 0) return setEvError('Select at least one meal slot.');

    const client = clients.find((c) => c.id === evForm.clientId);
    const saved = saveEvent({
      ...(editingEvent ? { id: editingEvent.id, refId: editingEvent.refId } : {}),
      ...evForm,
      clientName: client?.name ?? 'Unknown Client',
      guestCount: Math.round(Number(evForm.guestCount)),
    });
    setEventModalOpen(false);
    setSelectedEventId(saved.id);
    pushToast({
      type: 'success',
      title: editingEvent ? 'Event updated' : 'Event created',
      description: `${saved.refId} — ${saved.title}`,
    });
  };

  const handleReviseGuests = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    const n = parseInt(revCount, 10);
    if (!Number.isFinite(n) || n <= 0) {
      pushToast({ type: 'error', title: 'Invalid guest count', description: 'Enter a positive whole number.' });
      return;
    }
    reviseGuestCount(selectedEvent.id, n, revReason);
    setRevCount('');
    setRevReason('');
    pushToast({
      type: 'success',
      title: 'Guest count revised',
      description: `Updated to ${n} guests and synced draft/sent proposals.`,
    });
  };

  const openNewClientModal = () => {
    setEditingClient(null);
    setClError(null);
    setClForm({
      name: '',
      company: '',
      phone: '',
      email: '',
      city: 'Chennai',
      address: '',
      clientType: 'Wedding / Family',
      notes: '',
    });
    setClientModalOpen(true);
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clForm.name.trim()) return setClError('Client name is required.');
    if (!clForm.phone.trim()) return setClError('Contact phone is required.');
    const saved = saveClient({
      ...(editingClient ? { id: editingClient.id, refId: editingClient.refId } : {}),
      ...clForm,
    });
    setClientModalOpen(false);
    pushToast({
      type: 'success',
      title: editingClient ? 'Client updated' : 'Client added',
      description: `${saved.refId} — ${saved.name}`,
    });
  };

  const handleExport = (type: 'csv' | 'xlsx') => {
    const rows = filteredEvents.map((e) => ({
      refId: e.refId,
      client: e.clientName,
      event: e.title,
      date: e.eventDate,
      venue: e.venue,
      city: e.city,
      guestCount: e.guestCount,
      mealSlots: e.mealSlots.join(', '),
      status: e.status,
      updatedAt: e.updatedAt.slice(0, 10),
    }));
    if (type === 'csv') {
      exportToCSV('leo-caterpro-events', rows);
    } else {
      exportToExcel('leo-caterpro-events', 'Events', rows);
    }
    pushToast({ type: 'success', title: `Exported ${type.toUpperCase()}`, description: `${rows.length} event record(s).` });
  };

  // Calendar grid helper
  const monthStart = startOfMonth(calendarMonth);
  const monthEnd = endOfMonth(calendarMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const leadingBlanks = getDay(monthStart);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clients & Events"
        subtitle="Manage bookings, event calendar, dietary notes, and tracked guest count revisions."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Clients & Events' }]}
        actions={
          <>
            {canExport && (
              <>
                <button
                  type="button"
                  onClick={() => handleExport('csv')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-ivory dark:bg-[#1a231e] hover:bg-linen dark:hover:bg-white/5"
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('xlsx')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-ivory dark:bg-[#1a231e] hover:bg-linen dark:hover:bg-white/5"
                >
                  <Download className="h-3.5 w-3.5" /> Excel
                </button>
              </>
            )}
            {canCreate && (
              <>
                <button
                  type="button"
                  onClick={openNewClientModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-forest/30 text-forest dark:text-emerald-300 bg-forest-soft/60 dark:bg-emerald-950/40 hover:bg-forest-soft"
                >
                  <Users className="h-3.5 w-3.5" /> Add Client
                </button>
                <button
                  type="button"
                  onClick={openNewEventModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-terracotta hover:bg-terracotta-dark text-white shadow-xs"
                >
                  <Plus className="h-4 w-4" /> New Event
                </button>
              </>
            )}
          </>
        }
      />

      {/* Toolbar */}
      <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center gap-3 justify-between no-print">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl p-1 bg-cream dark:bg-[#121815] border border-sand dark:border-[#2d3b33]">
            {[
              { id: 'list' as const, label: 'Events List', icon: List },
              { id: 'calendar' as const, label: 'Calendar', icon: CalendarDays },
              { id: 'clients' as const, label: `Clients (${clients.filter((c) => !c.archived).length})`, icon: Users },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setView(tab.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                    view === tab.id
                      ? 'bg-forest text-cream shadow-xs'
                      : 'text-bark-muted dark:text-cream/70 hover:text-bark dark:hover:text-cream'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" /> {tab.label}
                </button>
              );
            })}
          </div>

          {view === 'list' && (
            <>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by event status"
                className="px-3 py-1.5 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              >
                <option value="all">All Statuses</option>
                {EVENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort events"
                className="px-3 py-1.5 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              >
                <option value="date_asc">Date: Soonest First</option>
                <option value="date_desc">Date: Latest First</option>
                <option value="guests_desc">Guests: High to Low</option>
              </select>
            </>
          )}
          <label className="inline-flex items-center gap-1.5 text-xs text-bark-muted dark:text-cream/70 px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="accent-terracotta rounded"
            />
            Show archived
          </label>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-bark-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={view === 'clients' ? 'Search clients...' : 'Search ref, event, client, venue...'}
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
          />
        </div>
      </div>

      {/* EVENTS LIST VIEW */}
      {view === 'list' && (
        filteredEvents.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No events match your filters"
            description="Create a new catering event or adjust your status/search filters."
            action={canCreate && (
              <button
                type="button"
                onClick={openNewEventModal}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-terracotta text-white"
              >
                New Event
              </button>
            )}
          />
        ) : (
          <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted dark:text-cream/65 border-b border-sand dark:border-[#2d3b33]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Ref ID</th>
                    <th className="py-3 px-3 font-semibold">Client</th>
                    <th className="py-3 px-3 font-semibold">Event</th>
                    <th className="py-3 px-3 font-semibold">Date</th>
                    <th className="py-3 px-3 font-semibold">Venue</th>
                    <th className="py-3 px-3 font-semibold text-right">Guests</th>
                    <th className="py-3 px-3 font-semibold">Meal Slots</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                  {filteredEvents.map((ev) => (
                    <tr
                      key={ev.id}
                      onClick={() => setSelectedEventId(ev.id)}
                      className={cn(
                        'hover:bg-linen/40 dark:hover:bg-white/5 cursor-pointer transition-colors',
                        ev.archived && 'opacity-60'
                      )}
                    >
                      <td className="py-3 px-4 font-mono text-xs font-medium text-forest dark:text-emerald-300 whitespace-nowrap">
                        {ev.refId}
                      </td>
                      <td className="py-3 px-3 text-bark dark:text-cream">{ev.clientName}</td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-bark dark:text-cream">{ev.title}</div>
                        <div className="text-[11px] text-bark-muted dark:text-cream/60">{ev.eventType}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-xs text-bark-muted dark:text-cream/75">
                        {formatDisplayDate(ev.eventDate, settings.dateFormat)}
                        <div className="text-[10px] opacity-75">{ev.startTime}–{ev.endTime}</div>
                      </td>
                      <td className="py-3 px-3 text-xs text-bark-muted dark:text-cream/75">
                        <div>{ev.venue}</div>
                        <div className="text-[10px]">{ev.city}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-bark dark:text-cream tabular-nums">
                        {ev.guestCount}
                        {ev.guestRevisions.length > 0 && (
                          <div className="text-[10px] font-normal text-terracotta">
                            {ev.guestRevisions.length} rev.
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {ev.mealSlots.map((ms) => (
                            <span
                              key={ms}
                              className="px-1.5 py-0.5 text-[10px] rounded bg-cream dark:bg-white/10 border border-sand dark:border-[#2d3b33] text-bark-muted dark:text-cream/80"
                            >
                              {ms}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={ev.status} />
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditEventModal(ev)}
                              title="Edit event"
                              className="p-1.5 rounded-lg hover:bg-linen dark:hover:bg-white/10 text-bark-muted hover:text-bark"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canCreate && (
                            <button
                              type="button"
                              onClick={() => {
                                duplicateEvent(ev.id);
                                pushToast({ type: 'info', title: 'Event duplicated', description: `Cloned ${ev.refId} as a new inquiry.` });
                              }}
                              title="Duplicate event"
                              className="p-1.5 rounded-lg hover:bg-linen dark:hover:bg-white/10 text-bark-muted hover:text-bark"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canArchive && (
                            <button
                              type="button"
                              onClick={() => toggleArchiveEvent(ev.id)}
                              title={ev.archived ? 'Restore' : 'Archive'}
                              className="p-1.5 rounded-lg hover:bg-linen dark:hover:bg-white/10 text-bark-muted hover:text-terracotta"
                            >
                              {ev.archived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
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
        )
      )}

      {/* CALENDAR VIEW */}
      {view === 'calendar' && (
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-semibold text-bark dark:text-cream">
              {format(calendarMonth, 'MMMM yyyy')}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCalendarMonth((m) => subMonths(m, 1))}
                className="p-1.5 rounded-lg border border-sand dark:border-[#2d3b33] hover:bg-linen"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCalendarMonth(new Date())}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-sand dark:border-[#2d3b33] hover:bg-linen"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
                className="p-1.5 rounded-lg border border-sand dark:border-[#2d3b33] hover:bg-linen"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-px bg-sand dark:bg-[#2d3b33] border border-sand dark:border-[#2d3b33] rounded-xl overflow-hidden">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="bg-linen/70 dark:bg-black/25 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-bark-muted">
                {d}
              </div>
            ))}
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} className="bg-cream/40 dark:bg-black/15 min-h-[96px]" />
            ))}
            {daysInMonth.map((day) => {
              const dateKey = format(day, 'yyyy-MM-dd');
              const dayEvents = filteredEvents.filter((e) => e.eventDate === dateKey);
              const isToday = dateKey === format(new Date(), 'yyyy-MM-dd');
              return (
                <div
                  key={dateKey}
                  className={cn(
                    'bg-ivory dark:bg-[#1a231e] min-h-[96px] p-1.5 flex flex-col gap-1',
                    !isSameMonth(day, calendarMonth) && 'opacity-50'
                  )}
                >
                  <div className={cn('text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full', isToday ? 'bg-terracotta text-white' : 'text-bark-muted')}>
                    {format(day, 'd')}
                  </div>
                  {dayEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEventId(ev.id)}
                      className={cn(
                        'text-left text-[10px] px-1.5 py-1 rounded-md border truncate transition-colors',
                        ev.status === 'Cancelled'
                          ? 'bg-clay-red-soft/70 text-clay-red border-clay-red/20 line-through'
                          : ev.status === 'In Prep'
                            ? 'bg-terracotta-soft text-terracotta border-terracotta/25'
                            : 'bg-forest-soft text-forest border-forest/20 dark:bg-emerald-950/60 dark:text-emerald-200'
                      )}
                      title={`${ev.title} (${ev.guestCount} guests)`}
                    >
                      {ev.guestCount} · {ev.title}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
          {filteredEvents.filter((e) => {
            try { return isSameMonth(parseISO(e.eventDate), calendarMonth); } catch { return false; }
          }).length === 0 && (
            <p className="text-xs text-bark-muted text-center mt-4">No events scheduled in {format(calendarMonth, 'MMMM yyyy')}.</p>
          )}
        </div>
      )}

      {/* CLIENTS DIRECTORY */}
      {view === 'clients' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredClients.map((cl) => {
            const clientEvents = events.filter((e) => e.clientId === cl.id && !e.archived);
            return (
              <div
                key={cl.id}
                className={cn(
                  'bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-4 flex flex-col justify-between gap-3',
                  cl.archived && 'opacity-60'
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-forest dark:text-emerald-300">{cl.refId}</span>
                      <h3 className="font-semibold text-bark dark:text-cream">{cl.name}</h3>
                      {cl.company && <p className="text-xs text-bark-muted dark:text-cream/65">{cl.company}</p>}
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-cream dark:bg-white/10 border border-sand dark:border-[#2d3b33]">
                      {cl.clientType}
                    </span>
                  </div>
                  <div className="mt-3 text-xs text-bark-muted dark:text-cream/70 space-y-1">
                    <div>{cl.phone} · {cl.email}</div>
                    <div>{cl.address}</div>
                  </div>
                </div>
                <div className="pt-3 border-t border-sand/60 dark:border-[#2d3b33] flex items-center justify-between">
                  <span className="text-xs font-medium text-bark dark:text-cream">
                    {clientEvents.length} linked event(s)
                  </span>
                  <div className="flex items-center gap-1">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingClient(cl);
                          setClForm({
                            name: cl.name,
                            company: cl.company ?? '',
                            phone: cl.phone,
                            email: cl.email,
                            city: cl.city,
                            address: cl.address,
                            clientType: cl.clientType,
                            notes: cl.notes ?? '',
                          });
                          setClientModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-linen text-bark-muted"
                        title="Edit client"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canArchive && (
                      <button
                        type="button"
                        onClick={() => toggleArchiveClient(cl.id)}
                        className="p-1.5 rounded-lg hover:bg-linen text-bark-muted"
                        title={cl.archived ? 'Restore' : 'Archive'}
                      >
                        {cl.archived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* EVENT DETAIL DRAWER */}
      <Drawer
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEventId(null)}
        title={selectedEvent?.title ?? ''}
        subtitle={selectedEvent ? `${selectedEvent.refId} · ${selectedEvent.clientName} · ${formatDisplayDate(selectedEvent.eventDate, settings.dateFormat)}` : ''}
        headerActions={
          selectedEvent && (
            <>
              <button
                type="button"
                onClick={printCurrentView}
                className="p-1.5 rounded-lg border border-sand dark:border-[#2d3b33] hover:bg-linen text-bark-muted"
                title="Print Event Sheet"
              >
                <Printer className="h-4 w-4" />
              </button>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => openEditEventModal(selectedEvent)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-forest text-cream hover:bg-forest-mid"
                >
                  Edit
                </button>
              )}
            </>
          )
        }
      >
        {selectedEvent && (
          <div className="space-y-5">
            <PrintHeader
              docTitle="Event Operations Sheet"
              docRef={selectedEvent.refId}
              metaRight={`Event Date: ${formatDisplayDate(selectedEvent.eventDate, settings.dateFormat)}`}
            />

            {/* Key details grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-cream/70 dark:bg-black/20 border border-sand dark:border-[#2d3b33]">
                <div className="text-[10px] uppercase tracking-wider text-bark-muted">Status</div>
                <div className="mt-1"><StatusBadge status={selectedEvent.status} /></div>
              </div>
              <div className="p-3 rounded-xl bg-cream/70 dark:bg-black/20 border border-sand dark:border-[#2d3b33]">
                <div className="text-[10px] uppercase tracking-wider text-bark-muted">Guest Count</div>
                <div className="font-display text-xl font-semibold text-bark dark:text-cream mt-0.5">
                  {selectedEvent.guestCount}
                  <span className="text-xs font-sans font-normal text-bark-muted ml-1.5">
                    (init. {selectedEvent.initialGuestCount})
                  </span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-cream/70 dark:bg-black/20 border border-sand dark:border-[#2d3b33] col-span-2 sm:col-span-1">
                <div className="text-[10px] uppercase tracking-wider text-bark-muted">Time Window</div>
                <div className="text-sm font-medium mt-1">{selectedEvent.startTime} – {selectedEvent.endTime}</div>
              </div>
            </div>

            <div className="text-sm space-y-1.5 bg-cream/40 dark:bg-black/10 p-3.5 rounded-xl border border-sand/80 dark:border-[#2d3b33]">
              <div><span className="font-semibold">Venue:</span> {selectedEvent.venue}, {selectedEvent.city}</div>
              <div><span className="font-semibold">Meal Slots:</span> {selectedEvent.mealSlots.join(', ')}</div>
              <div><span className="font-semibold">Dietary / Notes:</span> {selectedEvent.dietaryRequests || 'None recorded'}</div>
            </div>

            {/* Workflow Status Transitions */}
            {canEdit && (
              <div className="no-print">
                <div className="text-xs font-semibold uppercase tracking-wider text-bark-muted mb-2">
                  Update Event Stage
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EVENT_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        updateEventStatus(selectedEvent.id, st);
                        pushToast({ type: 'success', title: 'Stage updated', description: `${selectedEvent.refId} → ${st}` });
                      }}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors',
                        selectedEvent.status === st
                          ? 'bg-terracotta text-white border-terracotta'
                          : 'border-sand dark:border-[#2d3b33] hover:bg-linen dark:hover:bg-white/10'
                      )}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Guest Count Revision Form */}
            <div className="border border-sand dark:border-[#2d3b33] rounded-xl p-4">
              <h3 className="text-sm font-semibold text-bark dark:text-cream mb-2">
                Guest Count Revision History
              </h3>
              {canEdit && (
                <form onSubmit={handleReviseGuests} className="flex flex-col sm:flex-row gap-2 mb-3 no-print">
                  <input
                    type="number"
                    min={1}
                    value={revCount}
                    onChange={(e) => setRevCount(e.target.value)}
                    placeholder="New guest count"
                    className="w-full sm:w-36 px-3 py-1.5 text-sm rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
                  />
                  <input
                    type="text"
                    value={revReason}
                    onChange={(e) => setRevReason(e.target.value)}
                    placeholder="Reason for revision (e.g. final RSVP)"
                    className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-forest text-cream hover:bg-forest-mid"
                  >
                    Revise
                  </button>
                </form>
              )}
              {selectedEvent.guestRevisions.length === 0 ? (
                <p className="text-xs text-bark-muted">No guest revisions recorded yet.</p>
              ) : (
                <ul className="space-y-2">
                  {selectedEvent.guestRevisions.map((r) => (
                    <li key={r.id} className="text-xs flex items-start justify-between gap-2 pb-2 border-b border-sand/60 dark:border-[#2d3b33] last:border-0 last:pb-0">
                      <div>
                        <span className="font-semibold">{r.previousCount} → {r.newCount} guests</span>
                        <span className="text-bark-muted ml-2">{r.reason}</span>
                      </div>
                      <span className="text-[11px] text-bark-muted whitespace-nowrap">
                        {formatDisplayDate(r.date, settings.dateFormat)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Linked Records */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-bark dark:text-cream">Linked Menu Proposals</h3>
                <button
                  type="button"
                  onClick={() => navigate(`/proposals?event=${selectedEvent.id}&new=1`)}
                  className="text-xs text-terracotta font-medium hover:underline no-print"
                >
                  + Compose Proposal
                </button>
              </div>
              {proposals.filter((p) => p.eventId === selectedEvent.id && !p.archived).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate(`/proposals?select=${p.id}`)}
                  className="w-full text-left p-3 rounded-xl border border-sand dark:border-[#2d3b33] hover:border-terracotta/50 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-mono text-forest dark:text-emerald-300">{p.refId} · {p.mealSlot}</div>
                    <div className="text-sm font-medium">{p.selectedDishes.length} dishes · {formatINR(p.totalAmount)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={p.status} />
                    <ArrowRight className="h-3.5 w-3.5 text-bark-muted" />
                  </div>
                </button>
              ))}

              <div className="flex items-center justify-between pt-2">
                <h3 className="text-sm font-semibold text-bark dark:text-cream">Linked Kitchen Tasks</h3>
                <span className="text-xs text-bark-muted">
                  {kitchenTasks.filter((t) => t.eventId === selectedEvent.id && !t.archived).length} batch(es)
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <h3 className="text-sm font-semibold text-bark dark:text-cream">Linked Invoices</h3>
                <button
                  type="button"
                  onClick={() => {
                    const inv = generateInvoiceFromEvent(selectedEvent.id);
                    if (inv) {
                      pushToast({ type: 'success', title: 'Draft invoice generated', description: `${inv.refId} created from approved proposals.` });
                      navigate(`/invoices?select=${inv.id}`);
                    }
                  }}
                  className="text-xs text-terracotta font-medium hover:underline no-print"
                >
                  + Generate Draft Invoice
                </button>
              </div>
              {invoices.filter((i) => i.eventId === selectedEvent.id).map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => navigate(`/invoices?select=${inv.id}`)}
                  className="w-full text-left p-3 rounded-xl border border-sand dark:border-[#2d3b33] hover:border-terracotta/50 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-mono text-forest dark:text-emerald-300">{inv.refId}</div>
                    <div className="text-sm font-medium">{formatINR(inv.totalPayable)} · {formatINR(inv.balanceAmount)} due</div>
                  </div>
                  <StatusBadge status={inv.status} />
                </button>
              ))}
            </div>
          </div>
        )}
      </Drawer>

      {/* CREATE / EDIT EVENT MODAL */}
      <Modal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title={editingEvent ? `Edit Event — ${editingEvent.refId}` : 'New Catering Event'}
        subtitle="Dates, venue, initial guest count, meal slots and dietary notes."
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setEventModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-sand dark:border-[#2d3b33]">
              Cancel
            </button>
            <button type="submit" form="event-form" className="px-4 py-2 rounded-xl text-sm font-medium bg-terracotta text-white hover:bg-terracotta-dark">
              {editingEvent ? 'Save Changes' : 'Create Event'}
            </button>
          </>
        }
      >
        <form id="event-form" onSubmit={handleSaveEvent} className="space-y-4">
          {evError && (
            <div className="p-3 rounded-xl bg-clay-red-soft text-clay-red text-xs font-medium">{evError}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-xs font-medium">
              Client *
              <select
                value={evForm.clientId}
                onChange={(e) => setEvForm({ ...evForm, clientId: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              >
                <option value="">Select client...</option>
                {clients.filter((c) => !c.archived).map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.city})</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Event Type
              <select
                value={evForm.eventType}
                onChange={(e) => setEvForm({ ...evForm, eventType: e.target.value as CateringEvent['eventType'] })}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              >
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
          </div>
          <label className="block text-xs font-medium">
            Event Title *
            <input
              type="text"
              value={evForm.title}
              onChange={(e) => setEvForm({ ...evForm, title: e.target.value })}
              placeholder="e.g. Ramanathan Wedding Muhurtham Lunch"
              className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block text-xs font-medium">
              Event Date *
              <input
                type="date"
                value={evForm.eventDate}
                onChange={(e) => setEvForm({ ...evForm, eventDate: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              />
            </label>
            <label className="block text-xs font-medium">
              Start Time
              <input
                type="time"
                value={evForm.startTime}
                onChange={(e) => setEvForm({ ...evForm, startTime: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              />
            </label>
            <label className="block text-xs font-medium">
              End Time
              <input
                type="time"
                value={evForm.endTime}
                onChange={(e) => setEvForm({ ...evForm, endTime: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block text-xs font-medium sm:col-span-2">
              Venue *
              <input
                type="text"
                value={evForm.venue}
                onChange={(e) => setEvForm({ ...evForm, venue: e.target.value })}
                placeholder="Marriage hall, hotel or residence address"
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              />
            </label>
            <label className="block text-xs font-medium">
              City
              <input
                type="text"
                value={evForm.city}
                onChange={(e) => setEvForm({ ...evForm, city: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block text-xs font-medium">
              Guest Count *
              <input
                type="number"
                min={1}
                value={evForm.guestCount}
                onChange={(e) => setEvForm({ ...evForm, guestCount: Number(e.target.value) })}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              />
            </label>
            <label className="block text-xs font-medium">
              Kitchen Branch
              <select
                value={evForm.branchId}
                onChange={(e) => setEvForm({ ...evForm, branchId: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              >
                {branches.map((b) => <option key={b.id} value={b.id}>{b.city}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Status
              <select
                value={evForm.status}
                onChange={(e) => setEvForm({ ...evForm, status: e.target.value as EventStatus })}
                className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
              >
                {EVENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
          </div>
          <div>
            <span className="block text-xs font-medium mb-1.5">Meal Slots *</span>
            <div className="flex flex-wrap gap-2">
              {MEAL_SLOTS.map((slot) => {
                const active = evForm.mealSlots.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() =>
                      setEvForm((f) => ({
                        ...f,
                        mealSlots: active
                          ? f.mealSlots.filter((s) => s !== slot)
                          : [...f.mealSlots, slot],
                      }))
                    }
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                      active
                        ? 'bg-forest text-cream border-forest'
                        : 'border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]'
                    )}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="block text-xs font-medium">
            Dietary Requests & Notes (record-only, no allergen-free guarantee)
            <textarea
              rows={2}
              value={evForm.dietaryRequests}
              onChange={(e) => setEvForm({ ...evForm, dietaryRequests: e.target.value })}
              placeholder="e.g. Separate Jain counter, mild spice, banana leaf service"
              className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
            />
          </label>
        </form>
      </Modal>

      {/* CREATE / EDIT CLIENT MODAL */}
      <Modal
        open={clientModalOpen}
        onClose={() => setClientModalOpen(false)}
        title={editingClient ? `Edit Client — ${editingClient.refId}` : 'Add New Client'}
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setClientModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-sand dark:border-[#2d3b33]">
              Cancel
            </button>
            <button type="submit" form="client-form" className="px-4 py-2 rounded-xl text-sm font-medium bg-forest text-cream hover:bg-forest-mid">
              Save Client
            </button>
          </>
        }
      >
        <form id="client-form" onSubmit={handleSaveClient} className="space-y-3.5">
          {clError && <div className="p-2.5 rounded-xl bg-clay-red-soft text-clay-red text-xs font-medium">{clError}</div>}
          <label className="block text-xs font-medium">
            Contact / Family Name *
            <input type="text" value={clForm.name} onChange={(e) => setClForm({ ...clForm, name: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium">
              Company / Org (optional)
              <input type="text" value={clForm.company} onChange={(e) => setClForm({ ...clForm, company: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Client Type
              <select value={clForm.clientType} onChange={(e) => setClForm({ ...clForm, clientType: e.target.value as Client['clientType'] })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                <option value="Wedding / Family">Wedding / Family</option>
                <option value="Corporate">Corporate</option>
                <option value="Institutional">Institutional</option>
                <option value="Social">Social</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium">
              Phone *
              <input type="text" value={clForm.phone} onChange={(e) => setClForm({ ...clForm, phone: e.target.value })} placeholder="+91 98400 00000" className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Email
              <input type="email" value={clForm.email} onChange={(e) => setClForm({ ...clForm, email: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="block text-xs font-medium">
              City
              <input type="text" value={clForm.city} onChange={(e) => setClForm({ ...clForm, city: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium col-span-2">
              Address
              <input type="text" value={clForm.address} onChange={(e) => setClForm({ ...clForm, address: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
          </div>
        </form>
      </Modal>
    </div>
  );
};
