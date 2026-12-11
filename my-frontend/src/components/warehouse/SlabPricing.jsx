import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home,
  Layers,
  Pencil,
  Plus,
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
  min_days: "",
  max_days: "",
  rate_per_day: "",
  description: "",
};

export default function SlabPricing() {
  const { toast } = useToast();
  const [slabs, setSlabs] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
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
      const response = await api.get("/warehouse/slabs");
      setSlabs(response.data);
      setError("");
    } catch {
      setError("Could not load pricing slabs. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const create = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (editingId !== null)
        await api.put(`/warehouse/slabs/${editingId}`, form);
      else await api.post("/warehouse/slabs", form);
      toast({
        title: "Saved",
        description:
          editingId !== null ? "Storage slab updated" : "Storage slab added",
      });
      setForm(emptyForm);
      setEditingId(null);
      setOpen(false);
      await load();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to save slab",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/warehouse/slabs/${deleting.id}`);
      setDeleting(null);
      toast({ title: "Deleted", description: "Slab removed" });
      await load();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to delete slab",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };
  const filtered = slabs.filter((slab) =>
    [slab.min_days, slab.max_days, slab.rate_per_day, slab.description].some(
      (value) =>
        String(value ?? "")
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
              <span>Slab Pricing</span>
            </nav>
            <h1>Cooling Storage Slab Pricing</h1>
            <p>Manage day-based rates for outside customer pickups.</p>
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
            <Plus size={16} /> Add Pricing Slab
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
              View all <span className="text-slate-300">{slabs.length}</span>
            </button>
          </div>
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-slate-400 sm:w-56">
            <Search size={15} />
            <input
              aria-label="Search pricing slabs"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search pricing slabs"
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
          <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-600">
              <tr>
                {[
                  "Day range",
                  "Rate per day / unit",
                  "Description",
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
                visible.map((slab) => (
                  <tr key={slab.id} className="hover:bg-slate-50/70">
                    <td className={cell}>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                          <Layers size={17} />
                        </span>
                        <span className="font-medium">
                          {slab.max_days !== null
                            ? `${slab.min_days} – ${slab.max_days} days`
                            : `${slab.min_days}+ days`}
                        </span>
                      </div>
                    </td>
                    <td className={cell}>
                      Rs. {Number(slab.rate_per_day).toFixed(2)}
                    </td>
                    <td className={cell}>{slab.description || "—"}</td>
                    <td className={cell}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          title="Edit pricing slab"
                          aria-label={`Edit slab starting at ${slab.min_days} days`}
                          onClick={() => {
                            setEditingId(slab.id);
                            setForm({
                              min_days: slab.min_days,
                              max_days: slab.max_days ?? "",
                              rate_per_day: slab.rate_per_day,
                              description: slab.description || "",
                            });
                            setOpen(true);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-violet-50 hover:text-violet-600"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          title="Delete pricing slab"
                          aria-label={`Delete slab starting at ${slab.min_days} days`}
                          onClick={() => setDeleting(slab)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              {loading && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-slate-500">
                    Loading pricing slabs...
                  </td>
                </tr>
              )}
              {!loading && visible.length === 0 && !error && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-slate-500">
                    No pricing slabs found.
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
          if (!busy) {
            setOpen(next);
            if (!next) {
              setEditingId(null);
              setForm(emptyForm);
            }
          }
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
              {editingId !== null ? "Edit pricing slab" : "Add pricing slab"}
            </DialogTitle>
            <DialogDescription>
              Set a day range and rate for outside customer pickups.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={create} className="cooling-form-layout">
            <div className="cooling-form-card space-y-4">
              <div>
                <Label htmlFor="slab-min">Min Days *</Label>
                <Input
                  id="slab-min"
                  required
                  type="number"
                  min="0"
                  value={form.min_days}
                  onChange={(event) =>
                    setForm({ ...form, min_days: event.target.value })
                  }
                  placeholder="e.g. 0"
                />
              </div>
              <div>
                <Label htmlFor="slab-max">Max Days (blank = unlimited)</Label>
                <Input
                  id="slab-max"
                  type="number"
                  min="1"
                  value={form.max_days}
                  onChange={(event) =>
                    setForm({ ...form, max_days: event.target.value })
                  }
                  placeholder="e.g. 15"
                />
              </div>
              <div>
                <Label htmlFor="slab-rate">Rate / Day / Unit (Rs.) *</Label>
                <Input
                  id="slab-rate"
                  required
                  type="number"
                  step="0.01"
                  value={form.rate_per_day}
                  onChange={(event) =>
                    setForm({ ...form, rate_per_day: event.target.value })
                  }
                  placeholder="e.g. 10"
                />
              </div>
              <div>
                <Label htmlFor="slab-description">Description</Label>
                <Input
                  id="slab-description"
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="e.g. 0 to 15 Days Slab"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setOpen(false);
                    setEditingId(null);
                    setForm(emptyForm);
                  }}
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
                      : "Add Pricing Slab"}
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
            <DialogTitle>Delete pricing slab?</DialogTitle>
            <DialogDescription>
              Remove the slab starting at {deleting?.min_days} days? This
              affects future storage-charge calculations.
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
