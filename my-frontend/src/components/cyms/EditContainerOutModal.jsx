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
    <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal inventory-edit-modal cyms-in-modal">
      <DialogHeader className="cooling-form-header"><DialogTitle>Edit check-out</DialogTitle><DialogDescription>Update departure details for {container?.container_no}.</DialogDescription></DialogHeader>
      <form onSubmit={save} className="cooling-form-layout"><div className="cooling-form-card space-y-4">
        <div><Label htmlFor="edit-out-date">Out Date *</Label><Input id="edit-out-date" type="date" required value={form.outDate} onChange={(event) => setForm({ ...form, outDate: event.target.value })} /></div>
        <div><Label htmlFor="edit-out-time">Out Time *</Label><Input id="edit-out-time" type="time" required value={form.outTime} onChange={(event) => setForm({ ...form, outTime: event.target.value })} /></div>
        <div><Label htmlFor="edit-out-vehicle">Out Vehicle Number *</Label><Input id="edit-out-vehicle" required value={form.outVehicleNo} onChange={(event) => setForm({ ...form, outVehicleNo: event.target.value.toUpperCase() })} /></div>
        <div className="cyms-form-actions flex justify-end"><Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button></div>
      </div></form>
    </DialogContent>
  </Dialog>;
}
