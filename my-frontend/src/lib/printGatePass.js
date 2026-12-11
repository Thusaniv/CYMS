const passTypeLabels = {
  in: "COOLING STORE IN — TOKEN / GATE PASS",
  out_store: "GATE PASS — PATH 1: DIRECT TO STORE",
  out_invoice: "GATE PASS — PATH 2: STORE INVOICE PICKUP",
  out_outside: "GATE PASS & STORAGE RECEIPT — PATH 3: OUTSIDE CUSTOMER",
};

export function printGatePassSlip(pass) {
  if (!pass) return;
  const win = window.open("", "_blank", "width=780,height=900");
  if (!win) return;

  const title = passTypeLabels[pass.pass_type] || "WAREHOUSE GATE PASS";
  const issuedDate = pass.issued_at
    ? new Date(pass.issued_at).toLocaleString()
    : new Date().toLocaleString();
  const isPath3 = pass.pass_type === "out_outside" || Number(pass.slab_amount) > 0;

  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${pass.pass_no} - Gate Pass</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 28px; color: #111827; }
          .box { border: 2px solid #1e293b; border-radius: 10px; padding: 24px; max-width: 680px; margin: 0 auto; }
          .header { text-align: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 14px; margin-bottom: 18px; }
          .header h1 { margin: 0; font-size: 20px; letter-spacing: 0.5px; }
          .header p { margin: 4px 0 0; font-size: 12px; color: #475569; font-weight: bold; }
          .pass-no { font-size: 22px; font-weight: 800; color: #0f172a; margin-top: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
          td { padding: 8px 6px; border-bottom: 1px solid #e2e8f0; }
          td.label { color: #64748b; width: 40%; font-weight: 600; }
          td.val { font-weight: 600; color: #0f172a; }
          .charge-box { margin-top: 16px; padding: 12px 14px; background: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px; }
          .charge-row { display: flex; justify-content: space-between; font-size: 14px; margin: 4px 0; }
          .charge-total { font-size: 17px; font-weight: 800; color: #92400e; border-top: 1px solid #fcd34d; padding-top: 6px; margin-top: 6px; }
          .sigs { display: flex; justify-content: space-between; margin-top: 44px; font-size: 12px; color: #475569; }
          .sig-line { width: 180px; border-top: 1px solid #64748b; text-align: center; padding-top: 6px; }
          @media print { body { padding: 0; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="box">
          <div class="header">
            <h1>COOLING WAREHOUSE MANAGEMENT</h1>
            <p>${title}</p>
            <div class="pass-no">${pass.pass_no}</div>
          </div>

          <table>
            <tr><td class="label">Issued Date &amp; Time</td><td class="val">${issuedDate}</td></tr>
            <tr><td class="label">Batch Code</td><td class="val">${pass.batch_code || "—"}</td></tr>
            <tr><td class="label">Item Name</td><td class="val">${pass.item_name || "—"}</td></tr>
            <tr><td class="label">Quantity</td><td class="val">${pass.quantity_moved || 0} ${pass.unit || ""}</td></tr>
            ${pass.customer_name ? `<tr><td class="label">Outside Customer</td><td class="val">${pass.customer_name}${pass.customer_phone ? ` (${pass.customer_phone})` : ""}</td></tr>` : ""}
            ${pass.invoice_ref ? `<tr><td class="label">Store Invoice No</td><td class="val">${pass.invoice_ref}</td></tr>` : ""}
            <tr><td class="label">Lorry / Vehicle No</td><td class="val">${pass.lorry_no || "N/A"}</td></tr>
            <tr><td class="label">Person / Driver Name</td><td class="val">${pass.person_name || "—"}</td></tr>
            ${pass.person_id_no ? `<tr><td class="label">NIC / ID No</td><td class="val">${pass.person_id_no}</td></tr>` : ""}
            <tr><td class="label">Gate Status</td><td class="val">${(pass.status || "active").toUpperCase()}</td></tr>
          </table>

          ${
            isPath3
              ? `
            <div class="charge-box">
              <div class="charge-row"><span>Days Stored in Cooling:</span><strong>${pass.slab_days || 0} days</strong></div>
              <div class="charge-row charge-total"><span>Total Slab Storage Charge:</span><span>Rs. ${Number(pass.slab_amount || 0).toFixed(2)}</span></div>
            </div>
          `
              : ""
          }

          <div class="sigs">
            <div class="sig-line">Warehouse Officer / Storekeeper</div>
            <div class="sig-line">Driver / Receiver Signature</div>
            <div class="sig-line">Gate Security</div>
          </div>
        </div>
        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
    </html>
  `);
  win.document.close();
}
