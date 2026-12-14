import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as XLSX from "xlsx";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import api from "../../api/axios";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Badge } from "../../components/ui/badge";
import { useToast } from "../../hooks/use-toast";
import { printGatePassSlip } from "../../lib/printGatePass";
import { printWarehouseReport } from "../../lib/printWarehouseReport";
import {
  Download,
  Filter,
  Home,
  ChevronRight,
  CheckCircle2,
  Printer,
  Search,
  Boxes,
  ArrowUpFromLine,
  Clock,
  AlertTriangle,
  Package,
  Users,
  Truck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const pathLabels = {
  direct_to_store: "Path 1: Direct to Store",
  store_invoice_pickup: "Path 2: Store Invoice Pickup",
  outside_customer_pickup: "Path 3: Outside Pickup",
};

const toYMD = (d) => d.toISOString().slice(0, 10);

export default function WarehouseReports() {
  const { toast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [report, setReport] = useState({
    summary: {},
    items: [],
    outboundLogs: [],
    pendingDues: [],
    agingItems: [],
    itemSummary: [],
    customerSummary: [],
    lorrySummary: [],
  });
  const [expandedCustomer, setExpandedCustomer] = useState(null);
  const [expandedLorry, setExpandedLorry] = useState(null);
  const [tab, setTab] = useState("outbound");
  const [preset, setPreset] = useState("all");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    from: "",
    to: "",
    owner_type: "all",
    outbound_path: "all",
    payment_status: "all",
    customer_id: "",
  });

  const loadReport = (f = filters) => {
    api
      .get("/warehouse/reports", { params: f })
      .then((res) => setReport(res.data))
      .catch(console.error);
  };

  useEffect(() => {
    api.get("/warehouse/customers").then((res) => setCustomers(res.data)).catch(console.error);
    loadReport();
  }, []);

  const applyPreset = (key) => {
    setPreset(key);
    const now = new Date();
    let from = "";
    let to = toYMD(now);

    if (key === "today") {
      from = toYMD(now);
    } else if (key === "yesterday") {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      from = toYMD(y);
      to = toYMD(y);
    } else if (key === "week") {
      const w = new Date(now);
      w.setDate(w.getDate() - 6);
      from = toYMD(w);
    } else if (key === "month") {
      from = toYMD(new Date(now.getFullYear(), now.getMonth(), 1));
    } else if (key === "last_month") {
      from = toYMD(new Date(now.getFullYear(), now.getMonth() - 1, 1));
      to = toYMD(new Date(now.getFullYear(), now.getMonth(), 0));
    } else {
      from = "";
      to = "";
    }

    const next = { ...filters, from, to };
    setFilters(next);
    loadReport(next);
  };

  const handleFilter = (e) => {
    e.preventDefault();
    setPreset("custom");
    loadReport(filters);
  };

  const handleMarkPaid = async (id) => {
    try {
      await api.patch(`/warehouse/outbound/${id}/pay`, { payment_method: "Cash" });
      toast({ title: "Paid", description: "Marked outside storage bill as Paid" });
      loadReport(filters);
    } catch {
      toast({ title: "Error", description: "Failed to update payment", variant: "destructive" });
    }
  };

  const matchesSearch = (obj) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return JSON.stringify(obj).toLowerCase().includes(q);
  };

  const outboundLogs = (report.outboundLogs || []).filter(matchesSearch);
  const inboundItems = (report.items || []).filter(matchesSearch);
  const pendingDues = (report.pendingDues || []).filter(matchesSearch);
  const agingItems = (report.agingItems || []).filter(matchesSearch);
  const itemSummary = (report.itemSummary || []).filter(matchesSearch);
  const customerSummary = (report.customerSummary || []).filter(matchesSearch);
  const lorrySummary = (report.lorrySummary || []).filter(matchesSearch);

  const outboundChargeTotal = outboundLogs.reduce((s, o) => s + Number(o.total_storage_charge || 0), 0);
  const pendingDuesTotal = pendingDues.reduce((s, o) => s + Number(o.total_storage_charge || 0), 0);

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        outboundLogs.map((o) => ({
          Date: String(o.out_date).slice(0, 10),
          BatchCode: o.batch_code,
          Item: o.item_name,
          Customer: o.customer_name || "Own Store",
          Path: pathLabels[o.outbound_path] || o.outbound_path,
          QtyOut: `${o.quantity_out} ${o.unit}`,
          GatePass: o.pass_no || "-",
          InvoiceNo: o.invoice_no || "-",
          DaysStored: o.days_stored || 0,
          Charge: Number(o.total_storage_charge || 0),
          Payment: o.payment_status || "-",
        }))
      ),
      "Outbound Logs"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        inboundItems.map((i) => ({
          InDate: String(i.in_date).slice(0, 10),
          BatchCode: i.batch_code,
          TokenNo: i.token_no || "-",
          Owner: i.owner_type === "internal" ? "Own Store" : i.customer_name || "Outside",
          Item: i.item_name,
          Room: i.storage_location || "-",
          QtyIn: `${i.quantity} ${i.unit}`,
          Remaining: `${i.remaining_quantity} ${i.unit}`,
          Status: i.status,
        }))
      ),
      "Inbound Cooling"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        pendingDues.map((p) => ({
          OutDate: String(p.out_date).slice(0, 10),
          Customer: p.customer_name || "-",
          Phone: p.customer_phone || "-",
          Item: p.item_name,
          Days: p.days_stored,
          PendingAmount: Number(p.total_storage_charge || 0),
        }))
      ),
      "Pending Dues"
    );
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(itemSummary), "Item Summary");
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        customerSummary.map((c) => ({
          Customer: c.customer_name,
          Phone: c.customer_phone,
          Batches: c.total_batches,
          StockCameIN: c.total_in,
          StockGoneOUT: c.total_out,
          StillRemaining: c.total_remaining,
          TotalCharge: c.total_charges,
          Paid: c.paid_charges,
          PendingDue: c.pending_charges,
          LastIN: c.last_in_date ? String(c.last_in_date).slice(0, 10) : "-",
          LastOUT: c.last_out_date ? String(c.last_out_date).slice(0, 10) : "-",
        }))
      ),
      "Customer History"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        lorrySummary.map((l) => ({
          LorryNo: l.lorry_no,
          TotalTrips: l.total_trips,
          InTrips: l.in_trips,
          OutTrips: l.out_trips,
          TotalInQty: l.total_in_qty,
          TotalOutQty: l.total_out_qty,
          Drivers: l.drivers.join(", "),
          Customers: l.customers.join(", "),
          LastActivity: l.last_activity_date ? String(l.last_activity_date).slice(0, 10) : "-",
        }))
      ),
      "Lorry Report"
    );
    XLSX.writeFile(wb, `Warehouse_Report_${toYMD(new Date())}.xlsx`);
  };

  const handlePrintPdf = () => {
    const s = report.summary || {};
    const summaryCards = [
      { label: "Batches IN", value: s.totalBatchesIn ?? 0 },
      { label: "Active in Cooling", value: s.activeBatchesInCooling ?? 0 },
      { label: "Paid Revenue", value: `Rs. ${Number(s.totalOutsidePaid || 0).toFixed(2)}` },
      { label: "Pending Dues", value: `Rs. ${Number(s.totalOutsidePending || 0).toFixed(2)}` },
    ];

    if (tab === "outbound") {
      printWarehouseReport({
        title: "Outbound Movements Report",
        filters,
        summaryCards,
        columns: ["Date", "Batch / Item", "Customer", "Path", "Qty Out", "Pass / Inv", "Slab Charge", "Payment"],
        rows: outboundLogs.map((o) => [
          String(o.out_date).slice(0, 10),
          `${o.item_name} (${o.batch_code})`,
          o.customer_name || "Own Store",
          pathLabels[o.outbound_path] || o.outbound_path,
          `${o.quantity_out} ${o.unit}`,
          o.pass_no || o.invoice_no || "—",
          o.outbound_path === "outside_customer_pickup" ? `Rs. ${Number(o.total_storage_charge).toFixed(2)}` : "—",
          o.outbound_path === "outside_customer_pickup" ? o.payment_status : "—",
        ]),
        footerText: `Total Outside Slab Charge: Rs. ${outboundChargeTotal.toFixed(2)}`,
      });
    } else if (tab === "inbound") {
      printWarehouseReport({
        title: "Cooling Store IN Report",
        filters,
        summaryCards,
        columns: ["IN Date", "Batch / Token", "Owner", "Item", "Room", "Remaining / Total", "Status"],
        rows: inboundItems.map((i) => [
          String(i.in_date).slice(0, 10),
          `${i.batch_code}${i.token_no ? ` / ${i.token_no}` : ""}`,
          i.owner_type === "internal" ? "Own Store" : i.customer_name || "Outside",
          i.item_name,
          i.storage_location || "—",
          `${i.remaining_quantity} / ${i.quantity} ${i.unit}`,
          i.status,
        ]),
      });
    } else if (tab === "dues") {
      printWarehouseReport({
        title: "Outside Customer Pending Dues",
        filters,
        summaryCards,
        columns: ["Out Date", "Customer", "Phone", "Item / Batch", "Days", "Gate Pass", "Amount Due"],
        rows: pendingDues.map((p) => [
          String(p.out_date).slice(0, 10),
          p.customer_name || "—",
          p.customer_phone || "—",
          `${p.item_name} (${p.batch_code})`,
          `${p.days_stored} d`,
          p.pass_no || "—",
          `Rs. ${Number(p.total_storage_charge || 0).toFixed(2)}`,
        ]),
        footerText: `Total Pending Dues: Rs. ${pendingDuesTotal.toFixed(2)}`,
      });
    } else if (tab === "aging") {
      printWarehouseReport({
        title: "Active Cooling Stock Aging Report",
        filters,
        summaryCards,
        columns: ["IN Date", "Batch", "Owner", "Item", "Room", "Remaining", "Days in Cooling", "Slab"],
        rows: agingItems.map((a) => [
          String(a.in_date).slice(0, 10),
          a.batch_code,
          a.owner_type === "internal" ? "Own Store" : a.customer_name || "Outside",
          a.item_name,
          a.storage_location || "—",
          `${a.remaining_quantity} ${a.unit}`,
          `${a.days_in_cooling} days`,
          a.slabBucket,
        ]),
      });
    } else if (tab === "customers") {
      printWarehouseReport({
        title: "Customer-Wise Full Stock History",
        filters,
        summaryCards,
        columns: ["Customer", "Phone", "Batches", "Came IN", "Gone OUT", "Still Remaining", "Pending Due"],
        rows: customerSummary.map((c) => [
          c.customer_name,
          c.customer_phone,
          c.total_batches,
          c.total_in.toFixed(2),
          c.total_out.toFixed(2),
          c.total_remaining.toFixed(2),
          `Rs. ${Number(c.pending_charges || 0).toFixed(2)}`,
        ]),
      });
    } else if (tab === "lorries") {
      printWarehouseReport({
        title: "Lorry-Wise Movement Report",
        filters,
        summaryCards,
        columns: ["Lorry No", "Trips", "IN Trips (Qty)", "OUT Trips (Qty)", "Drivers", "Customers", "Last Activity"],
        rows: lorrySummary.map((l) => [
          l.lorry_no,
          l.total_trips,
          `${l.in_trips} (${l.total_in_qty.toFixed(2)})`,
          `${l.out_trips} (${l.total_out_qty.toFixed(2)})`,
          l.drivers.join(", ") || "—",
          l.customers.join(", ") || "—",
          l.last_activity_date ? String(l.last_activity_date).slice(0, 10) : "—",
        ]),
      });
    } else {
      printWarehouseReport({
        title: "Item-Wise Stock Summary",
        filters,
        summaryCards,
        columns: ["Item Name", "Unit", "Batches", "Total IN", "Total OUT", "Current Balance"],
        rows: itemSummary.map((r) => [r.item_name, r.unit, r.batches, r.total_in, r.total_out, r.remaining]),
      });
    }
  };

  const s = report.summary || {};

  return (
    <WarehouseLayout>
      <div className="warehouse-reports [&_.warehouse-report-action]:!border-slate-900 [&_.warehouse-report-action]:!bg-slate-900 [&_.warehouse-report-action]:!text-white [&_.report-tab-active]:!border-slate-900 [&_.report-tab-active]:!bg-slate-900 [&_.report-tab-active]:!text-white [&_.warehouse-report-filters_button[type=submit]]:!border-slate-900 [&_.warehouse-report-filters_button[type=submit]]:!bg-slate-900 [&_.warehouse-report-filters_button[type=submit]]:!text-white [&_.warehouse-report-action:hover]:!bg-[#26324a] [&_.report-tab-active:hover]:!bg-[#26324a] [&_.warehouse-report-filters_button[type=submit]:hover]:!bg-[#26324a] [&_.warehouse-report-tabs_button[aria-pressed=true]]:!border-violet-500 [&_.warehouse-report-tabs_button[aria-pressed=true]]:!bg-violet-50 [&_.warehouse-report-tabs_button[aria-pressed=true]]:!text-violet-700 [&_.warehouse-report-filters]:[padding:18px_20px] [&_.warehouse-report-filters]:[border-color:#e2e8f0] [&_.warehouse-report-filters]:[background:#fff] [&_.warehouse-report-filters_select]:[min-width:0] [&_.warehouse-report-filters_select]:[border-color:#cbd5e1] [&_.warehouse-report-filters_select]:[background-color:#fff] [&_.warehouse-report-filters_select]:[font-size:12px] [&_.warehouse-report-tabs]:[padding:14px_16px] [&_.warehouse-report-tabs]:[border:1px_solid_#e2e8f0] [&_.warehouse-report-tabs]:[border-radius:10px] [&_.warehouse-report-tabs]:[background:#fff] [&_.warehouse-report-tabs_button]:[border:1px_solid_#e2e8f0] [&_.warehouse-report-tabs_button]:[border-radius:9999px] [&_.warehouse-report-tabs_button]:[background:#fff] [&_.warehouse-report-tabs_button]:[color:#334155] [&_.warehouse-report-tabs_button]:[font-size:11px] [&_.warehouse-report-tabs_button:hover]:[border-color:#cbd5e1] [&_.warehouse-report-tabs_button:hover]:[background:#f8fafc] [&_.warehouse-report-tabs_button:hover]:[color:#0f172a] [&_.warehouse-report-tabs_button:focus-visible]:[outline:2px_solid_#8b5cf6] [&_.warehouse-report-tabs_button:focus-visible]:[outline-offset:2px] [&_table]:[min-width:800px] [&_table]:[font-size:12px] [&_table_thead]:[background:#1e293b] [&_table_thead]:[color:#f8fafc] [&_table_thead_th]:[padding:10px_12px] [&_table_thead_th]:[border-color:#e2e8f0] [&_table_thead_th]:[font-size:10px] [&_table_tbody_td]:[padding:10px_12px] [&_table_tbody_td]:[border-color:#e2e8f0] [&_table_tbody_tr:hover]:[background:#f8fafc] mx-auto max-w-7xl flex flex-col gap-3 [&_.warehouse-report-filters_select]:appearance-none [&_.warehouse-report-filters_select]:pr-7 [&_.warehouse-report-filters_select]:bg-no-repeat [&_.warehouse-report-filters_select]:[background-position:right_8px_center] [&_.warehouse-report-filters_select]:[background-image:url(data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2364758b%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E)]">
        {/* Compact Header */}
        <div className="incoming-header !border-l-4 !border-l-violet-500 [padding:16px_20px] [border:1px_solid_#e2e8f0] [border-left:4px_solid_#8b5cf6] [border-radius:12px] [background:#fff] [box-shadow:0_1px_3px_rgb(15_23_42_/_6%)] [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:leading-[1.3] [&_h1]:text-slate-900 [&_p]:mt-[3px] [&_p]:text-xs [&_p]:text-slate-500 [&_.incoming-register-button]:h-[34px] [&_.incoming-register-button]:bg-slate-900 [&_.incoming-register-button]:px-3 [&_.incoming-register-button]:text-xs [&_.incoming-register-button]:text-white [&_.incoming-register-button]:shadow-[0_2px_4px_rgb(15_23_42_/_12%)] [&_.incoming-register-button:hover]:bg-[#26324a]">
          <div className="incoming-header-row [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:14px]">
          <div>
            <nav aria-label="Breadcrumb" className="incoming-breadcrumb [display:flex] [align-items:center] [gap:8px] [margin-bottom:7px] [font-size:11px] [font-weight:500] [color:#64748b] [&_a]:text-slate-400 [&_a:hover]:text-violet-600"><Link to="/warehouse/dashboard" aria-label="Warehouse dashboard"><Home size={16} /></Link><ChevronRight size={14} /><span>Reports</span></nav>
            <h1>Cooling Warehouse Reports</h1>
            <p>View operational, financial and customer reports.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handlePrintPdf}
              className="warehouse-report-action gap-1.5 h-8 text-xs"
            >
              <Printer className="w-3.5 h-3.5" /> Print / PDF
            </Button>
            <Button
              size="sm"
              onClick={handleExportExcel}
              className="warehouse-report-action gap-1.5 h-8 text-xs"
            >
              <Download className="w-3.5 h-3.5" /> Export Excel
            </Button>
          </div>
          </div>
        </div>

        {/* Compact Quick Date Presets + Search + Filters */}
        <div className="warehouse-report-filters bg-card border rounded-xl p-3.5 space-y-2.5 shadow-sm shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground mr-1">Range:</span>
              {[
                { key: "today", label: "Today" },
                { key: "yesterday", label: "Yesterday" },
                { key: "week", label: "Last 7 Days" },
                { key: "month", label: "This Month" },
                { key: "last_month", label: "Last Month" },
                { key: "all", label: "All Time" },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => applyPreset(p.key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                    preset === p.key
                      ? "bg-slate-900 text-white shadow-sm"
                      : "bg-white border border-slate-200 hover:bg-slate-50 text-foreground"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Quick search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8 text-xs"
              />
            </div>
          </div>

          <form onSubmit={handleFilter} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 items-end pt-2 border-t">
            <div>
              <Label className="text-[11px] text-muted-foreground">From Date</Label>
              <Input type="date" className="h-8 text-xs" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">To Date</Label>
              <Input type="date" className="h-8 text-xs" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">Owner Type</Label>
              <select
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={filters.owner_type}
                onChange={(e) => setFilters({ ...filters, owner_type: e.target.value })}
              >
                <option value="all">All Owners</option>
                <option value="internal">Own Store Stock</option>
                <option value="outside">Outside Customers</option>
              </select>
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">Outbound Path</Label>
              <select
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={filters.outbound_path}
                onChange={(e) => setFilters({ ...filters, outbound_path: e.target.value })}
              >
                <option value="all">All 3 Paths</option>
                <option value="direct_to_store">Path 1: Direct to Store</option>
                <option value="store_invoice_pickup">Path 2: Store Invoice</option>
                <option value="outside_customer_pickup">Path 3: Outside Pickup</option>
              </select>
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">Payment</Label>
              <select
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={filters.payment_status}
                onChange={(e) => setFilters({ ...filters, payment_status: e.target.value })}
              >
                <option value="all">All Payments</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending Dues</option>
              </select>
            </div>
            <div>
              <Label className="text-[11px] text-muted-foreground">Outside Customer</Label>
              <select
                className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={filters.customer_id}
                onChange={(e) => setFilters({ ...filters, customer_id: e.target.value })}
              >
                <option value="">All Customers</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" size="sm" className="gap-1.5 h-8 text-xs">
              <Filter className="w-3.5 h-3.5" /> Apply
            </Button>
          </form>
        </div>

        {/* Report Tabs */}
        <div className="warehouse-report-tabs flex flex-wrap gap-1.5 shrink-0">
          {[
            { id: "outbound", label: `Outbound (3 Paths) (${outboundLogs.length})`, icon: ArrowUpFromLine },
            { id: "inbound", label: `Cooling IN (${inboundItems.length})`, icon: Boxes },
            { id: "dues", label: `Pending Dues (${pendingDues.length})`, icon: AlertTriangle },
            { id: "aging", label: `Aging & Overdue (${agingItems.length})`, icon: Clock },
            { id: "items", label: `Item Summary (${itemSummary.length})`, icon: Package },
            { id: "customers", label: `Customer History (${customerSummary.length})`, icon: Users },
            { id: "lorries", label: `Lorry Report (${lorrySummary.length})`, icon: Truck },
          ].map((t) => (
            <Button
              key={t.id}
              size="sm"
              variant={tab === t.id ? "default" : "outline"}
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={`gap-1.5 h-8 text-xs ${tab === t.id ? "report-tab-active" : ""}`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </Button>
          ))}
        </div>

        {/* Full-Height Scrollable Table Container */}
        <div className="flex-1 min-h-[380px] bg-card border rounded-xl overflow-hidden shadow-sm flex flex-col">

        {/* TAB 1: OUTBOUND */}
        {tab === "outbound" && (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider sticky top-0 z-10 [&_th]:border [&_th]:border-slate-700">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Batch / Item</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Path</th>
                    <th className="py-3 px-4">Qty Out</th>
                    <th className="py-3 px-4">Gate Pass / Inv</th>
                    <th className="py-3 px-4 text-right">Slab Charge</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="[&_td]:border [&_td]:border-slate-200">
                  {outboundLogs.map((o) => (
                    <tr key={o.id} className="even:bg-slate-50/60 hover:bg-violet-50/40 transition-colors">
                      <td className="py-3 px-4">{String(o.out_date).slice(0, 10)}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{o.item_name}</div>
                        <div className="text-xs text-muted-foreground">{o.batch_code}</div>
                      </td>
                      <td className="py-3 px-4">{o.customer_name || "Own Store"}</td>
                      <td className="py-3 px-4">{pathLabels[o.outbound_path] || o.outbound_path}</td>
                      <td className="py-3 px-4">
                        {o.quantity_out} {o.unit}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {o.pass_no || "—"} {o.invoice_no ? `• Inv: ${o.invoice_no}` : ""}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold">
                        {o.outbound_path === "outside_customer_pickup"
                          ? `Rs. ${Number(o.total_storage_charge).toFixed(2)} (${o.days_stored}d)`
                          : "—"}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        {o.pass_no && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              printGatePassSlip({
                                pass_no: o.pass_no,
                                pass_type: o.pass_type,
                                batch_code: o.batch_code,
                                item_name: o.item_name,
                                quantity_moved: o.quantity_moved || o.quantity_out,
                                unit: o.unit,
                                customer_name: o.customer_name,
                                customer_phone: o.customer_phone,
                                invoice_ref: o.invoice_ref || o.invoice_no,
                                lorry_no: o.lorry_no,
                                person_name: o.person_name,
                                person_id_no: o.person_id_no,
                                slab_days: o.slab_days || o.days_stored,
                                slab_amount: o.slab_amount || o.total_storage_charge,
                                payment_method: o.payment_method,
                                payment_status: o.payment_status,
                                status: o.pass_status || "active",
                              })
                            }
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </Button>
                        )}
                        {o.outbound_path === "outside_customer_pickup" &&
                          (o.payment_status === "pending" ? (
                            <Button size="sm" variant="outline" onClick={() => handleMarkPaid(o.id)} className="gap-1 text-xs h-7">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Mark Paid
                            </Button>
                          ) : (
                            <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">
                              Paid {o.payment_method ? `(${o.payment_method})` : ""}
                            </Badge>
                          ))}
                      </td>
                    </tr>
                  ))}
                  {outboundLogs.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-muted-foreground">
                        No outbound logs match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
                {outboundLogs.length > 0 && (
                  <tfoot className="bg-muted/40 border-t font-bold">
                    <tr>
                      <td colSpan={6} className="py-3 px-4 text-right">
                        Grand Total (Outside Slab Charges):
                      </td>
                      <td className="py-3 px-4 text-right text-amber-700">
                        Rs. {outboundChargeTotal.toFixed(2)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
        )}

        {/* TAB 2: INBOUND */}
        {tab === "inbound" && (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider sticky top-0 z-10 [&_th]:border [&_th]:border-slate-700">
                  <tr>
                    <th className="py-3 px-4">IN Date</th>
                    <th className="py-3 px-4">Batch / Token</th>
                    <th className="py-3 px-4">Owner</th>
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4">Room / Temp</th>
                    <th className="py-3 px-4">Remaining / Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="[&_td]:border [&_td]:border-slate-200">
                  {inboundItems.map((i) => (
                    <tr key={i.id} className="even:bg-slate-50/60 hover:bg-violet-50/40 transition-colors">
                      <td className="py-3 px-4">{String(i.in_date).slice(0, 10)}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{i.batch_code}</div>
                        {i.token_no && <div className="text-xs text-amber-600">{i.token_no}</div>}
                      </td>
                      <td className="py-3 px-4">
                        {i.owner_type === "internal" ? "Own Store" : i.customer_name || "Outside"}
                      </td>
                      <td className="py-3 px-4">{i.item_name}</td>
                      <td className="py-3 px-4">
                        {i.storage_location || "—"} <span className="text-xs text-muted-foreground">({i.storage_temp || "—"})</span>
                      </td>
                      <td className="py-3 px-4">
                        {i.remaining_quantity} / {i.quantity} {i.unit}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`warehouse-report-status inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 ${i.status === "out" ? "warehouse-report-status-complete !border-slate-200 !bg-slate-50 !text-slate-600" : ""}`}>{i.status === "in_store" ? "In Cooling" : i.status === "partial_out" ? "Partial Out" : i.status === "out" ? "Completed Out" : i.status}</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          title="Print token / batch slip"
                          onClick={() =>
                            printGatePassSlip({
                              pass_no: i.token_no || i.batch_code,
                              pass_type: "in",
                              batch_code: i.batch_code,
                              item_name: i.item_name,
                              quantity_moved: i.quantity,
                              unit: i.unit,
                              customer_name: i.customer_name || "Own Store",
                              customer_phone: i.customer_phone,
                              lorry_no: i.lorry_no,
                              person_name: i.driver_name || "Storekeeper",
                              issued_at: i.in_date,
                              status: i.status,
                            })
                          }
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {inboundItems.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-muted-foreground">
                        No inbound items match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
        )}

        {/* TAB 3: PENDING DUES */}
        {tab === "dues" && (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider sticky top-0 z-10 [&_th]:border [&_th]:border-slate-700">
                  <tr>
                    <th className="py-3 px-4">Out Date</th>
                    <th className="py-3 px-4">Outside Customer</th>
                    <th className="py-3 px-4">Item / Batch</th>
                    <th className="py-3 px-4">Days Stored</th>
                    <th className="py-3 px-4">Gate Pass</th>
                    <th className="py-3 px-4 text-right">Pending Amount</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="[&_td]:border [&_td]:border-slate-200">
                  {pendingDues.map((p) => (
                    <tr key={p.id} className="even:bg-slate-50/60 hover:bg-violet-50/40 transition-colors">
                      <td className="py-3 px-4">{String(p.out_date).slice(0, 10)}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold">{p.customer_name || "—"}</div>
                        <div className="text-xs text-muted-foreground">{p.customer_phone || ""}</div>
                      </td>
                      <td className="py-3 px-4">
                        {p.item_name} <span className="text-xs text-muted-foreground">({p.batch_code})</span>
                      </td>
                      <td className="py-3 px-4">{p.days_stored} days</td>
                      <td className="py-3 px-4">{p.pass_no || "—"}</td>
                      <td className="py-3 px-4 text-right font-bold text-rose-600">
                        Rs. {Number(p.total_storage_charge || 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button size="sm" variant="outline" onClick={() => handleMarkPaid(p.id)} className="gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Mark Paid
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {pendingDues.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground">
                        No pending outside customer dues.
                      </td>
                    </tr>
                  )}
                </tbody>
                {pendingDues.length > 0 && (
                  <tfoot className="bg-rose-50/50 border-t font-bold">
                    <tr>
                      <td colSpan={5} className="py-3 px-4 text-right">
                        Total Pending Dues:
                      </td>
                      <td className="py-3 px-4 text-right text-rose-700">Rs. {pendingDuesTotal.toFixed(2)}</td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
        )}

        {/* TAB 4: AGING & OVERDUE */}
        {tab === "aging" && (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider sticky top-0 z-10 [&_th]:border [&_th]:border-slate-700">
                  <tr>
                    <th className="py-3 px-4">IN Date</th>
                    <th className="py-3 px-4">Batch / Item</th>
                    <th className="py-3 px-4">Owner</th>
                    <th className="py-3 px-4">Room</th>
                    <th className="py-3 px-4">Remaining Qty</th>
                    <th className="py-3 px-4">Days in Cooling</th>
                    <th className="py-3 px-4">Slab Bucket</th>
                  </tr>
                </thead>
                <tbody className="[&_td]:border [&_td]:border-slate-200">
                  {agingItems.map((a) => (
                    <tr key={a.id} className="even:bg-slate-50/60 hover:bg-violet-50/40 transition-colors">
                      <td className="py-3 px-4">{String(a.in_date).slice(0, 10)}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{a.item_name}</div>
                        <div className="text-xs text-muted-foreground">{a.batch_code}</div>
                      </td>
                      <td className="py-3 px-4">
                        {a.owner_type === "internal" ? "Own Store" : a.customer_name || "Outside"}
                      </td>
                      <td className="py-3 px-4">{a.storage_location || "—"}</td>
                      <td className="py-3 px-4 font-medium">
                        {a.remaining_quantity} {a.unit}
                      </td>
                      <td className="py-3 px-4 font-semibold">{a.days_in_cooling} days</td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            a.slabBucket === "31+ Days"
                              ? "destructive"
                              : a.slabBucket === "16-30 Days"
                              ? "secondary"
                              : "default"
                          }
                        >
                          {a.slabBucket}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {agingItems.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground">
                        No active items in cooling.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
        )}

        {/* TAB 5: ITEM-WISE SUMMARY */}
        {tab === "items" && (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider sticky top-0 z-10 [&_th]:border [&_th]:border-slate-700">
                  <tr>
                    <th className="py-3 px-4">Item Name</th>
                    <th className="py-3 px-4">Unit</th>
                    <th className="py-3 px-4">Batches</th>
                    <th className="py-3 px-4 text-right">Total IN</th>
                    <th className="py-3 px-4 text-right">Total OUT</th>
                    <th className="py-3 px-4 text-right">Current Balance</th>
                  </tr>
                </thead>
                <tbody className="[&_td]:border [&_td]:border-slate-200">
                  {itemSummary.map((r, idx) => (
                    <tr key={idx} className="even:bg-slate-50/60 hover:bg-violet-50/40 transition-colors">
                      <td className="py-3 px-4 font-semibold">{r.item_name}</td>
                      <td className="py-3 px-4">{r.unit}</td>
                      <td className="py-3 px-4">{r.batches}</td>
                      <td className="py-3 px-4 text-right">{r.total_in.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right">{r.total_out.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-bold text-violet-700">{r.remaining.toFixed(2)}</td>
                    </tr>
                  ))}
                  {itemSummary.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        No item summary data found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
        )}

        {/* TAB 6: CUSTOMER-WISE FULL STOCK HISTORY */}
        {tab === "customers" && (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider sticky top-0 z-10 [&_th]:border [&_th]:border-slate-700">
                <tr>
                  <th className="py-3 px-4 w-8" />
                  <th className="py-3 px-4">Customer / Owner</th>
                  <th className="py-3 px-4 text-center">Batches</th>
                  <th className="py-3 px-4 text-right">Stock Came IN</th>
                  <th className="py-3 px-4 text-right">Gone OUT</th>
                  <th className="py-3 px-4 text-right">Still Remaining</th>
                  <th className="py-3 px-4">Last IN / OUT</th>
                  <th className="py-3 px-4 text-right">Charges / Due</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border [&_td]:border-slate-200">
                {customerSummary.map((c) => {
                  const isOpen = expandedCustomer === c.customer_key;
                  return (
                    <>
                      <tr
                        key={c.customer_key}
                        onClick={() => setExpandedCustomer(isOpen ? null : c.customer_key)}
                        className="cursor-pointer even:bg-slate-50/60 hover:bg-violet-50/50 transition-colors"
                      >
                        <td className="py-3 px-3 text-center text-slate-500">
                          {isOpen ? <ChevronUp className="w-4 h-4 inline" /> : <ChevronDown className="w-4 h-4 inline" />}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{c.customer_name}</div>
                          <div className="text-xs text-muted-foreground">{c.customer_phone}</div>
                        </td>
                        <td className="py-3 px-4 text-center font-medium">{c.total_batches}</td>
                        <td className="py-3 px-4 text-right font-medium text-slate-800">{c.total_in.toFixed(2)}</td>
                        <td className="py-3 px-4 text-right font-medium text-emerald-700">{c.total_out.toFixed(2)}</td>
                        <td className="py-3 px-4 text-right font-bold text-amber-700">{c.total_remaining.toFixed(2)}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          <div>IN: {c.last_in_date ? String(c.last_in_date).slice(0, 10) : "—"}</div>
                          <div>OUT: {c.last_out_date ? String(c.last_out_date).slice(0, 10) : "—"}</div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="font-semibold">Rs. {c.total_charges.toFixed(2)}</div>
                          {c.pending_charges > 0 && (
                            <div className="text-xs font-semibold text-rose-600">Due: Rs. {c.pending_charges.toFixed(2)}</div>
                          )}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr key={`${c.customer_key}-detail`} className="bg-slate-50/90">
                          <td colSpan={8} className="p-4">
                            <div className="space-y-3">
                              <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                Full Batch &amp; Movement History — {c.customer_name}
                              </div>
                              {c.batches.map((b) => (
                                <div key={b.id} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-bold text-slate-900">{b.item_name}</span>
                                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px]">{b.batch_code}</span>
                                      <span className="text-slate-500">IN: {String(b.in_date).slice(0, 10)}</span>
                                      {b.lorry_no && <span className="text-slate-600">• Lorry: <strong>{b.lorry_no}</strong></span>}
                                      {b.storage_location && <span className="text-slate-500">• Room: {b.storage_location}</span>}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3">
                                      <span>Came IN: <strong>{b.qty_in} {b.unit}</strong></span>
                                      <span className="text-emerald-700">Gone OUT: <strong>{b.qty_out} {b.unit}</strong></span>
                                      <span className="text-amber-700">Need to Go: <strong>{b.qty_remaining} {b.unit}</strong></span>
                                      <Badge variant="outline" className="text-[10px]">{b.status}</Badge>
                                    </div>
                                  </div>
                                  {b.out_history.length > 0 ? (
                                    <div className="border-t border-slate-100 pt-2 pl-3 space-y-1">
                                      {b.out_history.map((o) => (
                                        <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                                          <div>
                                            <span className="font-semibold text-emerald-700">OUT</span> on {String(o.out_date).slice(0, 10)} •{" "}
                                            <strong>{o.quantity_taken} {b.unit}</strong> ({pathLabels[o.outbound_path] || o.outbound_path})
                                          </div>
                                          <div>
                                            {o.lorry_no && <span>Lorry: <strong>{o.lorry_no}</strong> • </span>}
                                            {o.person_name && <span>Person: {o.person_name} • </span>}
                                            {o.pass_no && <span>Pass: {o.pass_no}</span>}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="text-[11px] text-slate-400 pl-3">No outbound dispatches yet — full stock still in cooling store.</div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
                {customerSummary.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted-foreground">
                      No customer stock history found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 7: LORRY-WISE REPORT */}
        {tab === "lorries" && (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider sticky top-0 z-10 [&_th]:border [&_th]:border-slate-700">
                <tr>
                  <th className="py-3 px-4 w-8" />
                  <th className="py-3 px-4">Lorry / Vehicle No</th>
                  <th className="py-3 px-4 text-center">Total Trips</th>
                  <th className="py-3 px-4 text-right">IN Trips (Qty)</th>
                  <th className="py-3 px-4 text-right">OUT Trips (Qty)</th>
                  <th className="py-3 px-4">Drivers / Persons</th>
                  <th className="py-3 px-4">Customers</th>
                  <th className="py-3 px-4">Last Activity</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border [&_td]:border-slate-200">
                {lorrySummary.map((l) => {
                  const isOpen = expandedLorry === l.lorry_no;
                  return (
                    <>
                      <tr
                        key={l.lorry_no}
                        onClick={() => setExpandedLorry(isOpen ? null : l.lorry_no)}
                        className="cursor-pointer even:bg-slate-50/60 hover:bg-violet-50/50 transition-colors"
                      >
                        <td className="py-3 px-3 text-center text-slate-500">
                          {isOpen ? <ChevronUp className="w-4 h-4 inline" /> : <ChevronDown className="w-4 h-4 inline" />}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">{l.lorry_no}</td>
                        <td className="py-3 px-4 text-center font-medium">{l.total_trips}</td>
                        <td className="py-3 px-4 text-right text-violet-700 font-medium">
                          {l.in_trips} ({l.total_in_qty.toFixed(2)})
                        </td>
                        <td className="py-3 px-4 text-right text-emerald-700 font-medium">
                          {l.out_trips} ({l.total_out_qty.toFixed(2)})
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">{l.drivers.join(", ") || "—"}</td>
                        <td className="py-3 px-4 text-xs text-slate-700">{l.customers.join(", ") || "—"}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {l.last_activity_date ? String(l.last_activity_date).slice(0, 10) : "—"}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr key={`${l.lorry_no}-detail`} className="bg-slate-50/90">
                          <td colSpan={8} className="p-4">
                            <div className="space-y-2">
                              <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                All Trips for {l.lorry_no}
                              </div>
                              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                                <table className="w-full text-xs text-left">
                                  <thead className="bg-slate-100 text-slate-700">
                                    <tr>
                                      <th className="py-2 px-3">Date</th>
                                      <th className="py-2 px-3">Type</th>
                                      <th className="py-2 px-3">Item / Batch</th>
                                      <th className="py-2 px-3">Customer</th>
                                      <th className="py-2 px-3">Driver / Person</th>
                                      <th className="py-2 px-3">Pass No</th>
                                      <th className="py-2 px-3 text-right">Quantity</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {l.movements.map((m, idx) => (
                                      <tr key={idx}>
                                        <td className="py-2 px-3">{String(m.date).slice(0, 10)}</td>
                                        <td className="py-2 px-3">
                                          <Badge variant={m.direction === "IN" ? "secondary" : "default"} className="text-[10px]">
                                            {m.direction}
                                          </Badge>
                                        </td>
                                        <td className="py-2 px-3 font-medium">
                                          {m.item_name} <span className="text-slate-400">({m.batch_code})</span>
                                        </td>
                                        <td className="py-2 px-3">{m.customer_name}</td>
                                        <td className="py-2 px-3">{m.driver_name}</td>
                                        <td className="py-2 px-3">{m.pass_no}</td>
                                        <td className="py-2 px-3 text-right font-semibold">{m.quantity} {m.unit}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
                {lorrySummary.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted-foreground">
                      No lorry movements recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </div>
    </WarehouseLayout>
  );
}
