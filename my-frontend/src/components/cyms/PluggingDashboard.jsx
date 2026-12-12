import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { ChevronDown, ChevronLeft, ChevronRight, Home, Plug, Search, Play, Unplug } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { formatCurrency } from "../../lib/currency";
import { Label } from "../ui/label";

const PluggingDashboard = () => {
  const [records, setRecords] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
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
      setLoadError("");
    } catch (err) {
      console.error("Error fetching plugging records:", err);
      setLoadError("Could not load plugging records. Please try again.");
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
    setSaving(true);
    await api.post("/pluggings/start", {
      containerNo: formData.containerNo,
      temperature: formData.temperature || null,
      ratePerHr: rate, 
    });

    setStartModalOpen(false);
    setFormData({ containerNo: "", temperature: "", ratePerHr: "" });
    fetchRecords();
  } catch (err) {
    alert(err.response?.data?.message || "Failed to start plugging");
  } finally { setSaving(false); }
};

  const handleStopSubmit = async () => {
    if (!currentPlugging) return;
    setSaving(true);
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
    } finally { setSaving(false); }
  };

  const filteredRecords = records.filter((record) => {
    return (statusFilter === "all" || record.status === statusFilter) && (
      record.container_no?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.customer_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const activeCount = records.filter((r) => r.status === "active").length;
 const totalCharges = records
  .filter(r => r.status === "completed")
  .reduce((sum, r) => sum + Number(r.charges || 0), 0);


  const pages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visibleRecords = filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="cyms-container-page incoming-page space-y-2 text-slate-800">
      <section className="incoming-header"><div className="incoming-header-row"><div><nav aria-label="Breadcrumb" className="incoming-breadcrumb"><Link to="/dashboard" aria-label="Dashboard"><Home size={16} /></Link><ChevronRight size={14} /><span>Plugging</span></nav><h1>Plugging Management</h1><p>Track reefer container power connections and charges.</p></div><Button type="button" className="incoming-register-button gap-2" onClick={() => setStartModalOpen(true)}><Play size={16} /> Start Plugging</Button></div></section>
      <div className="cyms-invoice-summary"><div><span>Currently plugged</span><strong>{activeCount}</strong></div><div><span>Total charges (completed)</span><strong>{formatCurrency(totalCharges, currency)}</strong></div></div>
      <section className="incoming-list rounded-xl bg-white p-5 sm:p-6">
        <div className="incoming-toolbar"><div className="incoming-filters" aria-label="Filter plugging sessions">{[{ key: "all", label: "View all" }, { key: "active", label: "Active" }, { key: "completed", label: "Completed" }].map((tab) => <button key={tab.key} type="button" aria-pressed={statusFilter === tab.key} onClick={() => { setStatusFilter(tab.key); setPage(1); }} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${statusFilter === tab.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>{tab.label} <span className={statusFilter === tab.key ? "text-slate-300" : "text-slate-400"}>{tab.key === "all" ? records.length : records.filter((record) => record.status === tab.key).length}</span></button>)}</div><label className="cyms-filter-search"><Search size={15} /><input aria-label="Search plugging sessions" placeholder="Search containers" value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setPage(1); }} /></label></div>
        {loadError && <div role="alert" className="mb-4 text-sm text-red-700">{loadError} <button type="button" onClick={fetchRecords} className="underline">Retry</button></div>}
        <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full min-w-[900px] border-collapse text-left text-[13px]"><thead><tr>{["Container", "Customer", "Start time", "End time", "Hours", "Rate / hr", "Charges", "Status", "Action"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">
          {!loading && visibleRecords.map((record) => <tr key={record.id} className="hover:bg-slate-50/70"><td className="px-4 py-3 font-medium">{record.container_no}</td><td className="px-4 py-3">{record.customer_name || "—"}</td><td className="px-4 py-3">{record.start_time ? new Date(record.start_time).toLocaleString() : "—"}</td><td className="px-4 py-3">{record.end_time ? new Date(record.end_time).toLocaleString() : "—"}</td><td className="px-4 py-3">{record.duration_hours != null ? `${record.duration_hours}h` : record.status === "active" ? "Running" : "—"}</td><td className="px-4 py-3">{formatCurrency(record.rate_per_hr, currency)}/hr</td><td className="px-4 py-3">{formatCurrency(Number(record.charges) || 0, currency)}</td><td className="px-4 py-3"><span className="cyms-container-status capitalize">{record.status}</span></td><td className="px-4 py-3">{record.status === "active" && <button type="button" title="Stop plugging" aria-label={`Stop plugging for ${record.container_no}`} className="cyms-view-button" onClick={() => { setCurrentPlugging(record); setStopModalOpen(true); }}><Unplug size={15} /></button>}</td></tr>)}
          {loading && <tr><td colSpan={9} className="py-10 text-center text-slate-500">Loading plugging sessions...</td></tr>}{!loading && !loadError && visibleRecords.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-slate-500">No plugging sessions found.</td></tr>}
        </tbody></table></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600"><div className="flex items-center gap-3"><span>Page {currentPage} of {pages}</span><span className="text-slate-300">|</span><label className="flex items-center gap-2">Rows per page <span className="incoming-page-size"><select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>{[10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select><ChevronDown aria-hidden="true" size={14} /></span></label></div><div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft size={15} /></button><span className="rounded-md bg-slate-100 px-3 py-2">{currentPage}</span><button type="button" aria-label="Next page" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"><ChevronRight size={15} /></button></div></div>
      </section>

      <Dialog open={startModalOpen} onOpenChange={(open) => { if (!saving) setStartModalOpen(open); }}>
        <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal inventory-edit-modal cyms-in-modal">
          <DialogHeader className="cooling-form-header">
            <DialogTitle>Start Plugging</DialogTitle>
            <DialogDescription>Select a container and enter the session details.</DialogDescription>
          </DialogHeader>
          <div className="cooling-form-layout"><div className="cooling-form-card space-y-4">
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
                      {c.container_no} - {c.customer_name} ({c.size})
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
          <DialogFooter className="cyms-form-actions"><Button type="button" variant="outline" disabled={saving} onClick={() => setStartModalOpen(false)}>Cancel</Button><Button type="button" disabled={saving} onClick={handleStartSubmit}>{saving ? "Saving..." : "Start Plugging"}</Button></DialogFooter>
          </div></div>
        </DialogContent>
      </Dialog>

      <Dialog open={stopModalOpen} onOpenChange={(open) => { if (!saving) setStopModalOpen(open); }}>
        <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal inventory-edit-modal cyms-in-modal plugging-stop-modal">
          <DialogHeader className="cooling-form-header">
            <DialogTitle>Stop Plugging</DialogTitle>
            <DialogDescription>Confirm the end of this plugging session.</DialogDescription>
          </DialogHeader>
          <div className="cooling-form-layout"><div className="plugging-stop-card">
            <div className="plugging-stop-summary"><span className="plugging-stop-icon"><Unplug size={18} /></span><div><span>CONTAINER</span><strong>{currentPlugging?.container_no || "—"}</strong></div></div>
            <div className="plugging-stop-rate"><span>Rate per hour</span><strong>{currentPlugging ? formatCurrency(currentPlugging.rate_per_hr, currency) : "—"} / hr</strong></div>
            <p className="plugging-stop-note">The session will end now and its charges will be calculated.</p>
          <DialogFooter className="cyms-form-actions"><Button type="button" variant="outline" disabled={saving} onClick={() => setStopModalOpen(false)}>Cancel</Button>
            <Button type="button" variant="destructive" disabled={saving} onClick={handleStopSubmit}>
              {saving ? "Stopping..." : "Stop Plugging"}
            </Button>
          </DialogFooter>
          </div></div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PluggingDashboard;
