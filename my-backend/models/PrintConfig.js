const db = require("../config/db");

const DEFAULT_VISUAL_LAYOUT = [
  { id: "el-1", type: "field", prefix: "", tag: "{{company_name}}", text: "", x: 30, y: 24, w: 320, h: 32, fontSize: 18, bold: true, align: "left", color: "#0f766e", border: false, hideOnPreprinted: true },
  { id: "el-2", type: "field", prefix: "", tag: "{{company_address}}", text: "", x: 30, y: 58, w: 320, h: 24, fontSize: 11, bold: false, align: "left", color: "#475569", border: false, hideOnPreprinted: true },
  { id: "el-3", type: "box", text: "", x: 460, y: 24, w: 290, h: 74, fontSize: 12, bold: false, align: "left", color: "#0f172a", border: true, hideOnPreprinted: true },
  { id: "el-4", type: "field", prefix: "NO: ", tag: "{{pass_no}}", text: "", x: 472, y: 30, w: 266, h: 22, fontSize: 12, bold: true, align: "left", color: "#0f172a", border: false, hideOnPreprinted: false },
  { id: "el-5", type: "field", prefix: "DATE: ", tag: "{{date}}", text: "", x: 472, y: 52, w: 266, h: 20, fontSize: 11, bold: false, align: "left", color: "#334155", border: false, hideOnPreprinted: false },
  { id: "el-6", type: "field", prefix: "TIME: ", tag: "{{time}}", text: "", x: 472, y: 72, w: 266, h: 20, fontSize: 11, bold: false, align: "left", color: "#334155", border: false, hideOnPreprinted: false },
  { id: "el-7", type: "field", prefix: "CUSTOMER: ", tag: "{{customer_name}}", text: "", x: 30, y: 112, w: 400, h: 26, fontSize: 12, bold: true, align: "left", color: "#0f172a", border: true, hideOnPreprinted: false },
  { id: "el-8", type: "field", prefix: "LORRY / PERSON: ", tag: "{{lorry_no}} - {{person_name}}", text: "", x: 30, y: 142, w: 400, h: 24, fontSize: 11, bold: false, align: "left", color: "#334155", border: true, hideOnPreprinted: false },
  { id: "el-9", type: "field", prefix: "", tag: "{{doc_title}}", text: "", x: 460, y: 112, w: 290, h: 36, fontSize: 13, bold: true, align: "center", color: "#0f766e", border: true, hideOnPreprinted: true },
  { id: "el-10", type: "table", text: "Dynamic Item Table", x: 30, y: 186, w: 720, h: 220, fontSize: 12, bold: false, align: "left", color: "#0f172a", border: true, hideOnPreprinted: false },
  { id: "el-11", type: "field", prefix: "NET TOTAL: ", tag: "{{total_charge}}", text: "", x: 490, y: 420, w: 260, h: 34, fontSize: 14, bold: true, align: "right", color: "#0f172a", border: true, hideOnPreprinted: false },
  { id: "el-12", type: "text", text: "PREPARED BY", x: 50, y: 490, w: 160, h: 28, fontSize: 11, bold: true, align: "center", color: "#475569", border: true, hideOnPreprinted: true },
  { id: "el-13", type: "text", text: "CHECKED BY", x: 310, y: 490, w: 160, h: 28, fontSize: 11, bold: true, align: "center", color: "#475569", border: true, hideOnPreprinted: true },
  { id: "el-14", type: "text", text: "AUTHORISED BY", x: 570, y: 490, w: 160, h: 28, fontSize: 11, bold: true, align: "center", color: "#475569", border: true, hideOnPreprinted: true },
];

const PAPER_DIMS = {
  A4: { w: 794, h: 1123 },
  A5: { w: 560, h: 794 },
  "80mm": { w: 320, h: 620 },
};

const sanitizePaperSize = (paperSize, fallback = "A4") => {
  if (["A4", "A5", "80mm"].includes(paperSize)) return paperSize;
  if (/^\d{2,4}(?:\.\d+)?x\d{2,4}(?:\.\d+)?mm$/i.test(String(paperSize || ""))) {
    return String(paperSize).toLowerCase();
  }
  return fallback;
};

const getStarterLayoutForPaper = (paperSize, orientation = "portrait") => {
  const m = String(paperSize || "").match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)mm$/i);
  const base = m
    ? { w: Math.max(150, Math.round(Number(m[1]) * 3.78)), h: Math.max(150, Math.round(Number(m[2]) * 3.78)) }
    : PAPER_DIMS[paperSize] || PAPER_DIMS.A4;
  const w = orientation === "landscape" && paperSize !== "80mm" ? base.h : base.w;

  if (w < 420) {
    const innerW = Math.max(200, w - 20);
    return [
      { id: "el-1", type: "field", prefix: "", tag: "{{company_name}}", text: "", x: 10, y: 12, w: innerW, h: 26, fontSize: 14, bold: true, align: "center", color: "#0f766e", border: false, hideOnPreprinted: true },
      { id: "el-2", type: "field", prefix: "", tag: "{{company_address}}", text: "", x: 10, y: 38, w: innerW, h: 18, fontSize: 10, bold: false, align: "center", color: "#475569", border: false, hideOnPreprinted: true },
      { id: "el-3", type: "field", prefix: "", tag: "{{doc_title}}", text: "", x: 10, y: 62, w: innerW, h: 24, fontSize: 11, bold: true, align: "center", color: "#0f766e", border: true, hideOnPreprinted: true },
      { id: "el-4", type: "field", prefix: "NO: ", tag: "{{pass_no}}", text: "", x: 10, y: 94, w: innerW, h: 20, fontSize: 11, bold: true, align: "left", color: "#0f172a", border: false, hideOnPreprinted: false },
      { id: "el-5", type: "field", prefix: "DATE: ", tag: "{{date}} {{time}}", text: "", x: 10, y: 114, w: innerW, h: 18, fontSize: 10, bold: false, align: "left", color: "#334155", border: false, hideOnPreprinted: false },
      { id: "el-6", type: "field", prefix: "CUST: ", tag: "{{customer_name}}", text: "", x: 10, y: 136, w: innerW, h: 20, fontSize: 11, bold: true, align: "left", color: "#0f172a", border: false, hideOnPreprinted: false },
      { id: "el-7", type: "field", prefix: "LORRY: ", tag: "{{lorry_no}} - {{person_name}}", text: "", x: 10, y: 156, w: innerW, h: 18, fontSize: 10, bold: false, align: "left", color: "#334155", border: false, hideOnPreprinted: false },
      { id: "el-8", type: "table", text: "Dynamic Item Table", x: 10, y: 182, w: innerW, h: 140, fontSize: 10, bold: false, align: "left", color: "#0f172a", border: true, hideOnPreprinted: false },
      { id: "el-9", type: "field", prefix: "TOTAL: ", tag: "{{total_charge}}", text: "", x: 10, y: 332, w: innerW, h: 26, fontSize: 12, bold: true, align: "right", color: "#0f172a", border: true, hideOnPreprinted: false },
      { id: "el-10", type: "text", text: "Signature: __________________", x: 10, y: 374, w: innerW, h: 22, fontSize: 10, bold: false, align: "center", color: "#475569", border: false, hideOnPreprinted: true },
    ];
  }

  const scale = Math.min(1.3, w / 794);
  if (Math.abs(scale - 1) < 0.05) return DEFAULT_VISUAL_LAYOUT;
  return DEFAULT_VISUAL_LAYOUT.map((el) => ({
    ...el,
    x: Math.round(el.x * scale),
    w: Math.max(40, Math.round(el.w * scale)),
    fontSize: Math.max(9, Math.round((el.fontSize || 12) * Math.max(0.82, scale))),
  }));
};

class PrintConfig {
  static async getCompanySettings() {
    const [rows] = await db.query("SELECT * FROM warehouse_company_settings WHERE id = 1");
    const row = rows[0] || {
      company_name: "Cooling Warehouse Management",
      tagline: "",
      address: "",
      phone: "",
      email: "",
      website: "",
      tax_reg_no: "",
      logo_data: "",
      auto_prompt_print: 1,
    };
    return {
      ...row,
      auto_prompt_print: row.auto_prompt_print === undefined ? true : Boolean(row.auto_prompt_print),
    };
  }

  static async saveCompanySettings(data) {
    const {
      company_name,
      tagline,
      address,
      phone,
      email,
      website,
      tax_reg_no,
      logo_data,
      auto_prompt_print,
    } = data;

    await db.query(
      `INSERT INTO warehouse_company_settings
       (id, company_name, tagline, address, phone, email, website, tax_reg_no, logo_data, auto_prompt_print)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         company_name = VALUES(company_name),
         tagline = VALUES(tagline),
         address = VALUES(address),
         phone = VALUES(phone),
         email = VALUES(email),
         website = VALUES(website),
         tax_reg_no = VALUES(tax_reg_no),
         logo_data = VALUES(logo_data),
         auto_prompt_print = VALUES(auto_prompt_print)`,
      [
        company_name || "Cooling Warehouse Management",
        tagline || null,
        address || null,
        phone || null,
        email || null,
        website || null,
        tax_reg_no || null,
        logo_data || null,
        auto_prompt_print === false || auto_prompt_print === 0 ? 0 : 1,
      ]
    );
    return this.getCompanySettings();
  }

  static async getTemplates() {
    const [rows] = await db.query("SELECT * FROM print_templates ORDER BY doc_type ASC, is_default DESC, id ASC");
    return rows.map((r) => {
      let parsedLayout = null;
      if (r.layout_json) {
        try {
          parsedLayout = typeof r.layout_json === "string" ? JSON.parse(r.layout_json) : r.layout_json;
        } catch {
          parsedLayout = null;
        }
      }
      if ((!Array.isArray(parsedLayout) || parsedLayout.length === 0) && r.template_key !== "warehouse_report") {
        parsedLayout = DEFAULT_VISUAL_LAYOUT;
      }
      return {
        ...r,
        doc_type: r.doc_type || r.template_key,
        show_logo: Boolean(r.show_logo),
        show_signatures: Boolean(r.show_signatures),
        preprinted_mode: Boolean(r.preprinted_mode),
        is_default: Boolean(r.is_default),
        auto_prompt_print: r.auto_prompt_print === undefined ? true : Boolean(r.auto_prompt_print),
        layout_json: parsedLayout,
      };
    });
  }

  static async createTemplate({ title, doc_type, paper_size, orientation }) {
    const key = `${doc_type}_${Date.now()}`;
    const headerMap = {
      gate_pass_in: "COOLING STORE IN — TOKEN / GATE PASS",
      gate_pass_out: "WAREHOUSE OUTBOUND GATE PASS",
      path3_receipt: "GATE PASS & COOLING STORAGE RECEIPT",
      temp_invoice: "TEMPORARY / PROFORMA TOKEN INVOICE",
      rent_receipt: "STORAGE RENT / ADVANCE PAYMENT RECEIPT",
    };

    const safePaper = sanitizePaperSize(paper_size, "A5");
    const safeOrient = orientation === "landscape" ? "landscape" : "portrait";
    const starterLayout = getStarterLayoutForPaper(safePaper, safeOrient);

    await db.query(
      `INSERT INTO print_templates
       (template_key, doc_type, title, header_title, paper_size, orientation, layout_json, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        key,
        doc_type || "gate_pass_in",
        title || "Custom Print Format",
        headerMap[doc_type] || "GATE PASS",
        safePaper,
        safeOrient,
        JSON.stringify(starterLayout),
      ]
    );
    return { template_key: key };
  }

  static async setDefaultTemplate(templateKey) {
    const [rows] = await db.query("SELECT doc_type, template_key FROM print_templates WHERE template_key = ?", [templateKey]);
    if (!rows[0]) return false;
    const docType = rows[0].doc_type || rows[0].template_key;
    await db.query("UPDATE print_templates SET is_default = 0 WHERE doc_type = ? OR template_key = ?", [docType, docType]);
    await db.query("UPDATE print_templates SET is_default = 1 WHERE template_key = ?", [templateKey]);
    return true;
  }

  static async setTemplateAutoPrompt(templateKey, enabled) {
    const [res] = await db.query(
      "UPDATE print_templates SET auto_prompt_print = ? WHERE template_key = ?",
      [enabled ? 1 : 0, templateKey]
    );
    return res.affectedRows > 0;
  }

  static async deleteTemplate(templateKey) {
    const [rows] = await db.query("SELECT is_default FROM print_templates WHERE template_key = ?", [templateKey]);
    if (!rows[0] || rows[0].is_default) return false;
    const [res] = await db.query("DELETE FROM print_templates WHERE template_key = ?", [templateKey]);
    return res.affectedRows > 0;
  }

  static async updateTemplate(templateKey, data) {
    const {
      title,
      header_title,
      sub_header,
      body_html,
      footer_html,
      show_logo,
      show_signatures,
      accent_color,
      paper_size,
      font_size,
      layout_json,
      orientation,
      preprinted_mode,
      bg_image,
    } = data;

    const layoutStr =
      layout_json === undefined
        ? null
        : typeof layout_json === "string"
        ? layout_json
        : JSON.stringify(layout_json);

    const [res] = await db.query(
      `UPDATE print_templates
       SET title = COALESCE(?, title),
           header_title = ?, sub_header = ?, body_html = ?, footer_html = ?,
           show_logo = ?, show_signatures = ?, accent_color = ?, paper_size = ?, font_size = ?,
           layout_json = COALESCE(?, layout_json),
           orientation = ?, preprinted_mode = ?, bg_image = COALESCE(?, bg_image)
       WHERE template_key = ?`,
      [
        title || null,
        header_title || "GATE PASS",
        sub_header || null,
        body_html || "",
        footer_html || "",
        show_logo ? 1 : 0,
        show_signatures ? 1 : 0,
        accent_color || "#0f172a",
        sanitizePaperSize(paper_size, "A4"),
        Number(font_size || 13),
        layoutStr,
        orientation === "landscape" ? "landscape" : "portrait",
        preprinted_mode ? 1 : 0,
        bg_image !== undefined ? bg_image : null,
        templateKey,
      ]
    );
    return res.affectedRows > 0;
  }
}

module.exports = PrintConfig;
