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
    const itemCat = String(selectedItem.category || "").trim().toLowerCase();
    const matched =
      slabPlans.find((p) => String(p.default_item_name || "").trim().toLowerCase() === itemName) ||
      (itemCat ? slabPlans.find((p) => String(p.default_category || "").trim().toLowerCase() === itemCat) : null) ||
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
            item_category: selectedItem.category || undefined,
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
        <DialogContent className="cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[760px]  outbound-modal [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card>*+*]:mt-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_select]:h-[33px] [&_.cooling-form-card_input]:text-[11px] [&_.cooling-form-card_select]:text-[11px] [&_.cooling-form-card_h3]:mb-2.5 [&_.cooling-form-card_h3]:text-xs [&_.cooling-form-card_.cooling-form-submit]:h-[34px] [&_.cooling-form-card_.cooling-form-submit]:text-[11px]">
          <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]">
            <DialogTitle>Register Outbound</DialogTitle>
            <DialogDescription>
              Choose a path and enter the stock and transport details. Slab
              pricing applies to outside customers.
            </DialogDescription>
          </DialogHeader>
          <div className="cooling-form-layout [display:flex] [flex-direction:column] [gap:12px] [padding:16px] max-[480px]:p-3">
            {/* 3 Path Selector Cards */}
            <div className="outbound-paths [display:grid] [grid-template-columns:repeat(3,_minmax(0,_1fr))] [gap:8px] max-[640px]:grid-cols-1">
              {PATHS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={activePath === p.id}
                  onClick={() => handlePathChange(p.id)}
                  className="outbound-path [&:hover]:[background:#f8fafc] [&_svg]:[width:18px] [&_svg]:[height:18px] [&_svg]:[margin-bottom:8px] [&_svg]:[color:#7c3aed] [&_div:nth-child(2)]:[color:#1e293b] [&_div:nth-child(2)]:[font-size:12px] [&_div:nth-child(3)]:[font-size:11px] [&_div:nth-child(3)]:[line-height:1.4] [&_div:nth-child(3)]:[color:#64748b] [min-width:0] [padding:12px] [border:1px_solid_#cbd5e1] [border-radius:8px] [background:#fff] [text-align:left] aria-pressed:border-violet-500 aria-pressed:bg-violet-50 aria-pressed:shadow-[0_0_0_1px_#8b5cf6]"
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
              className="cooling-form-card [&_h2]:[margin:0] [&_h2]:[padding-bottom:10px] [&_h2]:[border-bottom:1px_solid_#e2e8f0] [&_h2]:[font-size:13px] [&_h2]:[font-weight:600] [&_h2]:[color:#1e293b] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_label]:[color:#475569] [&_.cooling-form-submit]:[height:36px] [&_.cooling-form-submit]:[background:#0f172a] [&_.cooling-form-submit]:[color:#fff] [&_.cooling-form-submit]:[font-size:12px] [&_.cooling-form-submit:hover]:[background:#26324a] [min-width:0] [padding:18px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff] space-y-5 max-[480px]:p-3.5 [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:h-9 [&_select]:h-9 [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-800 [&_select]:text-slate-800 [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-violet-400 [&_select:focus-visible]:outline-violet-400 [&_select]:appearance-none [&_select]:pl-3 [&_select]:pr-9 [&_select]:bg-no-repeat [&_select]:[background-position:right_12px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]"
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
