import { create } from 'zustand';
import { format } from 'date-fns';
import type {
  ActivityLog,
  AppSettings,
  CateringEvent,
  Client,
  DishRecipe,
  EventStatus,
  IngredientBatch,
  Invoice,
  InvoiceExtraLine,
  KitchenTask,
  MenuProposal,
  ModuleKey,
  PaymentEntry,
  PurchaseOrder,
  PurchaseOrderLine,
  RoleId,
  StockMovement,
  StoreData,
  ToastMessage,
} from '@/types';
import { createSeedData, SCHEMA_VERSION } from '@/data/seed';
import { getRoleMeta } from '@/config/roles';
import { generateId, nextRefId, roundCurrency } from '@/utils/format';
import {
  computeInvoiceTotals,
  computeProposalTotals,
  computePurchaseOrderTotals,
  computeRecipeCostPerServing,
  deriveIngredientStatus,
  deriveInvoiceStatus,
} from '@/utils/calculations';

const STORAGE_KEY = 'leo-caterpro-state-v1';

function loadInitialData(): StoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    if (
      parsed &&
      parsed.schemaVersion === SCHEMA_VERSION &&
      Array.isArray(parsed.events) &&
      Array.isArray(parsed.dishes) &&
      parsed.settings
    ) {
      return parsed as StoreData;
    }
    return createSeedData();
  } catch {
    return createSeedData();
  }
}

function persistData(data: StoreData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function makeLog(
  role: RoleId,
  module: ModuleKey | 'system',
  action: string,
  entityRef: string,
  summary: string
): ActivityLog {
  const meta = getRoleMeta(role);
  return {
    id: generateId('act'),
    timestamp: new Date().toISOString(),
    actor: meta.personaName,
    role,
    module,
    action,
    entityRef,
    summary,
  };
}

interface CaterStore extends StoreData {
  toasts: ToastMessage[];
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Settings / session
  updateSettings: (patch: Partial<AppSettings>) => void;
  setRole: (role: RoleId) => void;
  setBranchFilter: (branchId: string | 'all') => void;
  toggleTheme: () => void;

  // Clients
  saveClient: (client: Omit<Client, 'id' | 'refId' | 'createdAt' | 'updatedAt'> & { id?: string; refId?: string }) => Client;
  toggleArchiveClient: (id: string) => void;

  // Events
  saveEvent: (event: Omit<CateringEvent, 'id' | 'refId' | 'createdAt' | 'updatedAt' | 'initialGuestCount' | 'guestRevisions'> & { id?: string; refId?: string }) => CateringEvent;
  reviseGuestCount: (eventId: string, newCount: number, reason: string) => void;
  updateEventStatus: (eventId: string, status: EventStatus, note?: string) => void;
  toggleArchiveEvent: (id: string) => void;
  duplicateEvent: (id: string) => CateringEvent | null;

  // Dishes
  saveDish: (dish: Omit<DishRecipe, 'id' | 'refId' | 'createdAt' | 'updatedAt' | 'costPerServing'> & { id?: string; refId?: string }) => DishRecipe;
  toggleArchiveDish: (id: string) => void;
  duplicateDish: (id: string) => DishRecipe | null;

  // Proposals
  saveProposal: (proposal: Omit<MenuProposal, 'id' | 'refId' | 'createdAt' | 'updatedAt' | 'subtotal' | 'taxAmount' | 'totalAmount'> & { id?: string; refId?: string; advancePercent?: number }) => MenuProposal;
  updateProposalStatus: (id: string, status: MenuProposal['status'], note?: string, approver?: string) => void;
  toggleArchiveProposal: (id: string) => void;
  duplicateProposal: (id: string) => MenuProposal | null;

  // Ingredients & Stock
  saveIngredient: (item: Omit<IngredientBatch, 'id' | 'refId' | 'createdAt' | 'updatedAt' | 'status'> & { id?: string; refId?: string }) => IngredientBatch;
  recordStockMovement: (params: {
    ingredientId: string;
    type: StockMovement['type'];
    quantity: number;
    referenceType: StockMovement['referenceType'];
    referenceRef: string;
    note: string;
  }) => { ok: boolean; error?: string };
  toggleArchiveIngredient: (id: string) => void;

  // Purchase Orders
  createPurchaseOrder: (params: {
    supplierId: string;
    branchId: string;
    eventId?: string;
    expectedDate: string;
    lines: Omit<PurchaseOrderLine, 'receivedQty'>[];
    notes?: string;
  }) => PurchaseOrder;
  updatePOStatus: (id: string, status: PurchaseOrder['status']) => void;
  receivePurchaseOrder: (poId: string, receivedMap: Record<string, number>) => void;

  // Kitchen & Dispatch
  saveKitchenTask: (task: Omit<KitchenTask, 'id' | 'refId' | 'createdAt' | 'updatedAt'> & { id?: string; refId?: string }) => KitchenTask;
  updateKitchenTaskStatus: (id: string, status: KitchenTask['status'], preparedCount?: number) => void;
  toggleKitchenChecklist: (taskId: string, checkId: string) => void;
  generateKitchenTasksFromProposal: (proposalId: string) => number;
  toggleArchiveKitchenTask: (id: string) => void;

  // Invoices & Reconciliation
  generateInvoiceFromEvent: (eventId: string) => Invoice | null;
  saveInvoice: (inv: Omit<Invoice, 'id' | 'refId' | 'createdAt' | 'updatedAt' | 'extrasTotal' | 'taxAmount' | 'totalPayable' | 'depositAmount' | 'paidAmount' | 'balanceAmount'> & { id?: string; refId?: string }) => Invoice;
  addInvoiceExtra: (invoiceId: string, extra: Omit<InvoiceExtraLine, 'id' | 'amount'>) => void;
  removeInvoiceExtra: (invoiceId: string, extraId: string) => void;
  recordInvoicePayment: (invoiceId: string, payment: Omit<PaymentEntry, 'id' | 'refId' | 'recordedBy'>) => { ok: boolean; error?: string };
  updateInvoiceStatus: (invoiceId: string, status: Invoice['status']) => void;

  // Data management
  exportBackupData: () => StoreData;
  restoreBackupData: (payload: unknown) => { ok: boolean; error?: string };
  resetDemoData: () => void;
}

const initial = loadInitialData();

function extractData(s: CaterStore): StoreData {
  return {
    schemaVersion: SCHEMA_VERSION,
    clients: s.clients,
    events: s.events,
    dishes: s.dishes,
    proposals: s.proposals,
    ingredients: s.ingredients,
    stockMovements: s.stockMovements,
    purchaseOrders: s.purchaseOrders,
    kitchenTasks: s.kitchenTasks,
    invoices: s.invoices,
    branches: s.branches,
    staff: s.staff,
    suppliers: s.suppliers,
    activityLog: s.activityLog,
    settings: s.settings,
  };
}

export const useCaterStore = create<CaterStore>((set, get) => ({
  ...initial,
  toasts: [],
  globalSearch: '',

  setGlobalSearch: (q) => set({ globalSearch: q }),

  pushToast: (toast) => {
    const id = generateId('tst');
    set((s) => ({ toasts: [...s.toasts.slice(-4), { ...toast, id }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3800);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  updateSettings: (patch) => {
    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        settings: { ...s.settings, ...patch },
        activityLog: [
          makeLog(s.settings.activeRole, 'settings', 'Settings Updated', 'SETTINGS', 'Updated application settings and preferences.'),
          ...s.activityLog,
        ].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  setRole: (role) => {
    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        settings: { ...s.settings, activeRole: role },
      };
      persistData(next);
      return next;
    });
    const meta = getRoleMeta(role);
    get().pushToast({
      type: 'info',
      title: `Switched role: ${meta.label}`,
      description: `Demo view active as ${meta.personaName} (frontend simulation only).`,
    });
  },

  setBranchFilter: (branchId) => {
    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        settings: { ...s.settings, activeBranchId: branchId },
      };
      persistData(next);
      return next;
    });
  },

  toggleTheme: () => {
    const current = get().settings.theme;
    const nextTheme = current === 'light' ? 'dark' : 'light';
    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        settings: { ...s.settings, theme: nextTheme },
      };
      persistData(next);
      return next;
    });
  },

  saveClient: (input) => {
    const state = get();
    const now = new Date().toISOString();
    let saved: Client;
    if (input.id) {
      const existing = state.clients.find((c) => c.id === input.id);
      saved = {
        ...existing!,
        ...input,
        id: input.id,
        refId: input.refId ?? existing?.refId ?? nextRefId(state.settings.refPrefixes.client, state.clients.map((c) => c.refId)),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          clients: s.clients.map((c) => (c.id === saved.id ? saved : c)),
          activityLog: [makeLog(s.settings.activeRole, 'events', 'Client Updated', saved.refId, `Updated client ${saved.name}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    } else {
      saved = {
        ...input,
        id: generateId('cl'),
        refId: nextRefId(state.settings.refPrefixes.client, state.clients.map((c) => c.refId)),
        createdAt: now,
        updatedAt: now,
      };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          clients: [saved, ...s.clients],
          activityLog: [makeLog(s.settings.activeRole, 'events', 'Client Created', saved.refId, `Added new client ${saved.name}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    }
    return saved;
  },

  toggleArchiveClient: (id) => {
    set((s) => {
      const target = s.clients.find((c) => c.id === id);
      if (!target) return s;
      const archived = !target.archived;
      const next: StoreData = {
        ...extractData(s),
        clients: s.clients.map((c) => (c.id === id ? { ...c, archived, updatedAt: new Date().toISOString() } : c)),
        activityLog: [makeLog(s.settings.activeRole, 'events', archived ? 'Client Archived' : 'Client Restored', target.refId, `${archived ? 'Archived' : 'Restored'} ${target.name}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  saveEvent: (input) => {
    const state = get();
    const now = new Date().toISOString();
    let saved: CateringEvent;
    if (input.id) {
      const existing = state.events.find((e) => e.id === input.id)!;
      saved = {
        ...existing,
        ...input,
        id: input.id,
        refId: existing.refId,
        initialGuestCount: existing.initialGuestCount,
        guestRevisions: existing.guestRevisions,
        createdAt: existing.createdAt,
        updatedAt: now,
      };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          events: s.events.map((e) => (e.id === saved.id ? saved : e)),
          activityLog: [makeLog(s.settings.activeRole, 'events', 'Event Updated', saved.refId, `Updated event ${saved.title}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    } else {
      saved = {
        ...input,
        id: generateId('ev'),
        refId: nextRefId(state.settings.refPrefixes.event, state.events.map((e) => e.refId)),
        initialGuestCount: input.guestCount,
        guestRevisions: [],
        createdAt: now,
        updatedAt: now,
      };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          events: [saved, ...s.events],
          activityLog: [makeLog(s.settings.activeRole, 'events', 'Event Created', saved.refId, `Created event ${saved.title} for ${saved.guestCount} guests.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    }
    return saved;
  },

  reviseGuestCount: (eventId, newCount, reason) => {
    const safeCount = Math.max(1, Math.round(newCount));
    set((s) => {
      const ev = s.events.find((e) => e.id === eventId);
      if (!ev) return s;
      const meta = getRoleMeta(s.settings.activeRole);
      const rev = {
        id: generateId('gr'),
        date: format(new Date(), 'yyyy-MM-dd'),
        previousCount: ev.guestCount,
        newCount: safeCount,
        reason: reason.trim() || 'Client RSVP adjustment',
        updatedBy: meta.personaName,
      };
      const updatedEvent: CateringEvent = {
        ...ev,
        guestCount: safeCount,
        guestRevisions: [...ev.guestRevisions, rev],
        updatedAt: new Date().toISOString(),
      };
      // Sync Draft/Sent proposals linked to this event
      const updatedProposals = s.proposals.map((p) => {
        if (p.eventId === eventId && ['Draft', 'Sent', 'Revision Requested'].includes(p.status)) {
          const totals = computeProposalTotals({
            servings: safeCount,
            pricePerGuest: p.pricePerGuest,
            serviceCost: p.serviceCost,
            discountPercent: p.discountPercent,
            taxRatePercent: p.taxRatePercent,
          });
          return {
            ...p,
            servings: safeCount,
            selectedDishes: p.selectedDishes.map((d) => ({ ...d, servings: safeCount })),
            subtotal: totals.subtotal,
            taxAmount: totals.taxAmount,
            totalAmount: totals.totalAmount,
            updatedAt: new Date().toISOString(),
          };
        }
        return p;
      });

      const next: StoreData = {
        ...extractData(s),
        events: s.events.map((e) => (e.id === eventId ? updatedEvent : e)),
        proposals: updatedProposals,
        activityLog: [
          makeLog(s.settings.activeRole, 'events', 'Guest Count Revised', ev.refId, `Revised ${ev.title} from ${ev.guestCount} to ${safeCount} guests (${rev.reason}).`),
          ...s.activityLog,
        ].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  updateEventStatus: (eventId, status, note) => {
    set((s) => {
      const ev = s.events.find((e) => e.id === eventId);
      if (!ev) return s;
      const next: StoreData = {
        ...extractData(s),
        events: s.events.map((e) => (e.id === eventId ? { ...e, status, updatedAt: new Date().toISOString() } : e)),
        activityLog: [
          makeLog(s.settings.activeRole, 'events', 'Status Changed', ev.refId, `${ev.title}: ${ev.status} → ${status}${note ? ` (${note})` : ''}.`),
          ...s.activityLog,
        ].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  toggleArchiveEvent: (id) => {
    set((s) => {
      const target = s.events.find((e) => e.id === id);
      if (!target) return s;
      const archived = !target.archived;
      const next: StoreData = {
        ...extractData(s),
        events: s.events.map((e) => (e.id === id ? { ...e, archived, updatedAt: new Date().toISOString() } : e)),
        activityLog: [makeLog(s.settings.activeRole, 'events', archived ? 'Event Archived' : 'Event Restored', target.refId, `${archived ? 'Archived' : 'Restored'} ${target.title}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  duplicateEvent: (id) => {
    const state = get();
    const src = state.events.find((e) => e.id === id);
    if (!src) return null;
    const copy: CateringEvent = {
      ...src,
      id: generateId('ev'),
      refId: nextRefId(state.settings.refPrefixes.event, state.events.map((e) => e.refId)),
      title: `${src.title} (Copy)`,
      status: 'Inquiry',
      initialGuestCount: src.guestCount,
      guestRevisions: [],
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        events: [copy, ...s.events],
        activityLog: [makeLog(s.settings.activeRole, 'events', 'Event Duplicated', copy.refId, `Duplicated from ${src.refId}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
    return copy;
  },

  saveDish: (input) => {
    const state = get();
    const now = new Date().toISOString();
    const costPerServing = computeRecipeCostPerServing(input.ingredients, input.baseServings);
    let saved: DishRecipe;
    if (input.id) {
      const existing = state.dishes.find((d) => d.id === input.id)!;
      saved = { ...existing, ...input, id: input.id, refId: existing.refId, costPerServing, updatedAt: now };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          dishes: s.dishes.map((d) => (d.id === saved.id ? saved : d)),
          activityLog: [makeLog(s.settings.activeRole, 'menus', 'Recipe Updated', saved.refId, `Updated recipe ${saved.name} (cost ₹${costPerServing}/srv).`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    } else {
      saved = {
        ...input,
        id: generateId('dsh'),
        refId: nextRefId(state.settings.refPrefixes.dish, state.dishes.map((d) => d.refId)),
        costPerServing,
        createdAt: now,
        updatedAt: now,
      };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          dishes: [saved, ...s.dishes],
          activityLog: [makeLog(s.settings.activeRole, 'menus', 'Recipe Created', saved.refId, `Added recipe ${saved.name}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    }
    return saved;
  },

  toggleArchiveDish: (id) => {
    set((s) => {
      const target = s.dishes.find((d) => d.id === id);
      if (!target) return s;
      const archived = !target.archived;
      const next: StoreData = {
        ...extractData(s),
        dishes: s.dishes.map((d) => (d.id === id ? { ...d, archived, status: archived ? 'Archived' : 'Active', updatedAt: new Date().toISOString() } : d)),
        activityLog: [makeLog(s.settings.activeRole, 'menus', archived ? 'Recipe Archived' : 'Recipe Restored', target.refId, `${archived ? 'Archived' : 'Restored'} ${target.name}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  duplicateDish: (id) => {
    const state = get();
    const src = state.dishes.find((d) => d.id === id);
    if (!src) return null;
    const copy: DishRecipe = {
      ...src,
      id: generateId('dsh'),
      refId: nextRefId(state.settings.refPrefixes.dish, state.dishes.map((d) => d.refId)),
      name: `${src.name} (Copy)`,
      status: 'Draft',
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        dishes: [copy, ...s.dishes],
        activityLog: [makeLog(s.settings.activeRole, 'menus', 'Recipe Duplicated', copy.refId, `Duplicated from ${src.refId}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
    return copy;
  },

  saveProposal: (input) => {
    const state = get();
    const now = new Date().toISOString();
    const totals = computeProposalTotals({
      servings: input.servings,
      pricePerGuest: input.pricePerGuest,
      serviceCost: input.serviceCost,
      discountPercent: input.discountPercent,
      taxRatePercent: input.taxRatePercent,
      advancePercent: input.advancePercent,
    });
    const advanceAmount = input.advancePercent !== undefined ? (totals.advanceAmount ?? 0) : input.advanceAmount;
    let saved: MenuProposal;
    if (input.id) {
      const existing = state.proposals.find((p) => p.id === input.id)!;
      saved = {
        ...existing,
        ...input,
        id: input.id,
        refId: existing.refId,
        subtotal: totals.subtotal,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        advanceAmount,
        version: existing.status === 'Revision Requested' ? existing.version + 1 : existing.version,
        updatedAt: now,
      };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          proposals: s.proposals.map((p) => (p.id === saved.id ? saved : p)),
          activityLog: [makeLog(s.settings.activeRole, 'proposals', 'Proposal Updated', saved.refId, `Updated menu proposal for ${saved.eventTitle}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    } else {
      saved = {
        ...input,
        id: generateId('prp'),
        refId: nextRefId(state.settings.refPrefixes.proposal, state.proposals.map((p) => p.refId)),
        subtotal: totals.subtotal,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        advanceAmount,
        createdAt: now,
        updatedAt: now,
      };
      set((s) => {
        const updatedEvents = s.events.map((e) =>
          e.id === saved.eventId && e.status === 'Inquiry' ? { ...e, status: 'Quoted' as const, updatedAt: now } : e
        );
        const next: StoreData = {
          ...extractData(s),
          proposals: [saved, ...s.proposals],
          events: updatedEvents,
          activityLog: [makeLog(s.settings.activeRole, 'proposals', 'Proposal Created', saved.refId, `Created quote snapshot for ${saved.eventTitle}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    }
    return saved;
  },

  updateProposalStatus: (id, status, note, approver) => {
    set((s) => {
      const target = s.proposals.find((p) => p.id === id);
      if (!target) return s;
      const now = new Date().toISOString();
      const updated: MenuProposal = {
        ...target,
        status,
        approvalNote: note ?? target.approvalNote,
        approvalBy: approver ?? (status === 'Approved' ? getRoleMeta(s.settings.activeRole).personaName : target.approvalBy),
        approvalDate: status === 'Approved' ? format(new Date(), 'yyyy-MM-dd') : target.approvalDate,
        updatedAt: now,
      };
      // Approving a proposal auto-confirms an Inquiry/Quoted event
      const updatedEvents =
        status === 'Approved'
          ? s.events.map((e) =>
              e.id === target.eventId && ['Inquiry', 'Quoted'].includes(e.status)
                ? { ...e, status: 'Confirmed' as const, updatedAt: now }
                : e
            )
          : s.events;
      const next: StoreData = {
        ...extractData(s),
        proposals: s.proposals.map((p) => (p.id === id ? updated : p)),
        events: updatedEvents,
        activityLog: [makeLog(s.settings.activeRole, 'proposals', `Proposal ${status}`, target.refId, `${target.eventTitle} (${target.mealSlot}) marked ${status}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  toggleArchiveProposal: (id) => {
    set((s) => {
      const target = s.proposals.find((p) => p.id === id);
      if (!target) return s;
      const archived = !target.archived;
      const next: StoreData = {
        ...extractData(s),
        proposals: s.proposals.map((p) => (p.id === id ? { ...p, archived, updatedAt: new Date().toISOString() } : p)),
        activityLog: [makeLog(s.settings.activeRole, 'proposals', archived ? 'Proposal Archived' : 'Proposal Restored', target.refId, `${archived ? 'Archived' : 'Restored'} ${target.refId}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  duplicateProposal: (id) => {
    const state = get();
    const src = state.proposals.find((p) => p.id === id);
    if (!src) return null;
    const copy: MenuProposal = {
      ...src,
      id: generateId('prp'),
      refId: nextRefId(state.settings.refPrefixes.proposal, state.proposals.map((p) => p.refId)),
      status: 'Draft',
      version: src.version + 1,
      approvalDate: undefined,
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        proposals: [copy, ...s.proposals],
        activityLog: [makeLog(s.settings.activeRole, 'proposals', 'Proposal Duplicated', copy.refId, `Revision cloned from ${src.refId}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
    return copy;
  },

  saveIngredient: (input) => {
    const state = get();
    const now = new Date().toISOString();
    const status = deriveIngredientStatus(input, state.settings.expiryWarningDays);
    let saved: IngredientBatch;
    if (input.id) {
      const existing = state.ingredients.find((i) => i.id === input.id)!;
      saved = { ...existing, ...input, id: input.id, refId: existing.refId, status, updatedAt: now };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          ingredients: s.ingredients.map((i) => (i.id === saved.id ? saved : i)),
          activityLog: [makeLog(s.settings.activeRole, 'ingredients', 'Batch Updated', saved.refId, `Updated ${saved.name} (${saved.batchCode}).`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    } else {
      saved = {
        ...input,
        id: generateId('ing'),
        refId: nextRefId(state.settings.refPrefixes.ingredient, state.ingredients.map((i) => i.refId)),
        status,
        createdAt: now,
        updatedAt: now,
      };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          ingredients: [saved, ...s.ingredients],
          activityLog: [makeLog(s.settings.activeRole, 'ingredients', 'Batch Added', saved.refId, `Added batch ${saved.batchCode} for ${saved.name}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    }
    return saved;
  },

  recordStockMovement: ({ ingredientId, type, quantity, referenceType, referenceRef, note }) => {
    const state = get();
    const ing = state.ingredients.find((i) => i.id === ingredientId);
    if (!ing) return { ok: false, error: 'Ingredient batch not found.' };
    const absQty = Math.abs(quantity);
    if (absQty <= 0) return { ok: false, error: 'Quantity must be greater than zero.' };

    let nextOnHand = ing.onHandQty;
    let nextReserved = ing.reservedQty;
    let signedQty = absQty;

    switch (type) {
      case 'Receipt':
        nextOnHand = roundCurrency(ing.onHandQty + absQty);
        signedQty = absQty;
        break;
      case 'Reservation':
        if (ing.onHandQty - ing.reservedQty < absQty) {
          return { ok: false, error: `Only ${roundCurrency(ing.onHandQty - ing.reservedQty)} ${ing.unit} available to reserve.` };
        }
        nextReserved = roundCurrency(ing.reservedQty + absQty);
        signedQty = -absQty;
        break;
      case 'Release':
        nextReserved = roundCurrency(Math.max(0, ing.reservedQty - absQty));
        signedQty = absQty;
        break;
      case 'Consumption':
      case 'Wastage':
        if (ing.onHandQty < absQty) {
          return { ok: false, error: `Insufficient stock on hand (${ing.onHandQty} ${ing.unit}).` };
        }
        nextOnHand = roundCurrency(ing.onHandQty - absQty);
        nextReserved = roundCurrency(Math.max(0, ing.reservedQty - Math.min(ing.reservedQty, absQty)));
        signedQty = -absQty;
        break;
      case 'Adjustment':
        nextOnHand = roundCurrency(Math.max(0, ing.onHandQty + quantity));
        signedQty = quantity;
        break;
    }

    const updatedIng: IngredientBatch = {
      ...ing,
      onHandQty: nextOnHand,
      reservedQty: nextReserved,
      status: deriveIngredientStatus({ ...ing, onHandQty: nextOnHand, reservedQty: nextReserved }, state.settings.expiryWarningDays),
      updatedAt: new Date().toISOString(),
    };

    const mv: StockMovement = {
      id: generateId('sm'),
      date: format(new Date(), 'yyyy-MM-dd'),
      ingredientId: ing.id,
      ingredientName: ing.name,
      batchCode: ing.batchCode,
      type,
      quantity: signedQty,
      unit: ing.unit,
      referenceType,
      referenceRef,
      note,
      actor: getRoleMeta(state.settings.activeRole).personaName,
    };

    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        ingredients: s.ingredients.map((i) => (i.id === ing.id ? updatedIng : i)),
        stockMovements: [mv, ...s.stockMovements],
        activityLog: [makeLog(s.settings.activeRole, 'ingredients', `Stock ${type}`, ing.refId, `${ing.name}: ${signedQty > 0 ? '+' : ''}${signedQty} ${ing.unit} (${note}).`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
    return { ok: true };
  },

  toggleArchiveIngredient: (id) => {
    set((s) => {
      const target = s.ingredients.find((i) => i.id === id);
      if (!target) return s;
      const archived = !target.archived;
      const next: StoreData = {
        ...extractData(s),
        ingredients: s.ingredients.map((i) => (i.id === id ? { ...i, archived, updatedAt: new Date().toISOString() } : i)),
        activityLog: [makeLog(s.settings.activeRole, 'ingredients', archived ? 'Batch Archived' : 'Batch Restored', target.refId, `${archived ? 'Archived' : 'Restored'} ${target.batchCode}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  createPurchaseOrder: ({ supplierId, branchId, eventId, expectedDate, lines, notes }) => {
    const state = get();
    const supplier = state.suppliers.find((sp) => sp.id === supplierId);
    const event = eventId ? state.events.find((e) => e.id === eventId) : undefined;
    const poLines: PurchaseOrderLine[] = lines.map((l) => ({ ...l, receivedQty: 0 }));
    const totals = computePurchaseOrderTotals(poLines, state.settings.defaultTaxRate);
    const now = new Date().toISOString();
    const po: PurchaseOrder = {
      id: generateId('po'),
      refId: nextRefId(state.settings.refPrefixes.po, state.purchaseOrders.map((p) => p.refId)),
      supplierId,
      supplierName: supplier?.name ?? 'Unknown Supplier',
      eventId,
      eventRef: event?.refId,
      branchId,
      orderDate: format(new Date(), 'yyyy-MM-dd'),
      expectedDate,
      lines: poLines,
      ...totals,
      taxPercent: state.settings.defaultTaxRate,
      status: 'Ordered',
      notes,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        purchaseOrders: [po, ...s.purchaseOrders],
        activityLog: [makeLog(s.settings.activeRole, 'ingredients', 'PO Created', po.refId, `Ordered ${po.lines.length} item(s) from ${po.supplierName}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
    return po;
  },

  updatePOStatus: (id, status) => {
    set((s) => {
      const po = s.purchaseOrders.find((p) => p.id === id);
      if (!po) return s;
      const next: StoreData = {
        ...extractData(s),
        purchaseOrders: s.purchaseOrders.map((p) => (p.id === id ? { ...p, status, updatedAt: new Date().toISOString() } : p)),
        activityLog: [makeLog(s.settings.activeRole, 'ingredients', 'PO Status Updated', po.refId, `${po.refId} marked ${status}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  receivePurchaseOrder: (poId, receivedMap) => {
    const state = get();
    const po = state.purchaseOrders.find((p) => p.id === poId);
    if (!po) return;
    const now = new Date().toISOString();
    const actor = getRoleMeta(state.settings.activeRole).personaName;

    const updatedLines = po.lines.map((line) => {
      const addQty = Math.max(0, receivedMap[line.ingredientId] ?? 0);
      return {
        ...line,
        receivedQty: roundCurrency(Math.min(line.quantity, line.receivedQty + addQty)),
      };
    });

    const allDone = updatedLines.every((l) => l.receivedQty >= l.quantity);
    const anyDone = updatedLines.some((l) => l.receivedQty > 0);
    const newStatus: PurchaseOrder['status'] = allDone ? 'Received' : anyDone ? 'Partially Received' : po.status;

    const newMovements: StockMovement[] = [];
    const updatedIngredients = state.ingredients.map((ing) => {
      const addQty = Math.max(0, receivedMap[ing.id] ?? 0);
      if (addQty <= 0) return ing;
      const nextOnHand = roundCurrency(ing.onHandQty + addQty);
      newMovements.push({
        id: generateId('sm'),
        date: format(new Date(), 'yyyy-MM-dd'),
        ingredientId: ing.id,
        ingredientName: ing.name,
        batchCode: ing.batchCode,
        type: 'Receipt',
        quantity: addQty,
        unit: ing.unit,
        referenceType: 'PO',
        referenceRef: po.refId,
        note: `Received against ${po.refId}`,
        actor,
      });
      return {
        ...ing,
        onHandQty: nextOnHand,
        status: deriveIngredientStatus({ ...ing, onHandQty: nextOnHand }, state.settings.expiryWarningDays),
        updatedAt: now,
      };
    });

    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        ingredients: updatedIngredients,
        stockMovements: [...newMovements, ...s.stockMovements],
        purchaseOrders: s.purchaseOrders.map((p) => (p.id === poId ? { ...p, lines: updatedLines, status: newStatus, updatedAt: now } : p)),
        activityLog: [makeLog(s.settings.activeRole, 'ingredients', 'PO Received', po.refId, `${po.refId} marked ${newStatus} with ${newMovements.length} stock receipt(s).`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  saveKitchenTask: (input) => {
    const state = get();
    const now = new Date().toISOString();
    let saved: KitchenTask;
    if (input.id) {
      const existing = state.kitchenTasks.find((t) => t.id === input.id)!;
      saved = { ...existing, ...input, id: input.id, refId: existing.refId, updatedAt: now };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          kitchenTasks: s.kitchenTasks.map((t) => (t.id === saved.id ? saved : t)),
          activityLog: [makeLog(s.settings.activeRole, 'kitchen', 'Task Updated', saved.refId, `Updated kitchen task ${saved.dishBatch}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    } else {
      saved = {
        ...input,
        id: generateId('kt'),
        refId: nextRefId(state.settings.refPrefixes.kitchen, state.kitchenTasks.map((t) => t.refId)),
        createdAt: now,
        updatedAt: now,
      };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          kitchenTasks: [saved, ...s.kitchenTasks],
          activityLog: [makeLog(s.settings.activeRole, 'kitchen', 'Task Created', saved.refId, `Scheduled ${saved.dishBatch} for ${saved.eventTitle}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    }
    return saved;
  },

  updateKitchenTaskStatus: (id, status, preparedCount) => {
    set((s) => {
      const task = s.kitchenTasks.find((t) => t.id === id);
      if (!task) return s;
      const now = new Date().toISOString();
      const updatedTask: KitchenTask = {
        ...task,
        status,
        preparedCount: preparedCount !== undefined ? Math.max(0, preparedCount) : task.preparedCount,
        updatedAt: now,
      };
      const updatedEvents = s.events.map((e) => {
        if (e.id === task.eventId && status === 'Prepping' && e.status === 'Confirmed') {
          return { ...e, status: 'In Prep' as const, updatedAt: now };
        }
        return e;
      });
      const next: StoreData = {
        ...extractData(s),
        kitchenTasks: s.kitchenTasks.map((t) => (t.id === id ? updatedTask : t)),
        events: updatedEvents,
        activityLog: [makeLog(s.settings.activeRole, 'kitchen', 'Stage Updated', task.refId, `${task.dishBatch}: ${task.status} → ${status}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  toggleKitchenChecklist: (taskId, checkId) => {
    set((s) => {
      const actor = getRoleMeta(s.settings.activeRole).personaName;
      const next: StoreData = {
        ...extractData(s),
        kitchenTasks: s.kitchenTasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            updatedAt: new Date().toISOString(),
            checklist: t.checklist.map((c) =>
              c.id === checkId
                ? {
                    ...c,
                    checked: !c.checked,
                    checkedBy: !c.checked ? actor : undefined,
                    checkedAt: !c.checked ? new Date().toISOString() : undefined,
                  }
                : c
            ),
          };
        }),
      };
      persistData(next);
      return next;
    });
  },

  generateKitchenTasksFromProposal: (proposalId) => {
    const state = get();
    const proposal = state.proposals.find((p) => p.id === proposalId);
    if (!proposal) return 0;
    const ev = state.events.find((e) => e.id === proposal.eventId);
    if (!ev) return 0;
    const chef = state.staff.find((st) => st.role === 'chef' && st.active) ?? state.staff[0];
    const now = new Date().toISOString();

    const existingRefs = state.kitchenTasks.map((t) => t.refId);
    const created: KitchenTask[] = [];
    for (const item of proposal.selectedDishes) {
      const alreadyExists = state.kitchenTasks.some(
        (t) => t.eventId === ev.id && t.dishId === item.dishId && !t.archived
      );
      if (alreadyExists) continue;
      const refId = nextRefId(state.settings.refPrefixes.kitchen, [...existingRefs, ...created.map((c) => c.refId)]);
      created.push({
        id: generateId('kt'),
        refId,
        eventId: ev.id,
        eventTitle: ev.title,
        dishId: item.dishId,
        dishBatch: `${item.dishName} (${proposal.mealSlot})`,
        taskTitle: `Prep & cook ${item.servings} servings of ${item.dishName}`,
        stage: 'Prep',
        assignedStaffId: chef.id,
        assignedStaffName: chef.name,
        scheduledStart: `${ev.eventDate}T06:00:00`,
        scheduledEnd: `${ev.eventDate}T10:00:00`,
        targetCount: item.servings,
        preparedCount: 0,
        transportMode: 'Chafing Truck',
        vehicleOrTeam: 'Kitchen Team A',
        checklist: [
          { id: generateId('ck'), label: 'Ingredients weighed & portioned per recipe', checked: false },
          { id: generateId('ck'), label: 'Internal visual & cleanliness check completed', checked: false },
          { id: generateId('ck'), label: 'Taste & spice level verified by chef', checked: false },
          { id: generateId('ck'), label: 'Hotbox sealed & labelled for dispatch', checked: false },
        ],
        manualCheckNote: 'Generated from approved menu proposal. Manual check only; no certification claim.',
        status: 'Queued',
        createdAt: now,
        updatedAt: now,
      });
    }
    if (created.length > 0) {
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          kitchenTasks: [...created, ...s.kitchenTasks],
          activityLog: [makeLog(s.settings.activeRole, 'kitchen', 'Batch Tasks Generated', proposal.refId, `Generated ${created.length} kitchen batch task(s) from ${proposal.refId}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    }
    return created.length;
  },

  toggleArchiveKitchenTask: (id) => {
    set((s) => {
      const target = s.kitchenTasks.find((t) => t.id === id);
      if (!target) return s;
      const archived = !target.archived;
      const next: StoreData = {
        ...extractData(s),
        kitchenTasks: s.kitchenTasks.map((t) => (t.id === id ? { ...t, archived, updatedAt: new Date().toISOString() } : t)),
      };
      persistData(next);
      return next;
    });
  },

  generateInvoiceFromEvent: (eventId) => {
    const state = get();
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) return null;
    const approved = state.proposals.filter((p) => p.eventId === eventId && p.status === 'Approved' && !p.archived);
    const contractedAmount = roundCurrency(
      approved.reduce((sum, p) => sum + (p.totalAmount - p.taxAmount), 0)
    );
    const estPurchaseCosts = roundCurrency(
      approved.reduce(
        (sum, p) => sum + p.selectedDishes.reduce((ds, d) => ds + d.unitCostSnapshot * d.servings, 0),
        0
      )
    );
    const totals = computeInvoiceTotals({
      contractedAmount,
      extras: [],
      discountAmount: 0,
      taxRatePercent: state.settings.defaultTaxRate,
      payments: [],
    });
    const now = new Date().toISOString();
    const invoice: Invoice = {
      id: generateId('inv'),
      refId: nextRefId(state.settings.refPrefixes.invoice, state.invoices.map((i) => i.refId)),
      eventId: ev.id,
      eventTitle: ev.title,
      clientId: ev.clientId,
      clientName: ev.clientName,
      proposalId: approved[0]?.id,
      proposalRef: approved[0]?.refId,
      branchId: ev.branchId,
      issueDate: format(new Date(), 'yyyy-MM-dd'),
      dueDate: ev.eventDate,
      contractedAmount,
      extras: [],
      extrasTotal: 0,
      purchaseCosts: estPurchaseCosts,
      discountAmount: 0,
      taxRatePercent: state.settings.defaultTaxRate,
      taxAmount: totals.taxAmount,
      totalPayable: totals.totalPayable,
      depositAmount: 0,
      paidAmount: 0,
      balanceAmount: totals.balanceAmount,
      payments: [],
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
    };
    set((s) => {
      const next: StoreData = {
        ...extractData(s),
        invoices: [invoice, ...s.invoices],
        activityLog: [makeLog(s.settings.activeRole, 'invoices', 'Draft Invoice Created', invoice.refId, `Created invoice draft for ${ev.title}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
    return invoice;
  },

  saveInvoice: (input) => {
    const state = get();
    const now = new Date().toISOString();
    const totals = computeInvoiceTotals({
      contractedAmount: input.contractedAmount,
      extras: input.extras,
      discountAmount: input.discountAmount,
      taxRatePercent: input.taxRatePercent,
      payments: input.payments,
    });
    const status = deriveInvoiceStatus({
      status: input.status,
      totalPayable: totals.totalPayable,
      paidAmount: totals.paidAmount,
      dueDate: input.dueDate,
    });
    let saved: Invoice;
    if (input.id) {
      const existing = state.invoices.find((i) => i.id === input.id)!;
      saved = { ...existing, ...input, id: input.id, refId: existing.refId, ...totals, status, updatedAt: now };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          invoices: s.invoices.map((i) => (i.id === saved.id ? saved : i)),
          activityLog: [makeLog(s.settings.activeRole, 'invoices', 'Invoice Updated', saved.refId, `Updated invoice ${saved.refId}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    } else {
      saved = {
        ...input,
        id: generateId('inv'),
        refId: nextRefId(state.settings.refPrefixes.invoice, state.invoices.map((i) => i.refId)),
        ...totals,
        status,
        createdAt: now,
        updatedAt: now,
      };
      set((s) => {
        const next: StoreData = {
          ...extractData(s),
          invoices: [saved, ...s.invoices],
          activityLog: [makeLog(s.settings.activeRole, 'invoices', 'Invoice Created', saved.refId, `Created invoice ${saved.refId} for ${saved.eventTitle}.`), ...s.activityLog].slice(0, 200),
        };
        persistData(next);
        return next;
      });
    }
    return saved;
  },

  addInvoiceExtra: (invoiceId, extra) => {
    set((s) => {
      const inv = s.invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.status === 'Void') return s;
      const line: InvoiceExtraLine = {
        ...extra,
        id: generateId('ex'),
        amount: roundCurrency(Math.max(0, extra.quantity) * Math.max(0, extra.rate)),
      };
      const extras = [...inv.extras, line];
      const totals = computeInvoiceTotals({
        contractedAmount: inv.contractedAmount,
        extras,
        discountAmount: inv.discountAmount,
        taxRatePercent: inv.taxRatePercent,
        payments: inv.payments,
      });
      const updated: Invoice = {
        ...inv,
        extras,
        ...totals,
        status: deriveInvoiceStatus({ ...inv, totalPayable: totals.totalPayable, paidAmount: totals.paidAmount }),
        updatedAt: new Date().toISOString(),
      };
      const next: StoreData = {
        ...extractData(s),
        invoices: s.invoices.map((i) => (i.id === invoiceId ? updated : i)),
        activityLog: [makeLog(s.settings.activeRole, 'invoices', 'Extra Added', inv.refId, `Added "${line.description}" (₹${line.amount}) to ${inv.refId}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  removeInvoiceExtra: (invoiceId, extraId) => {
    set((s) => {
      const inv = s.invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.status === 'Void') return s;
      const extras = inv.extras.filter((e) => e.id !== extraId);
      const totals = computeInvoiceTotals({
        contractedAmount: inv.contractedAmount,
        extras,
        discountAmount: inv.discountAmount,
        taxRatePercent: inv.taxRatePercent,
        payments: inv.payments,
      });
      const updated: Invoice = {
        ...inv,
        extras,
        ...totals,
        status: deriveInvoiceStatus({ ...inv, totalPayable: totals.totalPayable, paidAmount: totals.paidAmount }),
        updatedAt: new Date().toISOString(),
      };
      const next: StoreData = {
        ...extractData(s),
        invoices: s.invoices.map((i) => (i.id === invoiceId ? updated : i)),
      };
      persistData(next);
      return next;
    });
  },

  recordInvoicePayment: (invoiceId, payment) => {
    const state = get();
    const inv = state.invoices.find((i) => i.id === invoiceId);
    if (!inv) return { ok: false, error: 'Invoice not found.' };
    if (inv.status === 'Void') return { ok: false, error: 'Cannot record payments on a voided invoice.' };
    if (payment.amount <= 0) return { ok: false, error: 'Amount must be greater than zero.' };
    if (payment.type === 'Refund' && payment.amount > inv.paidAmount) {
      return { ok: false, error: `Refund cannot exceed paid amount (₹${inv.paidAmount}).` };
    }
    if (payment.type !== 'Refund' && payment.amount > inv.balanceAmount + 0.01) {
      return { ok: false, error: `Payment exceeds remaining balance (₹${inv.balanceAmount}).` };
    }

    const entry: PaymentEntry = {
      ...payment,
      id: generateId('pay'),
      refId: nextRefId('PAY', state.invoices.flatMap((i) => i.payments.map((p) => p.refId))),
      recordedBy: getRoleMeta(state.settings.activeRole).personaName,
    };
    const payments = [...inv.payments, entry];
    const totals = computeInvoiceTotals({
      contractedAmount: inv.contractedAmount,
      extras: inv.extras,
      discountAmount: inv.discountAmount,
      taxRatePercent: inv.taxRatePercent,
      payments,
    });
    const baseStatus: Invoice['status'] = inv.status === 'Draft' ? 'Issued' : inv.status;
    const status = deriveInvoiceStatus({
      status: baseStatus,
      totalPayable: totals.totalPayable,
      paidAmount: totals.paidAmount,
      dueDate: inv.dueDate,
    });

    set((s) => {
      const updated: Invoice = { ...inv, payments, ...totals, status, updatedAt: new Date().toISOString() };
      const next: StoreData = {
        ...extractData(s),
        invoices: s.invoices.map((i) => (i.id === invoiceId ? updated : i)),
        activityLog: [makeLog(s.settings.activeRole, 'invoices', `${entry.type} Recorded`, inv.refId, `Recorded simulated ${entry.type.toLowerCase()} of ₹${entry.amount} via ${entry.method}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
    return { ok: true };
  },

  updateInvoiceStatus: (invoiceId, status) => {
    set((s) => {
      const inv = s.invoices.find((i) => i.id === invoiceId);
      if (!inv) return s;
      const next: StoreData = {
        ...extractData(s),
        invoices: s.invoices.map((i) => (i.id === invoiceId ? { ...i, status, updatedAt: new Date().toISOString() } : i)),
        activityLog: [makeLog(s.settings.activeRole, 'invoices', 'Invoice Status Changed', inv.refId, `${inv.refId}: ${inv.status} → ${status}.`), ...s.activityLog].slice(0, 200),
      };
      persistData(next);
      return next;
    });
  },

  exportBackupData: () => extractData(get()),

  restoreBackupData: (payload) => {
    try {
      if (!payload || typeof payload !== 'object') {
        return { ok: false, error: 'Invalid JSON file format.' };
      }
      const data = payload as Partial<StoreData>;
      if (
        typeof data.schemaVersion !== 'number' ||
        !Array.isArray(data.clients) ||
        !Array.isArray(data.events) ||
        !Array.isArray(data.dishes) ||
        !Array.isArray(data.proposals) ||
        !Array.isArray(data.ingredients) ||
        !Array.isArray(data.kitchenTasks) ||
        !Array.isArray(data.invoices) ||
        !data.settings
      ) {
        return { ok: false, error: 'Backup file is missing required LEO CaterPro collections.' };
      }
      const restored = data as StoreData;
      persistData(restored);
      set({ ...restored });
      get().pushToast({ type: 'success', title: 'Backup restored', description: 'All records loaded from JSON backup.' });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse backup file.' };
    }
  },

  resetDemoData: () => {
    const fresh = createSeedData();
    persistData(fresh);
    set({ ...fresh });
    get().pushToast({ type: 'warning', title: 'Demo data reset', description: 'Restored initial Tamil Nadu catering seed dataset.' });
  },
}));
