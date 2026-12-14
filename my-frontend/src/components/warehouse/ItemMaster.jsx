import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home,
  Package,
  PackagePlus,
  Pencil,
  Search,
  Trash2,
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

const emptyForm = {
  item_code: "",
  item_name: "",
  category: "",
  default_unit: "boxes",
  default_temp: "-18°C",
  description: "",
};

export default function ItemMaster() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [units, setUnits] = useState([
    { name: "boxes", label: "Boxes" },
    { name: "kg", label: "Kg" },
    { name: "pallets", label: "Pallets" },
    { name: "bags", label: "Bags" },
    { name: "crates", label: "Crates" },
  ]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/warehouse/item-master");
      setItems(response.data);
      setError("");
    } catch {
      setError("Could not load item master. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
    api
      .get("/warehouse/units")
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) setUnits(res.data);
      })
      .catch(console.error);
  }, [load]);
  const closeForm = () => {
    setOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (editingId !== null)
        await api.put(`/warehouse/item-master/${editingId}`, form);
      else await api.post("/warehouse/item-master", form);
      toast({
        title: editingId !== null ? "Updated" : "Added",
        description: "Item Master saved",
      });
      closeForm();
      await load();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to save item",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/warehouse/item-master/${deleting.id}`);
      setDeleting(null);
      toast({ title: "Deleted", description: "Item removed from Item Master" });
      await load();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to delete item",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };
  const filtered = items.filter((item) =>
    [
      item.item_code,
      item.item_name,
      item.category,
      item.default_unit,
      item.default_temp,
      item.description,
    ].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    ),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const cell = "px-4 py-3.5 align-middle";
  const iconButton =
    "inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-violet-50 hover:text-violet-600";

  return (
    <div className="incoming-page space-y-2 text-slate-800">
      <section className="incoming-header">
        <div className="incoming-header-row">
          <div>
            <nav aria-label="Breadcrumb" className="incoming-breadcrumb">
              <Link to="/warehouse/dashboard" aria-label="Warehouse dashboard">
                <Home size={16} />
              </Link>
              <ChevronRight size={14} />
              <span>Item Master</span>
            </nav>
            <h1>Warehouse Item Master</h1>
            <p>Manage standard items, units and cooling temperatures.</p>
          </div>
          <Button
            type="button"
            className="incoming-register-button gap-2"
            onClick={() => {
              setEditingId(null);
              setForm(emptyForm);
              setOpen(true);
            }}
          >
            <PackagePlus size={16} /> Add Item
          </Button>
        </div>
      </section>
      <section className="incoming-list rounded-xl bg-white p-5 sm:p-6">
        <div className="incoming-toolbar">
          <div className="incoming-filters" aria-label="Filter incoming stock">
            <button
              type="button"
              aria-pressed="true"
              className="rounded-full border border-slate-900 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
            >
              View all <span className="text-slate-300">{items.length}</span>
            </button>
          </div>
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-slate-400 sm:w-56">
            <Search size={15} />
            <input
              aria-label="Search items"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search items"
              className="w-full bg-transparent text-[13px] text-slate-700 outline-none"
            />
          </label>
        </div>
        {error && (
          <div role="alert" className="mb-4 text-sm text-red-700">
            {error}{" "}
            <button type="button" onClick={load} className="underline">
              Retry
            </button>
          </div>
        )}
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-600">
              <tr>
                {[
                  "Item / code",
                  "Category",
                  "Default unit",
                  "Cooling temp",
                  "Action",
                ].map((heading) => (
                  <th key={heading} className="px-4 py-3 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {!loading &&
                visible.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className={cell}>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                          <Package size={17} />
                        </span>
                        <div>
                          <div className="font-medium">{item.item_name}</div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {item.item_code}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={cell}>{item.category || "—"}</td>
                    <td className={cell}>{item.default_unit}</td>
                    <td className={cell}>{item.default_temp || "—"}</td>
                    <td className={cell}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          title="Edit item"
                          aria-label={`Edit ${item.item_name}`}
                          className={iconButton}
                          onClick={() => {
                            setEditingId(item.id);
                            setForm({
                              item_code: item.item_code || "",
                              item_name: item.item_name || "",
                              category: item.category || "",
                              default_unit: item.default_unit || "boxes",
                              default_temp: item.default_temp || "",
                              description: item.description || "",
                            });
                            setOpen(true);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          title="Delete item"
                          aria-label={`Delete ${item.item_name}`}
                          className={`${iconButton} hover:text-red-600`}
                          onClick={() => setDeleting(item)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              {loading && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Loading items...
                  </td>
                </tr>
              )}
              {!loading && visible.length === 0 && !error && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <span>
              Page {currentPage} of {pages}
            </span>
            <span className="text-slate-300">|</span>
            <label className="flex items-center gap-2">
              Rows per page{" "}
              <span className="incoming-page-size">
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                >
                  {[10, 25, 50].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden="true" size={14} />
              </span>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
              className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="rounded-md bg-slate-100 px-3 py-2">
              {currentPage}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage === pages}
              onClick={() => setPage(currentPage + 1)}
              className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !busy) closeForm();
        }}
      >
        <DialogContent
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            event.currentTarget.focus();
          }}
          className="cooling-in-modal inventory-edit-modal"
        >
          <DialogHeader className="cooling-form-header">
            <DialogTitle>
              {editingId !== null ? "Edit item" : "Add item"}
            </DialogTitle>
            <DialogDescription>
              Set standard details for Cooling Store IN.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="cooling-form-layout">
            <div className="cooling-form-card space-y-4">
              <div>
                <Label htmlFor="master-code">Item Code (auto if blank)</Label>
                <Input
                  id="master-code"
                  value={form.item_code}
                  onChange={(event) =>
                    setForm({ ...form, item_code: event.target.value })
                  }
                  placeholder="e.g. ITM-001"
                />
              </div>
              <div>
                <Label htmlFor="master-name">Item Name *</Label>
                <Input
                  id="master-name"
                  required
                  value={form.item_name}
                  onChange={(event) =>
                    setForm({ ...form, item_name: event.target.value })
                  }
                  placeholder="e.g. Frozen Tuna"
                />
              </div>
              <div>
                <Label htmlFor="master-category">Category</Label>
                <Input
                  id="master-category"
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                  placeholder="e.g. Seafood, Dairy, Meat"
                />
              </div>
              <div>
                <Label htmlFor="master-unit">Default Unit</Label>
                <select
                  id="master-unit"
                  value={form.default_unit}
                  onChange={(event) =>
                    setForm({ ...form, default_unit: event.target.value })
                  }
                >
                  {units.map((u) => (
                    <option key={u.name} value={u.name}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="master-temp">Default Cooling Temp</Label>
                <Input
                  id="master-temp"
                  value={form.default_temp}
                  onChange={(event) =>
                    setForm({ ...form, default_temp: event.target.value })
                  }
                  placeholder="-18°C"
                />
              </div>
              <div>
                <Label htmlFor="master-description">Description</Label>
                <Input
                  id="master-description"
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Optional notes"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={closeForm}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={busy}
                  className="cooling-form-submit"
                >
                  {busy
                    ? "Saving..."
                    : editingId !== null
                      ? "Save Changes"
                      : "Add Item"}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!deleting}
        onOpenChange={(next) => {
          if (!next && !busy) setDeleting(null);
        }}
      >
        <DialogContent className="cooling-in-modal inventory-edit-modal">
          <DialogHeader className="cooling-form-header">
            <DialogTitle>Delete item?</DialogTitle>
            <DialogDescription>
              Remove {deleting?.item_name} from Item Master?
            </DialogDescription>
          </DialogHeader>
          <div className="cooling-form-layout">
            <div className="cooling-form-card">
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setDeleting(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={busy}
                  onClick={remove}
                >
                  {busy ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
