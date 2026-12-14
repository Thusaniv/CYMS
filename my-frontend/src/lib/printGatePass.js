import api from "../api/axios";

const passToTemplateKey = {
  in: "gate_pass_in",
  out_store: "gate_pass_out",
  out_invoice: "gate_pass_out",
  out_outside: "path3_receipt",
  temp_invoice: "temp_invoice",
  rent_receipt: "rent_receipt",
};

const defaultTitles = {
  in: "COOLING STORE IN — TOKEN / GATE PASS",
  out_store: "GATE PASS — PATH 1: DIRECT TO STORE",
  out_invoice: "GATE PASS — PATH 2: STORE INVOICE PICKUP",
  out_outside: "GATE PASS & STORAGE RECEIPT — PATH 3: OUTSIDE CUSTOMER",
  temp_invoice: "TEMPORARY / PROFORMA TOKEN INVOICE",
  rent_receipt: "STORAGE RENT / ADVANCE PAYMENT RECEIPT",
};

const PAPER_DIMS = {
  A4: { w: 794, h: 1123 },
  A5: { w: 560, h: 794 },
  "80mm": { w: 320, h: 620 },
};

export function parseCustomPaperMm(paperSize) {
  const m = String(paperSize || "").match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)mm$/i);
  if (!m) return null;
  return { wMm: Number(m[1]), hMm: Number(m[2]) };
}

export function getPaperDimensions(paperSize, orientation = "portrait") {
  const custom = parseCustomPaperMm(paperSize);
  const base = custom
    ? { w: Math.max(150, Math.round(custom.wMm * 3.78)), h: Math.max(150, Math.round(custom.hMm * 3.78)) }
    : PAPER_DIMS[paperSize] || PAPER_DIMS.A4;
  const isLandscape = orientation === "landscape" && paperSize !== "80mm";
  return {
    w: isLandscape ? base.h : base.w,
    h: isLandscape ? base.w : base.h,
  };
}

export async function printGatePassSlip(pass, overrideTemplate = null) {
  if (!pass) return;

  const win = window.open("", "_blank", "width=950,height=900");
  if (!win) return;
  win.document.write("<html><body style='font-family:Arial,sans-serif;padding:24px;'>Loading print slip...</body></html>");

  let company = { company_name: "Cooling Warehouse Management" };
  let tpl = overrideTemplate;

  try {
    const requests = [api.get("/warehouse/company-settings")];
    if (!tpl) requests.push(api.get("/warehouse/print-templates"));
    const results = await Promise.all(requests);
    if (results[0]?.data) company = results[0].data;
    if (!tpl && results[1]?.data) {
      const key = passToTemplateKey[pass.pass_type] || "gate_pass_out";
      const allTpls = results[1].data || [];
      tpl =
        allTpls.find((t) => (t.doc_type === key || t.template_key === key) && Boolean(t.is_default)) ||
        allTpls.find((t) => t.doc_type === key || t.template_key === key) ||
        null;
    }
  } catch {
    // fallback to defaults
  }

  const dt = pass.issued_at ? new Date(pass.issued_at) : new Date();
  const headerTitle = tpl?.header_title || defaultTitles[pass.pass_type] || "WAREHOUSE GATE PASS";

  const replacements = {
    "{{company_name}}": company.company_name || "Cooling Warehouse Management",
    "{{company_address}}": company.address || "",
    "{{company_phone}}": company.phone || "",
    "{{company_email}}": company.email || "",
    "{{company_tax}}": company.tax_reg_no || "",
    "{{pass_no}}": pass.pass_no || "—",
    "{{date}}": dt.toLocaleDateString(),
    "{{time}}": dt.toLocaleTimeString(),
    "{{doc_title}}": headerTitle,
    "{{batch_code}}": pass.batch_code || "—",
    "{{item_name}}": pass.item_name || "—",
    "{{quantity}}": `${pass.quantity_moved || 0} ${pass.unit || ""}`.trim(),
    "{{customer_name}}": pass.customer_name || "Own Store",
    "{{customer_phone}}": pass.customer_phone ? `(${pass.customer_phone})` : "",
    "{{invoice_ref}}": pass.invoice_ref || "—",
    "{{lorry_no}}": pass.lorry_no || "N/A",
    "{{person_name}}": pass.person_name || "—",
    "{{person_id_no}}": pass.person_id_no || "",
    "{{days_stored}}": String(pass.slab_days || 0),
    "{{total_charge}}": Number(pass.slab_amount || 0).toFixed(2),
    "{{gross_charge}}": Number(pass.gross_charge ?? pass.slab_amount ?? 0).toFixed(2),
    "{{advance_paid}}": Number(pass.advance_paid || 0).toFixed(2),
    "{{expected_out_date}}": pass.expected_out_date ? String(pass.expected_out_date).slice(0, 10) : "—",
    "{{slab_plan}}": pass.slab_plan || "—",
    "{{payment_method}}": pass.payment_method || "—",
    "{{payment_status}}": pass.payment_status ? String(pass.payment_status).toUpperCase() : "—",
  };

  const replaceTokens = (str) => {
    let out = str || "";
    Object.entries(replacements).forEach(([k, v]) => {
      out = out.split(k).join(v);
    });
    return out;
  };

  // Visual Drag-and-Drop Layout Renderer
  let visualLayout = tpl?.layout_json;
  if (typeof visualLayout === "string") {
    try {
      visualLayout = JSON.parse(visualLayout);
    } catch {
      visualLayout = null;
    }
  }

  if (Array.isArray(visualLayout) && visualLayout.length > 0) {
    const pSize = tpl.paper_size || "A5";
    const orient = tpl.orientation || "landscape";
    const { w, h } = getPaperDimensions(pSize, orient);
    const customMm = parseCustomPaperMm(pSize);
    const pageRule = customMm
      ? `@page { size: ${orient === "landscape" ? `${customMm.hMm}mm ${customMm.wMm}mm` : `${customMm.wMm}mm ${customMm.hMm}mm`}; margin: 0; }`
      : "";
    const isPreprinted = Boolean(tpl.preprinted_mode);

    const elsHtml = visualLayout
      .filter((el) => !(isPreprinted && el.hideOnPreprinted))
      .map((el) => {
        const style = `position:absolute;left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;font-size:${el.fontSize || 12}px;font-weight:${el.bold ? 700 : 400};text-align:${el.align || "left"};color:${el.color || "#0f172a"};${
          el.type === "line"
            ? `background:${el.color || "#0f172a"};`
            : el.border
            ? `border:1px solid ${el.color || "#0f766e"};padding:2px 6px;`
            : "padding:2px 6px;"
        }box-sizing:border-box;overflow:hidden;`;

        if (el.type === "logo") {
          return company.logo_data
            ? `<div style="${style}"><img src="${company.logo_data}" style="width:100%;height:100%;object-fit:contain;" /></div>`
            : "";
        }
        if (el.type === "box" || el.type === "line") {
          return `<div style="${style}"></div>`;
        }
        if (el.type === "table") {
          const amt =
            pass.pass_type === "out_outside" || Number(pass.slab_amount) > 0
              ? `Rs. ${Number(pass.slab_amount || 0).toFixed(2)}`
              : "—";
          return `
            <div style="${style}padding:0;">
              <table style="width:100%;border-collapse:collapse;font-size:${el.fontSize || 12}px;">
                <thead>
                  <tr style="background:#f1f5f9;border-bottom:1px solid #cbd5e1;">
                    <th style="padding:6px;text-align:left;">#</th>
                    <th style="padding:6px;text-align:left;">ITEM / BATCH</th>
                    <th style="padding:6px;text-align:right;">QTY</th>
                    <th style="padding:6px;text-align:left;">UNIT</th>
                    <th style="padding:6px;text-align:right;">CHARGE</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style="padding:8px 6px;">1</td>
                    <td style="padding:8px 6px;"><strong>${replacements["{{item_name}}"]}</strong> (${replacements["{{batch_code}}"]})</td>
                    <td style="padding:8px 6px;text-align:right;">${pass.quantity_moved || 0}</td>
                    <td style="padding:8px 6px;">${pass.unit || ""}</td>
                    <td style="padding:8px 6px;text-align:right;">${amt}</td>
                  </tr>
                </tbody>
              </table>
            </div>`;
        }
        const content = `${el.prefix || ""}${replaceTokens(el.tag || el.text || "")}`;
        return `<div style="${style}">${content}</div>`;
      })
      .join("");

    win.document.open();
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${pass.pass_no} - Print</title>
          <style>
            ${pageRule}
            body { margin: 0; padding: 16px; font-family: Arial, sans-serif; background: #f8fafc; }
            .sheet { position: relative; width: ${w}px; height: ${h}px; background: #fff; margin: 0 auto; box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
            @media print { body { padding: 0; background: #fff; } .sheet { box-shadow: none; } }
          </style>
        </head>
        <body>
          <div class="sheet">${elsHtml}</div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    win.document.close();
    return;
  }

  // Fallback Word-style HTML renderer
  const accent = tpl?.accent_color || "#0f172a";
  const fontSize = tpl?.font_size || 13;
  const paperWidth = tpl?.paper_size === "80mm" ? "300px" : "680px";
  const subHeader = tpl?.sub_header || "";
  const showLogo = tpl ? Boolean(tpl.show_logo) : true;
  const showSignatures = tpl ? Boolean(tpl.show_signatures) : true;

  const bodyHtml = tpl?.body_html
    ? replaceTokens(tpl.body_html)
    : `<p><strong>Pass No:</strong> ${replacements["{{pass_no}}"]}</p><p><strong>Item:</strong> ${replacements["{{item_name}}"]} (${replacements["{{quantity}}"]})</p>`;
  const footerHtml = replaceTokens(tpl?.footer_html || "");
  const contactLine = [company.phone, company.email, company.website].filter(Boolean).join(" • ");

  win.document.open();
  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${pass.pass_no} - Gate Pass</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #111827; font-size: ${fontSize}px; }
          .box { border: 2px solid ${accent}; border-radius: 10px; padding: 22px; max-width: ${paperWidth}; margin: 0 auto; }
          .header { text-align: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 14px; margin-bottom: 16px; }
          .logo { max-height: 54px; margin-bottom: 6px; object-fit: contain; }
          .comp-name { margin: 0; font-size: 18px; font-weight: 800; color: ${accent}; }
          .comp-meta { margin: 3px 0 0; font-size: 11px; color: #475569; }
          .doc-title { display: inline-block; margin-top: 10px; padding: 4px 12px; background: ${accent}; color: #fff; border-radius: 5px; font-size: 12px; font-weight: 700; }
          .sub { margin-top: 4px; font-size: 11px; color: #64748b; }
          .body-content { line-height: 1.65; }
          .body-content p { margin: 5px 0; }
          .footer-content { margin-top: 16px; padding-top: 10px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; color: #475569; }
          .sigs { display: flex; justify-content: space-between; gap: 12px; margin-top: 40px; font-size: 11px; color: #475569; }
          .sig-line { flex: 1; border-top: 1px solid #64748b; text-align: center; padding-top: 5px; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="box">
          <div class="header">
            ${showLogo && company.logo_data ? `<img class="logo" src="${company.logo_data}" alt="Logo" />` : ""}
            <h1 class="comp-name">${company.company_name || "Cooling Warehouse Management"}</h1>
            ${company.address ? `<p class="comp-meta">${company.address}</p>` : ""}
            ${contactLine ? `<p class="comp-meta">${contactLine}</p>` : ""}
            <div class="doc-title">${headerTitle}</div>
            ${subHeader ? `<div class="sub">${subHeader}</div>` : ""}
          </div>
          <div class="body-content">${bodyHtml}</div>
          ${footerHtml ? `<div class="footer-content">${footerHtml}</div>` : ""}
          ${showSignatures ? `<div class="sigs"><div class="sig-line">Storekeeper</div><div class="sig-line">Driver / Receiver</div><div class="sig-line">Gate Security</div></div>` : ""}
        </div>
        <script>window.onload = function() { window.print(); };</script>
      </body>
    </html>
  `);
  win.document.close();
}

export async function printRentReceipt(payment) {
  if (!payment) return;
  return printGatePassSlip({
    pass_no: payment.receipt_no,
    pass_type: "rent_receipt",
    batch_code: payment.batch_code,
    item_name: payment.item_name,
    quantity_moved: payment.quantity || "",
    unit: payment.unit || "",
    customer_name: payment.customer_name || "Outside Customer",
    customer_phone: payment.customer_phone || "",
    lorry_no: "—",
    person_name: "Cashier",
    slab_days: 0,
    slab_amount: Number(payment.amount || 0),
    gross_charge: Number(payment.amount || 0),
    advance_paid: Number(payment.amount || 0),
    payment_method: payment.payment_method || "Cash",
    payment_status: "paid",
    issued_at: payment.payment_date,
    status: "used",
  });
}

export async function printProformaInvoice({ item, preview, targetDate }) {
  if (!item || !preview) return;
  const gross = Number(preview.totalCharge || 0);
  const adv = Math.min(gross, Number(item.available_advance || 0));
  const net = Math.max(0, gross - adv);
  return printGatePassSlip({
    pass_no: item.token_no || item.batch_code,
    pass_type: "temp_invoice",
    batch_code: item.batch_code,
    item_name: item.item_name,
    quantity_moved: item.remaining_quantity,
    unit: item.unit,
    customer_name: item.customer_name || "Outside Customer",
    customer_phone: item.customer_phone || "",
    lorry_no: item.lorry_no || "—",
    person_name: item.driver_name || "Customer",
    slab_days: preview.daysStored,
    slab_amount: net,
    gross_charge: gross,
    advance_paid: adv,
    expected_out_date: targetDate || item.expected_out_date,
    slab_plan: `${preview.planName} (${preview.slabDescription}) @ Rs. ${preview.ratePerUnit ?? preview.ratePerDay}/${item.unit}`,
    payment_method: "Estimate",
    payment_status: "PROFORMA",
    issued_at: item.in_date,
    status: "active",
  });
}
