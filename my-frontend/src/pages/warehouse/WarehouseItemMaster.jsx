import { useEffect, useState } from "react";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import api from "../../api/axios";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { useToast } from "../../hooks/use-toast";
import { Plus, Trash2, PackagePlus, Pencil, X } from "lucide-react";

export default function WarehouseItemMaster() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    item_code: "",
    item_name: "",
    category: "",
    default_unit: "boxes",
    default_temp: "-18°C",
    description: "",
  });

  const load = () => {
    api.get("/warehouse/item-master").then((res) => setItems(res.data)).catch(console.error);
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      item_code: "",
      item_name: "",
      category: "",
      default_unit: "boxes",
      default_temp: "-18°C",
      description: "",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/warehouse/item-master/${editingId}`, form);
        toast({ title: "Updated", description: "Item Master updated" });
      } else {
        await api.post("/warehouse/item-master", form);
        toast({ title: "Added", description: "Item added to Item Master" });
      }
      resetForm();
      load();
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to save item",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      item_code: item.item_code || "",
      item_name: item.item_name || "",
      category: item.category || "",
      default_unit: item.default_unit || "boxes",
      default_temp: item.default_temp || "",
      description: item.description || "",
    });
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/warehouse/item-master/${id}`);
      toast({ title: "Deleted", description: "Item removed from Item Master" });
      load();
    } catch {
      toast({ title: "Error", description: "Failed to delete item", variant: "destructive" });
    }
  };

  return (
    <WarehouseLayout>
      <div className="max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Warehouse Item Master</h1>
          <p className="text-sm text-muted-foreground">
            Define standard cooling store items, categories, units, and target temperatures for quick selection during Cooling Store IN.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-card border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <PackagePlus className="w-4 h-4 text-cyan-600" />
              {editingId ? "Edit Item Master" : "Add New Item to Master"}
            </h2>
            {editingId && (
              <Button type="button" variant="ghost" size="sm" onClick={resetForm} className="gap-1">
                <X className="w-4 h-4" /> Cancel Edit
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Item Code (auto if blank)</Label>
              <Input
                value={form.item_code}
                onChange={(e) => setForm({ ...form, item_code: e.target.value })}
                placeholder="e.g. ITM-001"
              />
            </div>
            <div>
              <Label>Item Name *</Label>
              <Input
                required
                value={form.item_name}
                onChange={(e) => setForm({ ...form, item_name: e.target.value })}
                placeholder="e.g. Frozen Tuna"
              />
            </div>
            <div>
              <Label>Category</Label>
              <Input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. Seafood, Dairy, Meat"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Default Unit</Label>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={form.default_unit}
                onChange={(e) => setForm({ ...form, default_unit: e.target.value })}
              >
                <option value="boxes">Boxes</option>
                <option value="kg">Kg</option>
                <option value="pallets">Pallets</option>
                <option value="bags">Bags</option>
                <option value="crates">Crates</option>
              </select>
            </div>
            <div>
              <Label>Default Cooling Temp</Label>
              <Input
                value={form.default_temp}
                onChange={(e) => setForm({ ...form, default_temp: e.target.value })}
                placeholder="-18°C"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional notes"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" className="gap-2">
              <Plus className="w-4 h-4" />
              {editingId ? "Update Item" : "Add to Item Master"}
            </Button>
          </div>
        </form>

        <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider [&_th]:border [&_th]:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Item Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Default Unit</th>
                  <th className="py-3 px-4">Cooling Temp</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border [&_td]:border-slate-200">
                {items.map((i) => (
                  <tr key={i.id} className="even:bg-slate-50/60 hover:bg-cyan-50/40 transition-colors">
                    <td className="py-3 px-4 font-semibold">{i.item_code}</td>
                    <td className="py-3 px-4 font-medium">{i.item_name}</td>
                    <td className="py-3 px-4">{i.category || "—"}</td>
                    <td className="py-3 px-4">{i.default_unit}</td>
                    <td className="py-3 px-4">{i.default_temp || "—"}</td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(i)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(i.id)} className="text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground">
                      No items in Item Master yet. Add your first item above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </WarehouseLayout>
  );
}
