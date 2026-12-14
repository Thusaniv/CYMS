import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronRight,
  Home,
  Layers,
  Package,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import api from "../../api/axios";
import { useToast } from "../../hooks/use-toast";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";

const defaultTiers = () => [
  { min_days: "0", max_days: "15", rate_per_day: "10", description: "0 to 15 Days" },
  { min_days: "16", max_days: "30", rate_per_day: "15", description: "16 to 30 Days" },
  { min_days: "31", max_days: "", rate_per_day: "20", description: "Above 30 Days" },
];

const emptyForm = () => ({
  plan_name: "",
  default_item_name: "",
  default_category: "",
  is_default: false,
  description: "",
  tiers: defaultTiers(),
});

export default function SlabPricing() {
  const { toast } = useToast();
  const [plans, setPlans] = useState([]);
  const [itemMaster, setItemMaster] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/warehouse/slab-plans");
      setPlans(response.data || []);
      setError("");
    } catch {
      setError("Could not load pricing slabs. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    api
      .get("/warehouse/item-master")
      .then((res) => setItemMaster(res.data || []))
      .catch(() => {});
    api
      .get("/warehouse/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, [load]);

  const updateTier = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      tiers: prev.tiers.map((t, i) => (i === idx ? { ...t, [field]: value } : t)),
    }));
  };

  const addTier = () => {
    setForm((prev) => {
      const last = prev.tiers[prev.tiers.length - 1];
      const nextMin = last && last.max_days !== "" ? String(Number(last.max_days) + 1) : "";
      return {
        ...prev,
        tiers: [
          ...prev.tiers,
          { min_days: nextMin, max_days: "", rate_per_day: "", description: "" },
        ],
      };
    });
  };

  const removeTier = (idx) => {
    setForm((prev) => ({
      ...prev,
      tiers: prev.tiers.filter((_, i) => i !== idx),
    }));
  };

  const savePlan = async (event) => {
    event.preventDefault();
    if (!form.plan_name.trim()) {
      toast({ title: "Required", description: "Enter a slab plan name", variant: "destructive" });
      return;
    }
    if (form.tiers.length === 0) {
      toast({ title: "Required", description: "Add at least one day-range tier", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      if (editingId !== null) {
        await api.put(`/warehouse/slab-plans/${editingId}`, form);
      } else {
        await api.post("/warehouse/slab-plans", form);
      }
      toast({
        title: "Saved",
        description: editingId !== null ? "Slab plan updated" : "Slab plan created",
      });
      setForm(emptyForm());
      setEditingId(null);
      setOpen(false);
      await load();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to save slab plan",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const removePlan = async () => {
    setBusy(true);
    try {
      await api.delete(`/warehouse/slab-plans/${deleting.id}`);
      setDeleting(null);
      toast({ title: "Deleted", description: "Slab plan removed" });
      await load();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to delete slab plan",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const filtered = plans.filter((p) =>
    [p.plan_name, p.default_item_name, p.default_category, p.description, ...(p.tiers || []).map((t) => `${t.min_days}-${t.max_days} ${t.rate_per_day}`)]
      .some((v) => String(v ?? "").toLowerCase().includes(search.trim().toLowerCase()))
  );

  return (
    <div className="incoming-page space-y-2 text-slate-800">
      <section className="incoming-header rounded-xl border border-slate-200 border-l-4 border-l-violet-500 bg-white px-5 py-4 shadow-sm [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:text-slate-900 [&_p]:mt-1 [&_p]:text-xs [&_p]:text-slate-500">
        <div className="incoming-header-row flex flex-wrap items-center justify-between gap-3.5">
          <div>
            <nav aria-label="Breadcrumb" className="incoming-breadcrumb mb-[7px] flex items-center gap-2 text-[11px] font-medium text-slate-500 [&_a]:text-slate-400 [&_a:hover]:text-violet-600">
              <Link to="/warehouse/dashboard" aria-label="Warehouse dashboard">
                <Home size={16} />
              </Link>
              <ChevronRight size={14} />
              <span>Slab Pricing</span>
            </nav>
            <h1>Cooling Storage Slab Pricing</h1>
            <p>
              Create named slab plans (e.g. Fish Standard, Oil Rate) with flat per-unit/kg rates and set item defaults.
            </p>
          </div>
          <Button
            type="button"
            className="incoming-register-button gap-2 !bg-slate-900 !text-white hover:!bg-slate-800"
            onClick={() => {
              setEditingId(null);
              setForm(emptyForm());
              setOpen(true);
            }}
          >
            <Plus size={16} />
            Add Slab Plan
          </Button>
        </div>
      </section>

      <section className="incoming-list rounded-xl bg-white p-5 sm:p-6 space-y-5 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5">
        <div className="incoming-toolbar mb-[18px] flex flex-wrap items-center justify-between gap-3">
          <div className="incoming-filters flex flex-wrap gap-2 [&_button]:px-2.5 [&_button]:py-[5px] [&_button]:text-[11px]" aria-label="Filter slab plans">
            <button
              type="button"
              aria-pressed="true"
              className="rounded-full border border-slate-900 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
            >
              View all <span className="text-slate-300">{plans.length}</span>
            </button>
          </div>
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-slate-400 sm:w-64">
            <Search size={15} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search slab plans or items..."
              className="w-full bg-transparent text-[13px] text-slate-700 outline-none"
            />
          </label>
        </div>

        {error && (
          <div role="alert" className="text-sm text-red-700">
            {error}{" "}
            <button type="button" onClick={load} className="underline">
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading slab plans...</div>
        ) : error ? null : filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No slab plans found. Click &ldquo;Add Slab Plan&rdquo; to create one.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((plan) => (
              <div
                key={plan.id}
                className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition"
              >
                <div className="h-1.5 w-full bg-gradient-to-r from-violet-600 to-purple-400" />
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold text-slate-900">{plan.plan_name}</h3>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {plan.default_item_name && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-[11px] font-semibold text-violet-800">
                            <Package size={12} />
                            Item: {plan.default_item_name}
                          </span>
                        )}
                        {plan.default_category && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 border border-cyan-200 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-800">
                            Category: {plan.default_category}
                          </span>
                        )}
                        {!plan.default_item_name && !plan.default_category && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                            General Plan
                          </span>
                        )}
                        {plan.is_default && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <Star size={11} className="fill-emerald-600 text-emerald-600" />
                            System Default
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        title="Edit slab plan"
                        onClick={() => {
                          setEditingId(plan.id);
                          setForm({
                            plan_name: plan.plan_name || "",
                            default_item_name: plan.default_item_name || "",
                            default_category: plan.default_category || "",
                            is_default: Boolean(plan.is_default),
                            description: plan.description || "",
                            tiers:
                              Array.isArray(plan.tiers) && plan.tiers.length > 0
                                ? plan.tiers.map((t) => ({
                                    min_days: String(t.min_days),
                                    max_days: t.max_days !== null && t.max_days !== undefined ? String(t.max_days) : "",
                                    rate_per_day: String(t.rate_per_day),
                                    description: t.description || "",
                                  }))
                                : defaultTiers(),
                          });
                          setOpen(true);
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        title="Delete slab plan"
                        onClick={() => setDeleting(plan)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                      <Layers size={14} className="text-slate-400" />
                      Rate Slabs (flat per unit / kg)
                    </div>
                    <div className="space-y-1.5">
                      {(plan.tiers || []).map((t, idx) => (
                        <div
                          key={t.id || idx}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span className="text-slate-600 font-medium">
                            {t.max_days !== null && t.max_days !== undefined
                              ? `${t.min_days} - ${t.max_days} days`
                              : `${t.min_days}+ days`}
                          </span>
                          <span className="font-bold text-slate-900">
                            Rs. {Number(t.rate_per_day || 0).toFixed(2)}/unit
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add / Edit Slab Plan Modal */}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!busy) {
            setOpen(next);
            if (!next) {
              setEditingId(null);
              setForm(emptyForm());
            }
          }
        }}
      >
        <DialogContent className="cooling-in-modal max-w-xl !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 !p-0 !gap-0 !max-w-[760px]">
          <DialogHeader className="cooling-form-header border-b border-slate-200 bg-white pb-4 pl-[22px] pr-12 pt-[18px] [&_h2]:text-lg [&_h2]:text-slate-900 [&_p]:mt-1 [&_p]:text-xs [&_p]:text-slate-500">
            <DialogTitle>{editingId !== null ? "Edit Slab Plan" : "Create New Slab Plan"}</DialogTitle>
            <DialogDescription>
              Name your slab plan, optionally link it as the default for an item (e.g. Fish, Oil), and set flat per-unit/kg day ranges.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={savePlan} className="cooling-form-layout flex flex-col gap-3 p-4">
            <div className="cooling-form-card space-y-4 min-w-0 rounded-[10px] border border-slate-200 bg-white p-[18px] [&_label]:text-xs [&_label]:font-semibold [&_label]:text-slate-600">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label htmlFor="plan-name">Slab Plan Name *</Label>
                  <Input
                    id="plan-name"
                    required
                    value={form.plan_name}
                    onChange={(e) => setForm({ ...form, plan_name: e.target.value })}
                    placeholder="e.g. Fish Standard, Seafood Slab"
                  />
                </div>
                <div>
                  <Label htmlFor="plan-item">Auto-Default for Item</Label>
                  <select
                    id="plan-item"
                    className="w-full h-10 mt-1 rounded-md border border-input bg-white px-3 text-sm"
                    value={
                      itemMaster.some((m) => m.item_name === form.default_item_name) || form.default_item_name === ""
                        ? form.default_item_name
                        : "__custom__"
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm({ ...form, default_item_name: val === "__custom__" ? " " : val });
                    }}
                  >
                    <option value="">-- None --</option>
                    {itemMaster.map((m) => (
                      <option key={m.id} value={m.item_name}>
                        {m.item_name}{m.category ? ` (${m.category})` : ""}
                      </option>
                    ))}
                    <option value="__custom__">+ Type Custom Item Name...</option>
                  </select>
                  {form.default_item_name !== "" &&
                    !itemMaster.some((m) => m.item_name === form.default_item_name) && (
                      <Input
                        className="mt-2 h-9"
                        value={form.default_item_name.trimStart()}
                        onChange={(e) => setForm({ ...form, default_item_name: e.target.value })}
                        placeholder="Type custom item name"
                      />
                    )}
                </div>
                <div>
                  <Label htmlFor="plan-category">Auto-Default for Category</Label>
                  <select
                    id="plan-category"
                    className="w-full h-10 mt-1 rounded-md border border-input bg-white px-3 text-sm"
                    value={
                      categories.some((c) => c.name === form.default_category) || form.default_category === ""
                        ? form.default_category
                        : "__custom__"
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm({ ...form, default_category: val === "__custom__" ? " " : val });
                    }}
                  >
                    <option value="">-- None --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    <option value="__custom__">+ Type Custom Category...</option>
                  </select>
                  {form.default_category !== "" &&
                    !categories.some((c) => c.name === form.default_category) && (
                      <Input
                        className="mt-2 h-9"
                        value={form.default_category.trimStart()}
                        onChange={(e) => setForm({ ...form, default_category: e.target.value })}
                        placeholder="Type custom category"
                      />
                    )}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.is_default)}
                  onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
                  style={{ width: 16, height: 16, minHeight: 16 }}
                  className="rounded border-slate-300 shrink-0"
                />
                Set as general fallback default (when an item has no specific default plan)
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Day Range Tiers (Rate per Unit / Kg)</Label>
                  <Button type="button" size="sm" variant="outline" onClick={addTier} className="h-7 text-xs gap-1">
                    <Plus size={13} /> Add Range
                  </Button>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {form.tiers.map((tier, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                      <div className="col-span-3">
                        <Label className="text-[10px] text-slate-500">Min Days</Label>
                        <Input
                          type="number"
                          min="0"
                          required
                          className="h-8 text-xs bg-white"
                          value={tier.min_days}
                          onChange={(e) => updateTier(idx, "min_days", e.target.value)}
                        />
                      </div>
                      <div className="col-span-3">
                        <Label className="text-[10px] text-slate-500">Max Days</Label>
                        <Input
                          type="number"
                          min="1"
                          className="h-8 text-xs bg-white"
                          placeholder="∞"
                          value={tier.max_days}
                          onChange={(e) => updateTier(idx, "max_days", e.target.value)}
                        />
                      </div>
                      <div className="col-span-5">
                        <Label className="text-[10px] text-slate-500">Rate (Rs. / unit)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          required
                          className="h-8 text-xs bg-white"
                          value={tier.rate_per_day}
                          onChange={(e) => updateTier(idx, "rate_per_day", e.target.value)}
                        />
                      </div>
                      <div className="col-span-1 flex justify-end pt-4">
                        {form.tiers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeTier(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                            title="Remove range"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setOpen(false);
                    setEditingId(null);
                    setForm(emptyForm());
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={busy} className="cooling-form-submit !bg-slate-900 !text-white hover:!bg-slate-800">
                  {busy ? "Saving..." : editingId !== null ? "Save Slab Plan" : "Create Slab Plan"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog
        open={!!deleting}
        onOpenChange={(next) => {
          if (!next && !busy) setDeleting(null);
        }}
      >
        <DialogContent className="cooling-in-modal inventory-edit-modal !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 !p-0 !gap-0 !max-w-[480px]">
          <DialogHeader className="cooling-form-header border-b border-slate-200 bg-white pb-4 pl-[22px] pr-12 pt-[18px] [&_h2]:text-lg [&_h2]:text-slate-900 [&_p]:mt-1 [&_p]:text-xs [&_p]:text-slate-500">
            <DialogTitle>Delete slab plan?</DialogTitle>
            <DialogDescription>
              Remove &ldquo;{deleting?.plan_name}&rdquo; and all of its day ranges? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 px-6 pb-6">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={busy} onClick={removePlan}>
              {busy ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
