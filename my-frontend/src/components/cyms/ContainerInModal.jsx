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
      <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[760px] !gap-0 !p-0 cyms-in-modal [--ring:195_90%_45%] [&_.cooling-form-layout>div:last-child_button[type=submit]]:bg-[#089bc1] [&_.cooling-form-layout>div:last-child_button[type=submit]]:text-white [&_.cooling-form-card_input:focus-visible]:outline-[#22b8dd] [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card_h3]:mb-3.5 [&_.cooling-form-card_h3]:text-[13px] [&_.cooling-form-card_.grid]:gap-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_input]:text-xs [&_.cooling-form-card_button[role=combobox]]:h-[33px] [&_.cooling-form-card_button[role=combobox]]:rounded-md [&_.cooling-form-card_button[role=combobox]]:border-slate-300 [&_.cooling-form-card_button[role=combobox]]:text-xs [&_.cyms-form-actions]:gap-2 [&_.cyms-form-actions_button]:h-[34px] [&_.cyms-form-actions_button]:px-3 [&_.cyms-form-actions_button]:text-xs [&_.cyms-form-actions_button_svg]:h-3.5 [&_.cyms-form-actions_button_svg]:w-3.5">
        <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]"><DialogTitle>Register Container IN</DialogTitle><DialogDescription>Enter the container, customer and vehicle details.</DialogDescription></DialogHeader>
        <form onSubmit={handleSubmit} className="cooling-form-layout [display:flex] [flex-direction:column] [gap:12px] [padding:16px] max-[480px]:p-3">
          <div className="cooling-form-card [&_h2]:[margin:0] [&_h2]:[padding-bottom:10px] [&_h2]:[border-bottom:1px_solid_#e2e8f0] [&_h2]:[font-size:13px] [&_h2]:[font-weight:600] [&_h2]:[color:#1e293b] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_label]:[color:#475569] [&_.cooling-form-submit]:[height:36px] [&_.cooling-form-submit]:[background:#0f172a] [&_.cooling-form-submit]:[color:#fff] [&_.cooling-form-submit]:[font-size:12px] [&_.cooling-form-submit:hover]:[background:#26324a] [min-width:0] [padding:18px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff] max-[480px]:p-3.5 [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:h-9 [&_select]:h-9 [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-800 [&_select]:text-slate-800 [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-violet-400 [&_select:focus-visible]:outline-violet-400 [&_select]:appearance-none [&_select]:pl-3 [&_select]:pr-9 [&_select]:bg-no-repeat [&_select]:[background-position:right_12px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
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
                  className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="size">Container Size *</Label>
                <Select
                  value={formData.size}
                  onValueChange={(value) => setFormData({ ...formData, size: value })}
                >
                  <SelectTrigger id="size" className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200">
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
                  <SelectTrigger id="status" className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200">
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

                  <SelectTrigger id="customer" className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200">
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

          <div className="cooling-form-card [&_h2]:[margin:0] [&_h2]:[padding-bottom:10px] [&_h2]:[border-bottom:1px_solid_#e2e8f0] [&_h2]:[font-size:13px] [&_h2]:[font-weight:600] [&_h2]:[color:#1e293b] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_label]:[color:#475569] [&_.cooling-form-submit]:[height:36px] [&_.cooling-form-submit]:[background:#0f172a] [&_.cooling-form-submit]:[color:#fff] [&_.cooling-form-submit]:[font-size:12px] [&_.cooling-form-submit:hover]:[background:#26324a] [min-width:0] [padding:18px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff] max-[480px]:p-3.5 [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:h-9 [&_select]:h-9 [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-800 [&_select]:text-slate-800 [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-violet-400 [&_select:focus-visible]:outline-violet-400 [&_select]:appearance-none [&_select]:pl-3 [&_select]:pr-9 [&_select]:bg-no-repeat [&_select]:[background-position:right_12px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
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
                  className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200"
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
                  className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="receiveDate">Receive Date *</Label>
                <Input
                  id="receiveDate"
                  type="date"
                  value={formData.receiveDate}
                  onChange={(e) => setFormData({ ...formData, receiveDate: e.target.value })}
                  className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200"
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
