import { useState, useEffect } from "react";
import { MainLayout } from "../components/layouts/MainLayout";
import { PageHeader } from "../components/ui/page-header";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Plug, Search, Play, Square, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "../lib/utils";
import api from "../api/axios";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import { formatCurrency } from "../lib/currency";
import { Label } from "../components/ui/label";

const Plugging = () => {
  const [records, setRecords] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [stopModalOpen, setStopModalOpen] = useState(false);
  const [currentPlugging, setCurrentPlugging] = useState(null);
  
  const [formData, setFormData] = useState({ 
    containerNo: "", 
    temperature: "", 
    ratePerHr: "" 
  });
  
  const [availableContainers, setAvailableContainers] = useState([]);
  const [currency, setCurrency] = useState("INR");

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/pluggings");
      setRecords(data);
    } catch (err) {
      console.error("Error fetching plugging records:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
    fetchCurrency();
  }, []);

  const fetchCurrency = async () => {
    try {
      const res = await api.get("/yard-settings");
      if (res.data?.currency) setCurrency(res.data.currency);
    } catch (err) {
      console.error("Failed to fetch currency:", err);
    }
  };

  useEffect(() => {
    if (startModalOpen) {
      fetchAvailableContainers();
    }
  }, [startModalOpen]);

  const fetchAvailableContainers = async () => {
    try {
      const { data } = await api.get("/containers/pluggable");
      setAvailableContainers(data);
    } catch (err) {
      console.error("Error fetching available containers:", err);
    }
  };

 const handleStartSubmit = async () => {
  if (!formData.containerNo) {
    alert("Please select a container");
    return;
  }

  const rate = parseFloat(formData.ratePerHr);
  if (isNaN(rate) || rate <= 0) {
    alert("Please enter a valid rate per hour (greater than 0)");
    return;
  }

  try {
    await api.post("/pluggings/start", {
      containerNo: formData.containerNo,
      temperature: formData.temperature || null,
      ratePerHr: rate, // Clean number
    });

    setStartModalOpen(false);
    setFormData({ containerNo: "", temperature: "", ratePerHr: "" });
    fetchRecords();
  } catch (err) {
    alert(err.response?.data?.message || "Failed to start plugging");
  }
};

  const handleStopSubmit = async () => {
    try {
      const endTime = new Date();
      const startTime = new Date(currentPlugging.start_time);
      const duration = ((endTime - startTime) / 1000 / 3600).toFixed(2);

      await api.put(`/pluggings/${currentPlugging.id}/stop`, {
        endTime,
        duration,
      });

      setStopModalOpen(false);
      setCurrentPlugging(null);
      fetchRecords();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to stop plugging");
    }
  };

  const filteredRecords = records.filter((record) => {
    return (
      record.container_no?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.customer_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const activeCount = records.filter((r) => r.status === "active").length;
 const totalCharges = records
  .filter(r => r.status === "completed")
  .reduce((sum, r) => sum + Number(r.charges || 0), 0);


  return (
    <MainLayout>
      <PageHeader
        title="Plugging Management"
        description="Track reefer container power connections"
        icon={Plug}
      >
        <Button className="gap-2" onClick={() => setStartModalOpen(true)}>
          <Play className="w-4 h-4" />
          Start Plugging
        </Button>
      </PageHeader>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="stat-card bg-primary/5 border-primary/20">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Plug className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Currently Plugged</p>
                <p className="text-2xl font-bold">{activeCount}</p>
              </div>
            </div>
          </div>

          <div className="stat-card bg-success/5 border-success/20">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success/10">
                <Square className="w-5 h-5 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Charges (Completed)</p>
                <p className="text-2xl font-bold text-success">
                  {formatCurrency(totalCharges, currency)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="relative max-w-md">
            <Search className="absolute w-4 h-4 -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by container or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="p-0 overflow-hidden stat-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Container No</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Start Time</TableHead>
                <TableHead>End Time</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Rate/hr</TableHead>
                <TableHead>Charges</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.map((record, index) => (
                <motion.tr
                  key={record.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.03 }}
                  className={cn(record.status === "active" && "bg-primary/5")}
                >
                  <TableCell className="font-medium">{record.container_no}</TableCell>
                  <TableCell>{record.customer_name}</TableCell>
                  <TableCell className="text-sm">
                    {new Date(record.start_time).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-sm">
                    {record.end_time ? new Date(record.end_time).toLocaleString() : "—"}
                  </TableCell>
                  <TableCell>
                    {record.duration_hours ? (
                      <span className="font-medium">{record.duration_hours}h</span>
                    ) : (
                      <Badge variant="secondary" className="animate-pulse-soft">Running</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{formatCurrency(record.rate_per_hr, currency)}/hr</span>
                  </TableCell>
                 <TableCell>
                    <span className="font-bold text-primary">
                      {formatCurrency(Number(record.charges) || 0, currency)}
                    </span>
                  </TableCell>

                  <TableCell>
                    <Badge variant={record.status === "active" ? "default" : "secondary"}>
                      {record.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {record.status === "active" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setCurrentPlugging(record);
                          setStopModalOpen(true);
                        }}
                      >
                        <Square className="w-4 h-4 mr-1" />
                        Stop
                      </Button>
                    )}
                  </TableCell>
                </motion.tr>
              ))}
            </TableBody>
          </Table>
        </div>
      </motion.div>

      {/* Start Plugging Modal */}
      <Dialog open={startModalOpen} onOpenChange={setStartModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Start Plugging</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Container</Label>
              <Select
                value={formData.containerNo}
                onValueChange={(value) => setFormData({ ...formData, containerNo: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select container" />
                </SelectTrigger>
                <SelectContent>
                  {availableContainers.map((c) => (
                    <SelectItem key={c.id} value={c.container_no}>
                      {c.container_no} - {c.customer_name} ({c.size}ft)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Temperature (°C)</Label>
              <Input
                placeholder="e.g. -18"
                value={formData.temperature}
                onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
              />
            </div>

            <div>
              <Label>Rate per Hour ({currency})</Label>
              <Input
                type="number"
                placeholder="50.00"
                value={formData.ratePerHr}
                onChange={(e) => setFormData({ ...formData, ratePerHr: e.target.value })}
                step="0.01"
                min="0"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Custom rate for this plugging session
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleStartSubmit}>Start Plugging</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stop Modal */}
      <Dialog open={stopModalOpen} onOpenChange={setStopModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stop Plugging</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>
              Stop plugging for <strong>{currentPlugging?.container_no}</strong>?
            </p>
            {currentPlugging && (
              <div className="space-y-1 text-sm">
                <p>Rate: {formatCurrency(currentPlugging.rate_per_hr, currency)}/hr</p>
                <p>Current runtime: Calculating...</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="destructive" onClick={handleStopSubmit}>
              Stop Plugging
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Plugging;