import type { ModuleKey, PermissionAction, RoleId, RolePermissions } from '@/types';

export interface RoleMeta {
  id: RoleId;
  label: string;
  personaName: string;
  description: string;
  badgeColor: string;
}

export const ROLES: RoleMeta[] = [
  {
    id: 'owner',
    label: 'Caterer Owner',
    personaName: 'Aravind Sundaram',
    description: 'Full visibility and control across events, menus, pricing, kitchen, and finances.',
    badgeColor: 'bg-forest text-cream',
  },
  {
    id: 'coordinator',
    label: 'Event Coordinator',
    personaName: 'Priya Venkatesh',
    description: 'Manages clients, events, guest revisions, menu proposals, and service timelines.',
    badgeColor: 'bg-terracotta text-white',
  },
  {
    id: 'chef',
    label: 'Executive Chef',
    personaName: 'Karthik Natarajan',
    description: 'Owns recipes, scaling, kitchen batches, prep checklists, and dispatch readiness.',
    badgeColor: 'bg-sage text-white',
  },
  {
    id: 'purchasing',
    label: 'Purchasing Clerk',
    personaName: 'Meenakshi Iyer',
    description: 'Tracks ingredient batches, expiry alerts, stock reservations, and supplier POs.',
    badgeColor: 'bg-ochre text-white',
  },
  {
    id: 'billing',
    label: 'Billing Staff',
    personaName: 'Senthil Kumar',
    description: 'Handles invoices, extra charges, simulated payments, and margin reconciliation.',
    badgeColor: 'bg-slate-teal text-white',
  },
];

const ALL_TRUE: Record<PermissionAction, boolean> = {
  view: true,
  create: true,
  edit: true,
  approve: true,
  archive: true,
  export: true,
};

const VIEW_ONLY: Record<PermissionAction, boolean> = {
  view: true,
  create: false,
  edit: false,
  approve: false,
  archive: false,
  export: true,
};

const READ_EDIT: Record<PermissionAction, boolean> = {
  view: true,
  create: true,
  edit: true,
  approve: false,
  archive: false,
  export: true,
};

export const ROLE_PERMISSIONS: Record<RoleId, RolePermissions> = {
  owner: {
    dashboard: ALL_TRUE,
    events: ALL_TRUE,
    menus: ALL_TRUE,
    proposals: ALL_TRUE,
    ingredients: ALL_TRUE,
    kitchen: ALL_TRUE,
    invoices: ALL_TRUE,
    reports: ALL_TRUE,
    settings: ALL_TRUE,
  },
  coordinator: {
    dashboard: VIEW_ONLY,
    events: ALL_TRUE,
    menus: VIEW_ONLY,
    proposals: { ...READ_EDIT, approve: true, archive: true },
    ingredients: VIEW_ONLY,
    kitchen: READ_EDIT,
    invoices: VIEW_ONLY,
    reports: VIEW_ONLY,
    settings: { ...VIEW_ONLY, export: false },
  },
  chef: {
    dashboard: VIEW_ONLY,
    events: VIEW_ONLY,
    menus: ALL_TRUE,
    proposals: VIEW_ONLY,
    ingredients: READ_EDIT,
    kitchen: ALL_TRUE,
    invoices: { view: false, create: false, edit: false, approve: false, archive: false, export: false },
    reports: VIEW_ONLY,
    settings: { view: false, create: false, edit: false, approve: false, archive: false, export: false },
  },
  purchasing: {
    dashboard: VIEW_ONLY,
    events: VIEW_ONLY,
    menus: VIEW_ONLY,
    proposals: VIEW_ONLY,
    ingredients: ALL_TRUE,
    kitchen: VIEW_ONLY,
    invoices: VIEW_ONLY,
    reports: VIEW_ONLY,
    settings: { view: false, create: false, edit: false, approve: false, archive: false, export: false },
  },
  billing: {
    dashboard: VIEW_ONLY,
    events: VIEW_ONLY,
    menus: VIEW_ONLY,
    proposals: VIEW_ONLY,
    ingredients: VIEW_ONLY,
    kitchen: VIEW_ONLY,
    invoices: ALL_TRUE,
    reports: ALL_TRUE,
    settings: { ...VIEW_ONLY, export: false },
  },
};

export function hasPermission(
  role: RoleId,
  module: ModuleKey,
  action: PermissionAction
): boolean {
  return ROLE_PERMISSIONS[role]?.[module]?.[action] ?? false;
}

export function getRoleMeta(role: RoleId): RoleMeta {
  return ROLES.find((r) => r.id === role) ?? ROLES[0];
}
