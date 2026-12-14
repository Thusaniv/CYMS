import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Home,
  Package,
  Pencil,
  Printer,
  Search,
  Trash2,
} from "lucide-react";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { useToast } from "../../hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import api from "../../api/axios";
import { printGatePassSlip } from "../../lib/printGatePass";
import OutboundModal from "../../components/warehouse/OutboundModal";
import { useAuth } from "../../hooks/useAuth";
import { hasPermission } from "../../lib/permissions";

const paths = [
  { key: "all", label: "View all" },
  { key: "direct_to_store", label: "Direct to store" },
  { key: "store_invoice_pickup", label: "Invoice pickup" },
  { key: "outside_customer_pickup", label: "Outside customer" },
];

export default function WarehouseOutbound() {
  const [records, setRecords] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState("");
  const [editingRecord, setEditingRecord] = useState(null);
  const [editForm, setEditForm] = useState({
    out_date: "",
    invoice_no: "",
    lorry_no: "",
    person_name: "",
    person_id_no: "",
    payment_status: "paid",
    payment_method: "Cash",
    notes: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingRecord, setDeletingRecord] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/warehouse/outbound");
      setRecords(response.data);
      setError("");
    } catch {
      setError("Could not load outbound records. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const updatePass = async (action) => {
    setUpdating(true);
    setActionError("");
    try {
      await api.patch(
        `/warehouse/gate-passes/${selected.gate_pass_id}/${action}`,
      );
      setSelected(null);
      await load();
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Could not update gate pass.",
      );
    } finally {
      setUpdating(false);
    }
  };

  const filtered = records.filter(
    (record) =>
      (filter === "all" || record.outbound_path === filter) &&
      [
        record.batch_code,
        record.item_name,
        record.pass_no,
        record.customer_name,
        record.lorry_no,
        record.person_name,
        record.invoice_no,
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
    "inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-600 disabled:opacity-40";

  return (
    <WarehouseLayout>
      <div className="incoming-page mx-auto max-w-7xl space-y-2 text-slate-800">
        <section className="incoming-header !border-l-4 !border-l-violet-500 [padding:16px_20px] [border:1px_solid_#e2e8f0] [border-left:4px_solid_#8b5cf6] [border-radius:12px] [background:#fff] [box-shadow:0_1px_3px_rgb(15_23_42_/_6%)] [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:leading-[1.3] [&_h1]:text-slate-900 [&_p]:mt-[3px] [&_p]:text-xs [&_p]:text-slate-500 [&_.incoming-register-button]:h-[34px] [&_.incoming-register-button]:bg-slate-900 [&_.incoming-register-button]:px-3 [&_.incoming-register-button]:text-xs [&_.incoming-register-button]:text-white [&_.incoming-register-button]:shadow-[0_2px_4px_rgb(15_23_42_/_12%)] [&_.incoming-register-button:hover]:bg-[#26324a]">
          <div className="incoming-header-row [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:14px]">
            <div>
              <nav aria-label="Breadcrumb" className="incoming-breadcrumb [display:flex] [align-items:center] [gap:8px] [margin-bottom:7px] [font-size:11px] [font-weight:500] [color:#64748b] [&_a]:text-slate-400 [&_a:hover]:text-violet-600">
                <Link
                  to="/warehouse/dashboard"
                  aria-label="Warehouse dashboard"
                >
                  <Home size={16} />
                </Link>
                <ChevronRight size={14} />
                <span>Warehouse Outbound</span>
              </nav>
              <h1>Warehouse Outbound</h1>
              <p>Manage outgoing stock, customer pickups and gate passes.</p>
            </div>
            <OutboundModal onCreated={load} />
          </div>
        </section>
        <section className="incoming-list [padding:18px_20px] rounded-xl bg-white p-5 sm:p-6 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5 [&_table_td_.text-xs]:text-[11px] [&_input]:text-xs">
          <div className="incoming-toolbar [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:12px] [margin-bottom:18px] [&>label]:w-56 [&>label]:max-w-full">
            <div
              className="incoming-filters [display:flex] [flex-wrap:wrap] [gap:8px] [&_button]:px-2.5 [&_button]:py-[5px] [&_button]:text-[11px]"
              aria-label="Filter outbound stock"
            >
              {paths.map((path) => (
                <button
                  key={path.key}
                  type="button"
                  onClick={() => {
                    setFilter(path.key);
                    setPage(1);
                  }}
                  aria-pressed={filter === path.key}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium ${filter === path.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
                >
                  {path.label}{" "}
                  <span
                    className={
                      filter === path.key ? "text-slate-300" : "text-slate-400"
                    }
                  >
                    {path.key === "all"
                      ? records.length
                      : records.filter(
                          (record) => record.outbound_path === path.key,
                        ).length}
                  </span>
                </button>
              ))}
            </div>
            <label className="flex h-9 w-full items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-slate-400 sm:w-56">
              <Search size={15} />
              <input
                aria-label="Search outbound stock"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search"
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
            <table className="w-full min-w-[850px] border-collapse text-left text-[13px]">
              <thead className="border-b border-slate-200 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-600">
                <tr>
                  {[
                    "Item / batch",
                    "Path",
                    "Quantity",
                    "Out date",
                    "Customer / person",
                    "Storage charge",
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
                  visible.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50/70">
                      <td className={cell}>
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                            <Package size={17} />
                          </span>
                          <div>
                            <div className="font-medium">
                              {record.item_name}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500">
                              {record.batch_code}
                              {record.pass_no ? ` · ${record.pass_no}` : ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className={cell}>
                        {paths.find((p) => p.key === record.outbound_path)
                          ?.label || record.outbound_path}
                      </td>
                      <td className={cell}>
                        {record.quantity_out} {record.unit}
                      </td>
                      <td className={cell}>
                        {record.out_date?.slice(0, 10) || "—"}
                      </td>
                      <td className={cell}>
                        {record.customer_name || record.person_name || "—"}
                        <div className="text-xs text-slate-500">
                          {record.lorry_no || "—"}
                        </div>
                      </td>
                      <td className={cell}>
                        {Number(record.total_storage_charge) > 0
                          ? `Rs. ${Number(record.total_storage_charge).toFixed(2)}`
                          : "—"}
                      </td>
                      <td className={cell}>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className={iconButton}
                            title="View details"
                            aria-label={`View ${record.batch_code}`}
                            onClick={() => setSelected(record)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className={iconButton}
                            title={
                              record.pass_no
                                ? "Print gate pass"
                                : "Print transfer slip"
                            }
                            aria-label={`Print gate pass for ${record.batch_code}`}
                            onClick={() =>
                              printGatePassSlip({
                                ...record,
                                pass_no: record.pass_no || record.batch_code,
                                pass_type:
                                  record.outbound_path === "direct_to_store"
                                    ? "out_store"
                                    : record.outbound_path === "store_invoice_pickup"
                                    ? "out_invoice"
                                    : "out_outside",
                                customer_name: record.customer_name || "Own Store",
                                quantity_moved: record.quantity_out,
                                status: record.gate_status || "active",
                                invoice_ref: record.invoice_no,
                                slab_amount: record.total_storage_charge,
                                slab_days: record.days_stored,
                                issued_at: record.out_date,
                              })
                            }
                          >
                            <Printer size={15} />
                          </button>
                          {record.gate_pass_id && record.gate_status === "active" && (
                            <button
                              type="button"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-emerald-600 hover:bg-emerald-50"
                              title="Verify gate exit"
                              aria-label={`Verify gate exit for ${record.batch_code}`}
                              onClick={async () => {
                                await api.patch(`/warehouse/gate-passes/${record.gate_pass_id}/verify`);
                                load();
                              }}
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          )}
                          {record.outbound_path === "outside_customer_pickup" &&
                            record.payment_status === "pending" && (
                              <button
                                type="button"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-amber-600 hover:bg-amber-50"
                                title="Mark paid (Cash)"
                                aria-label={`Mark paid for ${record.batch_code}`}
                                onClick={async () => {
                                  await api.patch(`/warehouse/outbound/${record.id}/pay`, {
                                    payment_method: "Cash",
                                  });
                                  load();
                                }}
                              >
                                <Banknote size={15} />
                              </button>
                            )}
                          {hasPermission(user, "warehouse.outbound") && (
                            <>
                              <button
                                type="button"
                                className={iconButton}
                                title="Edit outbound record"
                                aria-label={`Edit ${record.batch_code}`}
                                onClick={() => {
                                  setEditingRecord(record);
                                  setEditForm({
                                    out_date: record.out_date ? String(record.out_date).slice(0, 10) : "",
                                    invoice_no: record.invoice_no || "",
                                    lorry_no: record.lorry_no || "",
                                    person_name: record.person_name || "",
                                    person_id_no: record.person_id_no || "",
                                    payment_status: record.payment_status || "paid",
                                    payment_method: record.payment_method || "Cash",
                                    notes: record.notes || "",
                                  });
                                }}
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-rose-600 hover:bg-rose-50"
                                title="Delete & restore stock"
                                aria-label={`Delete ${record.batch_code}`}
                                onClick={() => setDeletingRecord(record)}
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                {loading && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-slate-500"
                    >
                      Loading outbound stock...
                    </td>
                  </tr>
                )}
                {!loading && visible.length === 0 && !error && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-slate-500"
                    >
                      No outbound records found.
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
                <span className="incoming-page-size relative inline-flex h-8 w-16 flex-none [&_select]:h-full [&_select]:w-full [&_select]:cursor-pointer [&_select]:appearance-none [&_select]:rounded-md [&_select]:border [&_select]:border-slate-300 [&_select]:bg-white [&_select]:py-0 [&_select]:pl-3 [&_select]:pr-7 [&_select]:text-slate-700 [&_select:focus-visible]:outline [&_select:focus-visible]:outline-2 [&_select:focus-visible]:outline-offset-2 [&_select:focus-visible]:outline-violet-500 [&_svg]:pointer-events-none [&_svg]:absolute [&_svg]:right-2.5 [&_svg]:top-1/2 [&_svg]:-translate-y-1/2 [&_svg]:text-slate-500">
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
                  <span aria-hidden="true" className="outbound-select-arrow [position:absolute] [right:10px] [top:50%] [transform:translateY(-55%)] [color:#64748b] [pointer-events:none] [font-size:16px]">
                    ⌄
                  </span>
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
          open={!!selected}
          onOpenChange={(open) => {
            if (!open && !updating) {
              setSelected(null);
              setActionError("");
            }
          }}
        >
          <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto border-slate-200 bg-white text-slate-800">
            <DialogHeader>
              <DialogTitle>Outbound details</DialogTitle>
              <DialogDescription>
                Stock and gate pass information.
              </DialogDescription>
            </DialogHeader>
            {selected && (
              <>
                <dl className="text-sm">
                  {[
                    ["Batch", selected.batch_code],
                    ["Item", selected.item_name],
                    [
                      "Path",
                      paths.find((p) => p.key === selected.outbound_path)
                        ?.label,
                    ],
                    ["Quantity", `${selected.quantity_out} ${selected.unit}`],
                    ["Out date", selected.out_date?.slice(0, 10)],
                    ["Customer", selected.customer_name],
                    ["Invoice", selected.invoice_no],
                    ["Gate pass", selected.pass_no],
                    ["Gate status", selected.gate_status],
                    ["Lorry", selected.lorry_no],
                    ["Person", selected.person_name],
                    [
                      "Storage charge",
                      `Rs. ${Number(selected.total_storage_charge || 0).toFixed(2)}`,
                    ],
                    ["Payment status", selected.payment_status],
                    ["Notes", selected.notes],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex gap-3 border-b border-slate-200 py-2"
                    >
                      <dt className="w-2/5 text-slate-500">{label}</dt>
                      <dd className="flex-1 font-medium">{value || "—"}</dd>
                    </div>
                  ))}
                </dl>
                {actionError && (
                  <p role="alert" className="text-sm text-red-600">
                    {actionError}
                  </p>
                )}
                {selected.gate_status === "active" &&
                  hasPermission(user, "warehouse.gate_passes") && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => updatePass("verify")}
                        className="rounded-md border border-slate-300 px-3 py-2 text-xs hover:bg-slate-50 disabled:opacity-50"
                      >
                        Verify pass
                      </button>
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => updatePass("cancel")}
                        className="rounded-md border border-red-200 px-3 py-2 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Cancel pass
                      </button>
                    </div>
                  )}
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Outbound Dialog */}
        <Dialog open={Boolean(editingRecord)} onOpenChange={(next) => !next && !savingEdit && setEditingRecord(null)}>
          <DialogContent className="cooling-in-modal inventory-edit-modal">
            <DialogHeader className="cooling-form-header">
              <DialogTitle>Edit Outbound — {editingRecord?.batch_code}</DialogTitle>
              <DialogDescription>
                Update out date, transport/person details, payment status, or notes.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingEdit(true);
                try {
                  await api.put(`/warehouse/outbound/${editingRecord.id}`, editForm);
                  toast({ title: "Updated", description: "Outbound record updated" });
                  setEditingRecord(null);
                  load();
                } catch (err) {
                  toast({
                    title: "Error",
                    description: err.response?.data?.message || "Failed to update outbound record",
                    variant: "destructive",
                  });
                } finally {
                  setSavingEdit(false);
                }
              }}
              className="cooling-form-layout"
            >
              <div className="cooling-form-card space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Out Date</Label>
                    <Input
                      type="date"
                      value={editForm.out_date}
                      onChange={(e) => setEditForm({ ...editForm, out_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Invoice Ref</Label>
                    <Input
                      value={editForm.invoice_no}
                      onChange={(e) => setEditForm({ ...editForm, invoice_no: e.target.value })}
                      placeholder="Optional invoice ref"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Lorry / Vehicle No</Label>
                    <Input
                      value={editForm.lorry_no}
                      onChange={(e) => setEditForm({ ...editForm, lorry_no: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>Driver / Person</Label>
                    <Input
                      value={editForm.person_name}
                      onChange={(e) => setEditForm({ ...editForm, person_name: e.target.value })}
                    />
                  </div>
                </div>
                {editingRecord?.outbound_path === "outside_customer_pickup" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label>Payment Status</Label>
                      <select
                        className="w-full h-10 mt-1 rounded-md border border-input bg-white px-3 text-sm"
                        value={editForm.payment_status}
                        onChange={(e) => setEditForm({ ...editForm, payment_status: e.target.value })}
                      >
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                      </select>
                    </div>
                    <div>
                      <Label>Payment Method</Label>
                      <select
                        className="w-full h-10 mt-1 rounded-md border border-input bg-white px-3 text-sm"
                        value={editForm.payment_method}
                        onChange={(e) => setEditForm({ ...editForm, payment_method: e.target.value })}
                      >
                        <option value="Cash">Cash</option>
                        <option value="Card">Card</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Cheque">Cheque</option>
                      </select>
                    </div>
                  </div>
                )}
                <div>
                  <Label>Notes</Label>
                  <Input
                    value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" disabled={savingEdit} onClick={() => setEditingRecord(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={savingEdit} className="cooling-form-submit">
                    {savingEdit ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Outbound Confirmation */}
        <Dialog open={Boolean(deletingRecord)} onOpenChange={(next) => !next && !deletingBusy && setDeletingRecord(null)}>
          <DialogContent className="cooling-in-modal inventory-edit-modal">
            <DialogHeader className="cooling-form-header">
              <DialogTitle>Delete outbound record?</DialogTitle>
              <DialogDescription>
                Remove outbound dispatch for <strong>{deletingRecord?.batch_code}</strong> ({deletingRecord?.quantity_out} {deletingRecord?.unit})? This will restore the quantity back into cooling store inventory.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2 px-6 pb-6">
              <Button type="button" variant="outline" disabled={deletingBusy} onClick={() => setDeletingRecord(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={deletingBusy}
                onClick={async () => {
                  setDeletingBusy(true);
                  try {
                    await api.delete(`/warehouse/outbound/${deletingRecord.id}`);
                    toast({ title: "Deleted", description: "Outbound deleted and stock restored" });
                    setDeletingRecord(null);
                    load();
                  } catch (err) {
                    toast({
                      title: "Error",
                      description: err.response?.data?.message || "Failed to delete outbound",
                      variant: "destructive",
                    });
                  } finally {
                    setDeletingBusy(false);
                  }
                }}
              >
                {deletingBusy ? "Deleting..." : "Delete & Restore"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </WarehouseLayout>
  );
}
