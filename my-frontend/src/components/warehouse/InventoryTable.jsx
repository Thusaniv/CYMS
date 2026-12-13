import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Home,
  Package,
  Pencil,
  Printer,
  Search,
} from "lucide-react";
import api from "../../api/axios";
import { printGatePassSlip } from "../../lib/printGatePass";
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

export default function InventoryTable() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/warehouse/items");
      setItems(response.data);
      setError("");
    } catch {
      setError("Could not load inventory. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const today = new Date().toISOString().slice(0, 10);
  const isOverdue = (item) =>
    item.owner_type === "outside" &&
    item.status !== "out" &&
    item.expected_out_date &&
    String(item.expected_out_date).slice(0, 10) < today;
  const filtered = items.filter(
    (item) =>
      (filter === "all" ||
        (filter === "overdue"
          ? isOverdue(item)
          : item.owner_type === filter)) &&
      [
        item.item_name,
        item.batch_code,
        item.customer_name,
        item.token_no,
        item.storage_location,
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
  const filters = [
    { key: "all", label: "View all", count: items.length },
    {
      key: "internal",
      label: "Own store",
      count: items.filter((item) => item.owner_type === "internal").length,
    },
    {
      key: "outside",
      label: "Outside customers",
      count: items.filter((item) => item.owner_type === "outside").length,
    },
    { key: "overdue", label: "Overdue", count: items.filter(isOverdue).length },
  ];

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.put(`/warehouse/items/${editing.id}`, {
        storage_location: editing.storage_location,
        storage_temp: editing.storage_temp,
        expected_out_date: editing.expected_out_date
          ? String(editing.expected_out_date).slice(0, 10)
          : null,
        notes: editing.notes,
      });
      toast({ title: "Updated", description: "Warehouse item details saved" });
      setEditing(null);
      await load();
    } catch {
      toast({
        title: "Error",
        description: "Failed to update item",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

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
              <span>Inventory</span>
            </nav>
            <h1>Cooling Warehouse Inventory</h1>
            <p>Manage own store stock and outside customer items in cooling.</p>
          </div>
        </div>
      </section>
      <section className="incoming-list rounded-xl bg-white p-5 sm:p-6">
        <div className="incoming-toolbar">
          <div className="incoming-filters" aria-label="Filter incoming stock">
            {filters.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setFilter(tab.key);
                  setPage(1);
                }}
                aria-pressed={filter === tab.key}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium ${filter === tab.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
              >
                {tab.label}{" "}
                <span
                  className={
                    filter === tab.key ? "text-slate-300" : "text-slate-400"
                  }
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-slate-400 sm:w-56">
            <Search size={15} />
            <input
              aria-label="Search inventory"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search inventory"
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
          <table className="w-full min-w-[950px] border-collapse text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-600">
              <tr>
                {[
                  "Item / batch",
                  "Owner",
                  "Remaining / total",
                  "Room / temp",
                  "IN / expected out",
                  "Status",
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
                  <tr
                    key={item.id}
                    className={
                      isOverdue(item) ? "bg-rose-50/50" : "hover:bg-slate-50/70"
                    }
                  >
                    <td className={cell}>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                          <Package size={17} />
                        </span>
                        <div>
                          <div className="font-medium">{item.item_name}</div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {item.batch_code}
                            {item.token_no ? ` · ${item.token_no}` : ""}
                          </div>
                          {item.category && (
                            <div className="text-xs text-slate-500">
                              {item.category}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className={cell}>
                      {item.owner_type === "internal"
                        ? "Own store"
                        : item.customer_name || "Outside customer"}
                    </td>
                    <td className={cell}>
                      {item.remaining_quantity} / {item.quantity} {item.unit}
                    </td>
                    <td className={cell}>
                      {item.storage_location || "—"}
                      <div className="text-xs text-slate-500">
                        {item.storage_temp || "—"}
                      </div>
                    </td>
                    <td className={cell}>
                      {item.in_date ? String(item.in_date).slice(0, 10) : "—"}
                      {item.expected_out_date && (
                        <div
                          className={`flex items-center gap-1 text-xs ${isOverdue(item) ? "text-rose-600" : "text-slate-500"}`}
                        >
                          {isOverdue(item) && <AlertTriangle size={12} />}Out:{" "}
                          {String(item.expected_out_date).slice(0, 10)}
                        </div>
                      )}
                    </td>
                    <td className={cell}>
                      <span className="inline-flex items-center justify-center rounded-md border border-slate-200 px-3 py-1 text-center text-xs">
                        {isOverdue(item)
                          ? "Overdue"
                          : item.status === "in_store"
                            ? "In Cooling"
                            : item.status === "partial_out"
                              ? "Partial Out"
                              : "Completed Out"}
                      </span>
                    </td>
                    <td className={cell}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          title="View details"
                          aria-label={`View ${item.batch_code}`}
                          onClick={() => setViewing(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          title="Edit item"
                          aria-label={`Edit ${item.batch_code}`}
                          onClick={() => setEditing({ ...item })}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-violet-50 hover:text-violet-600"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          title="Print batch slip"
                          aria-label={`Print ${item.batch_code}`}
                          onClick={() =>
                            printGatePassSlip({
                              ...item,
                              pass_no: item.token_no || item.batch_code,
                              pass_type: "in",
                              quantity_moved: item.remaining_quantity,
                              customer_name: item.customer_name || "Own Store",
                              person_name: item.driver_name || "Storekeeper",
                              issued_at: item.in_date,
                              status: item.status,
                            })
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Printer size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              {loading && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Loading inventory...
                  </td>
                </tr>
              )}
              {!loading && visible.length === 0 && !error && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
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
        open={!!editing}
        onOpenChange={(open) => {
          if (!open && !saving) setEditing(null);
        }}
      >
        <DialogContent
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            event.currentTarget.focus();
          }}
          className="cooling-in-modal inventory-edit-modal max-h-[90dvh] overflow-y-auto bg-white p-0"
        >
          <DialogHeader className="cooling-form-header">
            <DialogTitle>Edit inventory item</DialogTitle>
            <DialogDescription>
              Update storage details for {editing?.batch_code}.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <form onSubmit={save} className="cooling-form-layout">
              <div className="cooling-form-card space-y-4">
                <div>
                  <Label htmlFor="inventory-location">
                    Room / Rack Location
                  </Label>
                  <Input
                    id="inventory-location"
                    value={editing.storage_location || ""}
                    onChange={(event) =>
                      setEditing({
                        ...editing,
                        storage_location: event.target.value,
                      })
                    }
                    placeholder="e.g. Room A - Rack 3"
                  />
                </div>
                <div>
                  <Label htmlFor="inventory-temp">Cooling Temp</Label>
                  <Input
                    id="inventory-temp"
                    value={editing.storage_temp || ""}
                    onChange={(event) =>
                      setEditing({
                        ...editing,
                        storage_temp: event.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="inventory-date">
                    Expected Finish / Out Date
                  </Label>
                  <Input
                    id="inventory-date"
                    type="date"
                    value={
                      editing.expected_out_date
                        ? String(editing.expected_out_date).slice(0, 10)
                        : ""
                    }
                    onChange={(event) =>
                      setEditing({
                        ...editing,
                        expected_out_date: event.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="inventory-notes">Notes</Label>
                  <Input
                    id="inventory-notes"
                    value={editing.notes || ""}
                    onChange={(event) =>
                      setEditing({ ...editing, notes: event.target.value })
                    }
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="cooling-form-submit"
                    type="submit"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(viewing)} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{viewing?.item_name} ({viewing?.batch_code})</DialogTitle>
            <DialogDescription>Cooling warehouse batch details</DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="grid grid-cols-2 gap-3 text-xs pt-2">
              <div><span className="text-slate-500">Owner:</span> <strong>{viewing.owner_type === "internal" ? "Own store" : viewing.customer_name || "Outside"}</strong></div>
              <div><span className="text-slate-500">Token:</span> <strong>{viewing.token_no || "—"}</strong></div>
              <div><span className="text-slate-500">Remaining:</span> <strong>{viewing.remaining_quantity} / {viewing.quantity} {viewing.unit}</strong></div>
              <div><span className="text-slate-500">Room / Temp:</span> <strong>{viewing.storage_location || "—"} ({viewing.storage_temp || "—"})</strong></div>
              <div><span className="text-slate-500">IN Date:</span> <strong>{viewing.in_date ? String(viewing.in_date).slice(0, 10) : "—"}</strong></div>
              <div><span className="text-slate-500">Expected Out:</span> <strong>{viewing.expected_out_date ? String(viewing.expected_out_date).slice(0, 10) : "—"}</strong></div>
              <div><span className="text-slate-500">Lorry No:</span> <strong>{viewing.lorry_no || "—"}</strong></div>
              <div><span className="text-slate-500">Driver:</span> <strong>{viewing.driver_name || "—"}</strong></div>
              {viewing.notes && (
                <div className="col-span-2 rounded bg-slate-50 p-2 text-slate-700">
                  <span className="text-slate-500">Notes:</span> {viewing.notes}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
