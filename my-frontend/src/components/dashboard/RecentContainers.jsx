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
      transition={{ duration: 0.4, delay: 0.3 }} className="stat-card dashboard-activity">
      <div className="dashboard-activity-heading">
        <div><h3>Recent Activity</h3><p>Recent container movements</p></div>
      </div>
      <div className="dashboard-activity-toolbar">
        <div className="dashboard-activity-filters" aria-label="Filter recent activity">
          {filters.map((item) => <button key={item.key} type="button" aria-pressed={filter === item.key}
            className={filter === item.key ? "active" : ""} onClick={() => setFilter(item.key)}>{item.label}</button>)}
        </div>
        <label className="cyms-filter-search"><Search size={15} /><input aria-label="Search recent activity"
          placeholder="Search activity" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      </div>
      <div className="dashboard-activity-table">
        <table>
          <thead><tr><th>Container</th><th>Customer</th><th>Movement</th><th>Size</th><th>Time</th></tr></thead>
          <tbody>{rows.length ? rows.map((item) => <tr key={`${item.type}-${item.id}`}>
            <td><div className="dashboard-activity-container"><span className={`dashboard-activity-icon ${item.type === "in" ? "is-in" : "is-out"}`}>{item.type === "in" ? <ArrowDownToLine size={16} /> : <ArrowUpFromLine size={16} />}</span><strong>{item.containerNo || "—"}</strong></div></td>
            <td>{item.customer || "—"}</td>
            <td><span className="cyms-container-status">{item.type === "in" ? "Container IN" : "Container OUT"}</span></td>
            <td>{item.size || "—"}</td><td>{item.time || "—"}</td>
          </tr>) : <tr><td colSpan={5} className="dashboard-activity-empty">{data.length ? "No activity matches your filters." : "No recent activity."}</td></tr>}</tbody>
        </table>
      </div>
      <p className="dashboard-activity-count">Showing {rows.length} of {data.length} recent movements</p>
    </motion.section>
  );
}
