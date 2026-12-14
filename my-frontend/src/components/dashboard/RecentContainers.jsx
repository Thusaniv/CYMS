import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownToLine, ArrowUpFromLine, Search } from "lucide-react";

export function RecentContainers({ data = [] }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const rows = data.filter((item) =>
    (filter === "all" || item.type === filter) &&
    [item.containerNo, item.customer].some((value) => String(value || "").toLowerCase().includes(query))
  );
  const filters = [
    { key: "all", label: "All" },
    { key: "in", label: "Container IN" },
    { key: "out", label: "Container OUT" },
  ];

  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }} className="stat-card rounded-2xl border border-border/50 bg-card p-6 shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-all duration-200 hover:border-border hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)]">
      <div className="mb-5 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-slate-900 [&_p]:mt-[3px] [&_p]:text-[13px] [&_p]:text-slate-500">
        <div><h3>Recent Activity</h3><p>Recent container movements</p></div>
      </div>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" aria-label="Filter recent activity">
          {filters.map((item) => <button key={item.key} type="button" aria-pressed={filter === item.key}
            className={`rounded-[7px] px-3 py-[7px] text-xs font-medium ${filter === item.key ? "bg-[#e5f7fc] text-[#087b94]" : "text-slate-500 hover:bg-slate-100"}`} onClick={() => setFilter(item.key)}>{item.label}</button>)}
        </div>
        <label className="cyms-filter-search [display:flex] [align-items:center] [gap:8px] [width:210px] [max-width:100%] [padding:0_10px] [color:#94a3b8] h-[34px] rounded-lg border border-slate-300 bg-white text-xs focus-within:outline focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[#22b8dd] [&_input]:w-full [&_input]:min-w-0 [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-slate-700 [&_input]:outline-none"><Search size={15} /><input aria-label="Search recent activity"
          placeholder="Search activity" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-left text-xs [&_th]:border-b [&_th]:border-slate-300 [&_th]:p-3 [&_th]:font-semibold [&_th]:text-slate-600 [&_td]:border-b [&_td]:border-slate-200 [&_td]:p-3 [&_td]:text-slate-600 [&_tbody_tr:hover]:bg-slate-50">
          <thead><tr><th>Container</th><th>Customer</th><th>Movement</th><th>Size</th><th>Time</th></tr></thead>
          <tbody>{rows.length ? rows.map((item) => <tr key={`${item.type}-${item.id}`}>
            <td><div className="flex items-center gap-2.5 text-slate-800"><span className={`inline-flex h-8 w-8 flex-none items-center justify-center rounded-lg ${item.type === "in" ? "bg-[#e0f7f9] text-cyan-600" : "bg-[#e5efff] text-[#2563c7]"}`}>{item.type === "in" ? <ArrowDownToLine size={16} /> : <ArrowUpFromLine size={16} />}</span><strong>{item.containerNo || "—"}</strong></div></td>
            <td>{item.customer || "—"}</td>
            <td><span className="inline-flex justify-center rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] text-slate-700">{item.type === "in" ? "Container IN" : "Container OUT"}</span></td>
            <td>{item.size || "—"}</td><td>{item.time || "—"}</td>
          </tr>) : <tr><td colSpan={5} className="!px-3 !py-[35px] text-center !text-slate-500">{data.length ? "No activity matches your filters." : "No recent activity."}</td></tr>}</tbody>
        </table>
      </div>
      <p className="mt-3.5 text-[11px] text-slate-500">Showing {rows.length} of {data.length} recent movements</p>
    </motion.section>
  );
}
