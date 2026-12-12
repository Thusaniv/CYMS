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
      <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal cyms-in-modal">
        <DialogHeader className="cooling-form-header"><DialogTitle>Register Container OUT</DialogTitle><DialogDescription>Select a container and enter the departure details.</DialogDescription></DialogHeader>
        <form onSubmit={handleSubmit} className="cooling-form-layout">
          {/* Container Selection */}
          <div className="cooling-form-card">
            <h3 className="mb-6 text-lg font-semibold text-foreground">Select Container</h3>
            <div className="space-y-2">
              <Label htmlFor="container">Container in Yard *</Label>
              <Popover open={selectorOpen} onOpenChange={(next) => { setSelectorOpen(next); if (!next) setContainerSearch(""); }}>
                <PopoverTrigger asChild><button id="container" type="button" aria-expanded={selectorOpen} className="cyms-container-picker">{selectedContainer?.container_no || "Select a container"}<ChevronDown size={15} /></button></PopoverTrigger>
                <PopoverContent align="start" className="cyms-container-picker-popover" onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.querySelector("input")?.focus(); }}>
                  <label className="cyms-container-picker-search"><Search size={15} /><input aria-label="Search containers by number or customer" value={containerSearch} onChange={(event) => setContainerSearch(event.target.value)} placeholder="Search container or customer" /></label>
                  <div className="cyms-container-picker-list" aria-label="Available containers">
                    {matchingContainers.map((container) => <button key={container.id} type="button" className="cyms-container-picker-option" onClick={() => { setSelectedContainer(container); setSelectorOpen(false); setContainerSearch(""); }}><span><strong>{container.container_no}</strong><small>{container.customer_name || "Unknown customer"}</small></span><span className="cyms-container-picker-status">{container.status || "—"}</span></button>)}
                    {matchingContainers.length === 0 && <p className="cyms-container-picker-empty">No matching containers found.</p>}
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
          <div className="cooling-form-card">
            <h3 className="mb-6 text-lg font-semibold text-foreground">Checkout Details</h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="outDate">Out Date *</Label>
                <Input
                  id="outDate"
                  type="date"
                  value={formData.outDate}
                  onChange={(e) => setFormData({ ...formData, outDate: e.target.value })}
                  className="input-focus"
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
                  className="input-focus"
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
                  className="input-focus"
                  required
                />
              </div>

              <div className="space-y-2 ">
                <Label htmlFor="invoiceStatus">Invoice Status</Label>
                <Select
                  value={formData.invoiceStatus}
                  onValueChange={(value) => setFormData({ ...formData, invoiceStatus: value })}
                >
                  <SelectTrigger id="invoiceStatus" className="input-focus">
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
