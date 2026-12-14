import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Badge } from "../ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { ArrowUpFromLine, Save, Clock, Container, ChevronDown, Search } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "../../hooks/use-toast";
import api from "../../api/axios";

const ContainerOutModal = ({ onCreated }) => {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [containersInYard, setContainersInYard] = useState([]);
  const [selectedContainer, setSelectedContainer] = useState(null);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [containerSearch, setContainerSearch] = useState("");
  const [formData, setFormData] = useState({
    outDate: new Date().toISOString().split("T")[0],
    outTime: new Date().toTimeString().slice(0, 5),
    outVehicleNo: "",
    invoiceStatus: "pending",
  });

  useEffect(() => {
    if (!open) return;
    const fetchContainers = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await api.get("/containers", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const inYard = res.data.filter(c => Number(c.is_out) !== 1);
        setContainersInYard(inYard);
      } catch (error) {
        console.error("Failed to fetch containers:", error);
        toast({
          title: "Error",
          description: "Failed to load containers from yard.",
          variant: "destructive",
        });
      }
    };

    fetchContainers();
  }, [open]);

  const matchingContainers = containersInYard.filter((container) => [container.container_no, container.customer_name].some((value) => String(value || "").toLowerCase().includes(containerSearch.trim().toLowerCase())));

  const calculateDaysStayed = (receiveDate) => {
    if (!receiveDate) return 0;
    const start = new Date(receiveDate);
    const end = new Date();
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedContainer) return;
    setSaving(true);

    try {
      const token = localStorage.getItem("token");
      await api.put(
        `/containers/${selectedContainer.id}/out`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast({
        title: "Container Checked Out",
        description: `Container ${selectedContainer.container_no} has been successfully checked out.`,
      });

      setContainersInYard((prev) => prev.filter(c => c.id !== selectedContainer.id));
      setSelectedContainer(null);
      setOpen(false);
      onCreated?.();
      setFormData(prev => ({
        ...prev,
        outVehicleNo: "",
        invoiceStatus: "pending"
      }));

    } catch (error) {
      console.error("Checkout error:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to check out container.",
        variant: "destructive",
      });
    } finally { setSaving(false); }
  };

  const daysStayed = selectedContainer ? calculateDaysStayed(selectedContainer.receive_date) : 0;
  const isOverstayed = daysStayed > 14;

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saving) { setOpen(next); if (!next) { setSelectedContainer(null); setSelectorOpen(false); setContainerSearch(""); } } }}>
      <DialogTrigger asChild><Button className="incoming-register-button gap-2"><ArrowUpFromLine size={16} /> Register Container OUT</Button></DialogTrigger>
      <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[760px] !gap-0 !p-0 cyms-in-modal [--ring:195_90%_45%] [&_.cooling-form-layout>div:last-child_button[type=submit]]:bg-[#089bc1] [&_.cooling-form-layout>div:last-child_button[type=submit]]:text-white [&_.cooling-form-card_input:focus-visible]:outline-[#22b8dd] [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card_h3]:mb-3.5 [&_.cooling-form-card_h3]:text-[13px] [&_.cooling-form-card_.grid]:gap-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_input]:text-xs [&_.cooling-form-card_button[role=combobox]]:h-[33px] [&_.cooling-form-card_button[role=combobox]]:rounded-md [&_.cooling-form-card_button[role=combobox]]:border-slate-300 [&_.cooling-form-card_button[role=combobox]]:text-xs [&_.cyms-form-actions]:gap-2 [&_.cyms-form-actions_button]:h-[34px] [&_.cyms-form-actions_button]:px-3 [&_.cyms-form-actions_button]:text-xs [&_.cyms-form-actions_button_svg]:h-3.5 [&_.cyms-form-actions_button_svg]:w-3.5">
        <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]"><DialogTitle>Register Container OUT</DialogTitle><DialogDescription>Select a container and enter the departure details.</DialogDescription></DialogHeader>
        <form onSubmit={handleSubmit} className="cooling-form-layout [display:flex] [flex-direction:column] [gap:12px] [padding:16px] max-[480px]:p-3">
          {/* Container Selection */}
          <div className="cooling-form-card [&_h2]:[margin:0] [&_h2]:[padding-bottom:10px] [&_h2]:[border-bottom:1px_solid_#e2e8f0] [&_h2]:[font-size:13px] [&_h2]:[font-weight:600] [&_h2]:[color:#1e293b] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_label]:[color:#475569] [&_.cooling-form-submit]:[height:36px] [&_.cooling-form-submit]:[background:#0f172a] [&_.cooling-form-submit]:[color:#fff] [&_.cooling-form-submit]:[font-size:12px] [&_.cooling-form-submit:hover]:[background:#26324a] [min-width:0] [padding:18px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff] max-[480px]:p-3.5 [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:h-9 [&_select]:h-9 [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-800 [&_select]:text-slate-800 [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-violet-400 [&_select:focus-visible]:outline-violet-400 [&_select]:appearance-none [&_select]:pl-3 [&_select]:pr-9 [&_select]:bg-no-repeat [&_select]:[background-position:right_12px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
            <h3 className="mb-6 text-lg font-semibold text-foreground">Select Container</h3>
            <div className="space-y-2">
              <Label htmlFor="container">Container in Yard *</Label>
              <Popover open={selectorOpen} onOpenChange={(next) => { setSelectorOpen(next); if (!next) setContainerSearch(""); }}>
                <PopoverTrigger asChild><button id="container" type="button" aria-expanded={selectorOpen} className="cyms-container-picker [&:focus-visible]:[outline:2px_solid_#22b8dd] [&:focus-visible]:[outline-offset:1px] [display:flex] [width:100%] [height:33px] [align-items:center] [justify-content:space-between] [gap:8px] [padding:0_12px] [border:1px_solid_#cbd5e1] [border-radius:6px] [background:#fff] [color:#1e293b] [font-size:12px] [text-align:left]">{selectedContainer?.container_no || "Select a container"}<ChevronDown size={15} /></button></PopoverTrigger>
                <PopoverContent align="start" className="cyms-container-picker-popover [width:var(--radix-popover-trigger-width)] [max-width:calc(100vw_-_32px)] [padding:8px] [border:1px_solid_#dbe4ed] [border-radius:8px] [background:#fff] [box-shadow:0_8px_24px_rgb(15_23_42_/_12%)]" onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.querySelector("input")?.focus(); }}>
                  <label className="cyms-container-picker-search [&:focus-within]:[border-color:#22b8dd] [&_input]:[flex:1] [&_input]:[min-width:0] [&_input]:[border:0] [&_input]:[outline:0] [&_input]:[background:transparent] [&_input]:[color:#1e293b] [&_input]:[font-size:12px] [display:flex] [height:34px] [align-items:center] [gap:8px] [padding:0_10px] [border:1px_solid_#cbd5e1] [border-radius:6px] [color:#64748b]"><Search size={15} /><input aria-label="Search containers by number or customer" value={containerSearch} onChange={(event) => setContainerSearch(event.target.value)} placeholder="Search container or customer" /></label>
                  <div className="cyms-container-picker-list [max-height:220px] [overflow-y:auto] [padding-top:6px]" aria-label="Available containers">
                    {matchingContainers.map((container) => <button key={container.id} type="button" className="cyms-container-picker-option [&_>_span:first-child]:[display:flex] [&_>_span:first-child]:[min-width:0] [&_>_span:first-child]:[flex-direction:column] [&_>_span:first-child]:[gap:2px] [&_strong]:[color:#1e293b] [&_strong]:[font-size:12px] [&_strong]:[font-weight:600] [&_small]:[overflow:hidden] [&_small]:[color:#64748b] [&_small]:[font-size:11px] [&_small]:[text-overflow:ellipsis] [&_small]:[white-space:nowrap] [display:flex] [width:100%] [align-items:center] [justify-content:space-between] [gap:12px] [padding:8px_10px] [border-radius:6px] [text-align:left] hover:bg-[#e8f7fc] hover:outline-none focus-visible:bg-[#e8f7fc] focus-visible:outline-none" onClick={() => { setSelectedContainer(container); setSelectorOpen(false); setContainerSearch(""); }}><span><strong>{container.container_no}</strong><small>{container.customer_name || "Unknown customer"}</small></span><span className="cyms-container-picker-status [flex:none] [padding:3px_8px] [border:1px_solid_#cdebf1] [border-radius:8px] [background:#f3fbfd] [color:#087b94] [font-size:10px] [text-transform:capitalize]">{container.status || "—"}</span></button>)}
                    {matchingContainers.length === 0 && <p className="cyms-container-picker-empty [padding:12px] [color:#64748b] [font-size:12px] [text-align:center]">No matching containers found.</p>}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* Selected Container Info */}
            {selectedContainer && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="p-4 mt-6 border rounded-lg bg-muted/50 border-border/50"
              >
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <div className="flex items-center gap-2">
                    <Container className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Container</p>
                      <p className="text-sm font-medium">{selectedContainer.container_no}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Size</p>
                    <p className="text-sm font-medium">{selectedContainer.size}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">IN Date</p>
                    <p className="text-sm font-medium">{selectedContainer.receive_date?.split('T')[0]}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Days Stayed</p>
                      <p className="text-sm font-medium">
                        {daysStayed} days
                        {isOverstayed && (
                          <Badge variant="destructive" className="ml-2 text-xs">Overstayed</Badge>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Checkout Details */}
          <div className="cooling-form-card [&_h2]:[margin:0] [&_h2]:[padding-bottom:10px] [&_h2]:[border-bottom:1px_solid_#e2e8f0] [&_h2]:[font-size:13px] [&_h2]:[font-weight:600] [&_h2]:[color:#1e293b] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_label]:[color:#475569] [&_.cooling-form-submit]:[height:36px] [&_.cooling-form-submit]:[background:#0f172a] [&_.cooling-form-submit]:[color:#fff] [&_.cooling-form-submit]:[font-size:12px] [&_.cooling-form-submit:hover]:[background:#26324a] [min-width:0] [padding:18px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff] max-[480px]:p-3.5 [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:h-9 [&_select]:h-9 [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-800 [&_select]:text-slate-800 [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-violet-400 [&_select:focus-visible]:outline-violet-400 [&_select]:appearance-none [&_select]:pl-3 [&_select]:pr-9 [&_select]:bg-no-repeat [&_select]:[background-position:right_12px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
            <h3 className="mb-6 text-lg font-semibold text-foreground">Checkout Details</h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="outDate">Out Date *</Label>
                <Input
                  id="outDate"
                  type="date"
                  value={formData.outDate}
                  onChange={(e) => setFormData({ ...formData, outDate: e.target.value })}
                  className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="outTime">Out Time *</Label>
                <Input
                  id="outTime"
                  type="time"
                  value={formData.outTime}
                  onChange={(e) => setFormData({ ...formData, outTime: e.target.value })}
                  className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="outVehicleNo">Out Vehicle Number *</Label>
                <Input
                  id="outVehicleNo"
                  placeholder="e.g., MH12CD5678"
                  value={formData.outVehicleNo}
                  onChange={(e) => setFormData({ ...formData, outVehicleNo: e.target.value.toUpperCase() })}
                  className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200"
                  required
                />
              </div>

              <div className="space-y-2 ">
                <Label htmlFor="invoiceStatus">Invoice Status</Label>
                <Select
                  value={formData.invoiceStatus}
                  onValueChange={(value) => setFormData({ ...formData, invoiceStatus: value })}
                >
                  <SelectTrigger id="invoiceStatus" className="input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-warning" />
                        Pending
                      </div>
                    </SelectItem>
                    <SelectItem value="completed">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-success" />
                        Completed
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="cyms-form-actions flex items-center gap-4">
            <Button type="submit" className="gap-2" disabled={!selectedContainer || saving}>
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Check Out Container"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ContainerOutModal;
