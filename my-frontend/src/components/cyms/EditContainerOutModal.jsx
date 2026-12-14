import { useEffect, useState } from "react";
import api from "../../api/axios";
import { useToast } from "../../hooks/use-toast";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";

export default function EditContainerOutModal({ container, onClose, onUpdated }) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ outDate: "", outTime: "", outVehicleNo: "" });

  useEffect(() => {
    if (!container) return;
    const date = container.out_date ? new Date(container.out_date) : null;
    setForm({
      outDate: date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(date) : "",
      outTime: String(container.out_time || "").slice(0, 5),
      outVehicleNo: container.out_vehicle_no || "",
    });
  }, [container]);

  const save = async (event) => {
    event.preventDefault();
    if (!form.outVehicleNo.trim()) { toast({ title: "Vehicle required", description: "Enter the out vehicle number.", variant: "destructive" }); return; }
    setSaving(true);
    try {
      await api.patch(`/containers/${container.id}/out-details`, form);
      toast({ title: "Updated", description: "Departure details saved" });
      onClose();
      onUpdated();
    } catch (error) {
      toast({ title: "Error", description: error.response?.data?.message || "Failed to update departure details", variant: "destructive" });
    } finally { setSaving(false); }
  };

  return <Dialog open={!!container} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[480px] !gap-0 !p-0 inventory-edit-modal cyms-in-modal [--ring:195_90%_45%] [&_.cooling-form-layout>div:last-child_button[type=submit]]:bg-[#089bc1] [&_.cooling-form-layout>div:last-child_button[type=submit]]:text-white [&_.cooling-form-card_input:focus-visible]:outline-[#22b8dd] [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card_h3]:mb-3.5 [&_.cooling-form-card_h3]:text-[13px] [&_.cooling-form-card_.grid]:gap-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_input]:text-xs [&_.cooling-form-card_button[role=combobox]]:h-[33px] [&_.cooling-form-card_button[role=combobox]]:rounded-md [&_.cooling-form-card_button[role=combobox]]:border-slate-300 [&_.cooling-form-card_button[role=combobox]]:text-xs [&_.cyms-form-actions]:gap-2 [&_.cyms-form-actions_button]:h-[34px] [&_.cyms-form-actions_button]:px-3 [&_.cyms-form-actions_button]:text-xs [&_.cyms-form-actions_button_svg]:h-3.5 [&_.cyms-form-actions_button_svg]:w-3.5">
      <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]"><DialogTitle>Edit check-out</DialogTitle><DialogDescription>Update departure details for {container?.container_no}.</DialogDescription></DialogHeader>
      <form onSubmit={save} className="cooling-form-layout [display:flex] [flex-direction:column] [gap:12px] [padding:16px] max-[480px]:p-3"><div className="cooling-form-card [&_h2]:[margin:0] [&_h2]:[padding-bottom:10px] [&_h2]:[border-bottom:1px_solid_#e2e8f0] [&_h2]:[font-size:13px] [&_h2]:[font-weight:600] [&_h2]:[color:#1e293b] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_label]:[color:#475569] [&_.cooling-form-submit]:[height:36px] [&_.cooling-form-submit]:[background:#0f172a] [&_.cooling-form-submit]:[color:#fff] [&_.cooling-form-submit]:[font-size:12px] [&_.cooling-form-submit:hover]:[background:#26324a] [min-width:0] [padding:18px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff] space-y-4 max-[480px]:p-3.5 [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:h-9 [&_select]:h-9 [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-800 [&_select]:text-slate-800 [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-violet-400 [&_select:focus-visible]:outline-violet-400 [&_select]:appearance-none [&_select]:pl-3 [&_select]:pr-9 [&_select]:bg-no-repeat [&_select]:[background-position:right_12px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
        <div><Label htmlFor="edit-out-date">Out Date *</Label><Input id="edit-out-date" type="date" required value={form.outDate} onChange={(event) => setForm({ ...form, outDate: event.target.value })} /></div>
        <div><Label htmlFor="edit-out-time">Out Time *</Label><Input id="edit-out-time" type="time" required value={form.outTime} onChange={(event) => setForm({ ...form, outTime: event.target.value })} /></div>
        <div><Label htmlFor="edit-out-vehicle">Out Vehicle Number *</Label><Input id="edit-out-vehicle" required value={form.outVehicleNo} onChange={(event) => setForm({ ...form, outVehicleNo: event.target.value.toUpperCase() })} /></div>
        <div className="cyms-form-actions flex justify-end"><Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button></div>
      </div></form>
    </DialogContent>
  </Dialog>;
}
