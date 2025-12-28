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

const Plugging = () => {
  const [records, setRecords] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [stopModalOpen, setStopModalOpen] = useState(false);
  const [currentPlugging, setCurrentPlugging] = useState(null);
  const [formData, setFormData] = useState({ containerNo: "", temperature: "" });
  const [availableContainers, setAvailableContainers] = useState([]);
  const [currency, setCurrency] = useState("INR");

  // Fetch plugging records
  const fetchRecords = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/pluggings"); // GET all pluggings (active and completed)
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
      if (res.data?.currency) {
        setCurrency(res.data.currency);
      }
    } catch (err) {
      console.error("Failed to fetch currency:", err);
    }
  };

  // Fetch available containers when modal opens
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

  // Handle Start Plugging
  const handleStartSubmit = async () => {
    try {
      await api.post("/pluggings/start", {
        containerNo: formData.containerNo,
        temperature: formData.temperature,
      });
      setStartModalOpen(false);
      setFormData({ containerNo: "", temperature: "" });
      fetchRecords();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to start plugging");
    }
  };

  // Handle Stop Plugging
  const handleStopSubmit = async () => {
    try {
      const endTime = new Date();
      const startTime = currentPlugging.start_time ? new Date(currentPlugging.start_time) : new Date();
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

  // Filter records for search
  const filteredRecords = records.filter((record) => {
    return (
      record.container_no?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.customer_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const activeCount = records.filter((r) => r.status === "active").length;
  const totalCharges = records
    .filter((r) => r.status === "completed")
    .reduce((sum, r) => sum + (r.charges || 0), 0);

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
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
          <div className="stat-card">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-muted">
                <Clock className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Rate per Hour</p>
                <p className="text-2xl font-bold">{formatCurrency(50, currency)}</p>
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
                <p className="text-2xl font-bold text-success">{formatCurrency(totalCharges, currency)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="stat-card">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by container or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 input-focus"
            />
          </div>
        </div>

        {/* Table */}
        <div className="stat-card p-0 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="font-semibold">Container No</TableHead>
                <TableHead className="font-semibold">Customer</TableHead>
                <TableHead className="font-semibold">Start Date/Time</TableHead>
                <TableHead className="font-semibold">End Date/Time</TableHead>
                <TableHead className="font-semibold">Total Hours</TableHead>
                <TableHead className="font-semibold">Charges</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecords.map((record, index) => (
                <motion.tr
                  key={record.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2, delay: index * 0.03 }}
                  className={cn(
                    "table-row-hover",
                    record.status === "active" && "bg-primary/5"
                  )}
                >
                  <TableCell className="font-medium">{record.container_no}</TableCell>
                  <TableCell>{record.customer_name}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <p>{record.start_time?.split("T")[0]}</p>
                      <p className="text-muted-foreground">{record.start_time?.split("T")[1]?.slice(0, 5)}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    {record.end_time ? (
                      <div className="text-sm">
                        <p>{record.end_time.split("T")[0]}</p>
                        <p className="text-muted-foreground">{record.end_time.split("T")[1]?.slice(0, 5)}</p>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {record.duration_hours ? (
                      <span className="font-medium">{record.duration_hours}h</span>
                    ) : (
                      <Badge variant="secondary" className="animate-pulse-soft">Running</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {record.charges ? (
                      <span className="font-medium">{formatCurrency(record.charges, currency)}</span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={record.status === "active" ? "default" : "secondary"}
                      className={cn(
                        record.status === "active" && "bg-primary",
                        record.status === "completed" && "bg-success text-success-foreground"
                      )}
                    >
                      {record.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {record.status === "active" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() => { setCurrentPlugging(record); setStopModalOpen(true); }}
                      >
                        <Square className="w-3 h-3" />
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start Plugging</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Container</label>
              <Select
                value={formData.containerNo}
                onValueChange={(value) => setFormData({ ...formData, containerNo: value })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a container" />
                </SelectTrigger>
                <SelectContent>
                  {availableContainers.length === 0 ? (
                    <div className="p-2 text-sm text-muted-foreground text-center">
                      No containers available for plugging
                    </div>
                  ) : (
                    availableContainers.map((container) => (
                      <SelectItem key={container.id} value={container.container_no}>
                        {container.container_no} - {container.customer_name} ({container.size})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <Input
              placeholder="Temperature"
              value={formData.temperature}
              onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
            />
          </div>
          <DialogFooter>
            <Button onClick={handleStartSubmit}>Start</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stop Plugging Modal */}
      <Dialog open={stopModalOpen} onOpenChange={setStopModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stop Plugging</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p>Are you sure you want to stop plugging for container <strong>{currentPlugging?.container_no}</strong>?</p>
          </div>
          <DialogFooter>
            <Button variant="destructive" onClick={handleStopSubmit}>Stop</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Plugging;
