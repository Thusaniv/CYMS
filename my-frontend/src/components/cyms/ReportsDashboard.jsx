import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Container, Eye, Home, Search } from "lucide-react";
import { format } from "date-fns";
import api from "../../api/axios";
import { formatCurrency } from "../../lib/currency";
import { buildInvoiceHtml } from "../../lib/invoiceDocument";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";

const initialCustomers = [];
const initialContainers = [];
const initialInvoices = [];

export default function ReportsDashboard() {
  const [selectedCustomer, setSelectedCustomer] = useState("all");
  const [dateFrom, setDateFrom] = useState();
  const [dateTo, setDateTo] = useState();
  const [searchTerm, setSearchTerm] = useState("");
  const [tab, setTab] = useState("containers");
  const [selected, setSelected] = useState(null);
  const [previewInvoice, setPreviewInvoice] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const [yardSettings, setYardSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [customers, setCustomers] = useState(initialCustomers);
  const [containers, setContainers] = useState(initialContainers);
  const [invoices, setInvoices] = useState(initialInvoices);
  const [summary, setSummary] = useState({
    totalContainers: 0,
    containersInYard: 0,
    totalRevenue: 0,
    avgStorageDays: 0,
  });

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const params = {};
        if (selectedCustomer && selectedCustomer !== 'all') params.customer = selectedCustomer;
        if (dateFrom) params.from = format(dateFrom, 'yyyy-MM-dd');
        if (dateTo) params.to = format(dateTo, 'yyyy-MM-dd');

        const [r1, r2] = await Promise.all([
          api.get('/reports', { params }),
          api.get('/customers')
        ]);

        if (!active) return;

        if (r1.data) {
          setSummary(r1.data.summary || {});
          setContainers(r1.data.containers || []);
          setInvoices(r1.data.invoices || []);
        }

        if (r2.data) {
          setCustomers(r2.data || []);
        }
      } catch (err) {
        if (!active) return;
        console.error('Failed to load report data', err);
        setError("Could not load reports. Please try again.");
      } finally { if (active) setLoading(false); }
    };

    fetchData();
    return () => { active = false; };
  }, [selectedCustomer, dateFrom, dateTo]);

  useEffect(() => { api.get("/yard-settings").then((res) => { setYardSettings(res.data || {}); if (res.data?.currency) setCurrency(res.data.currency); }).catch(console.error); }, []);

  useEffect(() => {
    if (selected?.type !== "invoice") return;
    let active = true;
    setPreviewInvoice(null);
    setPreviewError("");
    api.get("/invoices").then(({ data }) => {
      if (!active) return;
      const inv = data.find((item) => item.invoice_no === selected.record.id);
      if (!inv) { setPreviewError("Invoice details could not be found."); return; }
      setPreviewInvoice({ id: inv.id, invoiceNo: inv.invoice_no, containerNo: inv.container_no,
        customer: inv.customer_name, customerId: inv.customer_id, daysStayed: inv.days_stayed,
        groundRent: Number(inv.ground_rent || 0), pluggingCharges: Number(inv.plugging_charges || 0),
        total: Number(inv.total_amount), status: inv.status, date: inv.created_at ? new Date(inv.created_at).toISOString().split("T")[0] : "-" });
    }).catch(() => { if (active) setPreviewError("Could not load invoice details. Please try again."); });
    return () => { active = false; };
  }, [selected]);

  const filteredContainers = containers.filter((record) => {
    const matchesCustomer =
      selectedCustomer === "all" ||
      record.customer === customers.find((c) => String(c.id) === String(selectedCustomer))?.name ||
      record.customer_id === Number(selectedCustomer);

    const matchesSearch = String(record.containerNo || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    return matchesCustomer && matchesSearch;
  });

  const filteredInvoices = invoices.filter((record) => {
    return (
      selectedCustomer === "all" ||
      record.customer === customers.find((c) => String(c.id) === String(selectedCustomer))?.name ||
      record.customer_id === Number(selectedCustomer)
    ) && String(record.id || "").toLowerCase().includes(searchTerm.toLowerCase());
  });

  const totalContainers = summary.totalContainers ?? filteredContainers.length;
  const containersInYard = summary.containersInYard ?? filteredContainers.filter(
    (c) => c.status === "In Yard"
  ).length;

  const totalRevenue = summary.totalRevenue ?? filteredInvoices.reduce(
    (sum, inv) => sum + (inv.amount || 0),
    0
  );

  const avgStorageDays = summary.avgStorageDays ?? (
    filteredContainers.length > 0
      ? Math.round(
          filteredContainers.reduce((sum, c) => sum + (c.daysStored || 0), 0) /
            filteredContainers.length
        )
      : 0
  );

  const cell = "px-4 py-3.5 align-middle";
  const dateValue = (date) => date ? format(date, "yyyy-MM-dd") : "";
  const parseDate = (value) => value ? new Date(`${value}T00:00:00`) : undefined;
  const dateDisplay = (date) => date || "—";
  const cards = [
    { label: "Total Containers", value: totalContainers },
    { label: "Currently In Yard", value: containersInYard },
    { label: "Total Revenue", value: formatCurrency(Number(totalRevenue), currency) },
    { label: "Avg. Storage Days", value: avgStorageDays },
  ];
  const detailRows = selected?.type === "container" ? [
    ["Customer", selected.record.customer], ["IN date", selected.record.inDate], ["OUT date", selected.record.outDate],
    ["Days stored", selected.record.daysStored], ["Status", selected.record.status], ["Charges", formatCurrency(Number(selected.record.charges || 0), currency)],
  ] : [];

  return <div className="cyms-container-page cyms-reports incoming-page space-y-2 text-slate-800">
    <section className="incoming-header"><div className="incoming-header-row"><div><nav aria-label="Breadcrumb" className="incoming-breadcrumb"><Link to="/dashboard" aria-label="Dashboard"><Home size={16} /></Link><ChevronRight size={14} /><span>Reports</span></nav><h1>Reports</h1><p>Review container activity and customer invoices.</p></div></div></section>
    <div className="cyms-report-summary">{cards.map((card) => <div key={card.label}><span>{card.label}</span><strong>{card.value}</strong></div>)}</div>
    <section className="incoming-list rounded-xl bg-white p-5 sm:p-6">
      <div className="cyms-filter-toolbar"><div className="cyms-filter-fields">
        <label>From date<input type="date" value={dateValue(dateFrom)} max={dateValue(dateTo) || undefined} onChange={(event) => setDateFrom(parseDate(event.target.value))} /></label>
        <label>To date<input type="date" value={dateValue(dateTo)} min={dateValue(dateFrom) || undefined} onChange={(event) => setDateTo(parseDate(event.target.value))} /></label>
        <label>Customer<select value={selectedCustomer} onChange={(event) => setSelectedCustomer(event.target.value)}><option value="all">All customers</option>{customers.map((customer) => <option key={customer.id} value={String(customer.id)}>{customer.name}</option>)}</select></label>
        {(dateFrom || dateTo || selectedCustomer !== "all") && <button type="button" className="cyms-clear-filters" onClick={() => { setDateFrom(undefined); setDateTo(undefined); setSelectedCustomer("all"); }}>Clear filters</button>}
      </div>
      <label className="cyms-filter-search"><Search size={15} /><input aria-label={tab === "containers" ? "Search containers" : "Search invoices"} placeholder={tab === "containers" ? "Search containers" : "Search invoices"} value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></label>
      <div className="incoming-filters cyms-report-tabs" aria-label="Report type">{[{ key: "containers", label: "Container records", count: filteredContainers.length }, { key: "invoices", label: "Invoice records", count: filteredInvoices.length }].map((item) => <button key={item.key} type="button" aria-pressed={tab === item.key} onClick={() => setTab(item.key)} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${tab === item.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>{item.label} <span className={tab === item.key ? "text-slate-300" : "text-slate-400"}>{item.count}</span></button>)}</div>
      </div>
      {error && <div role="alert" className="mb-4 text-sm text-red-700">{error}</div>}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        {tab === "containers" ? <table className="w-full min-w-[850px] border-collapse text-left text-[13px]"><thead><tr>{["Container", "Customer", "IN date", "OUT date", "Days stored", "Status", "Charges", "Action"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">
          {!loading && filteredContainers.map((record) => <tr key={record.id} className="hover:bg-slate-50/70"><td className={cell}>{record.containerNo || "—"}</td><td className={cell}>{record.customer || "—"}</td><td className={cell}>{dateDisplay(record.inDate)}</td><td className={cell}>{dateDisplay(record.outDate)}</td><td className={cell}>{record.daysStored ?? "—"}</td><td className={cell}><span className="cyms-container-status">{record.status || "—"}</span></td><td className={cell}>{formatCurrency(Number(record.charges || 0), currency)}</td><td className={cell}><button type="button" className="cyms-view-button" title="View container" aria-label={`View container ${record.containerNo}`} onClick={() => setSelected({ type: "container", record })}><Eye size={15} /></button></td></tr>)}
          {loading && <tr><td colSpan={8} className="py-10 text-center text-slate-500">Loading reports...</td></tr>}{!loading && !error && !filteredContainers.length && <tr><td colSpan={8} className="py-10 text-center text-slate-500">No container records found.</td></tr>}
        </tbody></table> : <table className="w-full min-w-[700px] border-collapse text-left text-[13px]"><thead><tr>{["Invoice", "Customer", "Date", "Container ID", "Status", "Amount", "Action"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">
          {!loading && filteredInvoices.map((record) => <tr key={record.id} className="hover:bg-slate-50/70"><td className={cell}>{record.id || "—"}</td><td className={cell}>{record.customer || "—"}</td><td className={cell}>{dateDisplay(record.date)}</td><td className={cell}>{record.containers ?? "—"}</td><td className={cell}><span className="cyms-container-status capitalize">{record.status || "—"}</span></td><td className={cell}>{formatCurrency(Number(record.amount || 0), currency)}</td><td className={cell}><button type="button" className="cyms-view-button" title="View invoice" aria-label={`View invoice ${record.id}`} onClick={() => setSelected({ type: "invoice", record })}><Eye size={15} /></button></td></tr>)}
          {loading && <tr><td colSpan={7} className="py-10 text-center text-slate-500">Loading reports...</td></tr>}{!loading && !error && !filteredInvoices.length && <tr><td colSpan={7} className="py-10 text-center text-slate-500">No invoice records found.</td></tr>}
        </tbody></table>}
      </div>
    </section>
    <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className={selected?.type === "invoice" ? "cooling-in-modal cyms-in-modal invoice-preview-modal" : "cooling-in-modal inventory-edit-modal cyms-in-modal"}>
        <DialogHeader className="cooling-form-header">
          <DialogTitle>{selected?.type === "invoice" ? "Invoice preview" : "Container report details"}</DialogTitle>
          <DialogDescription>{selected?.type === "invoice" ? "Preview the invoice before printing." : "Details from the selected report record."}</DialogDescription>
        </DialogHeader>
        {selected?.type === "invoice" ? <div className="invoice-preview-body">
          {previewError ? <p role="alert">{previewError}</p> : previewInvoice ? <div style={{ position: "relative", height: "min(65vh, 560px)", overflow: "hidden" }}>
            <iframe title={`Invoice ${previewInvoice.invoiceNo}`} sandbox="" srcDoc={buildInvoiceHtml(previewInvoice, currency, yardSettings)} className="invoice-preview-frame" style={{ position: "absolute", top: 0, left: 0, width: "125%", height: "125%", transform: "scale(0.8)", transformOrigin: "top left" }} />
          </div> : <p>Loading invoice...</p>}
        </div> : selected && <div className="container-view-body"><div className="container-view-summary"><span className="container-view-icon"><Container size={20} /></span><div className="container-view-identity"><span>CONTAINER NUMBER</span><strong>{selected.record.containerNo || "—"}</strong></div></div><section className="container-view-section"><h3>Record information</h3><dl className="container-view-grid">{detailRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}</dl></section></div>}
      </DialogContent>
    </Dialog>
  </div>;
}
