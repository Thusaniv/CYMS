import { useEffect, useState } from "react";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import api from "../../api/axios";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { useToast } from "../../hooks/use-toast";
import { Store, Users, TicketCheck, UserPlus, PackagePlus, X, Printer } from "lucide-react";
import { printGatePassSlip } from "../../lib/printGatePass";

export default function WarehouseIn() {
  const { toast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [itemMaster, setItemMaster] = useState([]);
  const [seriesMap, setSeriesMap] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: "",
    company_name: "",
    phone: "",
    address: "",
  });
  const [showNewItem, setShowNewItem] = useState(false);
  const [savingItem, setSavingItem] = useState(false);
  const [newMasterItem, setNewMasterItem] = useState({
    item_code: "",
    item_name: "",
    category: "",
    default_unit: "boxes",
    default_temp: "-18°C",
  });

  const [form, setForm] = useState({
    batch_code: "",
    token_no: "",
    owner_type: "internal",
    customer_id: "",
    item_master_id: "",
    item_name: "",
    category: "",
    quantity: "",
    unit: "boxes",
    storage_temp: "-18°C",
    storage_location: "",
    in_date: new Date().toISOString().slice(0, 10),
    expected_out_date: "",
    lorry_no: "",
    driver_name: "",
    notes: "",
  });

  const loadCustomers = () => {
    api.get("/warehouse/customers").then((res) => setCustomers(res.data)).catch(console.error);
  };

  useEffect(() => {
    loadCustomers();
    api.get("/warehouse/item-master").then((res) => setItemMaster(res.data)).catch(console.error);
    api
      .get("/warehouse/number-series")
      .then((res) => {
        const m = {};
        (res.data || []).forEach((s) => (m[s.series_key] = s));
        setSeriesMap(m);
      })
      .catch(console.error);
  }, []);

  const handleQuickCreateCustomer = async () => {
    if (!newCustomer.name.trim()) {
      toast({ title: "Name required", description: "Enter customer name", variant: "destructive" });
      return;
    }
    setSavingCustomer(true);
    try {
      const res = await api.post("/warehouse/customers", newCustomer);
      const createdId = String(res.data.id);
      const listRes = await api.get("/warehouse/customers");
      setCustomers(listRes.data);
      setForm((prev) => ({ ...prev, customer_id: createdId }));
      setNewCustomer({ name: "", company_name: "", phone: "", address: "" });
      setShowNewCustomer(false);
      toast({ title: "Customer Added", description: "New outside customer created and selected" });
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to create customer",
        variant: "destructive",
      });
    } finally {
      setSavingCustomer(false);
    }
  };

  const handleQuickCreateItem = async () => {
    if (!newMasterItem.item_name.trim()) {
      toast({ title: "Item name required", description: "Enter item name", variant: "destructive" });
      return;
    }
    setSavingItem(true);
    try {
      const res = await api.post("/warehouse/item-master", newMasterItem);
      const createdId = String(res.data.id);
      const listRes = await api.get("/warehouse/item-master");
      setItemMaster(listRes.data);
      setForm((prev) => ({
        ...prev,
        item_master_id: createdId,
        item_name: newMasterItem.item_name,
        category: newMasterItem.category || "",
        unit: newMasterItem.default_unit || "boxes",
        storage_temp: newMasterItem.default_temp || "-18°C",
      }));
      setNewMasterItem({
        item_code: "",
        item_name: "",
        category: "",
        default_unit: "boxes",
        default_temp: "-18°C",
      });
      setShowNewItem(false);
      toast({ title: "Item Added", description: "Saved to Item Master and selected" });
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to create item",
        variant: "destructive",
      });
    } finally {
      setSavingItem(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setCreatedResult(null);
    try {
      const submittedForm = { ...form };
      const res = await api.post("/warehouse/items", form);
      const selectedCust = customers.find((c) => String(c.id) === String(submittedForm.customer_id));
      setCreatedResult({
        ...res.data,
        printData: {
          pass_no: res.data.gatePass?.pass_no || res.data.token_no || res.data.batch_code,
          pass_type: "in",
          batch_code: res.data.batch_code,
          item_name: submittedForm.item_name,
          quantity_moved: submittedForm.quantity,
          unit: submittedForm.unit,
          customer_name: selectedCust?.name || "Own Store",
          customer_phone: selectedCust?.phone || null,
          lorry_no: submittedForm.lorry_no,
          person_name: submittedForm.driver_name || "Storekeeper",
          status: "active",
        },
      });
      toast({
        title: "Stored in Cooling Warehouse",
        description: `Batch ${res.data.batch_code} created${res.data.token_no ? ` • Token: ${res.data.token_no}` : ""}`,
      });
      setForm({
        ...form,
        batch_code: "",
        token_no: "",
        item_name: "",
        category: "",
        quantity: "",
        storage_location: "",
        lorry_no: "",
        driver_name: "",
        notes: "",
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to store item",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WarehouseLayout>
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Official Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-950 text-white rounded-2xl px-6 py-4 flex items-center justify-between shadow-md">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Cooling Store IN</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Register items entering the cooling warehouse — own store stock or outside customer goods.
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs bg-white/10 border border-white/15 px-3 py-1.5 rounded-lg text-cyan-200">
            Auto-generates Batch &amp; Cooling Token
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Owner & Item Details */}
          <div className="lg:col-span-7 bg-card border rounded-2xl p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground border-b pb-2">
              1. Owner &amp; Item Information
            </h2>

            {/* Owner Type Toggle */}
            <div>
              <Label className="mb-2 block text-xs font-semibold">Stock Owner Type</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, owner_type: "internal", customer_id: "" })}
                  className={`p-3.5 border rounded-xl text-left flex items-start gap-3 transition ${
                    form.owner_type === "internal" ? "border-blue-600 bg-blue-50/70 ring-1 ring-blue-600" : "hover:bg-muted/40"
                  }`}
                >
                  <Store className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-sm">Own Store Stock</div>
                    <div className="text-[11px] text-muted-foreground">For Path 1 &amp; Path 2 (no slab billing)</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setForm({ ...form, owner_type: "outside" })}
                  className={`p-3.5 border rounded-xl text-left flex items-start gap-3 transition ${
                    form.owner_type === "outside" ? "border-amber-600 bg-amber-50/70 ring-1 ring-amber-600" : "hover:bg-muted/40"
                  }`}
                >
                  <Users className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-sm">Outside Customer</div>
                    <div className="text-[11px] text-muted-foreground">Issues Token • Slab pricing on pickup</div>
                  </div>
                </button>
              </div>
            </div>

            {form.owner_type === "outside" && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Outside Customer *</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowNewCustomer((v) => !v)}
                    className="h-7 gap-1 text-xs"
                  >
                    {showNewCustomer ? (
                      <>
                        <X className="w-3.5 h-3.5" /> Close
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" /> New Customer
                      </>
                    )}
                  </Button>
                </div>
                <select
                  required
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                  value={form.customer_id}
                  onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
                >
                  <option value="">Select outside customer...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.company_name ? `(${c.company_name})` : ""} {c.phone ? `- ${c.phone}` : ""}
                    </option>
                  ))}
                </select>

                {showNewCustomer && (
                  <div className="p-3.5 border rounded-xl bg-amber-50/60 border-amber-200 space-y-2.5">
                    <div className="text-xs font-semibold text-amber-900">Quick Add Outside Customer</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Input
                        className="h-8 text-xs bg-white"
                        placeholder="Customer Name *"
                        value={newCustomer.name}
                        onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                      />
                      <Input
                        className="h-8 text-xs bg-white"
                        placeholder="Company / Shop"
                        value={newCustomer.company_name}
                        onChange={(e) => setNewCustomer({ ...newCustomer, company_name: e.target.value })}
                      />
                      <Input
                        className="h-8 text-xs bg-white"
                        placeholder="Phone"
                        value={newCustomer.phone}
                        onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                      />
                      <Input
                        className="h-8 text-xs bg-white"
                        placeholder="Address"
                        value={newCustomer.address}
                        onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button type="button" size="sm" disabled={savingCustomer} onClick={handleQuickCreateCustomer} className="h-7 text-xs">
                        {savingCustomer ? "Saving..." : "Save & Select Customer"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Select from Item Master (Optional)</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowNewItem((v) => !v)}
                  className="h-7 gap-1 text-xs"
                >
                  {showNewItem ? (
                    <>
                      <X className="w-3.5 h-3.5" /> Close
                    </>
                  ) : (
                    <>
                      <PackagePlus className="w-3.5 h-3.5" /> New Item
                    </>
                  )}
                </Button>
              </div>
              <select
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={form.item_master_id}
                onChange={(e) => {
                  const selected = itemMaster.find((m) => String(m.id) === e.target.value);
                  if (selected) {
                    setForm({
                      ...form,
                      item_master_id: String(selected.id),
                      item_name: selected.item_name,
                      category: selected.category || "",
                      unit: selected.default_unit || "boxes",
                      storage_temp: selected.default_temp || "-18°C",
                    });
                  } else {
                    setForm({ ...form, item_master_id: "" });
                  }
                }}
              >
                <option value="">-- Custom / Type Manually --</option>
                {itemMaster.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.item_code} — {m.item_name} {m.category ? `(${m.category})` : ""}
                  </option>
                ))}
              </select>

              {showNewItem && (
                <div className="p-3.5 border rounded-xl bg-cyan-50/60 border-cyan-200 space-y-2.5">
                  <div className="text-xs font-semibold text-cyan-900">Quick Add to Item Master</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <Input
                      className="h-8 text-xs bg-white"
                      placeholder="Code (auto)"
                      value={newMasterItem.item_code}
                      onChange={(e) => setNewMasterItem({ ...newMasterItem, item_code: e.target.value })}
                    />
                    <Input
                      className="h-8 text-xs bg-white"
                      placeholder="Item Name *"
                      value={newMasterItem.item_name}
                      onChange={(e) => setNewMasterItem({ ...newMasterItem, item_name: e.target.value })}
                    />
                    <Input
                      className="h-8 text-xs bg-white"
                      placeholder="Category"
                      value={newMasterItem.category}
                      onChange={(e) => setNewMasterItem({ ...newMasterItem, category: e.target.value })}
                    />
                    <select
                      className="w-full h-8 rounded-md border border-input bg-white px-2 text-xs"
                      value={newMasterItem.default_unit}
                      onChange={(e) => setNewMasterItem({ ...newMasterItem, default_unit: e.target.value })}
                    >
                      <option value="boxes">Boxes</option>
                      <option value="kg">Kg</option>
                      <option value="pallets">Pallets</option>
                      <option value="bags">Bags</option>
                      <option value="crates">Crates</option>
                    </select>
                    <Input
                      className="h-8 text-xs bg-white"
                      placeholder="Temp (-18°C)"
                      value={newMasterItem.default_temp}
                      onChange={(e) => setNewMasterItem({ ...newMasterItem, default_temp: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button type="button" size="sm" disabled={savingItem} onClick={handleQuickCreateItem} className="h-7 text-xs">
                      {savingItem ? "Saving..." : "Save & Select Item"}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Item Name *</Label>
                <Input
                  required
                  className="h-9 mt-1"
                  value={form.item_name}
                  onChange={(e) => setForm({ ...form, item_name: e.target.value })}
                  placeholder="e.g. Frozen Fish / Dairy"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Category</Label>
                <Input
                  className="h-9 mt-1"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g. Seafood, Produce"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-semibold">Quantity *</Label>
                <Input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="h-9 mt-1"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  placeholder="e.g. 50"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Unit</Label>
                <select
                  className="w-full h-9 mt-1 rounded-md border border-input bg-background px-3 text-sm"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                >
                  <option value="boxes">Boxes</option>
                  <option value="kg">Kg</option>
                  <option value="pallets">Pallets</option>
                  <option value="bags">Bags</option>
                  <option value="crates">Crates</option>
                </select>
              </div>
              <div>
                <Label className="text-xs font-semibold">Cooling Temp</Label>
                <Input
                  className="h-9 mt-1"
                  value={form.storage_temp}
                  onChange={(e) => setForm({ ...form, storage_temp: e.target.value })}
                  placeholder="-18°C"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Schedule, Location, Gate Pass & Submit */}
          <div className="lg:col-span-5 bg-card border rounded-2xl p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground border-b pb-2">
              2. Storage, Transport &amp; Gate Pass
            </h2>

            {(seriesMap.warehouse_batch?.mode === "manual" ||
              (form.owner_type === "outside" && seriesMap.warehouse_token?.mode === "manual")) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {seriesMap.warehouse_batch?.mode === "manual" && (
                  <div>
                    <Label className="text-xs font-semibold">Batch Code (Manual) *</Label>
                    <Input
                      required
                      className="h-9 mt-1"
                      value={form.batch_code}
                      onChange={(e) => setForm({ ...form, batch_code: e.target.value })}
                      placeholder="Enter batch code"
                    />
                  </div>
                )}
                {form.owner_type === "outside" && seriesMap.warehouse_token?.mode === "manual" && (
                  <div>
                    <Label className="text-xs font-semibold">Cooling Token No (Manual) *</Label>
                    <Input
                      required
                      className="h-9 mt-1"
                      value={form.token_no}
                      onChange={(e) => setForm({ ...form, token_no: e.target.value })}
                      placeholder="Enter token no"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">IN Date *</Label>
                <Input
                  required
                  type="date"
                  className="h-9 mt-1"
                  value={form.in_date}
                  onChange={(e) => setForm({ ...form, in_date: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Expected Finish Date</Label>
                <Input
                  type="date"
                  className="h-9 mt-1"
                  value={form.expected_out_date}
                  onChange={(e) => setForm({ ...form, expected_out_date: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Room / Rack Location</Label>
              <Input
                className="h-9 mt-1"
                value={form.storage_location}
                onChange={(e) => setForm({ ...form, storage_location: e.target.value })}
                placeholder="e.g. Room A - Rack 3"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Lorry / Vehicle No</Label>
                <Input
                  className="h-9 mt-1"
                  value={form.lorry_no}
                  onChange={(e) => setForm({ ...form, lorry_no: e.target.value })}
                  placeholder="e.g. WP-LH-4521"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold">Driver / Person Name</Label>
                <Input
                  className="h-9 mt-1"
                  value={form.driver_name}
                  onChange={(e) => setForm({ ...form, driver_name: e.target.value })}
                  placeholder="Person bringing items"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Notes</Label>
              <Input
                className="h-9 mt-1"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Optional cooling instructions..."
              />
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 text-sm font-semibold bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-md"
            >
              {submitting ? "Saving..." : "Register Cooling Store IN"}
            </Button>
          </div>
        </form>

        {createdResult && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <TicketCheck className="w-6 h-6 text-emerald-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-emerald-900">Item Registered Successfully</h3>
                <p className="text-sm text-emerald-800 mt-1">
                  Batch Code: <strong>{createdResult.batch_code}</strong>
                  {createdResult.token_no && (
                    <>
                      {" "}• Cooling Token / Gate Pass: <strong>{createdResult.token_no}</strong>
                    </>
                  )}
                </p>
              </div>
            </div>
            {createdResult.printData && (
              <Button
                type="button"
                variant="outline"
                onClick={() => printGatePassSlip(createdResult.printData)}
                className="gap-1.5 bg-white"
              >
                <Printer className="w-4 h-4" /> Print Token
              </Button>
            )}
          </div>
        )}
      </div>
    </WarehouseLayout>
  );
}
