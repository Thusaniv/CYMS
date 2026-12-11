const db = require("../config/db");

class PrintConfig {
  static async getCompanySettings() {
    const [rows] = await db.query("SELECT * FROM warehouse_company_settings WHERE id = 1");
    return (
      rows[0] || {
        company_name: "Cooling Warehouse Management",
        tagline: "",
        address: "",
        phone: "",
        email: "",
        website: "",
        tax_reg_no: "",
        logo_data: "",
      }
    );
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
    } = data;

    await db.query(
      `INSERT INTO warehouse_company_settings
       (id, company_name, tagline, address, phone, email, website, tax_reg_no, logo_data)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         company_name = VALUES(company_name),
         tagline = VALUES(tagline),
         address = VALUES(address),
         phone = VALUES(phone),
         email = VALUES(email),
         website = VALUES(website),
         tax_reg_no = VALUES(tax_reg_no),
         logo_data = VALUES(logo_data)`,
      [
        company_name || "Cooling Warehouse Management",
        tagline || null,
        address || null,
        phone || null,
        email || null,
        website || null,
        tax_reg_no || null,
        logo_data || null,
      ]
    );
    return this.getCompanySettings();
  }

  static async getTemplates() {
    const [rows] = await db.query("SELECT * FROM print_templates ORDER BY id ASC");
    return rows.map((r) => {
      let parsedLayout = null;
      if (r.layout_json) {
        try {
          parsedLayout = JSON.parse(r.layout_json);
        } catch {
          parsedLayout = null;
        }
      }
      return {
        ...r,
        show_logo: Boolean(r.show_logo),
        show_signatures: Boolean(r.show_signatures),
        preprinted_mode: Boolean(r.preprinted_mode),
        layout_json: parsedLayout,
      };
    });
  }

  static async updateTemplate(templateKey, data) {
    const {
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
       SET header_title = ?, sub_header = ?, body_html = ?, footer_html = ?,
           show_logo = ?, show_signatures = ?, accent_color = ?, paper_size = ?, font_size = ?,
           layout_json = COALESCE(?, layout_json),
           orientation = ?, preprinted_mode = ?, bg_image = COALESCE(?, bg_image)
       WHERE template_key = ?`,
      [
        header_title || "GATE PASS",
        sub_header || null,
        body_html || "",
        footer_html || "",
        show_logo ? 1 : 0,
        show_signatures ? 1 : 0,
        accent_color || "#0f172a",
        ["A4", "A5", "80mm"].includes(paper_size) ? paper_size : "A4",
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
