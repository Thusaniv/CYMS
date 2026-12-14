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

  return <div className="cyms-container-page cyms-reports [&_.cyms-filter-toolbar]:[justify-content:flex-start] [&_.cyms-filter-toolbar_.cyms-report-tabs]:[margin-bottom:0] [&_.cyms-filter-toolbar_.cyms-report-tabs]:[align-items:center] incoming-page space-y-2 text-slate-800 [&_.incoming-header]:border-l-[#22b8dd] [&_.incoming-breadcrumb_a:hover]:text-sky-600 [&_.incoming-header_.incoming-register-button]:bg-[linear-gradient(135deg,#2589e8,#0fb9d0)] [&_.incoming-header_.incoming-register-button:hover]:bg-[#168fc1]">
    <section className="incoming-header [padding:16px_20px] [border:1px_solid_#e2e8f0] [border-left:4px_solid_#8b5cf6] [border-radius:12px] [background:#fff] [box-shadow:0_1px_3px_rgb(15_23_42_/_6%)] [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:leading-[1.3] [&_h1]:text-slate-900 [&_p]:mt-[3px] [&_p]:text-xs [&_p]:text-slate-500 [&_.incoming-register-button]:h-[34px] [&_.incoming-register-button]:bg-slate-900 [&_.incoming-register-button]:px-3 [&_.incoming-register-button]:text-xs [&_.incoming-register-button]:text-white [&_.incoming-register-button]:shadow-[0_2px_4px_rgb(15_23_42_/_12%)] [&_.incoming-register-button:hover]:bg-[#26324a]"><div className="incoming-header-row [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:14px]"><div><nav aria-label="Breadcrumb" className="incoming-breadcrumb [display:flex] [align-items:center] [gap:8px] [margin-bottom:7px] [font-size:11px] [font-weight:500] [color:#64748b] [&_a]:text-slate-400 [&_a:hover]:text-violet-600"><Link to="/dashboard" aria-label="Dashboard"><Home size={16} /></Link><ChevronRight size={14} /><span>Reports</span></nav><h1>Reports</h1><p>Review container activity and customer invoices.</p></div></div></section>
    <div className="cyms-report-summary [&_>_div]:[display:flex] [&_>_div]:[flex-direction:column] [&_>_div]:[gap:6px] [&_>_div]:[min-width:0] [&_>_div]:[padding:14px_18px] [&_>_div]:[border:1px_solid_#e2e8f0] [&_>_div]:[border-radius:10px] [&_>_div]:[background:#fff] [&_span]:[color:#64748b] [&_span]:[font-size:11px] [&_span]:[font-weight:600] [&_strong]:[overflow-wrap:anywhere] [&_strong]:[color:#0f172a] [&_strong]:[font-size:18px] [display:grid] [grid-template-columns:repeat(4,_minmax(0,_1fr))] [gap:12px] max-[768px]:grid-cols-2">{cards.map((card) => <div key={card.label}><span>{card.label}</span><strong>{card.value}</strong></div>)}</div>
    <section className="incoming-list [padding:18px_20px] rounded-xl bg-white p-5 sm:p-6 [&_table]:text-xs [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_th]:px-3 [&_table_th]:py-2.5 [&_table_th]:text-[10px] [&_table_td]:px-3 [&_table_td]:py-2.5 [&_table_td_.text-xs]:text-[11px] [&_input]:text-xs">
      <div className="cyms-filter-toolbar [display:flex] [flex-wrap:wrap] [align-items:end] [justify-content:space-between] [gap:12px] [margin-bottom:18px]"><div className="cyms-filter-fields [display:flex] [flex-wrap:wrap] [align-items:end] [gap:10px] [&_label]:flex [&_label]:flex-col [&_label]:gap-[5px] [&_label]:text-[11px] [&_label]:font-semibold [&_label]:text-slate-500 [&_input]:h-[34px] [&_select]:h-[34px] [&_input]:rounded-lg [&_select]:rounded-lg [&_input]:border [&_select]:border [&_input]:border-slate-300 [&_select]:border-slate-300 [&_input]:bg-white [&_select]:bg-white [&_input]:text-xs [&_select]:text-xs [&_input]:text-slate-700 [&_select]:text-slate-700 [&_input]:px-[9px] [&_input:focus-visible]:outline [&_select:focus-visible]:outline [&_input:focus-visible]:outline-2 [&_select:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-1 [&_select:focus-visible]:outline-offset-1 [&_input:focus-visible]:outline-[#22b8dd] [&_select:focus-visible]:outline-[#22b8dd] [&_select]:min-w-[115px] [&_select]:max-w-[190px] [&_select]:appearance-none [&_select]:py-0 [&_select]:pl-2.5 [&_select]:pr-[30px] [&_select]:bg-no-repeat [&_select]:[background-position:right_9px_center] [&_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
        <label>From date<input type="date" value={dateValue(dateFrom)} max={dateValue(dateTo) || undefined} onChange={(event) => setDateFrom(parseDate(event.target.value))} /></label>
        <label>To date<input type="date" value={dateValue(dateTo)} min={dateValue(dateFrom) || undefined} onChange={(event) => setDateTo(parseDate(event.target.value))} /></label>
        <label>Customer<select value={selectedCustomer} onChange={(event) => setSelectedCustomer(event.target.value)}><option value="all">All customers</option>{customers.map((customer) => <option key={customer.id} value={String(customer.id)}>{customer.name}</option>)}</select></label>
        {(dateFrom || dateTo || selectedCustomer !== "all") && <button type="button" className="cyms-clear-filters [height:34px] [padding:0_10px] [border:1px_solid_#cbd5e1] [border-radius:8px] [color:#087b94] [font-size:12px] hover:bg-[#eefaff]" onClick={() => { setDateFrom(undefined); setDateTo(undefined); setSelectedCustomer("all"); }}>Clear filters</button>}
      </div>
      <label className="cyms-filter-search [display:flex] [align-items:center] [gap:8px] [width:210px] [max-width:100%] [padding:0_10px] [color:#94a3b8] h-[34px] rounded-lg border border-slate-300 bg-white text-xs focus-within:outline focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[#22b8dd] [&_input]:w-full [&_input]:min-w-0 [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-slate-700 [&_input]:outline-none"><Search size={15} /><input aria-label={tab === "containers" ? "Search containers" : "Search invoices"} placeholder={tab === "containers" ? "Search containers" : "Search invoices"} value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} /></label>
      <div className="incoming-filters [display:flex] [flex-wrap:wrap] [gap:8px] cyms-report-tabs [&_button]:px-2.5 [&_button]:py-[5px] [&_button]:text-[11px] [&_button]:px-2.5 [&_button]:py-[5px] [&_button]:text-[11px]" aria-label="Report type">{[{ key: "containers", label: "Container records", count: filteredContainers.length }, { key: "invoices", label: "Invoice records", count: filteredInvoices.length }].map((item) => <button key={item.key} type="button" aria-pressed={tab === item.key} onClick={() => setTab(item.key)} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${tab === item.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>{item.label} <span className={tab === item.key ? "text-slate-300" : "text-slate-400"}>{item.count}</span></button>)}</div>
      </div>
      {error && <div role="alert" className="mb-4 text-sm text-red-700">{error}</div>}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        {tab === "containers" ? <table className="w-full min-w-[850px] border-collapse text-left text-[13px]"><thead><tr>{["Container", "Customer", "IN date", "OUT date", "Days stored", "Status", "Charges", "Action"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">
          {!loading && filteredContainers.map((record) => <tr key={record.id} className="hover:bg-slate-50/70"><td className={cell}>{record.containerNo || "—"}</td><td className={cell}>{record.customer || "—"}</td><td className={cell}>{dateDisplay(record.inDate)}</td><td className={cell}>{dateDisplay(record.outDate)}</td><td className={cell}>{record.daysStored ?? "—"}</td><td className={cell}><span className="inline-flex justify-center rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] text-slate-700">{record.status || "—"}</span></td><td className={cell}>{formatCurrency(Number(record.charges || 0), currency)}</td><td className={cell}><button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-[#e5f7fc] hover:text-cyan-600 disabled:cursor-not-allowed disabled:opacity-40" title="View container" aria-label={`View container ${record.containerNo}`} onClick={() => setSelected({ type: "container", record })}><Eye size={15} /></button></td></tr>)}
          {loading && <tr><td colSpan={8} className="py-10 text-center text-slate-500">Loading reports...</td></tr>}{!loading && !error && !filteredContainers.length && <tr><td colSpan={8} className="py-10 text-center text-slate-500">No container records found.</td></tr>}
        </tbody></table> : <table className="w-full min-w-[700px] border-collapse text-left text-[13px]"><thead><tr>{["Invoice", "Customer", "Date", "Container ID", "Status", "Amount", "Action"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">
          {!loading && filteredInvoices.map((record) => <tr key={record.id} className="hover:bg-slate-50/70"><td className={cell}>{record.id || "—"}</td><td className={cell}>{record.customer || "—"}</td><td className={cell}>{dateDisplay(record.date)}</td><td className={cell}>{record.containers ?? "—"}</td><td className={cell}><span className="inline-flex justify-center rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] text-slate-700 capitalize">{record.status || "—"}</span></td><td className={cell}>{formatCurrency(Number(record.amount || 0), currency)}</td><td className={cell}><button type="button" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-[#e5f7fc] hover:text-cyan-600 disabled:cursor-not-allowed disabled:opacity-40" title="View invoice" aria-label={`View invoice ${record.id}`} onClick={() => setSelected({ type: "invoice", record })}><Eye size={15} /></button></td></tr>)}
          {loading && <tr><td colSpan={7} className="py-10 text-center text-slate-500">Loading reports...</td></tr>}{!loading && !error && !filteredInvoices.length && <tr><td colSpan={7} className="py-10 text-center text-slate-500">No invoice records found.</td></tr>}
        </tbody></table>}
      </div>
    </section>
    <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className={selected?.type === "invoice" ? "cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[760px] !gap-0 !p-0 cyms-in-modal [--ring:195_90%_45%] [&_.cooling-form-layout>div:last-child_button[type=submit]]:bg-[#089bc1] [&_.cooling-form-layout>div:last-child_button[type=submit]]:text-white [&_.cooling-form-card_input:focus-visible]:outline-[#22b8dd] [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card_h3]:mb-3.5 [&_.cooling-form-card_h3]:text-[13px] [&_.cooling-form-card_.grid]:gap-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_input]:text-xs [&_.cooling-form-card_button[role=combobox]]:h-[33px] [&_.cooling-form-card_button[role=combobox]]:rounded-md [&_.cooling-form-card_button[role=combobox]]:border-slate-300 [&_.cooling-form-card_button[role=combobox]]:text-xs [&_.cyms-form-actions]:gap-2 [&_.cyms-form-actions_button]:h-[34px] [&_.cyms-form-actions_button]:px-3 [&_.cyms-form-actions_button]:text-xs [&_.cyms-form-actions_button_svg]:h-3.5 [&_.cyms-form-actions_button_svg]:w-3.5 invoice-preview-modal" : "cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[480px] !gap-0 !p-0 inventory-edit-modal cyms-in-modal [--ring:195_90%_45%] [&_.cooling-form-layout>div:last-child_button[type=submit]]:bg-[#089bc1] [&_.cooling-form-layout>div:last-child_button[type=submit]]:text-white [&_.cooling-form-card_input:focus-visible]:outline-[#22b8dd] [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card_h3]:mb-3.5 [&_.cooling-form-card_h3]:text-[13px] [&_.cooling-form-card_.grid]:gap-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_input]:text-xs [&_.cooling-form-card_button[role=combobox]]:h-[33px] [&_.cooling-form-card_button[role=combobox]]:rounded-md [&_.cooling-form-card_button[role=combobox]]:border-slate-300 [&_.cooling-form-card_button[role=combobox]]:text-xs [&_.cyms-form-actions]:gap-2 [&_.cyms-form-actions_button]:h-[34px] [&_.cyms-form-actions_button]:px-3 [&_.cyms-form-actions_button]:text-xs [&_.cyms-form-actions_button_svg]:h-3.5 [&_.cyms-form-actions_button_svg]:w-3.5"}>
        <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]">
          <DialogTitle>{selected?.type === "invoice" ? "Invoice preview" : "Container report details"}</DialogTitle>
          <DialogDescription>{selected?.type === "invoice" ? "Preview the invoice before printing." : "Details from the selected report record."}</DialogDescription>
        </DialogHeader>
        {selected?.type === "invoice" ? <div className="invoice-preview-body [display:flex] [flex-direction:column] [gap:12px] [padding:16px]">
          {previewError ? <p role="alert">{previewError}</p> : previewInvoice ? <div style={{ position: "relative", height: "min(65vh, 560px)", overflow: "hidden" }}>
            <iframe title={`Invoice ${previewInvoice.invoiceNo}`} sandbox="" srcDoc={buildInvoiceHtml(previewInvoice, currency, yardSettings)} className="invoice-preview-frame [display:block] [width:100%] [height:min(60vh,_640px)] [border:1px_solid_#e2e8f0] [border-radius:8px] [background:#fff]" style={{ position: "absolute", top: 0, left: 0, width: "125%", height: "125%", transform: "scale(0.8)", transformOrigin: "top left" }} />
          </div> : <p>Loading invoice...</p>}
        </div> : selected && <div className="container-view-body [display:flex] [flex-direction:column] [gap:12px] [padding:16px]"><div className="container-view-summary [display:flex] [align-items:center] [gap:12px] [padding:14px] [border:1px_solid_#ccebf2] [border-radius:9px] [background:#eefaff]"><span className="container-view-icon [display:flex] [width:40px] [height:40px] [flex:none] [align-items:center] [justify-content:center] [border-radius:9px] [background:#d4f2f9] [color:#0891b2]"><Container size={20} /></span><div className="container-view-identity [&_span]:[font-size:10px] [&_span]:[font-weight:600] [&_span]:[letter-spacing:.05em] [&_span]:[color:#64748b] [&_strong]:[overflow-wrap:anywhere] [&_strong]:[font-size:15px] [&_strong]:[color:#0f172a] [display:flex] [min-width:0] [flex:1] [flex-direction:column] [gap:3px]"><span>CONTAINER NUMBER</span><strong>{selected.record.containerNo || "—"}</strong></div></div><section className="container-view-section [padding:14px] [border:1px_solid_#e2e8f0] [border-radius:9px] [background:#fff] [&_h3]:mb-3 [&_h3]:text-xs [&_h3]:font-semibold [&_h3]:text-slate-700"><h3>Record information</h3><dl className="container-view-grid [&_dt]:[margin-bottom:4px] [&_dt]:[font-size:11px] [&_dt]:[color:#64748b] [&_dd]:[overflow-wrap:anywhere] [&_dd]:[font-size:12px] [&_dd]:[font-weight:500] [&_dd]:[color:#0f172a] [display:grid] [grid-template-columns:repeat(2,_minmax(0,_1fr))] [gap:14px_20px] max-[360px]:grid-cols-1">{detailRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}</dl></section></div>}
      </DialogContent>
    </Dialog>
  </div>;
}
