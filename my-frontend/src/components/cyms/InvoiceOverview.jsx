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
    <div className="cyms-container-page incoming-page mx-auto max-w-7xl space-y-2 text-slate-800">
      <section className="incoming-header">
        <div className="incoming-header-row">
          <div>
            <nav aria-label="Breadcrumb" className="incoming-breadcrumb">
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
      <div className="cyms-invoice-summary">
        <div>
          <span>Pending</span>
          <strong>{formatCurrency(totalPending, currency)}</strong>
        </div>
        <div>
          <span>Collected</span>
          <strong>{formatCurrency(totalPaid, currency)}</strong>
        </div>
      </div>
      <section className="incoming-list rounded-xl bg-white p-5 sm:p-6">
        <div className="invoice-filter-row">
          <div className="cyms-filter-fields invoice-filter-fields">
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
                className="cyms-clear-filters"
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
          <label className="cyms-filter-search">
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
          <div className="incoming-toolbar ml-auto">
            <div className="incoming-filters" aria-label="Filter invoices">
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
                        <span className="cyms-container-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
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
                      <span className="cyms-container-status capitalize">
                        {invoice.status}
                      </span>
                    </td>
                    <td className={cell}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="cyms-view-button"
                          title="View invoice"
                          aria-label={`View ${invoice.invoiceNo}`}
                          onClick={() => setSelected(invoice)}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="cyms-view-button"
                          title="Print invoice"
                          aria-label={`Print ${invoice.invoiceNo}`}
                          onClick={() => onPrint(invoice)}
                        >
                          <Printer size={15} />
                        </button>
                        <button
                          type="button"
                          className="cyms-view-button"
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
                          className="cyms-view-button"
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
          className="cooling-in-modal cyms-in-modal invoice-preview-modal"
        >
          <DialogHeader className="cooling-form-header">
            <DialogTitle>Invoice preview</DialogTitle>
            <DialogDescription>
              Preview the invoice before printing.
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="invoice-preview-body">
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
                  className="invoice-preview-frame"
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
                    className="cyms-invoice-pay"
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
          className="cooling-in-modal inventory-edit-modal cyms-in-modal"
        >
          <DialogHeader className="cooling-form-header">
            <DialogTitle>Delete invoice records</DialogTitle>
            <DialogDescription>
              Choose what to delete for invoice {deleting?.invoiceNo} and
              container {deleting?.containerNo}.
            </DialogDescription>
          </DialogHeader>
          <div className="cooling-form-layout">
            <div className="cooling-form-card">
              {deleting?.status === "paid" ? (
                <p className="text-sm text-red-600">
                  Paid invoices cannot be deleted.
                </p>
              ) : (
                <fieldset className="invoice-delete-options">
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
              <div className="invoice-delete-actions mt-4 flex justify-end gap-2">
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