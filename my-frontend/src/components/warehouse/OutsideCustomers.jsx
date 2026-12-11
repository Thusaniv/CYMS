import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Home,
  Pencil,
  Search,
  Trash2,
  UserPlus,
  Users,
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
  DialogTrigger,
} from "../ui/dialog";

const emptyForm = { name: "", company_name: "", phone: "", address: "" };

export default function OutsideCustomers() {
  const { toast } = useToast();
  const [customers, setCustomers] = useState([]);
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
      const response = await api.get("/warehouse/customers");
      setCustomers(response.data);
      setError("");
    } catch {
      setError("Could not load customers. Please try again.");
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
        await api.put(`/warehouse/customers/${editingId}`, form);
      else await api.post("/warehouse/customers", form);
      toast({
        title: editingId !== null ? "Updated" : "Added",
        description:
          editingId !== null
            ? "Customer details saved"
            : "Outside customer registered",
      });
      setForm(emptyForm);
      setEditingId(null);
      setOpen(false);
      await load();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to save customer",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/warehouse/customers/${deleting.id}`);
      setDeleting(null);
      toast({ title: "Deleted", description: "Customer removed" });
      await load();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to delete customer",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const filtered = customers.filter((customer) =>
    [
      customer.name,
      customer.company_name,
      customer.phone,
      customer.address,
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
              <span>Outside Customers</span>
            </nav>
            <h1>Outside Customers</h1>
            <p>Manage customers who use the cooling warehouse.</p>
          </div>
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
            <DialogTrigger asChild>
              <Button className="incoming-register-button gap-2">
                <UserPlus size={16} /> Add Customer
              </Button>
            </DialogTrigger>
            <DialogContent
              onOpenAutoFocus={(event) => {
                event.preventDefault();
                event.currentTarget.focus();
              }}
              className="cooling-in-modal inventory-edit-modal"
            >
              <DialogHeader className="cooling-form-header">
                <DialogTitle>
                  {editingId !== null
                    ? "Edit customer"
                    : "Add outside customer"}
                </DialogTitle>
                <DialogDescription>
                  Enter the customer's contact details.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={create} className="cooling-form-layout">
                <div className="cooling-form-card space-y-4">
                  <div>
                    <Label htmlFor="customer-name">Customer Name *</Label>
                    <Input
                      id="customer-name"
                      required
                      value={form.name}
                      onChange={(event) =>
                        setForm({ ...form, name: event.target.value })
                      }
                      placeholder="Name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="customer-company">Company / Shop</Label>
                    <Input
                      id="customer-company"
                      value={form.company_name}
                      onChange={(event) =>
                        setForm({ ...form, company_name: event.target.value })
                      }
                      placeholder="Company"
                    />
                  </div>
                  <div>
                    <Label htmlFor="customer-phone">Phone</Label>
                    <Input
                      id="customer-phone"
                      value={form.phone}
                      onChange={(event) =>
                        setForm({ ...form, phone: event.target.value })
                      }
                      placeholder="Phone number"
                    />
                  </div>
                  <div>
                    <Label htmlFor="customer-address">Address</Label>
                    <Input
                      id="customer-address"
                      value={form.address}
                      onChange={(event) =>
                        setForm({ ...form, address: event.target.value })
                      }
                      placeholder="Address"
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
                          : "Add Customer"}
                    </Button>
                  </div>
                </div>
              </form>
            </DialogContent>
          </Dialog>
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
              View all{" "}
              <span className="text-slate-300">{customers.length}</span>
            </button>
          </div>
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-slate-400 sm:w-56">
            <Search size={15} />
            <input
              aria-label="Search customers"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search customers"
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
                  "Customer",
                  "Company / shop",
                  "Phone",
                  "Address",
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
                visible.map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-50/70">
                    <td className={cell}>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                          <Users size={17} />
                        </span>
                        <span className="font-medium">{customer.name}</span>
                      </div>
                    </td>
                    <td className={cell}>{customer.company_name || "—"}</td>
                    <td className={cell}>{customer.phone || "—"}</td>
                    <td className={cell}>{customer.address || "—"}</td>
                    <td className={cell}>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          title="Edit customer"
                          aria-label={"Edit " + customer.name}
                          onClick={() => {
                            setEditingId(customer.id);
                            setForm({
                              name: customer.name || "",
                              company_name: customer.company_name || "",
                              phone: customer.phone || "",
                              address: customer.address || "",
                            });
                            setOpen(true);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-violet-50 hover:text-violet-600"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          title="Delete customer"
                          aria-label={`Delete ${customer.name}`}
                          onClick={() => setDeleting(customer)}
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
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Loading customers...
                  </td>
                </tr>
              )}
              {!loading && visible.length === 0 && !error && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No customers found.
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
        open={!!deleting}
        onOpenChange={(next) => {
          if (!next && !busy) setDeleting(null);
        }}
      >
        <DialogContent className="cooling-in-modal inventory-edit-modal">
          <DialogHeader className="cooling-form-header">
            <DialogTitle>Delete customer?</DialogTitle>
            <DialogDescription>
              Remove {deleting?.name} from outside customers?
            </DialogDescription>
          </DialogHeader>
          <div className="cooling-form-layout">
            <div className="cooling-form-card">
              <p className="text-xs text-slate-500">
                Existing warehouse records may no longer be linked to this
                customer.
              </p>
              <div className="mt-4 flex justify-end gap-2">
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
