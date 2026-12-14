import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Home,
  Pencil,
  Printer,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { formatCurrency } from "../../lib/currency";
import { buildInvoiceHtml } from "../../lib/invoiceDocument";

// Invoice preview: 0.8 = text/content shown at 80% size. Lower it to shrink more.
const PREVIEW_SCALE = 0.8;
// Visible height of the preview area. Adjust if you want it taller/shorter.
const PREVIEW_HEIGHT = "min(65vh, 560px)";

export default function InvoiceOverview({
  invoices,
  filteredInvoices,
  loading,
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  customerFilter,
  setCustomerFilter,
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  totalPending,
  totalPaid,
  currency,
  yardSettings,
  onCreate,
  onPrint,
  onEdit,
  onDelete,
  onMarkPaid,
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteScope, setDeleteScope] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const customers = [
    ...new Map(
      invoices
        .filter((invoice) => invoice.customerId != null && invoice.customer)
        .map((invoice) => [String(invoice.customerId), invoice.customer]),
    ).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const confirmDelete = async () => {
    if (!deleteScope) return;
    setDeleteBusy(true);
    setDeleteError("");
    try {
      const error = await onDelete(deleting.id, deleteScope);
      if (error) setDeleteError(error);
      else {
        setDeleting(null);
        setDeleteScope("");
      }
    } finally {
      setDeleteBusy(false);
    }
  };
  const pages = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filteredInvoices.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const tabs = [
    { key: "all", label: "View all" },
    { key: "pending", label: "Pending" },
    { key: "paid", label: "Paid" },
  ];
  const cell = "px-4 py-3.5 align-middle";

  return (
    <div className="cyms-container-page incoming-page mx-auto max-w-7xl space-y-2 text-slate-800 [&_.incoming-header]:border-l-[#22b8dd] [&_.incoming-breadcrumb_a:hover]:text-sky-600 [&_.incoming-header_.incoming-register-button]:bg-[linear-gradient(135deg,#2589e8,#0fb9d0)] [&_.incoming-header_.incoming-register-button:hover]:bg-[#168fc1]">
      <section className="incoming-header [padding:16px_20px] [border:1px_solid_#e2e8f0] [border-left:4px_solid_#8b5cf6] [border-radius:12px] [background:#fff] [box-shadow:0_1px_3px_rgb(15_23_42_/_6%)] [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:leading-[1.3] [&_h1]:text-slate-900 [&_p]:mt-[3px] [&_p]:text-xs [&_p]:text-slate-500 [&_.incoming-register-button]:h-[34px] [&_.incoming-register-button]:bg-slate-900 [&_.incoming-register-button]:px-3 [&_.incoming-register-button]:text-xs [&_.incoming-register-button]:text-white [&_.incoming-register-button]:shadow-[0_2px_4px_rgb(15_23_42_/_12%)] [&_.incoming-register-button:hover]:bg-[#26324a]">
        <div className="incoming-header-row [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:14px]">
          <div>
            <nav aria-label="Breadcrumb" className="incoming-breadcrumb [display:flex] [align-items:center] [gap:8px] [margin-bottom:7px] [font-size:11px] [font-weight:500] [color:#64748b] [&_a]:text-slate-400 [&_a:hover]:text-violet-600">
              <Link to="/dashboard" aria-label="Dashboard">
                <Home size={16} />
              </Link>
              <ChevronRight size={14} />
              <span>Invoices</span>
            </nav>
            <h1>Invoices</h1>
            <p>Manage container billing and payments.</p>
          </div>
          <Button
            type="button"
            onClick={onCreate}
            className="incoming-register-button gap-2"
          >
            <FileText size={16} /> New Invoice
          </Button>
        </div>
      </section>
      <div className="cyms-invoice-summary [&_>_div]:[display:flex] [&_>_div]:[flex-direction:column] [&_>_div]:[gap:6px] [&_>_div]:[padding:14px_18px] [&_>_div]:[border:1px_solid_#e2e8f0] [&_>_div]:[border-radius:10px] [&_>_div]:[background:#fff] [&_span]:[color:#64748b] [&_span]:[font-size:11px] [&_span]:[font-weight:600] [&_strong]:[color:#0f172a] [&_strong]:[font-size:18px] [display:grid] [grid-template-columns:repeat(2,_minmax(0,_1fr))] [gap:12px]">
        <div>
          <span>Pending</span>
          <strong>{formatCurrency(totalPending, currency)}</strong>
        </div>
        <div>
          <span>Collected</span>
          <strong>{formatCurrency(totalPaid, currency)}</strong>
        </div>
      </div>
      <section className="incoming-list [padding:18px_20px] rounded-xl bg-white p-5 sm:p-6 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5 [&_table_td_.text-xs]:text-[11px] [&_input]:text-xs">
        <div className="invoice-filter-row [display:flex] [flex-wrap:wrap] [align-items:end] [gap:12px] [margin-bottom:18px] [&_.incoming-toolbar]:contents">
          <div className="cyms-filter-fields [display:flex] [flex-wrap:wrap] [align-items:end] [gap:10px] invoice-filter-fields [&_label]:flex [&_label]:flex-col [&_label]:gap-[5px] [&_label]:text-[11px] [&_label]:font-semibold [&_label]:text-slate-500 [&_input]:h-[34px] [&_select]:h-[34px] [&_input]:rounded-lg [&_select]:rounded-lg [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-700 [&_select]:text-slate-700 [&_input]:px-[9px] [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-[#22b8dd] [&_select:focus-visible]:outline-[#22b8dd] [&_select]:min-w-[115px] [&_select]:max-w-[190px] [&_select]:appearance-none [&_select]:py-0 [&_select]:pl-2.5 [&_select]:pr-[30px] [&_select]:bg-no-repeat [&_select]:[background-position:right_9px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
            <label>
              Invoice date from
              <input
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => {
                  setFromDate(event.target.value);
                  setPage(1);
                }}
              />
            </label>
            <label>
              Invoice date to
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => {
                  setToDate(event.target.value);
                  setPage(1);
                }}
              />
            </label>
            <label>
              Customer
              <select
                value={customerFilter}
                onChange={(event) => {
                  setCustomerFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All customers</option>
                {customers.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {(fromDate || toDate || customerFilter) && (
              <button
                type="button"
                className="cyms-clear-filters [height:34px] [padding:0_10px] [border:1px_solid_#cbd5e1] [border-radius:8px] [color:#087b94] [font-size:12px] hover:bg-[#eefaff]"
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                  setCustomerFilter("");
                  setPage(1);
                }}
              >
                Clear filters
              </button>
            )}
          </div>
          <label className="cyms-filter-search [display:flex] [align-items:center] [gap:8px] [width:210px] [max-width:100%] [padding:0_10px] [color:#94a3b8] h-[34px] rounded-lg border border-slate-300 bg-white text-xs focus-within:outline focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[#22b8dd] [&_input]:w-full [&_input]:min-w-0 [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-slate-700 [&_input]:outline-none">
            <Search size={15} />
            <input
              aria-label="Search invoices"
              placeholder="Search invoices"
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <div className="incoming-toolbar [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:12px] [margin-bottom:18px] ml-auto [&>label]:w-56 [&>label]:max-w-full">
            <div className="incoming-filters [display:flex] [flex-wrap:wrap] [gap:8px] [&_button]:px-2.5 [&_button]:py-[5px] [&_button]:text-[11px]" aria-label="Filter invoices">
              {tabs.map((tab) => (
                <button
                  type="button"
                  key={tab.key}
                  aria-pressed={statusFilter === tab.key}
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium ${statusFilter === tab.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
                >
                  {tab.label}{" "}
                  <span
                    className={
                      statusFilter === tab.key
                        ? "text-slate-300"
                        : "text-slate-400"
                    }
                  >
                    {tab.key === "all"
                      ? invoices.length
                      : invoices.filter((invoice) => invoice.status === tab.key)
                          .length}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[800px] border-collapse text-left text-[13px]">
            <thead className="border-b border-slate-200 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-600">
              <tr>
                {[
                  "Invoice",
                  "Container",
                  "Customer",
                  "Date",
                  "Amount",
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
                visible.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-slate-50/70">
                    <td className={cell}>
                      <div className="flex items-center gap-3">
                        <span className="cyms-container-icon [background:#e5f7fc] [color:#0891b2] flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                          <FileText size={17} />
                        </span>
                        <span className="font-medium">
                          {invoice.invoiceNo || "—"}
                        </span>
                      </div>
                    </td>
                    <td className={cell}>{invoice.containerNo || "—"}</td>
                    <td className={cell}>{invoice.customer || "—"}</td>
                    <td className={cell}>{invoice.date || "—"}</td>
                    <td className={cell}>
                      {formatCurrency(invoice.total, currency)}
                    </td>
                    <td className={cell}>
                      <span className="inline-flex justify-center rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] text-slate-700 capitalize">
                        {invoice.status}
                      </span>
                    </td>
                    <td className={cell}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-[#e5f7fc] hover:text-cyan-600 disabled:cursor-not-allowed disabled:opacity-40"
                          title="View invoice"
                          aria-label={`View ${invoice.invoiceNo}`}
                          onClick={() => setSelected(invoice)}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-[#e5f7fc] hover:text-cyan-600 disabled:cursor-not-allowed disabled:opacity-40"
                          title="Print invoice"
                          aria-label={`Print ${invoice.invoiceNo}`}
                          onClick={() => onPrint(invoice)}
                        >
                          <Printer size={15} />
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-[#e5f7fc] hover:text-cyan-600 disabled:cursor-not-allowed disabled:opacity-40"
                          title={
                            invoice.status === "paid"
                              ? "Paid invoices cannot be edited"
                              : "Edit invoice"
                          }
                          aria-label={`Edit ${invoice.invoiceNo}`}
                          disabled={invoice.status === "paid"}
                          onClick={() => onEdit(invoice)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-[#e5f7fc] hover:text-cyan-600 disabled:cursor-not-allowed disabled:opacity-40"
                          title="Delete invoice"
                          aria-label={`Delete ${invoice.invoiceNo}`}
                          onClick={() => {
                            setDeleting(invoice);
                            setDeleteScope("");
                            setDeleteError("");
                          }}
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
                    Loading invoices...
                  </td>
                </tr>
              )}
              {!loading && visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No invoices found.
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
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            event.currentTarget.focus();
          }}
          className="cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[760px] !gap-0 !p-0 cyms-in-modal [--ring:195_90%_45%] [&_.cooling-form-layout>div:last-child_button[type=submit]]:bg-[#089bc1] [&_.cooling-form-layout>div:last-child_button[type=submit]]:text-white [&_.cooling-form-card_input:focus-visible]:outline-[#22b8dd] [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card_h3]:mb-3.5 [&_.cooling-form-card_h3]:text-[13px] [&_.cooling-form-card_.grid]:gap-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_input]:text-xs [&_.cooling-form-card_button[role=combobox]]:h-[33px] [&_.cooling-form-card_button[role=combobox]]:rounded-md [&_.cooling-form-card_button[role=combobox]]:border-slate-300 [&_.cooling-form-card_button[role=combobox]]:text-xs [&_.cyms-form-actions]:gap-2 [&_.cyms-form-actions_button]:h-[34px] [&_.cyms-form-actions_button]:px-3 [&_.cyms-form-actions_button]:text-xs [&_.cyms-form-actions_button_svg]:h-3.5 [&_.cyms-form-actions_button_svg]:w-3.5 invoice-preview-modal"
        >
          <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]">
            <DialogTitle>Invoice preview</DialogTitle>
            <DialogDescription>
              Preview the invoice before printing.
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="invoice-preview-body [display:flex] [flex-direction:column] [gap:12px] [padding:16px]">
              <div
                style={{
                  position: "relative",
                  height: PREVIEW_HEIGHT,
                  overflow: "hidden",
                }}
              >
                <iframe
                  title={`Invoice ${selected.invoiceNo || "preview"}`}
                  sandbox=""
                  srcDoc={buildInvoiceHtml(selected, currency, yardSettings)}
                  className="invoice-preview-frame [display:block] [width:100%] [height:min(60vh,_640px)] [border:1px_solid_#e2e8f0] [border-radius:8px] [background:#fff]"
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: `${100 / PREVIEW_SCALE}%`,
                    height: `${100 / PREVIEW_SCALE}%`,
                    transform: `scale(${PREVIEW_SCALE})`,
                    transformOrigin: "top left",
                  }}
                />
              </div>
              <div className="cyms-form-actions flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onPrint(selected)}
                >
                  <Printer size={14} /> Print
                </Button>
                {selected.status === "pending" && (
                  <Button
                    type="button"
                    className="cyms-invoice-pay [background:#089bc1] [color:#fff] hover:bg-[#087b94]"
                    onClick={() =>
                      onMarkPaid(selected, () =>
                        setSelected((current) =>
                          current?.id === selected.id
                            ? { ...current, status: "paid" }
                            : current,
                        ),
                      )
                    }
                  >
                    Mark as Paid
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !deleteBusy) {
            setDeleting(null);
            setDeleteError("");
            setDeleteScope("");
          }
        }}
      >
        <DialogContent
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            event.currentTarget.focus();
          }}
          className="cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[480px] !gap-0 !p-0 inventory-edit-modal cyms-in-modal [--ring:195_90%_45%] [&_.cooling-form-layout>div:last-child_button[type=submit]]:bg-[#089bc1] [&_.cooling-form-layout>div:last-child_button[type=submit]]:text-white [&_.cooling-form-card_input:focus-visible]:outline-[#22b8dd] [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card_h3]:mb-3.5 [&_.cooling-form-card_h3]:text-[13px] [&_.cooling-form-card_.grid]:gap-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_input]:text-xs [&_.cooling-form-card_button[role=combobox]]:h-[33px] [&_.cooling-form-card_button[role=combobox]]:rounded-md [&_.cooling-form-card_button[role=combobox]]:border-slate-300 [&_.cooling-form-card_button[role=combobox]]:text-xs [&_.cyms-form-actions]:gap-2 [&_.cyms-form-actions_button]:h-[34px] [&_.cyms-form-actions_button]:px-3 [&_.cyms-form-actions_button]:text-xs [&_.cyms-form-actions_button_svg]:h-3.5 [&_.cyms-form-actions_button_svg]:w-3.5"
        >
          <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]">
            <DialogTitle>Delete invoice records</DialogTitle>
            <DialogDescription>
              Choose what to delete for invoice {deleting?.invoiceNo} and
              container {deleting?.containerNo}.
            </DialogDescription>
          </DialogHeader>
          <div className="cooling-form-layout [display:flex] [flex-direction:column] [gap:12px] [padding:16px] max-[480px]:p-3">
            <div className="cooling-form-card [&_h2]:[margin:0] [&_h2]:[padding-bottom:10px] [&_h2]:[border-bottom:1px_solid_#e2e8f0] [&_h2]:[font-size:13px] [&_h2]:[font-weight:600] [&_h2]:[color:#1e293b] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_label]:[color:#475569] [&_.cooling-form-submit]:[height:36px] [&_.cooling-form-submit]:[background:#0f172a] [&_.cooling-form-submit]:[color:#fff] [&_.cooling-form-submit]:[font-size:12px] [&_.cooling-form-submit:hover]:[background:#26324a] [min-width:0] [padding:18px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff] max-[480px]:p-3.5 [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:h-9 [&_select]:h-9 [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-800 [&_select]:text-slate-800 [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-violet-400 [&_select:focus-visible]:outline-violet-400 [&_select]:appearance-none [&_select]:pl-3 [&_select]:pr-9 [&_select]:bg-no-repeat [&_select]:[background-position:right_12px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
              {deleting?.status === "paid" ? (
                <p className="text-sm text-red-600">
                  Paid invoices cannot be deleted.
                </p>
              ) : (
                <fieldset className="invoice-delete-options [&_legend]:[margin-bottom:10px] [&_legend]:[color:#334155] [&_legend]:[font-size:12px] [&_legend]:[font-weight:600] [&_label]:[display:flex] [&_label]:[align-items:flex-start] [&_label]:[gap:10px] [&_label]:[padding:10px] [&_label]:[border:1px_solid_#e2e8f0] [&_label]:[border-radius:8px] [&_label]:[cursor:pointer] [&_strong]:[color:#1e293b] [&_strong]:[font-size:12px] [&_small]:[color:#64748b] [&_small]:[font-size:11px] [&_small]:[font-weight:400] [&_small]:[line-height:1.4] [display:flex] [flex-direction:column] [gap:8px] [&_input[type=radio]]:mt-0.5 [&_input[type=radio]]:h-[15px] [&_input[type=radio]]:w-[15px] [&_input[type=radio]]:flex-none [&_input[type=radio]]:accent-[#089bc1] [&_label_span]:flex [&_label_span]:flex-col [&_label_span]:gap-[3px]">
                  <legend>Select records to delete</legend>
                  <label>
                    <input
                      type="radio"
                      name="invoice-delete-scope"
                      value="invoice"
                      checked={deleteScope === "invoice"}
                      onChange={(event) => setDeleteScope(event.target.value)}
                    />
                    <span>
                      <strong>Invoice only</strong>
                      <small>Keep the container IN and OUT records.</small>
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="invoice-delete-scope"
                      value="invoice_out"
                      checked={deleteScope === "invoice_out"}
                      onChange={(event) => setDeleteScope(event.target.value)}
                    />
                    <span>
                      <strong>Invoice and container OUT</strong>
                      <small>
                        Remove the invoice and departure details; return the
                        container to the yard.
                      </small>
                    </span>
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="invoice-delete-scope"
                      value="all"
                      checked={deleteScope === "all"}
                      onChange={(event) => setDeleteScope(event.target.value)}
                    />
                    <span>
                      <strong>Invoice, container OUT and IN</strong>
                      <small>
                        Delete the invoice and entire container record. This
                        cannot be undone.
                      </small>
                    </span>
                  </label>
                </fieldset>
              )}
              {deleteError && (
                <p role="alert" className="mt-3 text-xs text-red-600">
                  {deleteError}
                </p>
              )}
              <div className="invoice-delete-actions mt-4 flex justify-end gap-2 [&_button]:h-[34px] [&_button]:px-3 [&_button]:text-xs">
                <Button
                  type="button"
                  variant="outline"
                  disabled={deleteBusy}
                  onClick={() => {
                    setDeleting(null);
                    setDeleteScope("");
                    setDeleteError("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={
                    !deleteScope || deleteBusy || deleting?.status === "paid"
                  }
                  onClick={confirmDelete}
                >
                  {deleteBusy ? "Deleting..." : "Delete selected records"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
