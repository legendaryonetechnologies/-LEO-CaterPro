import React, { useState, useRef } from 'react';
import {
  Save,
  Download,
  Upload,
  RotateCcw,
  ShieldCheck,
  Building2,
  SlidersHorizontal,
  Database,
  History,
  Check,
  X,
} from 'lucide-react';
import { useCaterStore } from '@/store/useCaterStore';
import { ROLES, ROLE_PERMISSIONS } from '@/config/roles';
import type { ModuleKey } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { downloadJSON } from '@/utils/exports';
import { cn, formatDateTime } from '@/utils/format';

const MODULE_LABELS: Array<{ key: ModuleKey; label: string }> = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'events', label: 'Clients & Events' },
  { key: 'menus', label: 'Menu & Recipes' },
  { key: 'proposals', label: 'Menu Proposals' },
  { key: 'ingredients', label: 'Ingredients & POs' },
  { key: 'kitchen', label: 'Kitchen & Dispatch' },
  { key: 'invoices', label: 'Invoices' },
  { key: 'reports', label: 'Reports' },
  { key: 'settings', label: 'Settings' },
];

export const SettingsPage: React.FC = () => {
  const settings = useCaterStore((s) => s.settings);
  const activityLog = useCaterStore((s) => s.activityLog);
  const updateSettings = useCaterStore((s) => s.updateSettings);
  const setRole = useCaterStore((s) => s.setRole);
  const exportBackupData = useCaterStore((s) => s.exportBackupData);
  const restoreBackupData = useCaterStore((s) => s.restoreBackupData);
  const resetDemoData = useCaterStore((s) => s.resetDemoData);
  const pushToast = useCaterStore((s) => s.pushToast);

  const [tab, setTab] = useState<'profile' | 'policies' | 'roles' | 'data' | 'activity'>('profile');
  const [form, setForm] = useState({ ...settings });
  const [resetOpen, setResetOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    pushToast({ type: 'success', title: 'Settings saved', description: 'Business profile & preferences updated across app and printouts.' });
  };

  const handleBackup = () => {
    downloadJSON(`leo-caterpro-backup-${new Date().toISOString().slice(0, 10)}.json`, exportBackupData());
    pushToast({ type: 'success', title: 'JSON backup downloaded' });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = restoreBackupData(parsed);
      if (!res.ok) {
        pushToast({ type: 'error', title: 'Restore failed', description: res.error });
      }
    } catch {
      pushToast({ type: 'error', title: 'Invalid JSON file', description: 'Could not parse the selected backup file.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings & Administration"
        subtitle="Configure business profile, tax/advance defaults, demo role permissions, JSON backups and data reset."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Settings' }]}
      />

      <div className="flex flex-wrap gap-2 bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-2">
        {[
          { id: 'profile' as const, label: 'Business Profile', icon: Building2 },
          { id: 'policies' as const, label: 'Rates & Preferences', icon: SlidersHorizontal },
          { id: 'roles' as const, label: 'Roles & Permissions', icon: ShieldCheck },
          { id: 'data' as const, label: 'Backup & Reset', icon: Database },
          { id: 'activity' as const, label: 'Activity Log', icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors',
                tab === t.id ? 'bg-forest text-cream' : 'text-bark-muted hover:bg-linen dark:text-cream/70 dark:hover:bg-white/10'
              )}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* PROFILE */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-6 space-y-4 max-w-3xl">
          <p className="text-xs text-bark-muted">Changes here immediately reflect on printed quotes, kitchen dispatch sheets, and demo invoices.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-xs font-medium">
              Business Name
              <input type="text" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Tagline
              <input type="text" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Phone
              <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Email
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium sm:col-span-2">
              Street Address
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              City
              <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Demo GSTIN Label (not verified)
              <input type="text" value={form.gstinDemo} onChange={(e) => setForm({ ...form, gstinDemo: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
          </div>
          <div className="pt-2">
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-terracotta text-white hover:bg-terracotta-dark">
              <Save className="h-4 w-4" /> Save Profile
            </button>
          </div>
        </form>
      )}

      {/* POLICIES */}
      {tab === 'policies' && (
        <form onSubmit={handleSaveProfile} className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-6 space-y-4 max-w-3xl">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block text-xs font-medium">
              Default Demo Tax Rate (%)
              <input type="number" min={0} max={28} step="0.5" value={form.defaultTaxRate} onChange={(e) => setForm({ ...form, defaultTaxRate: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Default Advance (%)
              <input type="number" min={0} max={100} value={form.defaultAdvancePercent} onChange={(e) => setForm({ ...form, defaultAdvancePercent: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Expiry Warning (days)
              <input type="number" min={1} max={60} value={form.expiryWarningDays} onChange={(e) => setForm({ ...form, expiryWarningDays: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Date Display Format
              <select value={form.dateFormat} onChange={(e) => setForm({ ...form, dateFormat: e.target.value as typeof form.dateFormat })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                <option value="DD MMM YYYY">DD MMM YYYY (25 Dec 2026)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY (25/12/2026)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-25)</option>
              </select>
            </label>
            <label className="block text-xs font-medium">
              Theme Appearance
              <select value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value as 'light' | 'dark' })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                <option value="light">Light (Cream & Terracotta)</option>
                <option value="dark">Dark (Forest Espresso)</option>
              </select>
            </label>
            <label className="block text-xs font-medium">
              Operating Hours
              <input type="text" value={form.operatingHours} onChange={(e) => setForm({ ...form, operatingHours: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
          </div>
          <div className="pt-2">
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-terracotta text-white hover:bg-terracotta-dark">
              <Save className="h-4 w-4" /> Save Preferences
            </button>
          </div>
        </form>
      )}

      {/* ROLES MATRIX */}
      {tab === 'roles' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-ochre-soft/60 dark:bg-ochre/15 border border-ochre/25 text-xs">
            <strong>Frontend demo simulation only:</strong> Switching roles changes visible navigation and action buttons locally to illustrate team workflows. It is not production authentication or security.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRole(r.id)}
                className={cn(
                  'text-left p-3.5 rounded-2xl border transition-all',
                  settings.activeRole === r.id
                    ? 'bg-forest text-cream border-forest shadow-sm'
                    : 'bg-ivory dark:bg-[#1a231e] border-sand dark:border-[#2d3b33] hover:border-terracotta/50'
                )}
              >
                <div className="text-xs font-semibold">{r.label}</div>
                <div className={cn('text-[11px] mt-0.5', settings.activeRole === r.id ? 'text-cream/75' : 'text-bark-muted')}>
                  {r.personaName}
                </div>
              </button>
            ))}
          </div>
          <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-linen/70 dark:bg-black/25 text-left uppercase tracking-wider text-bark-muted border-b border-sand dark:border-[#2d3b33]">
                  <tr>
                    <th className="py-3 px-4">Module ({settings.activeRole})</th>
                    <th className="py-3 px-3 text-center">View</th>
                    <th className="py-3 px-3 text-center">Create</th>
                    <th className="py-3 px-3 text-center">Edit</th>
                    <th className="py-3 px-3 text-center">Approve</th>
                    <th className="py-3 px-3 text-center">Archive</th>
                    <th className="py-3 px-4 text-center">Export</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                  {MODULE_LABELS.map((m) => {
                    const perms = ROLE_PERMISSIONS[settings.activeRole][m.key];
                    const cell = (val: boolean) =>
                      val ? (
                        <Check className="h-4 w-4 text-sage mx-auto" />
                      ) : (
                        <X className="h-4 w-4 text-bark-muted/35 mx-auto" />
                      );
                    return (
                      <tr key={m.key}>
                        <td className="py-2.5 px-4 font-medium">{m.label}</td>
                        <td className="py-2.5 px-3">{cell(perms.view)}</td>
                        <td className="py-2.5 px-3">{cell(perms.create)}</td>
                        <td className="py-2.5 px-3">{cell(perms.edit)}</td>
                        <td className="py-2.5 px-3">{cell(perms.approve)}</td>
                        <td className="py-2.5 px-3">{cell(perms.archive)}</td>
                        <td className="py-2.5 px-4">{cell(perms.export)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* DATA & BACKUP */}
      {tab === 'data' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold">Export JSON Backup</h3>
              <p className="text-xs text-bark-muted mt-1">Download a complete snapshot of all events, recipes, proposals, stock batches, kitchen tasks, and invoices stored in this browser.</p>
            </div>
            <button type="button" onClick={handleBackup} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-forest text-cream hover:bg-forest-mid">
              <Download className="h-4 w-4" /> Download Backup
            </button>
          </div>
          <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold">Restore JSON Backup</h3>
              <p className="text-xs text-bark-muted mt-1">Upload a previously exported LEO CaterPro JSON file. Schema structure is validated before replacing local data.</p>
            </div>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleRestoreFile} className="hidden" />
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border border-forest/30 text-forest dark:text-emerald-300 hover:bg-forest-soft/60">
              <Upload className="h-4 w-4" /> Choose JSON File
            </button>
          </div>
          <div className="bg-ivory dark:bg-[#1a231e] border border-clay-red/25 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-clay-red">Reset Demo Data</h3>
              <p className="text-xs text-bark-muted mt-1">Clears all local changes and restores the original realistic Tamil Nadu catering dataset.</p>
            </div>
            <button type="button" onClick={() => setResetOpen(true)} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-clay-red text-white hover:opacity-90">
              <RotateCcw className="h-4 w-4" /> Reset Demo Data
            </button>
          </div>
        </div>
      )}

      {/* ACTIVITY LOG */}
      {tab === 'activity' && (
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-linen/70 dark:bg-black/25 text-left uppercase tracking-wider text-bark-muted border-b border-sand dark:border-[#2d3b33]">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-3">Actor</th>
                  <th className="py-3 px-3">Module</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 px-3">Ref</th>
                  <th className="py-3 px-4">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                {activityLog.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 px-4 whitespace-nowrap text-bark-muted">{formatDateTime(a.timestamp)}</td>
                    <td className="py-2.5 px-3 font-medium">{a.actor}</td>
                    <td className="py-2.5 px-3 uppercase text-[10px]">{a.module}</td>
                    <td className="py-2.5 px-3 font-semibold">{a.action}</td>
                    <td className="py-2.5 px-3 font-mono text-forest dark:text-emerald-300">{a.entityRef}</td>
                    <td className="py-2.5 px-4 text-bark-muted">{a.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={resetDemoData}
        title="Reset all demo data?"
        description="This will replace your current browser LocalStorage records with the initial fictional Tamil Nadu seed dataset."
        confirmLabel="Yes, Reset Demo"
        danger
      />
    </div>
  );
};
