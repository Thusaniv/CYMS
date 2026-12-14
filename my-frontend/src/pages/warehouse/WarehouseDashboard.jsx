import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import api from "../../api/axios";
import { Button } from "../../components/ui/button";
import {
  Boxes,
  Store,
  Users,
  TicketCheck,
  Banknote,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  BarChart3,
  Home,
  ChevronRight,
  TrendingUp,
  Clock,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

const pathMeta = {
  direct_to_store: {
    label: "Path 1 • Store",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
  },
  store_invoice_pickup: {
    label: "Path 2 • Invoice",
    badge: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  outside_customer_pickup: {
    label: "Path 3 • Outside",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
  },
};

const PIE_COLORS = ["#7c3aed", "#a78bfa", "#334155"];

export default function WarehouseDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    api.get("/warehouse/dashboard").then((res) => setStats(res.data)).catch(() => setLoadError(true));
  }, []);

  const cards = [
    {
      title: "Active Batches",
      value: stats?.totalItemsInStore ?? 0,
      sub: `${stats?.totalQuantityInStore ?? 0} units`,
      icon: Boxes,
      gradient: "from-cyan-500 to-teal-500",
      cardStyle: "bg-gradient-to-br from-white to-cyan-50/80 border-cyan-200/70 hover:border-cyan-300 hover:shadow-cyan-500/10",
      to: "/warehouse/inventory",
    },
    {
      title: "Own Store Stock",
      value: stats?.internalBatches ?? 0,
      sub: "Internal & invoice",
      icon: Store,
      gradient: "from-blue-500 to-indigo-600",
      cardStyle: "bg-gradient-to-br from-white to-blue-50/80 border-blue-200/70 hover:border-blue-300 hover:shadow-blue-500/10",
      to: "/warehouse/inventory",
    },
    {
      title: "Outside Batches",
      value: stats?.outsideBatches ?? 0,
      sub: "Slab-billed",
      icon: Users,
      gradient: "from-amber-500 to-orange-500",
      cardStyle: "bg-gradient-to-br from-white to-amber-50/80 border-amber-200/70 hover:border-amber-300 hover:shadow-amber-500/10",
      to: "/warehouse/customers",
    },
    {
      title: "Active Passes",
      value: stats?.activeGatePasses ?? 0,
      sub: "Awaiting exit",
      icon: TicketCheck,
      gradient: "from-emerald-500 to-green-600",
      cardStyle: "bg-gradient-to-br from-white to-emerald-50/80 border-emerald-200/70 hover:border-emerald-300 hover:shadow-emerald-500/10",
      to: null,
    },
    {
      title: "Outside Revenue",
      value: `Rs. ${Number(stats?.outsideStorageRevenue || 0).toLocaleString()}`,
      sub: `Paid ${Number(stats?.outsideRevenuePaid || 0).toLocaleString()} • Due ${Number(stats?.outsideRevenuePending || 0).toLocaleString()}`,
      icon: Banknote,
      gradient: "from-violet-500 to-purple-600",
      cardStyle: "bg-gradient-to-br from-white to-violet-50/80 border-violet-200/70 hover:border-violet-300 hover:shadow-violet-500/10",
      to: "/warehouse/reports",
    },
    {
      title: "Overdue Pickups",
      value: stats?.overdueCount ?? 0,
      sub: "Past finish date",
      icon: AlertTriangle,
      gradient: "from-rose-500 to-pink-600",
      cardStyle: "bg-gradient-to-br from-white to-rose-50/80 border-rose-200/70 hover:border-rose-300 hover:shadow-rose-500/10",
      to: "/warehouse/inventory",
    },
  ];

  const pb = stats?.pathBreakdown || { path1: 0, path2: 0, path3: 0 };
  const pieData = [
    { name: "Path 1 (Store)", value: pb.path1 },
    { name: "Path 2 (Invoice)", value: pb.path2 },
    { name: "Path 3 (Outside)", value: pb.path3 },
  ];
  const totalOutbound = pb.path1 + pb.path2 + pb.path3;

  return (
    <WarehouseLayout>
      <div className="space-y-4 mx-auto max-w-7xl [&_table_thead]:bg-slate-800 [&_table_thead]:text-slate-50 [&_table_tbody_tr:hover]:bg-slate-50">
        {/* Compact Hero Header */}
        <div className="incoming-header [padding:16px_20px] [border:1px_solid_#e2e8f0] [border-left:4px_solid_#8b5cf6] [border-radius:12px] [background:#fff] [box-shadow:0_1px_3px_rgb(15_23_42_/_6%)] !border-[#302b4e] !border-l-violet-400 !bg-[linear-gradient(110deg,#0b1020_0%,#171631_52%,#382364_100%)] [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:leading-[1.3] [&_h1]:text-slate-900 [&_p]:mt-[3px] [&_p]:text-xs [&_p]:text-slate-500 [&_.incoming-register-button]:h-[34px] [&_.incoming-register-button]:bg-slate-900 [&_.incoming-register-button]:px-3 [&_.incoming-register-button]:text-xs [&_.incoming-register-button]:text-white [&_.incoming-register-button]:shadow-[0_2px_4px_rgb(15_23_42_/_12%)] [&_.incoming-register-button:hover]:bg-[#26324a]">
          <div className="incoming-header-row [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:14px]">
            <div>
              <nav aria-label="Breadcrumb" className="incoming-breadcrumb [display:flex] [align-items:center] [gap:8px] [margin-bottom:7px] [font-size:11px] [font-weight:500] [color:#64748b] !text-violet-300 [&_a]:!text-violet-300 [&_a:hover]:!text-white [&_a]:text-slate-400 [&_a:hover]:text-violet-600"><Link to="/launcher" aria-label="System launcher"><Home size={16} /></Link><ChevronRight size={14} /><span>Dashboard</span></nav>
              <h1 className="!text-white">Cooling Warehouse Dashboard</h1>
              <p className="!text-slate-300">Overview of cooling stock, outbound activity and storage charges.</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => navigate("/warehouse/in")}
                className="incoming-register-button h-8 text-xs rounded-lg gap-1.5 !border !border-violet-300/35 !bg-white/10 !text-white hover:!bg-white/[0.18]"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" /> Cooling IN
              </Button>
              <Button
                size="sm"
                onClick={() => navigate("/warehouse/outbound")}
                className="incoming-register-button h-8 text-xs rounded-lg gap-1.5 !border !border-violet-300/35 !bg-white/10 !text-white hover:!bg-white/[0.18]"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" /> Outbound
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/warehouse/reports")}
                className="incoming-register-button h-8 text-xs rounded-lg gap-1.5 !border !border-violet-300/35 !bg-white/10 !text-white hover:!bg-white/[0.18]"
              >
                <BarChart3 className="w-3.5 h-3.5" /> Reports
              </Button>
            </div>
          </div>
        </div>

        {loadError && <p role="alert" className="text-sm text-red-600">Could not load dashboard data. Please refresh the page.</p>}
        {!stats && !loadError && <p className="text-sm text-slate-500">Loading dashboard...</p>}
        {stats && <>
        {/* Compact KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {cards.map((c, idx) => (
            <motion.button
              key={c.title}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              whileHover={{ y: -2 }}
              onClick={() => c.to && navigate(c.to)}
              aria-disabled={!c.to}
              className={`group relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-transparent px-4 py-3.5 text-left shadow-sm transition-all aria-disabled:cursor-default aria-[disabled=false]:hover:border-violet-300 ${["bg-[linear-gradient(115deg,#f1edff,#fbfaff)]","bg-[linear-gradient(115deg,#e8f4ff,#f9fcff)]","bg-[linear-gradient(115deg,#fff3e4,#fffcf7)]","bg-[linear-gradient(115deg,#e5f8f1,#f8fefa)]","bg-[linear-gradient(115deg,#f8eafd,#fefaff)]","bg-[linear-gradient(115deg,#fff0ed,#fffaf9)]"][idx]}`}
            >
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  {c.title}
                </span>
                <div className="text-xl font-bold text-slate-900 mt-0.5 truncate">
                  {c.value}
                </div>
                <p className="text-[11px] text-slate-500 truncate">{c.sub}</p>
              </div>

              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${["bg-[#e5dcff] text-[#7545df]","bg-[#d9ebff] text-[#3972be]","bg-[#ffead1] text-[#be781f]","bg-[#d0f1e4] text-[#138a69]","bg-[#f0ddf8] text-[#a447b9]","bg-[#ffe0dc] text-[#c55d51]"][idx]}`}
              >
                <c.icon className="w-5 h-5" />
              </div>
            </motion.button>
          ))}
        </div>

        {/* Compact Analytics Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Smooth Area Chart */}
          <div className="relative overflow-hidden lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-violet-600" />
                  7-Day Cooling Flow
                </h2>
                <p className="text-[11px] text-slate-500">
                  Incoming batches vs. outbound dispatches
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-violet-600" /> IN
                </span>
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-slate-600" /> OUT
                </span>
              </div>
            </div>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats?.weeklyMovement || []}>
                  <defs>
                    <linearGradient id="inGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="outGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#475569" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#475569" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="day" fontSize={11} stroke="#94a3b8" tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} fontSize={11} stroke="#94a3b8" tickLine={false} axisLine={false} width={28} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "10px",
                      fontSize: "12px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 8px 20px -4px rgba(0,0,0,0.08)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="in"
                    name="Cooling IN"
                    stroke="#7c3aed"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#inGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="out"
                    name="Outbound"
                    stroke="#475569"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#outGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Donut Chart: Outbound Paths */}
          <div className="relative overflow-hidden bg-white rounded-xl border border-slate-200/80 p-4 shadow-sm flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Outbound Mix</h2>
              <p className="text-[11px] text-slate-500">Breakdown across 3 paths</p>
            </div>

            <div className="relative h-36 flex items-center justify-center my-1">
              {totalOutbound > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={60}
                      paddingAngle={4}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center text-xs text-slate-400">
                  No outbound movements yet
                </div>
              )}
              {totalOutbound > 0 && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-extrabold text-slate-900">{totalOutbound}</span>
                  <span className="text-[9px] uppercase tracking-wider text-slate-400">Total</span>
                </div>
              )}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              {pieData.map((d, i) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[i] }}
                    />
                    {d.name}
                  </span>
                  <span className="font-bold text-slate-900">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Overdue Alerts */}
        {(stats?.overdueList || []).length > 0 && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-2.5">
            <h2 className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Overdue Outside Customer Pickups ({stats.overdueList.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {stats.overdueList.map((o) => (
                <div
                  key={o.id}
                  className="bg-white border border-rose-200/80 rounded-lg p-3 text-xs flex justify-between items-center"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      {o.item_name} ({o.batch_code})
                    </div>
                    <div className="text-slate-500">
                      {o.customer_name} {o.customer_phone ? `• ${o.customer_phone}` : ""}
                      {o.storage_location ? ` • ${o.storage_location}` : ""}
                    </div>
                  </div>
                  <div className="text-right text-rose-600 font-semibold">
                    Due: {String(o.expected_out_date).slice(0, 10)}
                    <div className="text-slate-500 font-normal">
                      {o.remaining_quantity} {o.unit}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Outbound Activity */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-500" />
              Recent Outbound Activity
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate("/warehouse/reports")} className="h-7 text-xs text-violet-600">
              View All →
            </Button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-800 text-white uppercase tracking-wider [&_th]:border [&_th]:border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Batch / Item</th>
                  <th className="py-2.5 px-3">Outbound Path</th>
                  <th className="py-2.5 px-3">Qty Out</th>
                  <th className="py-2.5 px-3">Gate Pass</th>
                  <th className="py-2.5 px-3 text-right">Storage Charge</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border [&_td]:border-slate-200">
                {(stats?.recentOutbound || []).map((row) => {
                  const meta = pathMeta[row.outbound_path] || {
                    label: row.outbound_path,
                    badge: "bg-slate-100 text-slate-700 border-slate-200",
                  };
                  return (
                    <tr key={row.id} className="even:bg-slate-50/60 hover:bg-cyan-50/40 transition-colors">
                      <td className="py-2.5 px-3 text-slate-600">{String(row.out_date).slice(0, 10)}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{row.item_name}</div>
                        <div className="text-[11px] text-slate-400">{row.batch_code}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-700">
                        {row.quantity_out} {row.unit}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{row.pass_no || "—"}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                        {row.outbound_path === "outside_customer_pickup"
                          ? `Rs. ${Number(row.total_storage_charge).toFixed(2)} (${row.days_stored}d)`
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
                {(!stats?.recentOutbound || stats.recentOutbound.length === 0) && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No outbound movements recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        </>}
      </div>
    </WarehouseLayout>
  );
}
