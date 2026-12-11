export function printWarehouseReport({ title, filters, columns, rows, summaryCards = [], footerText = "" }) {
  const win = window.open("", "_blank", "width=1000,height=800");
  if (!win) return;

  const filterDesc = [
    filters.from ? `From: ${filters.from}` : null,
    filters.to ? `To: ${filters.to}` : null,
    filters.owner_type && filters.owner_type !== "all" ? `Owner: ${filters.owner_type}` : null,
    filters.outbound_path && filters.outbound_path !== "all" ? `Path: ${filters.outbound_path}` : null,
  ]
    .filter(Boolean)
    .join("  |  ") || "All Records";

  const cardsHtml = summaryCards
    .map(
      (c) => `
      <div class="kpi">
        <div class="kpi-label">${c.label}</div>
        <div class="kpi-val">${c.value}</div>
      </div>`
    )
    .join("");

  const headHtml = columns.map((col) => `<th>${col}</th>`).join("");
  const bodyHtml = rows.length
    ? rows
        .map(
          (r) =>
            `<tr>${r.map((cell) => `<td>${cell ?? "—"}</td>`).join("")}</tr>`
        )
        .join("")
    : `<tr><td colspan="${columns.length}" style="text-align:center;color:#64748b;padding:20px;">No records found</td></tr>`;

  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
          .top { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
          .top h1 { margin: 0; font-size: 20px; }
          .top p { margin: 4px 0 0; font-size: 12px; color: #475569; }
          .meta { text-align: right; font-size: 11px; color: #475569; }
          .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
          .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; background: #f8fafc; }
          .kpi-label { font-size: 11px; color: #64748b; }
          .kpi-val { font-size: 16px; font-weight: 700; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: #0f172a; color: #fff; text-align: left; padding: 8px; }
          td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; }
          tr:nth-child(even) td { background: #f8fafc; }
          .footer { margin-top: 14px; font-weight: 700; font-size: 13px; text-align: right; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="top">
          <div>
            <h1>COOLING WAREHOUSE — ${title.toUpperCase()}</h1>
            <p>${filterDesc}</p>
          </div>
          <div class="meta">
            Generated: ${new Date().toLocaleString()}
          </div>
        </div>
        ${cardsHtml ? `<div class="kpis">${cardsHtml}</div>` : ""}
        <table>
          <thead><tr>${headHtml}</tr></thead>
          <tbody>${bodyHtml}</tbody>
        </table>
        ${footerText ? `<div class="footer">${footerText}</div>` : ""}
        <script>window.onload = function() { window.print(); };</script>
      </body>
    </html>
  `);
  win.document.close();
}
