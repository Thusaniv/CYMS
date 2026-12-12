import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronLeft, ChevronRight, Container, Eye, Home, Pencil, Search, Trash2 } from "lucide-react";
import api from "../../api/axios";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import ContainerInModal from "./ContainerInModal";
import ContainerOutModal from "./ContainerOutModal";
import EditContainerModal from "../modals/EditContainerModal";
import EditContainerOutModal from "./EditContainerOutModal";

export default function ContainerInTable({ mode = "in" }) {
  const isOutbound = mode === "out";
  const [containers, setContainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sizeFilter, setSizeFilter] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editingOut, setEditingOut] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try { const response = await api.get("/containers"); setContainers(response.data); setError(""); }
    catch { setError("Could not load containers. Please try again."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const deleteRecord = async () => {
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await api.delete(`/containers/${deleting.id}${isOutbound ? "/out" : ""}`);
      setDeleting(null);
      await load();
    } catch (err) {
      setDeleteError(err.response?.data?.message || "Could not delete this record. Please try again.");
    } finally { setDeleteBusy(false); }
  };
  const inYard = (item) => Number(item.is_out) !== 1;
  const yardContainers = containers.filter((item) => isOutbound ? !inYard(item) : inYard(item));
  const sizes = [...new Set(yardContainers.map((item) => item.size).filter(Boolean))].sort();
  const customers = [...new Map(yardContainers.filter((item) => item.customer_id != null && item.customer_name).map((item) => [String(item.customer_id), item.customer_name])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const filtered = yardContainers.filter((item) => {
    const dateValue = isOutbound ? item.out_date : item.receive_date;
    const parsedDate = dateValue ? new Date(dateValue) : null;
    const date = parsedDate && !Number.isNaN(parsedDate.getTime()) ? new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(parsedDate) : "";
    return (!fromDate || (date && date >= fromDate)) && (!toDate || (date && date <= toDate)) && (!sizeFilter || item.size === sizeFilter) && (!customerFilter || String(item.customer_id) === customerFilter) && [item.container_no, item.customer_name, item.vehicle_no, item.out_vehicle_no, item.cargo].some((value) => String(value || "").toLowerCase().includes(search.trim().toLowerCase()));
  });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const rows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const cell = "px-4 py-3.5 align-middle";
  return <div className="cyms-container-page incoming-page space-y-2 text-slate-800">
    <section className="incoming-header"><div className="incoming-header-row"><div><nav aria-label="Breadcrumb" className="incoming-breadcrumb"><Link to="/dashboard" aria-label="Dashboard"><Home size={16} /></Link><ChevronRight size={14} /><span>{isOutbound ? "Container OUT" : "Container IN"}</span></nav><h1>{isOutbound ? "Container Check-Out" : "Container Check-In"}</h1><p>{isOutbound ? "Register and review containers departing the yard." : "Register and review containers entering the yard."}</p></div>{isOutbound ? <ContainerOutModal onCreated={load} /> : <ContainerInModal onCreated={load} />}</div></section>
    <section className="incoming-list rounded-xl bg-white p-5 sm:p-6">
      <div className="cyms-filter-toolbar">
        <div className="cyms-filter-fields">
          <label>From date<input type="date" aria-label={isOutbound ? "From check-out date" : "From check-in date"} value={fromDate} max={toDate || undefined} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} /></label>
          <label>To date<input type="date" aria-label={isOutbound ? "To check-out date" : "To check-in date"} value={toDate} min={fromDate || undefined} onChange={(event) => { setToDate(event.target.value); setPage(1); }} /></label>
          <label>Size<select aria-label="Container size" value={sizeFilter} onChange={(event) => { setSizeFilter(event.target.value); setPage(1); }}><option value="">All sizes</option>{sizes.map((size) => <option key={size} value={size}>{size}</option>)}</select></label>
          <label>Customer<select aria-label="Customer" value={customerFilter} onChange={(event) => { setCustomerFilter(event.target.value); setPage(1); }}><option value="">All customers</option>{customers.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
          {(fromDate || toDate || sizeFilter || customerFilter) && <button type="button" className="cyms-clear-filters" onClick={() => { setFromDate(""); setToDate(""); setSizeFilter(""); setCustomerFilter(""); setPage(1); }}>Clear filters</button>}
        </div>
        <label className="cyms-filter-search"><Search size={15} /><input aria-label="Search containers" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search containers" /></label>
      </div>
      {error && <div role="alert" className="mb-4 text-sm text-red-700">{error} <button type="button" onClick={load} className="underline">Retry</button></div>}
      <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full min-w-[850px] border-collapse text-left text-[13px]"><thead className="border-b border-slate-200 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-600"><tr>{["Container", "Customer", "Size", "Status", "Vehicle", isOutbound ? "OUT date" : "IN date", "Location", "Action"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">
        {!loading && rows.map((item) => <tr key={item.id} className="hover:bg-slate-50/70"><td className={cell}><div className="flex items-center gap-3"><span className="cyms-container-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"><Container size={17} /></span><span className="font-medium">{item.container_no}</span></div></td><td className={cell}>{item.customer_name || "—"}</td><td className={cell}>{item.size || "—"}</td><td className={`${cell} capitalize`}>{item.status || "—"}</td><td className={cell}>{(isOutbound ? item.out_vehicle_no : item.vehicle_no) || "—"}</td><td className={cell}>{(isOutbound ? item.out_date : item.receive_date) ? new Date(isOutbound ? item.out_date : item.receive_date).toLocaleDateString() : "—"}</td><td className={cell}><span className="cyms-container-status">{inYard(item) ? "In yard" : "Departed"}</span></td><td className={cell}><div className="flex items-center gap-2"><button type="button" title="View details" aria-label={`View ${item.container_no}`} onClick={() => setSelected(item)} className="cyms-view-button"><Eye size={15} /></button><button type="button" title={isOutbound ? "Edit check-out" : "Edit container"} aria-label={`Edit ${item.container_no}`} onClick={() => isOutbound ? setEditingOut(item) : setEditing({ id: item.id, containerNo: item.container_no, size: item.size, status: item.status, inVehicle: item.vehicle_no, rawRequest: item })} className="cyms-view-button"><Pencil size={15} /></button><button type="button" title="Delete record" aria-label={`Delete ${item.container_no}`} onClick={() => { setDeleteError(""); setDeleting(item); }} className="cyms-view-button"><Trash2 size={15} /></button></div></td></tr>)}
        {loading && <tr><td colSpan={8} className="py-10 text-center text-slate-500">Loading containers...</td></tr>}{!loading && rows.length === 0 && !error && <tr><td colSpan={8} className="py-10 text-center text-slate-500">No containers found.</td></tr>}
      </tbody></table></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600"><div className="flex items-center gap-3"><span>Page {currentPage} of {pages}</span><span className="text-slate-300">|</span><label className="flex items-center gap-2">Rows per page <span className="incoming-page-size"><select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>{[10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select><ChevronDown aria-hidden="true" size={14} /></span></label></div><div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft size={15} /></button><span className="rounded-md bg-slate-100 px-3 py-2">{currentPage}</span><button type="button" aria-label="Next page" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"><ChevronRight size={15} /></button></div></div>
    </section>
    <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal inventory-edit-modal cyms-in-modal">
        <DialogHeader className="cooling-form-header"><DialogTitle>Container details</DialogTitle><DialogDescription>{isOutbound ? "Container check-out information." : "Container check-in information."}</DialogDescription></DialogHeader>
        {selected && <div className="container-view-body">
          <div className="container-view-summary"><span className="container-view-icon"><Container size={20} /></span><div className="container-view-identity"><span>CONTAINER NUMBER</span><strong>{selected.container_no}</strong></div><span className="container-view-badge">{inYard(selected) ? "In yard" : "Departed"}</span></div>
          <section className="container-view-section"><h3>Container information</h3><dl className="container-view-grid">{[["Customer", selected.customer_name], ["Size", selected.size], ["Status", selected.status], ["Cargo", selected.cargo]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl></section>
          <section className="container-view-section"><h3>{isOutbound ? "Check-out details" : "Check-in details"}</h3><dl className="container-view-grid">{[[isOutbound ? "OUT vehicle" : "Vehicle number", isOutbound ? selected.out_vehicle_no : selected.vehicle_no], [isOutbound ? "OUT date" : "IN date", (isOutbound ? selected.out_date : selected.receive_date) ? new Date(isOutbound ? selected.out_date : selected.receive_date).toLocaleDateString() : "—"], ...(isOutbound ? [["OUT time", selected.out_time], ["Invoice status", selected.invoice_status]] : [])].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl></section>
        </div>}
      </DialogContent>
    </Dialog>
    <EditContainerModal open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null); }} container={editing} onUpdate={load} />
    <EditContainerOutModal container={editingOut} onClose={() => setEditingOut(null)} onUpdated={load} />
    <Dialog open={!!deleting} onOpenChange={(open) => { if (!open && !deleteBusy) { setDeleting(null); setDeleteError(""); } }}>
      <DialogContent className="cooling-in-modal inventory-edit-modal cyms-in-modal">
        <DialogHeader className="cooling-form-header"><DialogTitle>{isOutbound ? "Remove check-out?" : "Delete check-in?"}</DialogTitle><DialogDescription>{isOutbound ? `Remove the OUT record for ${deleting?.container_no}?` : `Delete the IN record for ${deleting?.container_no}?`}</DialogDescription></DialogHeader>
        <div className="cooling-form-layout"><div className="cooling-form-card"><p className="text-xs text-slate-600">{isOutbound ? "This removes the departure details and returns the container to the yard. Its current container status is retained." : "This permanently deletes the container record. An OUT record must be removed first."}</p>{deleteError && <p role="alert" className="mt-3 text-xs text-red-600">{deleteError}</p>}<div className="mt-4 flex justify-end gap-2"><button type="button" disabled={deleteBusy} onClick={() => { setDeleting(null); setDeleteError(""); }} className="rounded-md border border-slate-300 px-3 py-2 text-xs disabled:opacity-50">Cancel</button><button type="button" disabled={deleteBusy} onClick={deleteRecord} className="rounded-md bg-red-600 px-3 py-2 text-xs text-white disabled:opacity-50">{deleteBusy ? "Deleting..." : "Delete"}</button></div></div></div>
      </DialogContent>
    </Dialog>
  </div>;
}
