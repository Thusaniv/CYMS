import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  Snowflake,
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

const PIE_COLORS = ["#3b82f6", "#06b6d4", "#f59e0b"];

export default function WarehouseDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/warehouse/dashboard").then((res) => setStats(res.data)).catch(console.error);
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
      to: "/warehouse/gate-passes",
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
      <div className="space-y-4 max-w-full">
        {/* Compact Hero Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950 px-5 py-4 text-white shadow-md">
          <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-cyan-500/20 blur-2xl" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-md shrink-0">
                <Snowflake className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                    Cooling Warehouse Dashboard
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Cold storage stock, 3 outbound paths, gate passes &amp; slab billing.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => navigate("/warehouse/in")}
                className="h-8 text-xs rounded-lg gap-1.5 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-white border-0"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" /> Cooling IN
              </Button>
              <Button
                size="sm"
                onClick={() => navigate("/warehouse/outbound")}
                className="h-8 text-xs rounded-lg gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white border-0"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" /> Outbound
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/warehouse/gate-passes")}
                className="h-8 text-xs rounded-lg gap-1.5 bg-white/10 border-white/15 text-white hover:bg-white/20"
              >
                <TicketCheck className="w-3.5 h-3.5" /> Gate Passes
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/warehouse/reports")}
                className="h-8 text-xs rounded-lg gap-1.5 bg-white/10 border-white/15 text-white hover:bg-white/20"
              >
                <BarChart3 className="w-3.5 h-3.5" /> Reports
              </Button>
            </div>
          </div>
        </div>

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
              onClick={() => navigate(c.to)}
              className={`group text-left rounded-xl px-4 py-3.5 border shadow-sm hover:shadow-lg transition-all flex items-center justify-between gap-3 ${c.cardStyle}`}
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
                className={`w-10 h-10 rounded-xl bg-gradient-to-br ${c.gradient} text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform`}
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
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-500 to-blue-600" />
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-cyan-600" />
                  7-Day Cooling Flow
                </h2>
                <p className="text-[11px] text-slate-500">
                  Incoming batches vs. outbound dispatches
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-cyan-500" /> IN
                </span>
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-blue-600" /> OUT
                </span>
              </div>
            </div>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats?.weeklyMovement || []}>
                  <defs>
                    <linearGradient id="inGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="outGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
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
                    stroke="#06b6d4"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#inGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="out"
                    name="Outbound"
                    stroke="#2563eb"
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
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-cyan-500 to-amber-500" />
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
            <Button variant="ghost" size="sm" onClick={() => navigate("/warehouse/reports")} className="h-7 text-xs text-cyan-600">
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
      </div>
    </WarehouseLayout>
  );
}
