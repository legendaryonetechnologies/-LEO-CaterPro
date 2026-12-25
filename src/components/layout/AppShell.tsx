import React, { useMemo, useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  ChefHat,
  FileSpreadsheet,
  Package,
  Flame,
  ReceiptIndianRupee,
  BarChart3,
  Settings,
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Building2,
  ShieldCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useCaterStore } from '@/store/useCaterStore';
import { ROLES, getRoleMeta, hasPermission } from '@/config/roles';
import type { ModuleKey } from '@/types';
import { Logo } from '@/components/ui/Logo';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { cn, formatINR } from '@/utils/format';

interface NavGroup {
  label: string;
  items: Array<{
    key: ModuleKey;
    label: string;
    to: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { key: 'dashboard', label: 'Dashboard', to: '/', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Events & Menus',
    items: [
      { key: 'events', label: 'Clients & Events', to: '/events', icon: CalendarDays },
      { key: 'menus', label: 'Menu & Recipes', to: '/menus', icon: ChefHat },
      { key: 'proposals', label: 'Menu Proposals', to: '/proposals', icon: FileSpreadsheet },
    ],
  },
  {
    label: 'Kitchen & Supply',
    items: [
      { key: 'ingredients', label: 'Ingredients & POs', to: '/ingredients', icon: Package },
      { key: 'kitchen', label: 'Kitchen & Dispatch', to: '/kitchen', icon: Flame },
    ],
  },
  {
    label: 'Finance & Control',
    items: [
      { key: 'invoices', label: 'Invoices & Margins', to: '/invoices', icon: ReceiptIndianRupee },
      { key: 'reports', label: 'Reports Center', to: '/reports', icon: BarChart3 },
      { key: 'settings', label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const settings = useCaterStore((s) => s.settings);
  const branches = useCaterStore((s) => s.branches);
  const events = useCaterStore((s) => s.events);
  const dishes = useCaterStore((s) => s.dishes);
  const proposals = useCaterStore((s) => s.proposals);
  const ingredients = useCaterStore((s) => s.ingredients);
  const invoices = useCaterStore((s) => s.invoices);
  const globalSearch = useCaterStore((s) => s.globalSearch);
  const setGlobalSearch = useCaterStore((s) => s.setGlobalSearch);
  const toggleTheme = useCaterStore((s) => s.toggleTheme);
  const setRole = useCaterStore((s) => s.setRole);
  const setBranchFilter = useCaterStore((s) => s.setBranchFilter);

  const activeRole = getRoleMeta(settings.activeRole);

  // Notifications computed from live store
  const alerts = useMemo(() => {
    const list: Array<{ id: string; type: 'warning' | 'danger' | 'info'; title: string; detail: string; to: string }> = [];
    const expired = ingredients.filter((i) => !i.archived && i.status === 'Expired');
    const expiring = ingredients.filter((i) => !i.archived && i.status === 'Expiring Soon');
    const lowStock = ingredients.filter((i) => !i.archived && i.status === 'Low Stock');
    const pendingProposals = proposals.filter((p) => !p.archived && ['Sent', 'Revision Requested'].includes(p.status));
    const overdueInv = invoices.filter((i) => i.status === 'Overdue');

    if (expired.length > 0) {
      list.push({
        id: 'al-exp',
        type: 'danger',
        title: `${expired.length} expired batch(es)`,
        detail: `${expired[0].name} (${expired[0].batchCode}) requires review/wastage.`,
        to: '/ingredients?filter=Expired',
      });
    }
    if (expiring.length > 0) {
      list.push({
        id: 'al-soon',
        type: 'warning',
        title: `${expiring.length} batch(es) expiring soon`,
        detail: `Plan usage or replenish before expiry.`,
        to: '/ingredients?filter=Expiring+Soon',
      });
    }
    if (lowStock.length > 0) {
      list.push({
        id: 'al-low',
        type: 'warning',
        title: `${lowStock.length} low-stock ingredient(s)`,
        detail: `Available quantity at or below reorder threshold.`,
        to: '/ingredients?filter=Low+Stock',
      });
    }
    if (pendingProposals.length > 0) {
      list.push({
        id: 'al-prp',
        type: 'info',
        title: `${pendingProposals.length} menu proposal(s) awaiting approval`,
        detail: `Follow up with clients to lock menus.`,
        to: '/proposals',
      });
    }
    if (overdueInv.length > 0) {
      const totalOverdue = overdueInv.reduce((s, i) => s + i.balanceAmount, 0);
      list.push({
        id: 'al-inv',
        type: 'danger',
        title: `${overdueInv.length} overdue invoice(s)`,
        detail: `Outstanding balance ${formatINR(totalOverdue)}.`,
        to: '/invoices?filter=Overdue',
      });
    }
    return list;
  }, [ingredients, proposals, invoices]);

  // Global quick search results
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: Array<{ id: string; label: string; meta: string; badge: string; to: string }> = [];

    events
      .filter((e) => !e.archived && (e.title.toLowerCase().includes(q) || e.refId.toLowerCase().includes(q) || e.clientName.toLowerCase().includes(q)))
      .slice(0, 4)
      .forEach((e) => results.push({ id: e.id, label: e.title, meta: `${e.refId} · ${e.clientName}`, badge: 'Event', to: `/events?select=${e.id}` }));

    dishes
      .filter((d) => !d.archived && (d.name.toLowerCase().includes(q) || d.refId.toLowerCase().includes(q)))
      .slice(0, 3)
      .forEach((d) => results.push({ id: d.id, label: d.name, meta: `${d.refId} · ${d.category}`, badge: 'Dish', to: `/menus?select=${d.id}` }));

    ingredients
      .filter((i) => !i.archived && (i.name.toLowerCase().includes(q) || i.batchCode.toLowerCase().includes(q)))
      .slice(0, 3)
      .forEach((i) => results.push({ id: i.id, label: i.name, meta: `${i.batchCode} · ${i.onHandQty} ${i.unit}`, badge: 'Stock', to: `/ingredients?select=${i.id}` }));

    invoices
      .filter((inv) => inv.refId.toLowerCase().includes(q) || inv.eventTitle.toLowerCase().includes(q) || inv.clientName.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((inv) => results.push({ id: inv.id, label: `${inv.refId} — ${inv.clientName}`, meta: `${inv.eventTitle} · ${formatINR(inv.balanceAmount)} due`, badge: 'Invoice', to: `/invoices?select=${inv.id}` }));

    return results.slice(0, 10);
  }, [globalSearch, events, dishes, ingredients, invoices]);

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-forest dark:bg-[#0e1612] text-cream select-none">
      {/* Brand header */}
      <div className={cn('flex items-center justify-between px-4 py-4 border-b border-white/10', collapsed && !isMobile && 'px-2 justify-center')}>
        <Logo size="md" showText={!collapsed || isMobile} darkBg />
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-cream/75 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-cream/65 hover:text-cream hover:bg-white/10 transition-colors"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {collapsed && !isMobile && (
        <div className="flex justify-center py-2 border-b border-white/10">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            className="p-1.5 rounded-lg text-cream/65 hover:text-cream hover:bg-white/10"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) =>
            hasPermission(settings.activeRole, item.key, 'view')
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              {(!collapsed || isMobile) && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-cream/45">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.to === '/'
                      ? location.pathname === '/'
                      : location.pathname.startsWith(item.to);
                  return (
                    <NavLink
                      key={item.key}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={cn(
                        'flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium transition-all',
                        collapsed && !isMobile && 'justify-center px-2',
                        active
                          ? 'bg-terracotta text-white shadow-sm'
                          : 'text-cream/80 hover:text-cream hover:bg-forest-mid dark:hover:bg-white/10'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Footer branding */}
      <div className={cn('px-4 py-3 border-t border-white/10 text-[11px] text-cream/55', collapsed && !isMobile && 'px-2 text-center')}>
        {!collapsed || isMobile ? (
          <>
            <div className="font-medium text-cream/80">{settings.businessName}</div>
            <div className="mt-0.5 text-[10px]">Powered by Legendary One</div>
          </>
        ) : (
          <div className="text-[10px] font-semibold">LO</div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-cream dark:bg-[#121815] text-bark dark:text-cream">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 sticky top-0 h-screen transition-all duration-200 border-r border-forest-mid/20 no-print',
          collapsed ? 'w-[70px]' : 'w-[250px]'
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-[270px] max-w-[85vw] h-full shadow-2xl z-10">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top app header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 flex items-center justify-between gap-3 bg-ivory/90 dark:bg-[#1a231e]/90 backdrop-blur-md border-b border-sand dark:border-[#2d3b33] no-print">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-bark-muted hover:bg-linen dark:text-cream/80 dark:hover:bg-white/10"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global actionable search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-bark-muted dark:text-cream/55 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search events, dishes, batches, invoices..."
                aria-label="Global search"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-cream dark:bg-[#121815] border border-sand dark:border-[#2d3b33] text-bark dark:text-cream placeholder:text-bark-muted/70 dark:placeholder:text-cream/40 focus:border-terracotta transition-colors"
              />
              {searchFocused && globalSearch.trim().length >= 2 && (
                <div className="absolute top-full left-0 right-0 mt-1.5 bg-ivory dark:bg-[#1e2a23] border border-sand dark:border-[#2d3b33] rounded-xl shadow-xl overflow-hidden z-40">
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-bark-muted dark:text-cream/60">
                      No records matched “{globalSearch}”.
                    </div>
                  ) : (
                    <ul className="max-h-72 overflow-y-auto divide-y divide-sand/60 dark:divide-[#2d3b33]">
                      {searchResults.map((r) => (
                        <li key={r.id}>
                          <button
                            type="button"
                            onMouseDown={() => {
                              navigate(r.to);
                              setGlobalSearch('');
                              setSearchFocused(false);
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-linen/70 dark:hover:bg-white/5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-bark dark:text-cream truncate">
                                {r.label}
                              </div>
                              <div className="text-xs text-bark-muted dark:text-cream/60 truncate">
                                {r.meta}
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-forest-soft text-forest dark:bg-emerald-900/50 dark:text-emerald-200 shrink-0">
                              {r.badge}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Branch selector */}
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-cream dark:bg-[#121815] border border-sand dark:border-[#2d3b33]">
              <Building2 className="h-3.5 w-3.5 text-forest dark:text-emerald-400" />
              <select
                value={settings.activeBranchId}
                onChange={(e) => setBranchFilter(e.target.value)}
                aria-label="Filter by kitchen branch"
                className="text-xs font-medium bg-transparent text-bark dark:text-cream focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-ivory dark:bg-[#1a231e]">All Kitchens</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id} className="bg-ivory dark:bg-[#1a231e]">
                    {b.city} Hub
                  </option>
                ))}
              </select>
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${settings.theme === 'light' ? 'dark' : 'light'} theme`}
              className="p-2 rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815] text-bark-muted hover:text-bark dark:text-cream/80 dark:hover:text-cream transition-colors"
            >
              {settings.theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setRoleMenuOpen(false);
                }}
                aria-label="Open notifications"
                className="relative p-2 rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815] text-bark-muted hover:text-bark dark:text-cream/80 dark:hover:text-cream transition-colors"
              >
                <Bell className="h-4 w-4" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-terracotta text-white text-[10px] font-bold flex items-center justify-center">
                    {alerts.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 bg-ivory dark:bg-[#1e2a23] border border-sand dark:border-[#2d3b33] rounded-2xl shadow-xl z-40 overflow-hidden">
                    <div className="px-4 py-3 border-b border-sand dark:border-[#2d3b33] flex items-center justify-between">
                      <span className="text-sm font-semibold text-bark dark:text-cream">Operational Alerts</span>
                      <span className="text-[11px] text-bark-muted dark:text-cream/60">{alerts.length} active</span>
                    </div>
                    {alerts.length === 0 ? (
                      <div className="p-6 text-center text-xs text-bark-muted dark:text-cream/60">
                        <CheckCircle2 className="h-6 w-6 text-sage mx-auto mb-1.5" />
                        All operations are clear.
                      </div>
                    ) : (
                      <ul className="divide-y divide-sand/60 dark:divide-[#2d3b33] max-h-80 overflow-y-auto">
                        {alerts.map((al) => (
                          <li key={al.id}>
                            <button
                              type="button"
                              onClick={() => {
                                navigate(al.to);
                                setNotifOpen(false);
                              }}
                              className="w-full text-left px-4 py-3 hover:bg-linen/60 dark:hover:bg-white/5 flex items-start gap-2.5"
                            >
                              {al.type === 'danger' ? (
                                <AlertTriangle className="h-4 w-4 text-clay-red shrink-0 mt-0.5" />
                              ) : al.type === 'warning' ? (
                                <Clock className="h-4 w-4 text-ochre shrink-0 mt-0.5" />
                              ) : (
                                <Bell className="h-4 w-4 text-slate-teal shrink-0 mt-0.5" />
                              )}
                              <div>
                                <div className="text-xs font-semibold text-bark dark:text-cream">{al.title}</div>
                                <div className="text-[11px] text-bark-muted dark:text-cream/65 mt-0.5">{al.detail}</div>
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Role switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setRoleMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="Switch demo role"
                className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815] hover:border-terracotta/50 transition-colors"
              >
                <span className={cn('h-7 w-7 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0', activeRole.badgeColor)}>
                  {activeRole.personaName.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </span>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-semibold text-bark dark:text-cream">{activeRole.personaName}</div>
                  <div className="text-[10px] text-bark-muted dark:text-cream/60">{activeRole.label}</div>
                </div>
              </button>
              {roleMenuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setRoleMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-72 bg-ivory dark:bg-[#1e2a23] border border-sand dark:border-[#2d3b33] rounded-2xl shadow-xl z-40 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-sand dark:border-[#2d3b33] bg-cream/60 dark:bg-black/20">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-bark dark:text-cream">
                        <ShieldCheck className="h-3.5 w-3.5 text-terracotta" />
                        Demo Role Switcher
                      </div>
                      <p className="text-[10px] text-bark-muted dark:text-cream/60 mt-0.5">
                        Simulated frontend visibility only — not production security.
                      </p>
                    </div>
                    <ul className="py-1">
                      {ROLES.map((r) => (
                        <li key={r.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setRole(r.id);
                              setRoleMenuOpen(false);
                            }}
                            className={cn(
                              'w-full text-left px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-linen/70 dark:hover:bg-white/5',
                              r.id === settings.activeRole && 'bg-terracotta-soft/60 dark:bg-terracotta/15'
                            )}
                          >
                            <div>
                              <div className="text-xs font-semibold text-bark dark:text-cream">{r.label}</div>
                              <div className="text-[11px] text-bark-muted dark:text-cream/60">{r.personaName}</div>
                            </div>
                            {r.id === settings.activeRole && (
                              <CheckCircle2 className="h-4 w-4 text-terracotta shrink-0" />
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};
