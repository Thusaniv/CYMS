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
  Receipt,
  Users,
  Calculator,
  TicketCheck,
  Printer,
  ArrowUpFromLine,
} from "lucide-react";
import { printGatePassSlip } from "../../lib/printGatePass";

const PATHS = [
  {
    id: "direct_to_store",
    title: "Path 1: Direct to Store",
    desc: "Transfer own store stock directly to the shop/store (no slab charge).",
    icon: Store,
    ownerType: "internal",
  },
  {
    id: "store_invoice_pickup",
    title: "Path 2: Store Invoice & Pickup",
    desc: "Customer invoiced in store & comes to warehouse to collect with Gate Pass.",
    icon: Receipt,
    ownerType: "internal",
  },
  {
    id: "outside_customer_pickup",
    title: "Path 3: Outside Customer Pickup",
    desc: "Outside customer collects stored items after dates finish — Slab Pricing applies.",
    icon: Users,
    ownerType: "outside",
  },
];

export default function OutboundModal({ onCreated }) {
  const { toast } = useToast();
  const [activePath, setActivePath] = useState("direct_to_store");
  const [items, setItems] = useState([]);
  const [slabPlans, setSlabPlans] = useState([]);
  const [slabPreview, setSlabPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [open, setOpen] = useState(false);
  const [autoPromptPrint, setAutoPromptPrint] = useState(true);
  const [printTemplates, setPrintTemplates] = useState([]);
  const [printPromptData, setPrintPromptData] = useState(null);

  const [form, setForm] = useState({
    item_id: "",
    slab_plan_id: "",
    quantity_out: "",
    out_date: new Date().toISOString().slice(0, 10),
    invoice_no: "",
    lorry_no: "",
    person_name: "",
    person_id_no: "",
    payment_status: "paid",
    payment_method: "Cash",
    notes: "",
  });

  const loadItems = () => {
    api
      .get("/warehouse/items")
      .then((res) => setItems(res.data))
      .catch(console.error);
  };

  useEffect(() => {
    loadItems();
    api
      .get("/warehouse/slab-plans")
      .then((res) => setSlabPlans(res.data || []))
      .catch(console.error);
    api
      .get("/warehouse/print-templates")
      .then((res) => setPrintTemplates(res.data || []))
      .catch(() => {});
  }, []);

  const currentPathMeta = PATHS.find((p) => p.id === activePath);
  const availableItems = items.filter(
    (i) =>
      i.owner_type === currentPathMeta.ownerType &&
      Number(i.remaining_quantity) > 0 &&
      i.status !== "out",
  );

  const selectedItem = availableItems.find(
    (i) => String(i.id) === String(form.item_id),
  );

  // Auto-select default slab plan when item changes in Path 3
  useEffect(() => {
    if (activePath !== "outside_customer_pickup" || !selectedItem || slabPlans.length === 0) return;
    const itemName = String(selectedItem.item_name || "").trim().toLowerCase();
    const matched =
      slabPlans.find((p) => String(p.default_item_name || "").trim().toLowerCase() === itemName) ||
      slabPlans.find((p) => p.is_default) ||
      slabPlans[0];
    if (matched) {
      setForm((prev) => ({ ...prev, slab_plan_id: String(matched.id) }));
    }
  }, [activePath, form.item_id, slabPlans]);

  // Auto-calculate slab preview for Path 3
  useEffect(() => {
    if (
      activePath === "outside_customer_pickup" &&
      selectedItem &&
      form.out_date &&
      Number(form.quantity_out) > 0
    ) {
      api
        .get("/warehouse/slabs/preview", {
          params: {
            inDate: String(selectedItem.in_date).slice(0, 10),
            outDate: form.out_date,
            quantity: form.quantity_out,
            item_name: selectedItem.item_name,
            plan_id: form.slab_plan_id || undefined,
          },
        })
        .then((res) => setSlabPreview(res.data))
        .catch(() => setSlabPreview(null));
    } else {
      setSlabPreview(null);
    }
  }, [activePath, selectedItem, form.out_date, form.quantity_out, form.slab_plan_id]);

  const handlePathChange = (pathId) => {
    setActivePath(pathId);
    setForm({ ...form, item_id: "", quantity_out: "", invoice_no: "" });
    setSlabPreview(null);
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);
    try {
      const submittedForm = { ...form };
      const itemSnapshot = selectedItem;
      const res = await api.post("/warehouse/outbound", {
        ...form,
        outbound_path: activePath,
      });
      const printPayload = res.data.passNo
        ? {
            pass_no: res.data.passNo,
            pass_type:
              activePath === "direct_to_store"
                ? "out_store"
                : activePath === "store_invoice_pickup"
                  ? "out_invoice"
                  : "out_outside",
            batch_code: itemSnapshot?.batch_code,
            item_name: itemSnapshot?.item_name,
            quantity_moved: submittedForm.quantity_out,
            unit: itemSnapshot?.unit,
            customer_name: itemSnapshot?.customer_name,
            customer_phone: itemSnapshot?.customer_phone,
            invoice_ref: submittedForm.invoice_no,
            lorry_no: submittedForm.lorry_no,
            person_name: submittedForm.person_name || "Store Staff",
            person_id_no: submittedForm.person_id_no,
            slab_days: res.data.daysStored,
            slab_amount: res.data.totalCharge,
            payment_method: submittedForm.payment_method,
            payment_status: submittedForm.payment_status,
            status: "active",
          }
        : null;
      setResult({
        ...res.data,
        printData: printPayload,
      });
      toast({
        title: "Outbound Processed",
        description: res.data.passNo
          ? `Gate Pass ${res.data.passNo} generated`
          : "Items transferred out successfully",
      });
      setForm({
        ...form,
        item_id: "",
        quantity_out: "",
        invoice_no: "",
        lorry_no: "",
        person_name: "",
        person_id_no: "",
        notes: "",
      });
      loadItems();
      setOpen(false);
      const docKey =
        activePath === "outside_customer_pickup" ? "path3_receipt" : "gate_pass_out";
      const activeTpl =
        printTemplates.find((t) => (t.doc_type === docKey || t.template_key === docKey) && Boolean(t.is_default)) ||
        printTemplates.find((t) => t.doc_type === docKey || t.template_key === docKey);
      const shouldPrompt = activeTpl ? activeTpl.auto_prompt_print !== false : autoPromptPrint;
      if (shouldPrompt && printPayload) {
        setPrintPromptData(printPayload);
      }
      onCreated?.();
    } catch (err) {
      toast({
        title: "Error",
        description:
          err.response?.data?.message || "Failed to process outbound",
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
        onOpenChange={(next) => {
          if (!submitting) setOpen(next);
        }}
      >
        <DialogTrigger asChild>
          <Button className="incoming-register-button gap-2">
            <ArrowUpFromLine size={16} /> Register Outbound
          </Button>
        </DialogTrigger>
        <DialogContent className="cooling-in-modal outbound-modal">
          <DialogHeader className="cooling-form-header">
            <DialogTitle>Register Outbound</DialogTitle>
            <DialogDescription>
              Choose a path and enter the stock and transport details. Slab
              pricing applies to outside customers.
            </DialogDescription>
          </DialogHeader>
          <div className="cooling-form-layout">
            {/* 3 Path Selector Cards */}
            <div className="outbound-paths">
              {PATHS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={activePath === p.id}
                  onClick={() => handlePathChange(p.id)}
                  className="outbound-path"
                >
                  <p.icon
                    className={`w-5 h-5 mb-2 ${activePath === p.id ? "text-cyan-600" : "text-muted-foreground"}`}
                  />
                  <div className="font-semibold text-sm">{p.title}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {p.desc}
                  </div>
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSubmit}
              className="cooling-form-card space-y-5"
            >
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  activePath === "store_invoice_pickup"
                    ? "lg:grid-cols-4"
                    : "lg:grid-cols-3"
                } gap-4`}
              >
                <div>
                  <Label>Select Batch / Item *</Label>
                  <select
                    required
                    className="w-full h-10 mt-1 rounded-md border border-input bg-background px-3 text-sm"
                    value={form.item_id}
                    onChange={(e) => {
                      const itm = availableItems.find(
                        (i) => String(i.id) === e.target.value,
                      );
                      setForm({
                        ...form,
                        item_id: e.target.value,
                        quantity_out: itm ? itm.remaining_quantity : "",
                      });
                    }}
                  >
                    <option value="">Select item in cooling...</option>
                    {availableItems.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.batch_code} — {i.item_name} ({i.remaining_quantity}{" "}
                        {i.unit} left)
                        {i.customer_name ? ` [${i.customer_name}]` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label>
                    Quantity Out{" "}
                    {selectedItem
                      ? `(Max: ${selectedItem.remaining_quantity} ${selectedItem.unit})`
                      : ""}{" "}
                    *
                  </Label>
                  <Input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={selectedItem?.remaining_quantity || undefined}
                    className="mt-1"
                    value={form.quantity_out}
                    onChange={(e) =>
                      setForm({ ...form, quantity_out: e.target.value })
                    }
                  />
                </div>

                <div>
                  <Label>Out Date *</Label>
                  <Input
                    required
                    type="date"
                    className="mt-1"
                    value={form.out_date}
                    onChange={(e) =>
                      setForm({ ...form, out_date: e.target.value })
                    }
                  />
                </div>

                {activePath === "store_invoice_pickup" && (
                  <div>
                    <Label>Store Invoice Number *</Label>
                    <Input
                      required
                      className="mt-1"
                      value={form.invoice_no}
                      onChange={(e) =>
                        setForm({ ...form, invoice_no: e.target.value })
                      }
                      placeholder="e.g. INV-STORE-1024"
                    />
                  </div>
                )}
              </div>

              {/* Gate Pass / Lorry & Human Details */}
              <div className="border-t pt-4">
                <h3 className="text-sm font-semibold mb-3">
                  Gate Pass / Lorry & Person Details{" "}
                  {activePath === "direct_to_store"
                    ? "(Optional for Internal)"
                    : "(Required for Warehouse Exit)"}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <Label>Lorry / Vehicle No</Label>
                    <Input
                      value={form.lorry_no}
                      onChange={(e) =>
                        setForm({ ...form, lorry_no: e.target.value })
                      }
                      placeholder="e.g. WP-KA-9988"
                    />
                  </div>
                  <div>
                    <Label>
                      Person / Driver Name{" "}
                      {activePath !== "direct_to_store" ? "*" : ""}
                    </Label>
                    <Input
                      required={activePath !== "direct_to_store"}
                      value={form.person_name}
                      onChange={(e) =>
                        setForm({ ...form, person_name: e.target.value })
                      }
                      placeholder="Person picking up goods"
                    />
                  </div>
                  <div>
                    <Label>NIC / ID No</Label>
                    <Input
                      value={form.person_id_no}
                      onChange={(e) =>
                        setForm({ ...form, person_id_no: e.target.value })
                      }
                      placeholder="Optional ID number"
                    />
                  </div>
                </div>
              </div>

              {/* Live Slab Calculation & Payment for Path 3 */}
              {activePath === "outside_customer_pickup" && slabPlans.length > 0 && (
                <div>
                  <Label className="text-xs font-semibold">Slab Plan (Auto-selected by Item, changeable)</Label>
                  <select
                    className="w-full h-10 mt-1 rounded-md border border-input bg-background px-3 text-sm"
                    value={form.slab_plan_id}
                    onChange={(e) => setForm({ ...form, slab_plan_id: e.target.value })}
                  >
                    {slabPlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.plan_name}
                        {p.default_item_name ? ` (Default: ${p.default_item_name})` : p.is_default ? " (System Default)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activePath === "outside_customer_pickup" && slabPreview && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-4">
                  <div className="flex items-start gap-3">
                    <Calculator className="w-5 h-5 text-amber-700 mt-0.5" />
                    <div className="text-sm text-amber-900">
                      <div className="font-semibold">
                        Slab Storage Charge Preview
                      </div>
                      <p className="mt-1">
                        Stored for{" "}
                        <strong>{slabPreview.daysStored} days</strong> (
                        {slabPreview.slabItem} • {slabPreview.slabDescription}) @{" "}
                        <strong>Rs. {slabPreview.ratePerUnit ?? slabPreview.ratePerDay}/{selectedItem?.unit || "unit"}</strong>{" "}
                        × {form.quantity_out} {selectedItem?.unit} ={" "}
                        <strong className="text-base">
                          Rs. {slabPreview.totalCharge.toFixed(2)}
                        </strong>
                      </p>
                      {Number(selectedItem?.available_advance || 0) > 0 && (() => {
                        const gross = Number(slabPreview.totalCharge || 0);
                        const adv = Math.min(gross, Number(selectedItem.available_advance || 0));
                        const net = Math.max(0, gross - adv);
                        return (
                          <div className="mt-2 rounded-lg bg-white/80 border border-amber-300 px-3 py-2 text-xs space-y-0.5">
                            <div>Advance Rent Already Paid: <strong className="text-emerald-700">- Rs. {adv.toFixed(2)}</strong></div>
                            <div>Balance Payable Now: <strong className="text-sm text-slate-900">Rs. {net.toFixed(2)}</strong></div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-amber-200/80">
                    <div>
                      <Label>Payment Status</Label>
                      <select
                        className="w-full h-10 mt-1 rounded-md border border-input bg-white px-3 text-sm"
                        value={form.payment_status}
                        onChange={(e) =>
                          setForm({ ...form, payment_status: e.target.value })
                        }
                      >
                        <option value="paid">Paid</option>
                        <option value="pending">Pending (Collect Later)</option>
                      </select>
                    </div>
                    <div>
                      <Label>Payment Method</Label>
                      <select
                        className="w-full h-10 mt-1 rounded-md border border-input bg-white px-3 text-sm"
                        value={form.payment_method}
                        onChange={(e) =>
                          setForm({ ...form, payment_method: e.target.value })
                        }
                        disabled={form.payment_status === "pending"}
                      >
                        <option value="Cash">Cash</option>
                        <option value="Card">Card</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <Label>Notes</Label>
                <Input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional remarks..."
                />
              </div>

              <Button
                className="cooling-form-submit"
                type="submit"
                disabled={submitting}
              >
                {submitting
                  ? "Processing..."
                  : "Confirm Outbound & Issue Gate Pass"}
              </Button>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(printPromptData)} onOpenChange={(next) => !next && setPrintPromptData(null)}>
        <DialogContent className="cooling-in-modal inventory-edit-modal">
          <DialogHeader className="cooling-form-header">
            <DialogTitle>Print Gate Pass / Receipt?</DialogTitle>
            <DialogDescription>
              Outbound saved ({printPromptData?.pass_no}). Would you like to print it now?
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 px-6 pb-6">
            <Button type="button" variant="outline" onClick={() => setPrintPromptData(null)}>
              Not Now (Print Later)
            </Button>
            <Button
              type="button"
              className="gap-1.5"
              onClick={() => {
                const payload = printPromptData;
                setPrintPromptData(null);
                printGatePassSlip(payload);
              }}
            >
              <Printer className="w-4 h-4" /> Print Now
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {result && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <TicketCheck className="w-6 h-6 text-emerald-600 mt-0.5" />
            <div className="text-sm text-emerald-900">
              <div className="font-semibold">Outbound Completed</div>
              <p className="mt-1">
                {result.passNo && (
                  <>
                    Gate Pass No: <strong>{result.passNo}</strong> •{" "}
                  </>
                )}
                Remaining Quantity: <strong>{result.remainingQuantity}</strong>
                {activePath === "outside_customer_pickup" && (
                  <>
                    {" "}
                    • Storage Charge:{" "}
                    <strong>
                      Rs. {Number(result.totalCharge).toFixed(2)}
                    </strong>{" "}
                    ({result.daysStored} days)
                  </>
                )}
              </p>
            </div>
          </div>
          {result.printData && (
            <Button
              type="button"
              variant="outline"
              onClick={() => printGatePassSlip(result.printData)}
              className="gap-1.5 bg-white"
            >
              <Printer className="w-4 h-4" /> Print Gate Pass
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
