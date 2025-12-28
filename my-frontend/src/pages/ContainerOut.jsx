import { useState, useEffect } from "react";
import { MainLayout } from "../components/layouts/MainLayout";
import { PageHeader } from "../components/ui/page-header";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { ArrowUpFromLine, Save, FileText, Clock, Container } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "../hooks/use-toast";
import api from "../api/axios";

const ContainerOut = () => {
  const { toast } = useToast();
  const [containersInYard, setContainersInYard] = useState([]);
  const [selectedContainer, setSelectedContainer] = useState(null);
  const [formData, setFormData] = useState({
    outDate: new Date().toISOString().split("T")[0],
    outTime: new Date().toTimeString().slice(0, 5),
    outVehicleNo: "",
    plOut: "",
    invoiceStatus: "pending",
  });

  useEffect(() => {
    const fetchContainers = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await api.get("/containers", {
          headers: { Authorization: `Bearer ${token}` },
        });
        // Filter out containers that have already left
        const inYard = res.data.filter(c => !c.is_out);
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
  }, []);

  const handleContainerSelect = (containerId) => {
    // containerId is usually a number from DB, but might be string in select value
    const container = containersInYard.find((c) => c.id == containerId);
    setSelectedContainer(container || null);
  };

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

      // Remove from list
      setContainersInYard((prev) => prev.filter(c => c.id !== selectedContainer.id));
      setSelectedContainer(null);
      // Reset form
      setFormData(prev => ({
        ...prev,
        outVehicleNo: "",
        plOut: "",
        invoiceStatus: "pending"
      }));

    } catch (error) {
      console.error("Checkout error:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to check out container.",
        variant: "destructive",
      });
    }
  };

  const daysStayed = selectedContainer ? calculateDaysStayed(selectedContainer.receive_date) : 0;
  // Determine overstay status (example logic: > 14 days is overstayed)
  const isOverstayed = daysStayed > 14;

  return (
    <MainLayout>
      <PageHeader
        title="Container Check-Out"
        description="Process container departure from the yard"
        icon={ArrowUpFromLine}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="max-w-4xl"
      >
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Container Selection */}
          <div className="stat-card">
            <h3 className="text-lg font-semibold text-foreground mb-6">Select Container</h3>
            <div className="space-y-2">
              <Label htmlFor="container">Container in Yard *</Label>
              <Select onValueChange={handleContainerSelect}>
                <SelectTrigger id="container" className="input-focus">
                  <SelectValue placeholder="Select a container" />
                </SelectTrigger>
                <SelectContent>
                  {containersInYard.map((container) => (
                    <SelectItem key={container.id} value={container.id.toString()}>
                      <div className="flex items-center gap-3">
                        <span className="font-medium">{container.container_no}</span>
                        <span className="text-muted-foreground">|</span>
                        <span className="text-muted-foreground">{container.customer_name || 'Unknown'}</span>
                        {/* Example status check */}
                        {container.status === "full" && (
                          <Badge variant="outline" className="text-xs ml-2">Full</Badge>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Selected Container Info */}
            {selectedContainer && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-6 p-4 rounded-lg bg-muted/50 border border-border/50"
              >
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
                          <Badge variant="destructive" className="text-xs ml-2">Overstayed</Badge>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Checkout Details */}
          <div className="stat-card">
            <h3 className="text-lg font-semibold text-foreground mb-6">Checkout Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

              <div className="space-y-2">
                <Label htmlFor="plOut">PL Out</Label>
                <Input
                  id="plOut"
                  placeholder="Enter PL number"
                  value={formData.plOut}
                  onChange={(e) => setFormData({ ...formData, plOut: e.target.value })}
                  className="input-focus"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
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
          <div className="flex items-center gap-4">
            <Button type="submit" size="lg" className="gap-2" disabled={!selectedContainer}>
              <Save className="w-4 h-4" />
              Check Out Container
            </Button>
            <Button type="button" variant="outline" size="lg" className="gap-2" disabled={!selectedContainer}>
              <FileText className="w-4 h-4" />
              Generate Invoice
            </Button>
          </div>
        </form>
      </motion.div>
    </MainLayout>
  );
};

export default ContainerOut;
