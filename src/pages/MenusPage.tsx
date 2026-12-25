import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  ChefHat,
  Download,
  Copy,
  Archive,
  RotateCcw,
  Edit3,
  Trash2,
  Printer,
  AlertCircle,
} from 'lucide-react';
import { useCaterStore } from '@/store/useCaterStore';
import { hasPermission } from '@/config/roles';
import type { DishRecipe, MenuCategory, RecipeIngredientLine } from '@/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Drawer } from '@/components/ui/Drawer';
import { EmptyState } from '@/components/ui/EmptyState';
import { PrintHeader } from '@/components/ui/PrintHeader';
import { computeRecipeCostPerServing, scaleRecipeIngredients } from '@/utils/calculations';
import { cn, formatINR, roundCurrency } from '@/utils/format';
import { exportToCSV, exportToExcel, printCurrentView } from '@/utils/exports';

const MENU_CATEGORIES: MenuCategory[] = [
  'Welcome Drink',
  'Starter',
  'Main Course',
  'Bread / Rice',
  'Side & Accompaniment',
  'Dessert',
  'Live Counter',
];

const CUISINES: DishRecipe['cuisine'][] = [
  'South Indian Veg',
  'South Indian Non-Veg',
  'Chettinad',
  'North Indian',
  'Indo-Chinese',
  'Continental',
  'Bakery & Beverages',
];

export const MenusPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const dishes = useCaterStore((s) => s.dishes);
  const ingredients = useCaterStore((s) => s.ingredients);
  const settings = useCaterStore((s) => s.settings);
  const saveDish = useCaterStore((s) => s.saveDish);
  const toggleArchiveDish = useCaterStore((s) => s.toggleArchiveDish);
  const duplicateDish = useCaterStore((s) => s.duplicateDish);
  const pushToast = useCaterStore((s) => s.pushToast);

  const canCreate = hasPermission(settings.activeRole, 'menus', 'create');
  const canEdit = hasPermission(settings.activeRole, 'menus', 'edit');
  const canArchive = hasPermission(settings.activeRole, 'menus', 'archive');
  const canExport = hasPermission(settings.activeRole, 'menus', 'export');

  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [vegFilter, setVegFilter] = useState('all');
  const [showArchived, setShowArchived] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scaleServings, setScaleServings] = useState(250);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DishRecipe | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    category: 'Main Course' as MenuCategory,
    cuisine: 'South Indian Veg' as DishRecipe['cuisine'],
    vegType: 'Veg' as DishRecipe['vegType'],
    baseServings: 100,
    sellingPricePerServing: 120,
    prepMinutes: 45,
    allergenNote: 'Record-only note; verify allergens manually before service.',
    instructions: '',
    status: 'Active' as DishRecipe['status'],
    ingredients: [] as RecipeIngredientLine[],
  });

  useEffect(() => {
    const sel = searchParams.get('select');
    if (sel) setSelectedId(sel);
  }, [searchParams]);

  const filteredDishes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dishes
      .filter((d) => (showArchived ? true : !d.archived))
      .filter((d) => catFilter === 'all' || d.category === catFilter)
      .filter((d) => vegFilter === 'all' || d.vegType === vegFilter)
      .filter(
        (d) =>
          !q ||
          d.name.toLowerCase().includes(q) ||
          d.refId.toLowerCase().includes(q) ||
          d.cuisine.toLowerCase().includes(q) ||
          d.allergenNote.toLowerCase().includes(q)
      );
  }, [dishes, query, catFilter, vegFilter, showArchived]);

  const selectedDish = useMemo(
    () => dishes.find((d) => d.id === selectedId) ?? null,
    [dishes, selectedId]
  );

  const openNew = () => {
    setEditing(null);
    setFormError(null);
    const firstIng = ingredients[0];
    setForm({
      name: '',
      category: 'Main Course',
      cuisine: 'South Indian Veg',
      vegType: 'Veg',
      baseServings: 100,
      sellingPricePerServing: 120,
      prepMinutes: 45,
      allergenNote: 'Record-only note; no allergen-free guarantee.',
      instructions: '',
      status: 'Active',
      ingredients: firstIng
        ? [{ ingredientId: firstIng.id, ingredientName: firstIng.name, quantityPerBatch: 5, unit: firstIng.unit, unitCost: firstIng.unitCost }]
        : [],
    });
    setModalOpen(true);
  };

  const openEdit = (d: DishRecipe) => {
    setEditing(d);
    setFormError(null);
    setForm({
      name: d.name,
      category: d.category,
      cuisine: d.cuisine,
      vegType: d.vegType,
      baseServings: d.baseServings,
      sellingPricePerServing: d.sellingPricePerServing,
      prepMinutes: d.prepMinutes,
      allergenNote: d.allergenNote,
      instructions: d.instructions,
      status: d.status,
      ingredients: d.ingredients.map((l) => ({ ...l })),
    });
    setModalOpen(true);
  };

  const addIngLine = () => {
    const first = ingredients[0];
    if (!first) return;
    setForm((f) => ({
      ...f,
      ingredients: [
        ...f.ingredients,
        { ingredientId: first.id, ingredientName: first.name, quantityPerBatch: 1, unit: first.unit, unitCost: first.unitCost },
      ],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setFormError('Dish name is required.');
    if (form.baseServings <= 0) return setFormError('Base servings must be greater than 0.');
    if (form.sellingPricePerServing < 0) return setFormError('Price cannot be negative.');
    if (form.ingredients.length === 0) return setFormError('Add at least one ingredient line for costing.');

    const saved = saveDish({
      ...(editing ? { id: editing.id, refId: editing.refId } : {}),
      ...form,
    });
    setModalOpen(false);
    setSelectedId(saved.id);
    pushToast({
      type: 'success',
      title: editing ? 'Recipe updated' : 'Recipe created',
      description: `${saved.refId} — ${saved.name} (${formatINR(saved.costPerServing, true)}/srv)`,
    });
  };

  const handleExport = (type: 'csv' | 'xlsx') => {
    const rows = filteredDishes.map((d) => ({
      refId: d.refId,
      dish: d.name,
      category: d.category,
      cuisine: d.cuisine,
      vegType: d.vegType,
      baseServings: d.baseServings,
      costPerServing: d.costPerServing,
      sellingPrice: d.sellingPricePerServing,
      allergenNote: d.allergenNote,
      status: d.status,
    }));
    if (type === 'csv') exportToCSV('leo-caterpro-recipes', rows);
    else exportToExcel('leo-caterpro-recipes', 'Recipes', rows);
    pushToast({ type: 'success', title: `Exported ${type.toUpperCase()}`, description: `${rows.length} recipes exported.` });
  };

  const liveFormCost = computeRecipeCostPerServing(form.ingredients, form.baseServings);
  const scaledLines = selectedDish ? scaleRecipeIngredients(selectedDish, scaleServings) : [];
  const scaledTotalCost = roundCurrency(scaledLines.reduce((s, l) => s + l.scaledCost, 0));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Menu & Recipes"
        subtitle="Configure dish recipes, scale ingredient batches, review derived costs and record-only allergen notes."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Menu & Recipes' }]}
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
              <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium bg-terracotta hover:bg-terracotta-dark text-white">
                <Plus className="h-4 w-4" /> New Recipe
              </button>
            )}
          </>
        }
      />

      {/* Disclaimer banner */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-ochre-soft/70 dark:bg-ochre/15 border border-ochre/25 text-xs text-bark dark:text-amber-100 no-print">
        <AlertCircle className="h-4 w-4 text-ochre shrink-0" />
        <span>
          <strong>Record-only allergen notes:</strong> Allergen entries are for kitchen communication only and do not constitute an allergen-free guarantee or food-safety certification.
        </span>
      </div>

      {/* Filters */}
      <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl p-3.5 flex flex-col md:flex-row md:items-center gap-3 justify-between no-print">
        <div className="flex flex-wrap items-center gap-2">
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} aria-label="Filter by menu category" className="px-3 py-1.5 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
            <option value="all">All Categories</option>
            {MENU_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={vegFilter} onChange={(e) => setVegFilter(e.target.value)} aria-label="Filter by diet type" className="px-3 py-1.5 rounded-xl text-xs font-medium border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
            <option value="all">All Types</option>
            <option value="Veg">Veg</option>
            <option value="Non-Veg">Non-Veg</option>
            <option value="Egg">Egg</option>
          </select>
          <label className="inline-flex items-center gap-1.5 text-xs text-bark-muted dark:text-cream/70 px-2 cursor-pointer">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="accent-terracotta" />
            Show archived
          </label>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-bark-muted" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dish, cuisine, ref..." className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
        </div>
      </div>

      {/* Table */}
      {filteredDishes.length === 0 ? (
        <EmptyState icon={ChefHat} title="No recipes found" description="Add a new dish recipe or widen your filters." />
      ) : (
        <div className="bg-ivory dark:bg-[#1a231e] border border-sand dark:border-[#2d3b33] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-linen/70 dark:bg-black/25 text-left text-[11px] uppercase tracking-wider text-bark-muted dark:text-cream/65 border-b border-sand dark:border-[#2d3b33]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Ref ID</th>
                  <th className="py-3 px-3 font-semibold">Dish</th>
                  <th className="py-3 px-3 font-semibold">Category</th>
                  <th className="py-3 px-3 font-semibold">Type</th>
                  <th className="py-3 px-3 font-semibold text-right">Base Srv</th>
                  <th className="py-3 px-3 font-semibold text-right">Cost / Srv</th>
                  <th className="py-3 px-3 font-semibold text-right">Menu Rate</th>
                  <th className="py-3 px-3 font-semibold">Allergen Note</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60 dark:divide-[#2d3b33]">
                {filteredDishes.map((d) => {
                  const marginPct = d.sellingPricePerServing > 0
                    ? Math.round(((d.sellingPricePerServing - d.costPerServing) / d.sellingPricePerServing) * 100)
                    : 0;
                  return (
                    <tr
                      key={d.id}
                      onClick={() => {
                        setSelectedId(d.id);
                        setScaleServings(d.baseServings * 2);
                      }}
                      className={cn('hover:bg-linen/40 dark:hover:bg-white/5 cursor-pointer', d.archived && 'opacity-60')}
                    >
                      <td className="py-3 px-4 font-mono text-xs text-forest dark:text-emerald-300 whitespace-nowrap">{d.refId}</td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-bark dark:text-cream">{d.name}</div>
                        <div className="text-[11px] text-bark-muted dark:text-cream/60">{d.cuisine} · {d.ingredients.length} ingredient(s)</div>
                      </td>
                      <td className="py-3 px-3 text-xs text-bark-muted dark:text-cream/75 whitespace-nowrap">{d.category}</td>
                      <td className="py-3 px-3"><StatusBadge status={d.vegType} /></td>
                      <td className="py-3 px-3 text-right tabular-nums text-xs">{d.baseServings}</td>
                      <td className="py-3 px-3 text-right tabular-nums font-medium">{formatINR(d.costPerServing, true)}</td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        <div className="font-semibold text-bark dark:text-cream">{formatINR(d.sellingPricePerServing)}</div>
                        <div className="text-[10px] text-sage">{marginPct}% margin</div>
                      </td>
                      <td className="py-3 px-3 text-xs text-bark-muted dark:text-cream/65 max-w-[200px] truncate">{d.allergenNote}</td>
                      <td className="py-3 px-3"><StatusBadge status={d.status} /></td>
                      <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          {canEdit && (
                            <button type="button" onClick={() => openEdit(d)} title="Edit recipe" className="p-1.5 rounded-lg hover:bg-linen dark:hover:bg-white/10 text-bark-muted">
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canCreate && (
                            <button type="button" onClick={() => { duplicateDish(d.id); pushToast({ type: 'info', title: 'Recipe duplicated' }); }} title="Duplicate" className="p-1.5 rounded-lg hover:bg-linen dark:hover:bg-white/10 text-bark-muted">
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canArchive && (
                            <button type="button" onClick={() => toggleArchiveDish(d.id)} title={d.archived ? 'Restore' : 'Archive'} className="p-1.5 rounded-lg hover:bg-linen dark:hover:bg-white/10 text-bark-muted hover:text-terracotta">
                              {d.archived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DETAIL DRAWER + INTERACTIVE SCALER */}
      <Drawer
        open={Boolean(selectedDish)}
        onClose={() => setSelectedId(null)}
        title={selectedDish?.name ?? ''}
        subtitle={selectedDish ? `${selectedDish.refId} · ${selectedDish.category} · ${selectedDish.cuisine}` : ''}
        headerActions={
          selectedDish && (
            <>
              <button type="button" onClick={printCurrentView} className="p-1.5 rounded-lg border border-sand dark:border-[#2d3b33] hover:bg-linen" title="Print Recipe Sheet">
                <Printer className="h-4 w-4" />
              </button>
              {canEdit && (
                <button type="button" onClick={() => openEdit(selectedDish)} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-forest text-cream">
                  Edit
                </button>
              )}
            </>
          )
        }
      >
        {selectedDish && (
          <div className="space-y-5">
            <PrintHeader docTitle="Scaled Recipe Sheet" docRef={selectedDish.refId} metaRight={`Scaled for ${scaleServings} servings`} />

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-cream/70 dark:bg-black/20 border border-sand dark:border-[#2d3b33]">
                <div className="text-[10px] uppercase tracking-wider text-bark-muted">Cost / Serving</div>
                <div className="font-display text-xl font-semibold mt-0.5">{formatINR(selectedDish.costPerServing, true)}</div>
              </div>
              <div className="p-3 rounded-xl bg-cream/70 dark:bg-black/20 border border-sand dark:border-[#2d3b33]">
                <div className="text-[10px] uppercase tracking-wider text-bark-muted">Menu Rate</div>
                <div className="font-display text-xl font-semibold mt-0.5 text-terracotta">{formatINR(selectedDish.sellingPricePerServing)}</div>
              </div>
              <div className="p-3 rounded-xl bg-cream/70 dark:bg-black/20 border border-sand dark:border-[#2d3b33]">
                <div className="text-[10px] uppercase tracking-wider text-bark-muted">Prep Time</div>
                <div className="font-display text-xl font-semibold mt-0.5">{selectedDish.prepMinutes}m</div>
              </div>
            </div>

            {/* Interactive Scaler */}
            <div className="border border-forest/25 bg-forest-soft/40 dark:bg-emerald-950/25 rounded-2xl p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-bark dark:text-cream">Live Recipe Scaler</h3>
                  <p className="text-[11px] text-bark-muted dark:text-cream/65">Base recipe is configured for {selectedDish.baseServings} servings.</p>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium">
                  Target Servings:
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={scaleServings}
                    onChange={(e) => setScaleServings(Math.max(1, Number(e.target.value)))}
                    className="w-24 px-2.5 py-1.5 rounded-lg border border-sand dark:border-[#2d3b33] bg-ivory dark:bg-[#121815] text-sm font-semibold tabular-nums"
                  />
                </label>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wider text-bark-muted border-b border-sand dark:border-[#2d3b33]">
                    <th className="pb-2">Ingredient</th>
                    <th className="pb-2 text-right">Base ({selectedDish.baseServings})</th>
                    <th className="pb-2 text-right">Scaled ({scaleServings})</th>
                    <th className="pb-2 text-right">Est. Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/50 dark:divide-[#2d3b33]">
                  {scaledLines.map((l, idx) => (
                    <tr key={`${l.ingredientId}-${idx}`}>
                      <td className="py-2 font-medium">{l.ingredientName}</td>
                      <td className="py-2 text-right tabular-nums text-bark-muted">{l.quantityPerBatch} {l.unit}</td>
                      <td className="py-2 text-right tabular-nums font-semibold text-forest dark:text-emerald-300">{l.scaledQuantity} {l.unit}</td>
                      <td className="py-2 text-right tabular-nums">{formatINR(l.scaledCost)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-forest/30 font-semibold">
                    <td colSpan={3} className="pt-2.5 text-right">Total Scaled Batch Cost:</td>
                    <td className="pt-2.5 text-right text-sm">{formatINR(scaledTotalCost)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="p-3.5 rounded-xl bg-ochre-soft/50 dark:bg-ochre/15 border border-ochre/20 text-xs">
              <strong>Allergen Note (Record-only):</strong> {selectedDish.allergenNote}
            </div>

            <div>
              <h3 className="text-sm font-semibold mb-1.5">Chef Notes & Method</h3>
              <p className="text-sm text-bark-muted dark:text-cream/75 leading-relaxed bg-cream/50 dark:bg-black/15 p-3.5 rounded-xl border border-sand dark:border-[#2d3b33]">
                {selectedDish.instructions || 'No cooking method recorded yet.'}
              </p>
            </div>
          </div>
        )}
      </Drawer>

      {/* CREATE / EDIT MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Recipe — ${editing.refId}` : 'New Dish Recipe'}
        subtitle="Cost per serving is automatically derived from ingredient quantities and unit costs."
        size="lg"
        footer={
          <>
            <div className="mr-auto text-xs text-bark-muted">
              Derived Cost: <strong className="text-bark dark:text-cream text-sm">{formatINR(liveFormCost, true)} / srv</strong>
            </div>
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-sand dark:border-[#2d3b33]">Cancel</button>
            <button type="submit" form="dish-form" className="px-4 py-2 rounded-xl text-sm font-medium bg-terracotta text-white hover:bg-terracotta-dark">Save Recipe</button>
          </>
        }
      >
        <form id="dish-form" onSubmit={handleSave} className="space-y-4">
          {formError && <div className="p-3 rounded-xl bg-clay-red-soft text-clay-red text-xs font-medium">{formError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-medium sm:col-span-2">
              Dish Name *
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Madurai Kari Dosai" className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Category
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as MenuCategory })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                {MENU_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Cuisine
              <select value={form.cuisine} onChange={(e) => setForm({ ...form, cuisine: e.target.value as DishRecipe['cuisine'] })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block text-xs font-medium">
              Diet Type
              <select value={form.vegType} onChange={(e) => setForm({ ...form, vegType: e.target.value as DishRecipe['vegType'] })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]">
                <option value="Veg">Veg</option>
                <option value="Non-Veg">Non-Veg</option>
                <option value="Egg">Egg</option>
              </select>
            </label>
            <label className="block text-xs font-medium">
              Base Servings *
              <input type="number" min={1} value={form.baseServings} onChange={(e) => setForm({ ...form, baseServings: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Menu Rate (₹)
              <input type="number" min={0} value={form.sellingPricePerServing} onChange={(e) => setForm({ ...form, sellingPricePerServing: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
            <label className="block text-xs font-medium">
              Prep (mins)
              <input type="number" min={0} value={form.prepMinutes} onChange={(e) => setForm({ ...form, prepMinutes: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
            </label>
          </div>

          {/* Ingredient Lines */}
          <div className="border border-sand dark:border-[#2d3b33] rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-bark-muted">Recipe Ingredients (for {form.baseServings} srv)</span>
              <button type="button" onClick={addIngLine} className="text-xs font-medium text-terracotta hover:underline">+ Add Ingredient</button>
            </div>
            {form.ingredients.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select
                  value={line.ingredientId}
                  onChange={(e) => {
                    const ing = ingredients.find((i) => i.id === e.target.value);
                    if (!ing) return;
                    setForm((f) => ({
                      ...f,
                      ingredients: f.ingredients.map((l, i) =>
                        i === idx ? { ingredientId: ing.id, ingredientName: ing.name, quantityPerBatch: l.quantityPerBatch, unit: ing.unit, unitCost: ing.unitCost } : l
                      ),
                    }));
                  }}
                  className="col-span-6 px-2 py-1.5 text-xs rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
                >
                  {ingredients.filter((i) => !i.archived).map((i) => (
                    <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0.01}
                  step="0.1"
                  value={line.quantityPerBatch}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      ingredients: f.ingredients.map((l, i) =>
                        i === idx ? { ...l, quantityPerBatch: Number(e.target.value) } : l
                      ),
                    }))
                  }
                  className="col-span-2 px-2 py-1.5 text-xs rounded-lg border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]"
                  aria-label="Quantity"
                />
                <span className="col-span-1 text-[11px] text-bark-muted">{line.unit}</span>
                <span className="col-span-2 text-right text-xs font-medium tabular-nums">
                  {formatINR(line.quantityPerBatch * line.unitCost)}
                </span>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, ingredients: f.ingredients.filter((_, i) => i !== idx) }))}
                  className="col-span-1 flex justify-center text-bark-muted hover:text-clay-red"
                  aria-label="Remove ingredient"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <label className="block text-xs font-medium">
            Allergen Note (record-only, no guarantee)
            <input type="text" value={form.allergenNote} onChange={(e) => setForm({ ...form, allergenNote: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
          </label>
          <label className="block text-xs font-medium">
            Instructions / Method
            <textarea rows={2} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm rounded-xl border border-sand dark:border-[#2d3b33] bg-cream dark:bg-[#121815]" />
          </label>
        </form>
      </Modal>
    </div>
  );
};
