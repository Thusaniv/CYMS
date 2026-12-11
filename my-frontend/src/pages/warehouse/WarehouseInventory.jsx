import { useEffect, useState } from "react";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import api from "../../api/axios";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Label } from "../../components/ui/label";
import { useToast } from "../../hooks/use-toast";
import { Pencil, X, AlertTriangle } from "lucide-react";

export default function WarehouseInventory() {
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [filterOwner, setFilterOwner] = useState("all");
  const [search, setSearch] = useState("");
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadItems = () => {
    api.get("/warehouse/items").then((res) => setItems(res.data)).catch(console.error);
  };

  useEffect(() => {
    loadItems();
  }, []);

  const todayStr = new Date().toISOString().slice(0, 10);

  const isOverdue = (item) =>
    item.owner_type === "outside" &&
    item.status !== "out" &&
    item.expected_out_date &&
    String(item.expected_out_date).slice(0, 10) < todayStr;

  const filtered = items.filter((item) => {
    if (filterOwner !== "all" && item.owner_type !== filterOwner) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.item_name?.toLowerCase().includes(q) ||
        item.batch_code?.toLowerCase().includes(q) ||
        item.customer_name?.toLowerCase().includes(q) ||
        item.token_no?.toLowerCase().includes(q) ||
        item.storage_location?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    try {
      await api.put(`/warehouse/items/${editingItem.id}`, {
        storage_location: editingItem.storage_location,
        storage_temp: editingItem.storage_temp,
        expected_out_date: editingItem.expected_out_date
          ? String(editingItem.expected_out_date).slice(0, 10)
          : null,
        notes: editingItem.notes,
      });
      toast({ title: "Updated", description: "Warehouse item details saved" });
      setEditingItem(null);
      loadItems();
    } catch {
      toast({ title: "Error", description: "Failed to update item", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <WarehouseLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Cooling Warehouse Inventory</h1>
            <p className="text-sm text-muted-foreground">
              All own store stock and outside customer items stored in cooling.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search item, batch, token, room..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
            />
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={filterOwner}
              onChange={(e) => setFilterOwner(e.target.value)}
            >
              <option value="all">All Owners</option>
              <option value="internal">Own Store Stock</option>
              <option value="outside">Outside Customers</option>
            </select>
          </div>
        </div>

        <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider [&_th]:border [&_th]:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Batch / Token</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Remaining / Total</th>
                  <th className="py-3 px-4">Room / Temp</th>
                  <th className="py-3 px-4">IN / Expected Out</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border [&_td]:border-slate-200">
                {filtered.map((item) => {
                  const overdue = isOverdue(item);
                  return (
                    <tr key={item.id} className={overdue ? "bg-rose-50/70" : "even:bg-slate-50/60 hover:bg-cyan-50/40 transition-colors"}>
                      <td className="py-3 px-4">
                        <div className="font-medium">{item.batch_code}</div>
                        {item.token_no && (
                          <div className="text-xs text-amber-600 font-medium">Token: {item.token_no}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {item.owner_type === "internal" ? (
                          <Badge variant="secondary">Own Store</Badge>
                        ) : (
                          <div>
                            <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Outside</Badge>
                            <div className="text-xs text-muted-foreground mt-1">{item.customer_name}</div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{item.item_name}</div>
                        {item.category && <div className="text-xs text-muted-foreground">{item.category}</div>}
                      </td>
                      <td className="py-3 px-4 font-medium">
                        {item.remaining_quantity} / {item.quantity} {item.unit}
                      </td>
                      <td className="py-3 px-4">
                        <div>{item.storage_location || "—"}</div>
                        <div className="text-xs text-muted-foreground">{item.storage_temp || "—"}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div>{String(item.in_date).slice(0, 10)}</div>
                        {item.expected_out_date && (
                          <div className={`text-xs flex items-center gap-1 ${overdue ? "text-rose-600 font-semibold" : "text-muted-foreground"}`}>
                            {overdue && <AlertTriangle className="w-3 h-3" />}
                            Out: {String(item.expected_out_date).slice(0, 10)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            overdue
                              ? "destructive"
                              : item.status === "out"
                              ? "outline"
                              : item.status === "partial_out"
                              ? "secondary"
                              : "default"
                          }
                        >
                          {overdue
                            ? "Overdue"
                            : item.status === "in_store"
                            ? "In Cooling"
                            : item.status === "partial_out"
                            ? "Partial Out"
                            : "Completed Out"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button variant="ghost" size="icon" onClick={() => setEditingItem({ ...item })}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted-foreground">
                      No items found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Edit Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleSaveEdit} className="bg-card border rounded-xl p-6 w-full max-w-md space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold">Edit {editingItem.batch_code}</h3>
              <Button type="button" variant="ghost" size="icon" onClick={() => setEditingItem(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div>
              <Label>Room / Rack Location</Label>
              <Input
                value={editingItem.storage_location || ""}
                onChange={(e) => setEditingItem({ ...editingItem, storage_location: e.target.value })}
                placeholder="e.g. Room A - Rack 3"
              />
            </div>
            <div>
              <Label>Cooling Temp</Label>
              <Input
                value={editingItem.storage_temp || ""}
                onChange={(e) => setEditingItem({ ...editingItem, storage_temp: e.target.value })}
              />
            </div>
            <div>
              <Label>Expected Finish / Out Date</Label>
              <Input
                type="date"
                value={editingItem.expected_out_date ? String(editingItem.expected_out_date).slice(0, 10) : ""}
                onChange={(e) => setEditingItem({ ...editingItem, expected_out_date: e.target.value })}
              />
            </div>
            <div>
              <Label>Notes</Label>
              <Input
                value={editingItem.notes || ""}
                onChange={(e) => setEditingItem({ ...editingItem, notes: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setEditingItem(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </WarehouseLayout>
  );
}
