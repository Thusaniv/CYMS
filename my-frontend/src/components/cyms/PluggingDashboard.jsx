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
    <div className="cyms-container-page incoming-page space-y-2 text-slate-800 [&_.incoming-header]:border-l-[#22b8dd] [&_.incoming-breadcrumb_a:hover]:text-sky-600 [&_.incoming-header_.incoming-register-button]:bg-[linear-gradient(135deg,#2589e8,#0fb9d0)] [&_.incoming-header_.incoming-register-button:hover]:bg-[#168fc1]">
      <section className="incoming-header [padding:16px_20px] [border:1px_solid_#e2e8f0] [border-left:4px_solid_#8b5cf6] [border-radius:12px] [background:#fff] [box-shadow:0_1px_3px_rgb(15_23_42_/_6%)] [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:leading-[1.3] [&_h1]:text-slate-900 [&_p]:mt-[3px] [&_p]:text-xs [&_p]:text-slate-500 [&_.incoming-register-button]:h-[34px] [&_.incoming-register-button]:bg-slate-900 [&_.incoming-register-button]:px-3 [&_.incoming-register-button]:text-xs [&_.incoming-register-button]:text-white [&_.incoming-register-button]:shadow-[0_2px_4px_rgb(15_23_42_/_12%)] [&_.incoming-register-button:hover]:bg-[#26324a]"><div className="incoming-header-row [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:14px]"><div><nav aria-label="Breadcrumb" className="incoming-breadcrumb [display:flex] [align-items:center] [gap:8px] [margin-bottom:7px] [font-size:11px] [font-weight:500] [color:#64748b] [&_a]:text-slate-400 [&_a:hover]:text-violet-600"><Link to="/dashboard" aria-label="Dashboard"><Home size={16} /></Link><ChevronRight size={14} /><span>Plugging</span></nav><h1>Plugging Management</h1><p>Track reefer container power connections and charges.</p></div><Button type="button" className="incoming-register-button gap-2" onClick={() => setStartModalOpen(true)}><Play size={16} /> Start Plugging</Button></div></section>
      <div className="cyms-invoice-summary [&_>_div]:[display:flex] [&_>_div]:[flex-direction:column] [&_>_div]:[gap:6px] [&_>_div]:[padding:14px_18px] [&_>_div]:[border:1px_solid_#e2e8f0] [&_>_div]:[border-radius:10px] [&_>_div]:[background:#fff] [&_span]:[color:#64748b] [&_span]:[font-size:11px] [&_span]:[font-weight:600] [&_strong]:[color:#0f172a] [&_strong]:[font-size:18px] [display:grid] [grid-template-columns:repeat(2,_minmax(0,_1fr))] [gap:12px]"><div><span>Currently plugged</span><strong>{activeCount}</strong></div><div><span>Total charges (completed)</span><strong>{formatCurrency(totalCharges, currency)}</strong></div></div>
      <section className="incoming-list [padding:18px_20px] rounded-xl bg-white p-5 sm:p-6 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5 [&_table_td_.text-xs]:text-[11px] [&_input]:text-xs">
        <div className="incoming-toolbar [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:12px] [margin-bottom:18px] [&>label]:w-56 [&>label]:max-w-full"><div className="incoming-filters [display:flex] [flex-wrap:wrap] [gap:8px] [&_button]:px-2.5 [&_button]:py-[5px] [&_button]:text-[11px]" aria-label="Filter plugging sessions">{[{ key: "all", label: "View all" }, { key: "active", label: "Active" }, { key: "completed", label: "Completed" }].map((tab) => <button key={tab.key} type="button" aria-pressed={statusFilter === tab.key} onClick={() => { setStatusFilter(tab.key); setPage(1); }} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${statusFilter === tab.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>{tab.label} <span className={statusFilter === tab.key ? "text-slate-300" : "text-slate-400"}>{tab.key === "all" ? records.length : records.filter((record) => record.status === tab.key).length}</span></button>)}</div><label className="cyms-filter-search [display:flex] [align-items:center] [gap:8px] [width:210px] [max-width:100%] [padding:0_10px] [color:#94a3b8] h-[34px] rounded-lg border border-slate-300 bg-white text-xs focus-within:outline focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[#22b8dd] [&_input]:w-full [&_input]:min-w-0 [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-slate-700 [&_input]:outline-none"><Search size={15} /><input aria-label="Search plugging sessions" placeholder="Search containers" value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setPage(1); }} /></label></div>
        {loadError && <div role="alert" className="mb-4 text-sm text-red-700">{loadError} <button type="button" onClick={fetchRecords} className="underline">Retry</button></div>}
        <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full min-w-[900px] border-collapse text-left text-[13px]"><thead><tr>{["Container", "Customer", "Start time", "End time", "Hours", "Rate / hr", "Charges", "Status", "Action"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">
          {!loading && visibleRecords.map((record) => <tr key={record.id} className="hover:bg-slate-50/70"><td className="px-4 py-3 font-medium">{record.container_no}</td><td className="px-4 py-3">{record.customer_name || "—"}</td><td className="px-4 py-3">{record.start_time ? new Date(record.start_time).toLocaleString() : "—"}</td><td className="px-4 py-3">{record.end_time ? new Date(record.end_time).toLocaleString() : "—"}</td><td className="px-4 py-3">{record.duration_hours != null ? `${record.duration_hours}h` : record.status === "active" ? "Running" : "—"}</td><td className="px-4 py-3">{formatCurrency(record.rate_per_hr, currency)}/hr</td><td className="px-4 py-3">{formatCurrency(Number(record.charges) || 0, currency)}</td><td className="px-4 py-3"><span className="inline-flex justify-center rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] text-slate-700 capitalize">{record.status}</span></td><td className="px-4 py-3">{record.status === "active" && <button type="button" title="Stop plugging" aria-label={`Stop plugging for ${record.container_no}`} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-[#e5f7fc] hover:text-cyan-600 disabled:cursor-not-allowed disabled:opacity-40" onClick={() => { setCurrentPlugging(record); setStopModalOpen(true); }}><Unplug size={15} /></button>}</td></tr>)}
          {loading && <tr><td colSpan={9} className="py-10 text-center text-slate-500">Loading plugging sessions...</td></tr>}{!loading && !loadError && visibleRecords.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-slate-500">No plugging sessions found.</td></tr>}
        </tbody></table></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600"><div className="flex items-center gap-3"><span>Page {currentPage} of {pages}</span><span className="text-slate-300">|</span><label className="flex items-center gap-2">Rows per page <span className="incoming-page-size relative inline-flex h-8 w-16 flex-none [&_select]:h-full [&_select]:w-full [&_select]:cursor-pointer [&_select]:appearance-none [&_select]:rounded-md [&_select]:border [&_select]:border-slate-300 [&_select]:bg-white [&_select]:py-0 [&_select]:pl-3 [&_select]:pr-7 [&_select]:text-slate-700 [&_select:focus-visible]:outline [&_select:focus-visible]:outline-2 [&_select:focus-visible]:outline-offset-2 [&_select:focus-visible]:outline-violet-500 [&_svg]:pointer-events-none [&_svg]:absolute [&_svg]:right-2.5 [&_svg]:top-1/2 [&_svg]:-translate-y-1/2 [&_svg]:text-slate-500"><select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>{[10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select><ChevronDown aria-hidden="true" size={14} /></span></label></div><div className="flex items-center gap-2"><button type="button" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft size={15} /></button><span className="rounded-md bg-slate-100 px-3 py-2">{currentPage}</span><button type="button" aria-label="Next page" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} className="rounded-md border border-slate-200 p-1.5 disabled:opacity-40"><ChevronRight size={15} /></button></div></div>
      </section>

      <Dialog open={startModalOpen} onOpenChange={(open) => { if (!saving) setStartModalOpen(open); }}>
        <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[480px] !gap-0 !p-0 inventory-edit-modal cyms-in-modal [--ring:195_90%_45%] [&_.cooling-form-layout>div:last-child_button[type=submit]]:bg-[#089bc1] [&_.cooling-form-layout>div:last-child_button[type=submit]]:text-white [&_.cooling-form-card_input:focus-visible]:outline-[#22b8dd] [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card_h3]:mb-3.5 [&_.cooling-form-card_h3]:text-[13px] [&_.cooling-form-card_.grid]:gap-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_input]:text-xs [&_.cooling-form-card_button[role=combobox]]:h-[33px] [&_.cooling-form-card_button[role=combobox]]:rounded-md [&_.cooling-form-card_button[role=combobox]]:border-slate-300 [&_.cooling-form-card_button[role=combobox]]:text-xs [&_.cyms-form-actions]:gap-2 [&_.cyms-form-actions_button]:h-[34px] [&_.cyms-form-actions_button]:px-3 [&_.cyms-form-actions_button]:text-xs [&_.cyms-form-actions_button_svg]:h-3.5 [&_.cyms-form-actions_button_svg]:w-3.5">
          <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]">
            <DialogTitle>Start Plugging</DialogTitle>
            <DialogDescription>Select a container and enter the session details.</DialogDescription>
          </DialogHeader>
          <div className="cooling-form-layout [display:flex] [flex-direction:column] [gap:12px] [padding:16px] max-[480px]:p-3"><div className="cooling-form-card [&_h2]:[margin:0] [&_h2]:[padding-bottom:10px] [&_h2]:[border-bottom:1px_solid_#e2e8f0] [&_h2]:[font-size:13px] [&_h2]:[font-weight:600] [&_h2]:[color:#1e293b] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_label]:[color:#475569] [&_.cooling-form-submit]:[height:36px] [&_.cooling-form-submit]:[background:#0f172a] [&_.cooling-form-submit]:[color:#fff] [&_.cooling-form-submit]:[font-size:12px] [&_.cooling-form-submit:hover]:[background:#26324a] [min-width:0] [padding:18px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff] space-y-4 max-[480px]:p-3.5 [&_input]:w-full [&_select]:w-full [&_input]:min-w-0 [&_select]:min-w-0 [&_input]:h-9 [&_select]:h-9 [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-800 [&_select]:text-slate-800 [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-violet-400 [&_select:focus-visible]:outline-violet-400 [&_select]:appearance-none [&_select]:pl-3 [&_select]:pr-9 [&_select]:bg-no-repeat [&_select]:[background-position:right_12px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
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
        <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[420px] !gap-0 !p-0 inventory-edit-modal cyms-in-modal [--ring:195_90%_45%] [&_.cooling-form-layout>div:last-child_button[type=submit]]:bg-[#089bc1] [&_.cooling-form-layout>div:last-child_button[type=submit]]:text-white [&_.cooling-form-card_input:focus-visible]:outline-[#22b8dd] [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card_h3]:mb-3.5 [&_.cooling-form-card_h3]:text-[13px] [&_.cooling-form-card_.grid]:gap-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_input]:text-xs [&_.cooling-form-card_button[role=combobox]]:h-[33px] [&_.cooling-form-card_button[role=combobox]]:rounded-md [&_.cooling-form-card_button[role=combobox]]:border-slate-300 [&_.cooling-form-card_button[role=combobox]]:text-xs [&_.cyms-form-actions]:gap-2 [&_.cyms-form-actions_button]:h-[34px] [&_.cyms-form-actions_button]:px-3 [&_.cyms-form-actions_button]:text-xs [&_.cyms-form-actions_button_svg]:h-3.5 [&_.cyms-form-actions_button_svg]:w-3.5 plugging-stop-modal">
          <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]">
            <DialogTitle>Stop Plugging</DialogTitle>
            <DialogDescription>Confirm the end of this plugging session.</DialogDescription>
          </DialogHeader>
          <div className="cooling-form-layout [display:flex] [flex-direction:column] [gap:12px] [padding:16px] max-[480px]:p-3"><div className="plugging-stop-card [padding:14px] [border:1px_solid_#e2e8f0] [border-radius:10px] [background:#fff]">
            <div className="plugging-stop-summary [&_div]:[display:flex] [&_div]:[flex-direction:column] [&_div]:[gap:3px] [&_strong]:[color:#0f172a] [&_strong]:[font-size:13px] [display:flex] [align-items:center] [gap:10px] [padding:11px] [border:1px_solid_#ccebf2] [border-radius:8px] [background:#eefaff] [&_div_span]:text-[10px] [&_div_span]:font-semibold [&_div_span]:tracking-[0.05em] [&_div_span]:text-slate-500"><span className="plugging-stop-icon [display:flex] [width:36px] [height:36px] [flex:none] [align-items:center] [justify-content:center] [border-radius:8px] [background:#d4f2f9] [color:#0891b2]"><Unplug size={18} /></span><div><span>CONTAINER</span><strong>{currentPlugging?.container_no || "—"}</strong></div></div>
            <div className="plugging-stop-rate [&_strong]:[color:#1e293b] [display:flex] [justify-content:space-between] [gap:12px] [padding:14px_2px_10px] [color:#64748b] [font-size:12px]"><span>Rate per hour</span><strong>{currentPlugging ? formatCurrency(currentPlugging.rate_per_hr, currency) : "—"} / hr</strong></div>
            <p className="plugging-stop-note [margin:0_2px_14px] [color:#64748b] [font-size:11px] [line-height:1.5]">The session will end now and its charges will be calculated.</p>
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
