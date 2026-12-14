import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import api from "../../api/axios";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { useToast } from "../../hooks/use-toast";
import {
  Store,
  Users,
  TicketCheck,
  UserPlus,
  PackagePlus,
  X,
  Printer,
} from "lucide-react";
import { printGatePassSlip, printProformaInvoice } from "../../lib/printGatePass";

const emptyForm = () => ({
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

export default function CoolingStoreInModal({ onCreated, editingItem = null, onCancelEdit }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [itemMaster, setItemMaster] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [categories, setCategories] = useState([]);
  const [units, setUnits] = useState([
    { name: "boxes", label: "Boxes" },
    { name: "kg", label: "Kg" },
    { name: "pallets", label: "Pallets" },
    { name: "bags", label: "Bags" },
    { name: "crates", label: "Crates" },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);
  const [autoPromptPrint, setAutoPromptPrint] = useState(true);
  const [printPromptData, setPrintPromptData] = useState(null);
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

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (editingItem) {
      const matchedMaster =
        !editingItem.item_master_id && editingItem.item_name
          ? itemMaster.find(
              (m) => String(m.item_name || "").trim().toLowerCase() === String(editingItem.item_name).trim().toLowerCase()
            )
          : null;
      setForm({
        owner_type: editingItem.owner_type || "internal",
        customer_id: editingItem.customer_id ? String(editingItem.customer_id) : "",
        item_master_id: editingItem.item_master_id
          ? String(editingItem.item_master_id)
          : matchedMaster
            ? String(matchedMaster.id)
            : "",
        item_name: editingItem.item_name || "",
        category: editingItem.category || "",
        quantity: editingItem.quantity ?? "",
        unit: editingItem.unit || "boxes",
        storage_temp: editingItem.storage_temp || "-18°C",
        storage_location: editingItem.storage_location || "",
        in_date: editingItem.in_date ? String(editingItem.in_date).slice(0, 10) : new Date().toISOString().slice(0, 10),
        expected_out_date: editingItem.expected_out_date ? String(editingItem.expected_out_date).slice(0, 10) : "",
        lorry_no: editingItem.lorry_no || "",
        driver_name: editingItem.driver_name || "",
        notes: editingItem.notes || "",
      });
      setOpen(true);
    }
  }, [editingItem, itemMaster]);

  const loadCustomers = () => {
    api
      .get("/warehouse/customers")
      .then((res) => setCustomers(res.data))
      .catch(console.error);
  };

  useEffect(() => {
    loadCustomers();
    api
      .get("/warehouse/item-master")
      .then((res) => setItemMaster(res.data))
      .catch(console.error);
    api
      .get("/warehouse/units")
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) setUnits(res.data);
      })
      .catch(console.error);
    api
      .get("/warehouse/print-templates")
      .then((res) => {
        const list = res.data || [];
        const tpl =
          list.find((t) => (t.doc_type === "gate_pass_in" || t.template_key === "gate_pass_in") && Boolean(t.is_default)) ||
          list.find((t) => t.doc_type === "gate_pass_in" || t.template_key === "gate_pass_in");
        setAutoPromptPrint(tpl ? tpl.auto_prompt_print !== false : true);
      })
      .catch(() => {});
    api
      .get("/warehouse/rooms")
      .then((res) => setRooms(res.data || []))
      .catch(() => {});
    api
      .get("/warehouse/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  const handleQuickCreateCustomer = async () => {
    if (!newCustomer.name.trim()) {
      toast({
        title: "Name required",
        description: "Enter customer name",
        variant: "destructive",
      });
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
      toast({
        title: "Customer Added",
        description: "New outside customer created and selected",
      });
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
      toast({
        title: "Item name required",
        description: "Enter item name",
        variant: "destructive",
      });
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
      toast({
        title: "Item Added",
        description: "Saved to Item Master and selected",
      });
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
      if (editingItem) {
        await api.put(`/warehouse/items/${editingItem.id}`, form);
        toast({
          title: "Updated",
          description: `Batch ${editingItem.batch_code} updated`,
        });
        setForm(emptyForm());
        setOpen(false);
        onCancelEdit?.();
        onCreated?.();
        return;
      }

      const submittedForm = { ...form };
      const res = await api.post("/warehouse/items", form);
      const selectedCust = customers.find(
        (c) => String(c.id) === String(submittedForm.customer_id),
      );
      const proformaItem =
        submittedForm.owner_type === "outside" && submittedForm.expected_out_date
          ? {
              batch_code: res.data.batch_code,
              token_no: res.data.token_no || res.data.gatePass?.pass_no,
              item_name: submittedForm.item_name,
              remaining_quantity: submittedForm.quantity,
              unit: submittedForm.unit,
              storage_location: submittedForm.storage_location,
              storage_temp: submittedForm.storage_temp,
              in_date: submittedForm.in_date,
              expected_out_date: submittedForm.expected_out_date,
              customer_name: selectedCust?.name || "Outside Customer",
              customer_phone: selectedCust?.phone || null,
              available_advance: 0,
            }
          : null;
      const printPayload = res.data.gatePass
        ? {
            pass_no: res.data.gatePass.pass_no,
            pass_type: "in",
            batch_code: res.data.batch_code,
            item_name: submittedForm.item_name,
            quantity_moved: submittedForm.quantity,
            unit: submittedForm.unit,
            customer_name: selectedCust?.name || null,
            customer_phone: selectedCust?.phone || null,
            lorry_no: submittedForm.lorry_no,
            person_name: submittedForm.driver_name || "Driver / Customer",
            status: "active",
            proformaItem,
          }
        : null;
      setCreatedResult({
        ...res.data,
        printData: printPayload,
        proformaItem,
      });
      toast({
        title: "Stored in Cooling Warehouse",
        description: `Batch ${res.data.batch_code} created${res.data.token_no ? ` • Token: ${res.data.token_no}` : ""}`,
      });
      setForm({
        ...form,
        item_name: "",
        category: "",
        quantity: "",
        storage_location: "",
        lorry_no: "",
        driver_name: "",
        notes: "",
      });
      setOpen(false);
      if (autoPromptPrint && printPayload) {
        setPrintPromptData(printPayload);
      }
      onCreated?.();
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
    <div className="space-y-5">
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!submitting) {
            setOpen(nextOpen);
            if (!nextOpen) {
              setForm(emptyForm());
              onCancelEdit?.();
            }
          }
        }}
      >
        <DialogTrigger asChild>
          <Button
            className="incoming-register-button gap-2"
            onClick={() => {
              onCancelEdit?.();
              setForm(emptyForm());
            }}
          >
            <PackagePlus className="h-4 w-4" /> Register Cooling Store IN
          </Button>
        </DialogTrigger>
        <DialogContent className="cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[760px]  max-h-[90dvh] max-w-4xl gap-0 overflow-y-auto rounded-xl border-[#e1e4e8] bg-white p-0 text-[#1f2937]">
          <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]">
            <DialogTitle className="text- font-semibold text-[#1f2937]">
              {editingItem ? `Edit Cooling Store IN (${editingItem.batch_code})` : "Register Cooling Store IN"}
            </DialogTitle>
            <DialogDescription className="pt5xl-1 text-[13px] text-[#6b7280]">
              Add own store stock or outside customer goods. A batch and cooling
              token are generated automatically.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="cooling-form-layout [display:flex] [flex-direction:column] [gap:12px] [padding:16px] max-[480px]:p-3">
            {/* Left Comeka siz lumn: Owner & Item Details */}
            <div className="cooling-form-card [&_h2]:[margin:0] [&_h2]:[padding-bottom:10px] [&_h2]:[border-bottom:1px_solid_#e2e8f0] [&_h2]:[font-size:13px] [&_h2]:[font-weight:600] [&_h2]:[color:#1e293b] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_label]:[color:#475569] [&_.cooling-form-submit]:[height:36px] [&_.cooling-form-submit]:[background:#0f172a] [&_.cooling-form-submit]:[color:#fff] [&_.cooling-form-submit]:[font-size:12px] [&_.cooling-form-submit:hover]:[background:#26324a] [min-width:0] [padding:18px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff] space-y-4 max-[480px]:p-3.5 [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:h-9 [&_select]:h-9 [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-800 [&_select]:text-slate-800 [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-violet-400 [&_select:focus-visible]:outline-violet-400 [&_select]:appearance-none [&_select]:pl-3 [&_select]:pr-9 [&_select]:bg-no-repeat [&_select]:[background-position:right_12px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
              <h2 className="text-[13px] font-semibold text-[#374151] border-b border-[#e5e7eb] pb-3">
                Owner &amp; item information
              </h2>

              {/* Owner Type Toggle */}
              <div>
                <Label className="mb-2 block text-xs font-semibold">
                  Stock Owner Type
                </Label>
                <div className="cooling-owner-options [display:grid] [grid-template-columns:repeat(2,_minmax(0,_1fr))] [gap:8px] max-[480px]:grid-cols-1">
                  <button
                    type="button"
                    aria-pressed={form.owner_type === "internal"}
                    onClick={() =>
                      setForm({
                        ...form,
                        owner_type: "internal",
                        customer_id: "",
                      })
                    }
                    className="cooling-owner-option [&:hover]:[background:#f8fafc] [&_svg]:[width:18px] [&_svg]:[height:18px] [&_svg]:[flex:none] [&_div_div:first-child]:[color:#1e293b] [&_div_div:first-child]:[font-size:12px] [&_div_div:last-child]:[font-size:11px] [&_div_div:last-child]:[line-height:1.4] [&_div_div:last-child]:[color:#64748b] [display:flex] [align-items:center] [gap:10px] [min-width:0] [padding:10px_12px] [border:1px_solid_#cbd5e1] [border-radius:8px] [background:#fff] [text-align:left] [transition:border-color_.15s,_background-color_.15s] aria-pressed:border-violet-500 aria-pressed:bg-violet-50 aria-pressed:shadow-[0_0_0_1px_#8b5cf6]"
                  >
                    <Store className="w-5 h-5 text-violet-600 mt-0.5 shrink-0" />
                    <div>
                      <div className="font-semibold text-[13px]">
                        Own Store Stock
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        For Path 1 &amp; Path 2 (no slab billing)
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-pressed={form.owner_type === "outside"}
                    onClick={() => setForm({ ...form, owner_type: "outside" })}
                    className="cooling-owner-option [&:hover]:[background:#f8fafc] [&_svg]:[width:18px] [&_svg]:[height:18px] [&_svg]:[flex:none] [&_div_div:first-child]:[color:#1e293b] [&_div_div:first-child]:[font-size:12px] [&_div_div:last-child]:[font-size:11px] [&_div_div:last-child]:[line-height:1.4] [&_div_div:last-child]:[color:#64748b] [display:flex] [align-items:center] [gap:10px] [min-width:0] [padding:10px_12px] [border:1px_solid_#cbd5e1] [border-radius:8px] [background:#fff] [text-align:left] [transition:border-color_.15s,_background-color_.15s] aria-pressed:border-violet-500 aria-pressed:bg-violet-50 aria-pressed:shadow-[0_0_0_1px_#8b5cf6]"
                  >
                    <Users className="w-5 h-5 text-violet-600 mt-0.5 shrink-0" />
                    <div>
                      <div className="font-semibold text-[13px]">
                        Outside Customer
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Issues Token • Slab pricing on pickup
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {form.owner_type === "outside" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">
                      Outside Customer *
                    </Label>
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
                    onChange={(e) =>
                      setForm({ ...form, customer_id: e.target.value })
                    }
                  >
                    <option value="">Select outside customer...</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.company_name ? `(${c.company_name})` : ""}{" "}
                        {c.phone ? `- ${c.phone}` : ""}
                      </option>
                    ))}
                  </select>

                  {showNewCustomer && (
                    <div className="p-3.5 border rounded-xl bg-violet-500/10 border-violet-500/30 space-y-2.5">
                      <div className="text-xs font-semibold text-violet-800">
                        Quick Add Outside Customer
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <Input
                          className="h-8 text-xs bg-white"
                          placeholder="Customer Name *"
                          value={newCustomer.name}
                          onChange={(e) =>
                            setNewCustomer({
                              ...newCustomer,
                              name: e.target.value,
                            })
                          }
                        />
                        <Input
                          className="h-8 text-xs bg-white"
                          placeholder="Company / Shop"
                          value={newCustomer.company_name}
                          onChange={(e) =>
                            setNewCustomer({
                              ...newCustomer,
                              company_name: e.target.value,
                            })
                          }
                        />
                        <Input
                          className="h-8 text-xs bg-white"
                          placeholder="Phone"
                          value={newCustomer.phone}
                          onChange={(e) =>
                            setNewCustomer({
                              ...newCustomer,
                              phone: e.target.value,
                            })
                          }
                        />
                        <Input
                          className="h-8 text-xs bg-white"
                          placeholder="Address"
                          value={newCustomer.address}
                          onChange={(e) =>
                            setNewCustomer({
                              ...newCustomer,
                              address: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          size="sm"
                          disabled={savingCustomer}
                          onClick={handleQuickCreateCustomer}
                          className="h-7 text-xs"
                        >
                          {savingCustomer
                            ? "Saving..."
                            : "Save & Select Customer"}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">
                    Select from Item Master (Optional)
                  </Label>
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
                    const selected = itemMaster.find(
                      (m) => String(m.id) === e.target.value,
                    );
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
                      {m.item_code} — {m.item_name}{" "}
                      {m.category ? `(${m.category})` : ""}
                    </option>
                  ))}
                </select>

                {showNewItem && (
                  <div className="p-3.5 border rounded-xl bg-violet-500/10 border-violet-500/30 space-y-2.5">
                    <div className="text-xs font-semibold text-violet-800">
                      Quick Add to Item Master
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <Input
                        className="h-8 text-xs bg-white"
                        placeholder="Code (auto)"
                        value={newMasterItem.item_code}
                        onChange={(e) =>
                          setNewMasterItem({
                            ...newMasterItem,
                            item_code: e.target.value,
                          })
                        }
                      />
                      <Input
                        className="h-8 text-xs bg-white"
                        placeholder="Item Name *"
                        value={newMasterItem.item_name}
                        onChange={(e) =>
                          setNewMasterItem({
                            ...newMasterItem,
                            item_name: e.target.value,
                          })
                        }
                      />
                      <select
                        className="w-full h-8 rounded-md border border-input bg-white px-2 text-xs"
                        value={newMasterItem.category}
                        onChange={(e) =>
                          setNewMasterItem({
                            ...newMasterItem,
                            category: e.target.value,
                          })
                        }
                      >
                        <option value="">-- Category --</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        className="w-full h-8 rounded-md border border-input bg-white px-2 text-xs"
                        value={newMasterItem.default_unit}
                        onChange={(e) =>
                          setNewMasterItem({
                            ...newMasterItem,
                            default_unit: e.target.value,
                          })
                        }
                      >
                        {units.map((u) => (
                          <option key={u.name} value={u.name}>
                            {u.label}
                          </option>
                        ))}
                      </select>
                      <Input
                        className="h-8 text-xs bg-white"
                        placeholder="Temp (-18°C)"
                        value={newMasterItem.default_temp}
                        onChange={(e) =>
                          setNewMasterItem({
                            ...newMasterItem,
                            default_temp: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        disabled={savingItem}
                        onClick={handleQuickCreateItem}
                        className="h-7 text-xs"
                      >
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
                    onChange={(e) =>
                      setForm({ ...form, item_name: e.target.value })
                    }
                    placeholder="e.g. Frozen Fish / Dairy"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Category</Label>
                  <select
                    className="w-full h-9 mt-1 rounded-md border border-input bg-background px-3 text-sm"
                    value={
                      categories.some((c) => c.name === form.category) || form.category === ""
                        ? form.category
                        : "__custom__"
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm({ ...form, category: val === "__custom__" ? " " : val });
                    }}
                  >
                    <option value="">-- Select Category --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    <option value="__custom__">+ Type Custom Category...</option>
                  </select>
                  {form.category !== "" &&
                    !categories.some((c) => c.name === form.category) && (
                      <Input
                        className="h-9 mt-2"
                        value={form.category.trimStart()}
                        onChange={(e) =>
                          setForm({ ...form, category: e.target.value })
                        }
                        placeholder="e.g. Seafood, Produce"
                      />
                    )}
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
                    onChange={(e) =>
                      setForm({ ...form, quantity: e.target.value })
                    }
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
                    {units.map((u) => (
                      <option key={u.name} value={u.name}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label className="text-xs font-semibold">Cooling Temp</Label>
                  <Input
                    className="h-9 mt-1"
                    value={form.storage_temp}
                    onChange={(e) =>
                      setForm({ ...form, storage_temp: e.target.value })
                    }
                    placeholder="-18°C"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Schedule, Location, Gate Pass & Submit */}
            <div className="cooling-form-card [&_h2]:[margin:0] [&_h2]:[padding-bottom:10px] [&_h2]:[border-bottom:1px_solid_#e2e8f0] [&_h2]:[font-size:13px] [&_h2]:[font-weight:600] [&_h2]:[color:#1e293b] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_label]:[color:#475569] [&_.cooling-form-submit]:[height:36px] [&_.cooling-form-submit]:[background:#0f172a] [&_.cooling-form-submit]:[color:#fff] [&_.cooling-form-submit]:[font-size:12px] [&_.cooling-form-submit:hover]:[background:#26324a] [min-width:0] [padding:18px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff] space-y-4 max-[480px]:p-3.5 [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:h-9 [&_select]:h-9 [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-800 [&_select]:text-slate-800 [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-violet-400 [&_select:focus-visible]:outline-violet-400 [&_select]:appearance-none [&_select]:pl-3 [&_select]:pr-9 [&_select]:bg-no-repeat [&_select]:[background-position:right_12px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
              <h2 className="text-[13px] font-semibold text-[#374151] border-b border-[#e5e7eb] pb-3">
                Storage &amp; transport
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold">IN Date *</Label>
                  <Input
                    required
                    type="date"
                    className="h-9 mt-1"
                    value={form.in_date}
                    onChange={(e) =>
                      setForm({ ...form, in_date: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">
                    Expected Finish Date
                  </Label>
                  <Input
                    type="date"
                    className="h-9 mt-1"
                    value={form.expected_out_date}
                    onChange={(e) =>
                      setForm({ ...form, expected_out_date: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold">
                  Room / Rack Location
                </Label>
                <select
                  className="w-full h-9 mt-1 rounded-md border border-input bg-background px-3 text-sm"
                  value={
                    rooms.some((r) => r.name === form.storage_location) || form.storage_location === ""
                      ? form.storage_location
                      : "__custom__"
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "__custom__") {
                      setForm({ ...form, storage_location: " " });
                      return;
                    }
                    const matched = rooms.find((r) => r.name === val);
                    setForm({
                      ...form,
                      storage_location: val,
                      storage_temp: matched?.default_temp || form.storage_temp,
                    });
                  }}
                >
                  <option value="">-- Select Room / Rack --</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}{r.default_temp ? ` (${r.default_temp})` : ""}
                    </option>
                  ))}
                  <option value="__custom__">+ Type Custom Location...</option>
                </select>
                {form.storage_location !== "" &&
                  !rooms.some((r) => r.name === form.storage_location) && (
                    <Input
                      className="h-9 mt-2"
                      value={form.storage_location.trimStart()}
                      onChange={(e) =>
                        setForm({ ...form, storage_location: e.target.value })
                      }
                      placeholder="e.g. Room A - Rack 3"
                    />
                  )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold">
                    Lorry / Vehicle No
                  </Label>
                  <Input
                    className="h-9 mt-1"
                    value={form.lorry_no}
                    onChange={(e) =>
                      setForm({ ...form, lorry_no: e.target.value })
                    }
                    placeholder="e.g. WP-LH-4521"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">
                    Driver / Person Name
                  </Label>
                  <Input
                    className="h-9 mt-1"
                    value={form.driver_name}
                    onChange={(e) =>
                      setForm({ ...form, driver_name: e.target.value })
                    }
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
                className="cooling-form-submit w-full h-10 text-[13px] font-semibold text-white shadow-sm"
              >
                {submitting ? "Saving..." : editingItem ? "Save Changes" : "Register Cooling Store IN"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(printPromptData)} onOpenChange={(next) => !next && setPrintPromptData(null)}>
        <DialogContent className="cooling-in-modal inventory-edit-modal">
          <DialogHeader className="cooling-form-header">
            <DialogTitle>Print Token / Gate Pass?</DialogTitle>
            <DialogDescription>
              Cooling Store IN saved ({printPromptData?.pass_no}). Would you like to print it now?
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2 px-6 pb-6">
            <Button type="button" variant="outline" onClick={() => setPrintPromptData(null)}>
              Not Now (Print Later)
            </Button>
            {printPromptData?.proformaItem && (
              <Button
                type="button"
                variant="outline"
                className="gap-1.5"
                onClick={async () => {
                  const pItem = printPromptData.proformaItem;
                  setPrintPromptData(null);
                  const res = await api.get("/warehouse/slabs/preview", {
                    params: {
                      inDate: String(pItem.in_date).slice(0, 10),
                      outDate: String(pItem.expected_out_date).slice(0, 10),
                      quantity: Number(pItem.remaining_quantity || 0),
                      item_name: pItem.item_name,
                    },
                  });
                  printProformaInvoice({ item: pItem, preview: res.data, targetDate: pItem.expected_out_date });
                }}
              >
                <Printer className="w-4 h-4" /> Print Temp Invoice
              </Button>
            )}
            <Button
              type="button"
              className="gap-1.5"
              onClick={() => {
                const payload = printPromptData;
                setPrintPromptData(null);
                printGatePassSlip(payload);
              }}
            >
              <Printer className="w-4 h-4" /> Print Token
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {createdResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <TicketCheck className="w-6 h-6 text-emerald-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-emerald-900">
                Item Registered Successfully
              </h3>
              <p className="text-sm text-emerald-800 mt-1">
                Batch Code: <strong>{createdResult.batch_code}</strong>
                {createdResult.token_no && (
                  <>
                    {" "}
                    • Cooling Token / Gate Pass:{" "}
                    <strong>{createdResult.token_no}</strong>
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {createdResult.proformaItem && (
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  const pItem = createdResult.proformaItem;
                  const res = await api.get("/warehouse/slabs/preview", {
                    params: {
                      inDate: String(pItem.in_date).slice(0, 10),
                      outDate: String(pItem.expected_out_date).slice(0, 10),
                      quantity: Number(pItem.remaining_quantity || 0),
                      item_name: pItem.item_name,
                    },
                  });
                  printProformaInvoice({ item: pItem, preview: res.data, targetDate: pItem.expected_out_date });
                }}
                className="gap-1.5 bg-white"
              >
                <Printer className="w-4 h-4" /> Print Temp Invoice
              </Button>
            )}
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
        </div>
      )}
    </div>
  );
}
