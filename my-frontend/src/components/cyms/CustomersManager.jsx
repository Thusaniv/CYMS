import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronLeft, ChevronRight, Home, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import api from "../../api/axios";
import { useToast } from "../../hooks/use-toast";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";

const emptyForm = { name: "", address: "", contact: "" };

export default function CustomersManager() {
  const { toast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try { const response = await api.get("/customers"); setCustomers(response.data); setError(""); }
    catch { setError("Could not load customers. Please try again."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const closeForm = () => { setOpen(false); setEditing(null); setForm(emptyForm); };
  const save = async (event) => {
    event.preventDefault(); setBusy(true);
    try {
      if (editing) await api.put(`/customers/${editing.id}`, form);
      else await api.post("/customers", form);
      toast({ title: editing ? "Customer Updated" : "Customer Added", description: `${form.name} saved.` });
      closeForm(); await load();
    } catch (err) { toast({ title: "Error", description: err.response?.data?.message || "Failed to save customer.", variant: "destructive" }); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true); setDeleteError("");
    try { await api.delete(`/customers/${deleting.id}`); setDeleting(null); toast({ title: "Customer Deleted" }); await load(); }
    catch (err) { setDeleteError(err.response?.data?.message || "Failed to delete customer."); }
    finally { setBusy(false); }
  };
  const filtered = customers.filter((customer) => [customer.name, customer.address, customer.contact].some((value) => String(value || "").toLowerCase().includes(search.trim().toLowerCase())));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const cell = "px-4 py-3.5 align-middle";

  return <div className="cyms-container-page incoming-page space-y-2 text-slate-800">
    <section className="incoming-header"><div className="incoming-header-row"><div><nav aria-label="Breadcrumb" className="incoming-breadcrumb"><Link to="/dashboard" aria-label="Dashboard"><Home size={16} /></Link><ChevronRight size={14} /><span>Customers</span></nav><h1>Customer Management</h1><p>Manage your container yard customer details.</p></div><Button type="button" className="incoming-register-button gap-2" onClick={() => { setEditing(null); setForm(emptyForm); setOpen(true); }}><Plus size={16} /> Add Customer</Button></div></section>
    <section className="incoming-list rounded-xl bg-white p-5 sm:p-6"><div className="incoming-toolbar"><div className="incoming-filters" aria-label="Filter incoming stock"><button type="button" aria-pressed="true" className="rounded-full border border-slate-900 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white">View all <span className="text-slate-300">{customers.length}</span></button></div><label className="cyms-filter-search"><Search size={15} /><input aria-label="Search customers" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search customers" /></label></div>
      {error && <div role="alert" className="mb-4 text-sm text-red-700">{error} <button type="button" onClick={load} className="underline">Retry</button></div>}
      <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full min-w-[600px] border-collapse text-left text-[13px]"><thead className="border-b border-slate-200 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-600"><tr>{["Customer", "Address", "Contact", "Action"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">
        {!loading && visible.map((customer) => <tr key={customer.id} className="hover:bg-slate-50/70"><td className={cell}><div className="flex items-center gap-3"><span className="cyms-container-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"><Users size={17} /></span><span className="font-medium">{customer.name}</span></div></td><td className={cell}>{customer.address || "—"}</td><td className={cell}>{customer.contact || "—"}</td><td className={cell}><div className="flex items-center gap-2"><button type="button" title="Edit customer" aria-label={`Edit ${customer.name}`} className="cyms-view-button" onClick={() => { setEditing(customer); setForm({ name: customer.name || "", address: customer.address || "", contact: customer.contact || "" }); setOpen(true); }}><Pencil size={15} /></button><button type="button" title="Delete customer" aria-label={`Delete ${customer.name}`} className="cyms-view-button" onClick={() => { setDeleteError(""); setDeleting(customer); }}><Trash2 size={15} /></button></div></td></tr>)}
        {loading && <tr><td colSpan={4} className="py-10 text-center text-slate-500">Loading customers...</td></tr>}{!loading && visible.length === 0 && !error && <tr><td colSpan={4} className="py-10 text-center text-slate-500">No customers found.</td></tr>}
      </tbody></table></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600"><div className="flex items-center gap-3"><span>Page {currentPage} of {pages}</span><span className="text-slate-300">|</span><label className="flex items-center gap-2">Rows per page <span className="incoming-page-size"><select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>{[10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select><ChevronDown aria-hidden="true" size={14} /></span></label></div><div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft size={15} /></button><span className="rounded-md bg-slate-100 px-3 py-2">{currentPage}</span><button type="button" aria-label="Next page" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"><ChevronRight size={15} /></button></div></div>
    </section>
    <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) closeForm(); }}><DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal inventory-edit-modal cyms-in-modal"><DialogHeader className="cooling-form-header"><DialogTitle>{editing ? "Edit customer" : "Add customer"}</DialogTitle><DialogDescription>Enter the customer contact details.</DialogDescription></DialogHeader><form onSubmit={save} className="cooling-form-layout"><div className="cooling-form-card space-y-4"><div><Label htmlFor="cyms-customer-name">Company Name *</Label><Input id="cyms-customer-name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Enter company name" /></div><div><Label htmlFor="cyms-customer-address">Address *</Label><Input id="cyms-customer-address" required value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Enter address" /></div><div><Label htmlFor="cyms-customer-contact">Contact Number *</Label><Input id="cyms-customer-contact" required value={form.contact} onChange={(event) => setForm({ ...form, contact: event.target.value })} placeholder="Contact number" /></div><div className="cyms-form-actions flex justify-end"><Button type="button" variant="outline" disabled={busy} onClick={closeForm}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Saving..." : editing ? "Save Changes" : "Add Customer"}</Button></div></div></form></DialogContent></Dialog>
    <Dialog open={!!deleting} onOpenChange={(next) => { if (!next && !busy) { setDeleting(null); setDeleteError(""); } }}><DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal inventory-edit-modal cyms-in-modal"><DialogHeader className="cooling-form-header"><DialogTitle>Delete customer?</DialogTitle><DialogDescription>Remove {deleting?.name} from the customer list?</DialogDescription></DialogHeader><div className="cooling-form-layout"><div className="cooling-form-card"><p className="text-xs text-slate-500">Customers linked to containers or invoices cannot be deleted.</p>{deleteError && <p role="alert" className="mt-3 text-xs text-red-600">{deleteError}</p>}<div className="cyms-form-actions mt-4 flex justify-end"><Button type="button" variant="outline" disabled={busy} onClick={() => { setDeleting(null); setDeleteError(""); }}>Cancel</Button><Button type="button" variant="destructive" disabled={busy} onClick={remove}>{busy ? "Deleting..." : "Delete"}</Button></div></div></div></DialogContent></Dialog>
  </div>;
}
