import { useEffect, useState } from "react";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import api from "../../api/axios";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { useToast } from "../../hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";

export default function WarehouseSlabs() {
  const { toast } = useToast();
  const [slabs, setSlabs] = useState([]);
  const [form, setForm] = useState({ min_days: "", max_days: "", rate_per_day: "", description: "" });

  const load = () => {
    api.get("/warehouse/slabs").then((res) => setSlabs(res.data)).catch(console.error);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post("/warehouse/slabs", form);
      toast({ title: "Saved", description: "Storage slab added" });
      setForm({ min_days: "", max_days: "", rate_per_day: "", description: "" });
      load();
    } catch {
      toast({ title: "Error", description: "Failed to create slab", variant: "destructive" });
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/warehouse/slabs/${id}`);
      toast({ title: "Deleted", description: "Slab removed" });
      load();
    } catch {
      toast({ title: "Error", description: "Failed to delete slab", variant: "destructive" });
    }
  };

  return (
    <WarehouseLayout>
      <div className="max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cooling Storage Slab Pricing</h1>
          <p className="text-sm text-muted-foreground">
            Configure tiered day-based rates for Outside Customer pickups (Path 3). Example: 0–15 days = Rs. 10, 16–30 days = Rs. 15.
          </p>
        </div>

        <form onSubmit={handleCreate} className="bg-card border rounded-xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <Label>Min Days *</Label>
            <Input
              required
              type="number"
              min="0"
              value={form.min_days}
              onChange={(e) => setForm({ ...form, min_days: e.target.value })}
              placeholder="e.g. 0"
            />
          </div>
          <div>
            <Label>Max Days (blank = unlimited)</Label>
            <Input
              type="number"
              min="1"
              value={form.max_days}
              onChange={(e) => setForm({ ...form, max_days: e.target.value })}
              placeholder="e.g. 15"
            />
          </div>
          <div>
            <Label>Rate / Day / Unit (Rs.) *</Label>
            <Input
              required
              type="number"
              step="0.01"
              value={form.rate_per_day}
              onChange={(e) => setForm({ ...form, rate_per_day: e.target.value })}
              placeholder="e.g. 10"
            />
          </div>
          <div>
            <Label>Description</Label>
            <Input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g. 0 to 15 Days Slab"
            />
          </div>
          <div className="sm:col-span-4 flex justify-end">
            <Button type="submit" className="gap-2">
              <Plus className="w-4 h-4" /> Add Pricing Slab
            </Button>
          </div>
        </form>

        <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider [&_th]:border [&_th]:border-slate-700">
              <tr>
                <th className="py-3 px-4">Day Range</th>
                <th className="py-3 px-4">Rate Per Day / Unit</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="[&_td]:border [&_td]:border-slate-200">
              {slabs.map((s) => (
                <tr key={s.id} className="even:bg-slate-50/60 hover:bg-cyan-50/40 transition-colors">
                  <td className="py-3 px-4 font-medium">
                    {s.min_days} – {s.max_days !== null ? `${s.max_days} days` : "Above"}
                  </td>
                  <td className="py-3 px-4 font-semibold text-amber-700">Rs. {Number(s.rate_per_day).toFixed(2)}</td>
                  <td className="py-3 px-4">{s.description || "—"}</td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(s.id)} className="text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </WarehouseLayout>
  );
}
