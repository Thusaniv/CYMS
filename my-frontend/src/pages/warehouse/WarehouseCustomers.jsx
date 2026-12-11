import { useEffect, useState } from "react";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import api from "../../api/axios";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { useToast } from "../../hooks/use-toast";
import { Trash2, UserPlus } from "lucide-react";

export default function WarehouseCustomers() {
  const { toast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState({ name: "", company_name: "", phone: "", address: "" });

  const load = () => {
    api.get("/warehouse/customers").then((res) => setCustomers(res.data)).catch(console.error);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post("/warehouse/customers", form);
      toast({ title: "Added", description: "Outside customer registered" });
      setForm({ name: "", company_name: "", phone: "", address: "" });
      load();
    } catch (err) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed", variant: "destructive" });
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/warehouse/customers/${id}`);
      toast({ title: "Deleted", description: "Customer removed" });
      load();
    } catch {
      toast({ title: "Error", description: "Failed to delete", variant: "destructive" });
    }
  };

  return (
    <WarehouseLayout>
      <div className="max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Outside Cooling Customers</h1>
          <p className="text-sm text-muted-foreground">
            External customers who rent cooling space (separate from CYMS container customers).
          </p>
        </div>

        <form onSubmit={handleCreate} className="bg-card border rounded-xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <Label>Customer Name *</Label>
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" />
          </div>
          <div>
            <Label>Company / Shop</Label>
            <Input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} placeholder="Company" />
          </div>
          <div>
            <Label>Phone</Label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" />
          </div>
          <div>
            <Label>Address</Label>
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address" />
          </div>
          <div className="sm:col-span-4 flex justify-end">
            <Button type="submit" className="gap-2">
              <UserPlus className="w-4 h-4" /> Add Outside Customer
            </Button>
          </div>
        </form>

        <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider [&_th]:border [&_th]:border-slate-700">
              <tr>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Address</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="[&_td]:border [&_td]:border-slate-200">
              {customers.map((c) => (
                <tr key={c.id} className="even:bg-slate-50/60 hover:bg-cyan-50/40 transition-colors">
                  <td className="py-3 px-4 font-medium">{c.name}</td>
                  <td className="py-3 px-4">{c.company_name || "—"}</td>
                  <td className="py-3 px-4">{c.phone || "—"}</td>
                  <td className="py-3 px-4">{c.address || "—"}</td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)} className="text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted-foreground">
                    No outside customers added yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </WarehouseLayout>
  );
}
