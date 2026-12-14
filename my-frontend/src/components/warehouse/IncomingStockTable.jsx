import { useCallback, useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Home,
  Package,
  Pencil,
  Printer,
  Search,
  CheckCircle2,
  Trash2,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import { useAuth } from "../../hooks/useAuth";
import { hasPermission } from "../../lib/permissions";
import { printGatePassSlip, printProformaInvoice } from "../../lib/printGatePass";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";

export default function IncomingStockTable({ refreshKey, action, onEdit }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedItem, setSelectedItem] = useState(null);
  const { user } = useAuth();
  const canManageGate = hasPermission(user, "warehouse.gate_passes");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/warehouse/incoming");
      setItems(response.data);
      setError("");
    } catch {
      setError("Could not load incoming stock. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const updatePass = async (item, actionName) => {
    setBusyId(item.gate_pass_id);
    try {
      await api.patch(
        `/warehouse/gate-passes/${item.gate_pass_id}/${actionName}`,
      );
      await load();
      setSelectedItem(null);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not update the gate pass.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const filtered = items.filter((item) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "active"
        ? item.gate_status === "active"
        : item.owner_type === filter);
    const matchesSearch = [
      item.batch_code,
      item.pass_no,
      item.item_name,
      item.customer_name,
      item.driver_name,
      item.lorry_no,
    ].some((value) =>
      String(value || "")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    );
    return matchesFilter && matchesSearch;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleItems = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const tabs = [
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
    {
      key: "active",
      label: "Active passes",
      count: items.filter((item) => item.gate_status === "active").length,
    },
  ];
  const cell = "px-4 py-3.5 align-middle";
  const iconButton =
    "inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-600 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="incoming-page space-y-2 text-slate-800">
      <section className="incoming-header !border-l-4 !border-l-violet-500 [padding:16px_20px] [border:1px_solid_#e2e8f0] [border-left:4px_solid_#8b5cf6] [border-radius:12px] [background:#fff] [box-shadow:0_1px_3px_rgb(15_23_42_/_6%)] [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:leading-[1.3] [&_h1]:text-slate-900 [&_p]:mt-[3px] [&_p]:text-xs [&_p]:text-slate-500 [&_.incoming-register-button]:h-[34px] [&_.incoming-register-button]:bg-slate-900 [&_.incoming-register-button]:px-3 [&_.incoming-register-button]:text-xs [&_.incoming-register-button]:text-white [&_.incoming-register-button]:shadow-[0_2px_4px_rgb(15_23_42_/_12%)] [&_.incoming-register-button:hover]:bg-[#26324a]">
        <div className="incoming-header-row [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:14px]">
          <div>
            <nav aria-label="Breadcrumb" className="incoming-breadcrumb [display:flex] [align-items:center] [gap:8px] [margin-bottom:7px] [font-size:11px] [font-weight:500] [color:#64748b] [&_a]:text-slate-400 [&_a:hover]:text-violet-600">
              <Link to="/warehouse/dashboard" aria-label="Warehouse dashboard">
                <Home size={16} />
              </Link>
              <ChevronRight size={14} />
              <span>Cooling Store IN</span>
            </nav>
            <h1>Cooling Store IN</h1>
            <p>Manage incoming stock and cooling tokens.</p>
          </div>
          {action}
        </div>
      </section>

      <section className="incoming-list [padding:18px_20px] rounded-xl bg-white p-5 sm:p-6 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5 [&_table_td_.text-xs]:text-[11px] [&_input]:text-xs">
        <div className="incoming-toolbar [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:12px] [margin-bottom:18px] [&>label]:w-56 [&>label]:max-w-full">
          <div className="incoming-filters [display:flex] [flex-wrap:wrap] [gap:8px] [&_button]:px-2.5 [&_button]:py-[5px] [&_button]:text-[11px]" aria-label="Filter incoming stock">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setFilter(tab.key);
                  setPage(1);
                }}
                aria-pressed={filter === tab.key}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${filter === tab.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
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
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-slate-400 focus-within:border-violet-500 focus-within:ring-1 focus-within:ring-violet-500 sm:w-56">
            <Search size={15} />
            <input
              aria-label="Search incoming stock"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search"
              className="w-full bg-transparent text-[13px] text-slate-700 outline-none placeholder:text-slate-400"
            />
          </label>
        </div>
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-3 text-sm text-red-700"
          >
            {error}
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
                  "Owner",
                  "Quantity",
                  "IN date",
                  "Lorry / person",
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
                visibleItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className={cell}>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                          <Package size={17} />
                        </span>
                        <div>
                          <div className="font-medium text-slate-800">
                            {item.item_name}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {item.batch_code}
                            {item.pass_no ? ` · ${item.pass_no}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={cell}>
                      {item.owner_type === "outside"
                        ? item.customer_name || "Outside customer"
                        : "Own store"}
                    </td>
                    <td className={cell}>
                      {item.quantity} {item.unit}
                    </td>
                    <td className={cell}>
                      {item.in_date ? String(item.in_date).slice(0, 10) : "—"}
                    </td>
                    <td className={cell}>
                      <div>{item.driver_name || "—"}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {item.lorry_no || "—"}
                      </div>
                    </td>
                    <td className={cell}>
                      {(() => {
                        const s = item.gate_status;
                        const label =
                          s === "active"
                            ? "Waiting at Gate"
                            : s === "used"
                            ? "Gate Cleared"
                            : s === "cancelled"
                            ? "Cancelled"
                            : "Own Store (No Pass)";
                        const style =
                          s === "active"
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : s === "used"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : s === "cancelled"
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-slate-200 bg-slate-50 text-slate-600";
                        return (
                          <span
                            className={`inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-center text-xs font-medium whitespace-nowrap ${style}`}
                          >
                            {label}
                          </span>
                        );
                      })()}
                    </td>
                    <td className={cell}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          title="View details"
                          aria-label={`View ${item.batch_code}`}
                          onClick={() => setSelectedItem(item)}
                          className={iconButton}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          title="Edit details"
                          aria-label={`Edit ${item.batch_code}`}
                          onClick={() => onEdit?.(item)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-violet-50 hover:text-violet-600"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          title={item.pass_no ? "Print token" : "Print store slip"}
                          aria-label={`Print token for ${item.batch_code}`}
                          onClick={() =>
                            printGatePassSlip({
                              ...item,
                              pass_no: item.pass_no || item.token_no || item.batch_code,
                              pass_type: "in",
                              quantity_moved: item.quantity,
                              customer_name: item.customer_name || "Own Store",
                              person_name: item.driver_name || "Storekeeper",
                              issued_at: item.in_date,
                              status: item.gate_status || "active",
                            })
                          }
                          className={iconButton}
                        >
                          <Printer size={15} />
                        </button>
                        <button
                          type="button"
                          title="Delete entry"
                          aria-label={`Delete ${item.batch_code}`}
                          onClick={async () => {
                            if (!window.confirm(`Delete ${item.item_name} (${item.batch_code})?`)) return;
                            try {
                              await api.delete(`/warehouse/items/${item.id}`);
                              load();
                            } catch {
                              setError("Could not delete this item.");
                            }
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              {loading && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Loading incoming stock...
                  </td>
                </tr>
              )}
              {!loading && visibleItems.length === 0 && !error && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No incoming stock found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <span>
              Page <strong className="font-medium">{currentPage}</strong> of{" "}
              {totalPages}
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
                  {[10, 25, 50].map((size) => (
                    <option key={size} value={size}>
                      {size}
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
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
              className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>
      <Dialog
        open={!!selectedItem}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] max-w-lg gap-3 overflow-y-auto border-slate-200 bg-white p-5 text-slate-800">
          <DialogHeader>
            <DialogTitle>Incoming stock details</DialogTitle>
            <DialogDescription>
              Registration and entry pass information.
            </DialogDescription>
          </DialogHeader>
          {selectedItem && (
            <>
              <div className="rounded-lg border-2 border-slate-800 p-4">
                <div className="border-b-2 border-dashed border-slate-300 pb-3 text-center">
                  <h3 className="text-sm font-bold tracking-wide text-slate-900">
                    COOLING WAREHOUSE MANAGEMENT
                  </h3>
                  <p className="mt-1 text-[11px] font-bold text-slate-600">
                    {selectedItem.pass_no
                      ? "COOLING STORE IN — TOKEN / GATE PASS"
                      : "COOLING STORE IN — STOCK DETAILS"}
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-slate-900">
                    {selectedItem.pass_no || selectedItem.batch_code}
                  </p>
                </div>
                <dl className="mt-2 text-xs">
                  {[
                    [
                      "Issued Date & Time",
                      selectedItem.issued_at
                        ? new Date(selectedItem.issued_at).toLocaleString()
                        : "—",
                    ],
                    ["Batch Code", selectedItem.batch_code],
                    ["Item Name", selectedItem.item_name],
                    [
                      "Quantity",
                      `${selectedItem.quantity_moved ?? selectedItem.quantity} ${selectedItem.unit || ""}`,
                    ],
                    ...(selectedItem.customer_name
                      ? [
                          [
                            "Outside Customer",
                            `${selectedItem.customer_name}${selectedItem.customer_phone ? ` (${selectedItem.customer_phone})` : ""}`,
                          ],
                        ]
                      : []),
                    ["Lorry / Vehicle No", selectedItem.lorry_no || "N/A"],
                    [
                      "Person / Driver Name",
                      selectedItem.person_name || selectedItem.driver_name,
                    ],
                    [
                      "Gate Status",
                      selectedItem.gate_status?.toUpperCase() || "NO PASS",
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-start gap-2 border-b border-slate-200 px-1 py-1.5"
                    >
                      <dt className="w-2/5 shrink-0 font-semibold text-slate-500">
                        {label}
                      </dt>
                      <dd className="min-w-0 flex-1 break-words font-semibold text-slate-900">
                        {value || "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-8 flex gap-3 text-center text-[10px] text-slate-600">
                  {[
                    "Warehouse Officer / Storekeeper",
                    "Driver / Receiver Signature",
                    "Gate Security",
                  ].map((label) => (
                    <div
                      key={label}
                      className="flex-1 border-t border-slate-500 pt-2"
                    >
                      {label}
                    </div>
                  ))}
                </div>
              </div>
              {selectedItem.owner_type === "outside" && selectedItem.expected_out_date && (
                <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                  <button
                    type="button"
                    onClick={async () => {
                      const target = String(selectedItem.expected_out_date).slice(0, 10);
                      const res = await api.get("/warehouse/slabs/preview", {
                        params: {
                          inDate: String(selectedItem.in_date).slice(0, 10),
                          outDate: target,
                          quantity: Number(selectedItem.quantity || 0),
                          item_name: selectedItem.item_name,
                        },
                      });
                      printProformaInvoice({
                        item: { ...selectedItem, remaining_quantity: selectedItem.quantity, token_no: selectedItem.pass_no },
                        preview: res.data,
                        targetDate: target,
                      });
                    }}
                    className="inline-flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100"
                  >
                    <Printer size={15} />
                    Print Temporary Token Invoice (to {String(selectedItem.expected_out_date).slice(0, 10)})
                  </button>
                </div>
              )}
              {canManageGate && selectedItem.gate_status === "active" && (
                <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    disabled={busyId === selectedItem.gate_pass_id}
                    onClick={() => updatePass(selectedItem, "verify")}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-xs hover:bg-slate-50 disabled:opacity-50"
                  >
                    <CheckCircle2 size={15} />
                    Verify pass
                  </button>
                  <button
                    type="button"
                    disabled={busyId === selectedItem.gate_pass_id}
                    onClick={() => updatePass(selectedItem, "cancel")}
                    className="inline-flex items-center gap-2 rounded-md border border-red-200 px-3 py-2 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <XCircle size={15} />
                    Cancel pass
                  </button>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
