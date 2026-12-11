import React, { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Switch } from "../ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { ArrowDownToLine, Save, RotateCcw } from "lucide-react";
import { useToast } from "../../hooks/use-toast";
import api from "../../api/axios";

function ContainerInModal({ onCreated }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [customers, setCustomers] = useState([]);
  const [pluggingRequired, setPluggingRequired] = useState(false);

  const [formData, setFormData] = useState({
    containerNo: "",
    size: "",
    status: "",
    customer_id: "",
    vehicleNo: "",
    cargo: "",
    receiveDate: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await api.get("/customers", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCustomers(res.data);
      } catch (error) {
        console.error("Failed to fetch customers:", error);
        toast({ title: "Error", description: "Failed to fetch customers.", variant: "destructive" });
      }
    };

    fetchCustomers();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.size || !formData.status || !formData.customer_id) {
      toast({ title: "Missing details", description: "Select a container size, status and customer.", variant: "destructive" });
      return;
    }
    setSaving(true);
    const token = localStorage.getItem("token");
    try {
      await api.post(
        "/containers",
        { ...formData, pluggingRequired },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast({
        title: "Container Checked In",
        description: `Container ${formData.containerNo} registered successfully.`,
      });

      handleReset();
      setOpen(false);
      onCreated?.();
    } catch (error) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to check in container",
        variant: "destructive",
      });
    } finally { setSaving(false); }
  };

  const handleReset = () => {
    setFormData({
      containerNo: "",
      size: "",
      status: "",
      customer_id: "",
      vehicleNo: "",
      cargo: "",
      receiveDate: new Date().toISOString().split("T")[0],
    });
    setPluggingRequired(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saving) setOpen(next); }}>
      <DialogTrigger asChild><Button className="incoming-register-button gap-2"><ArrowDownToLine size={16} /> Register Container IN</Button></DialogTrigger>
      <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal cyms-in-modal">
        <DialogHeader className="cooling-form-header"><DialogTitle>Register Container IN</DialogTitle><DialogDescription>Enter the container, customer and vehicle details.</DialogDescription></DialogHeader>
        <form onSubmit={handleSubmit} className="cooling-form-layout">
          <div className="cooling-form-card">
            <h3 className="mb-6 text-lg font-semibold text-foreground">
              Container Details
            </h3>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="containerNo">Container Number *</Label>
                <Input
                  id="containerNo"
                  placeholder="e.g., MSKU7234567"
                  value={formData.containerNo}
                  onChange={(e) =>
                    setFormData({ ...formData, containerNo: e.target.value.toUpperCase() })
                  }
                  className="input-focus"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="size">Container Size *</Label>
                <Select
                  value={formData.size}
                  onValueChange={(value) => setFormData({ ...formData, size: value })}
                >
                  <SelectTrigger id="size" className="input-focus">
                    <SelectValue placeholder="Select size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="20ft">20ft</SelectItem>
                    <SelectItem value="40ft">40ft</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Container Status *</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger id="status" className="input-focus">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">Full</SelectItem>
                    <SelectItem value="empty">Empty</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="customer">Customer *</Label>
                <Select
                    value={formData.customer_id}
                    onValueChange={(value) =>
                      setFormData({ ...formData, customer_id: value })
                    }
                  >

                  <SelectTrigger id="customer" className="input-focus">
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((customer) => (
                      <SelectItem key={customer.id} value={customer.id.toString()}>
                    {customer.name}
                  </SelectItem>

                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="cooling-form-card">
            <h3 className="mb-6 text-lg font-semibold text-foreground">
              Vehicle & Cargo
            </h3>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="vehicleNo">Vehicle Number *</Label>
                <Input
                  id="vehicleNo"
                  placeholder="e.g., MH12AB1234"
                  value={formData.vehicleNo}
                  onChange={(e) => setFormData({ ...formData, vehicleNo: e.target.value.toUpperCase() })}
                  className="input-focus"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cargo">Cargo Description</Label>
                <Input
                  id="cargo"
                  placeholder="e.g., Electronics, Textiles"
                  value={formData.cargo}
                  onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                  className="input-focus"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="receiveDate">Receive Date *</Label>
                <Input
                  id="receiveDate"
                  type="date"
                  value={formData.receiveDate}
                  onChange={(e) => setFormData({ ...formData, receiveDate: e.target.value })}
                  className="input-focus"
                  required
                />
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50 border-border/50">
                <div>
                  <Label htmlFor="plugging" className="font-medium">
                    Plugging Required
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Enable for reefer containers
                  </p>
                </div>
                <Switch
                  id="plugging"
                  checked={pluggingRequired}
                  onCheckedChange={setPluggingRequired}
                />
              </div>
            </div>
          </div>

          <div className="cyms-form-actions flex items-center gap-4">
            <Button type="submit" disabled={saving} className="cooling-form-submit gap-2">
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Check In Container"}
            </Button>

            <Button type="button" variant="outline" onClick={handleReset} className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Reset Form
            </Button>
          </div>
        </form>
    </DialogContent>
    </Dialog>
  );
}

export default ContainerInModal;
