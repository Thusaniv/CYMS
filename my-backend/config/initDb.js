const db = require("./db");

async function ensureColumn(table, column, definition) {
  const [cols] = await db.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  if (cols.length === 0) {
    await db.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

async function initDb() {
  try {
    // 1. Extend users table with role and allowed_systems
    await ensureColumn(
      "users",
      "role",
      "ENUM('superadmin', 'admin', 'staff') NOT NULL DEFAULT 'staff'"
    );
    await ensureColumn(
      "users",
      "allowed_systems",
      "ENUM('both', 'cyms', 'warehouse') NOT NULL DEFAULT 'both'"
    );

    // 1b. User feature permissions table
    await db.query(`
      CREATE TABLE IF NOT EXISTS user_permissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        permission_key VARCHAR(80) NOT NULL,
        UNIQUE KEY uniq_user_perm (user_id, permission_key),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // 2. Global system configuration table
    await db.query(`
      CREATE TABLE IF NOT EXISTS system_config (
        id INT PRIMARY KEY DEFAULT 1,
        cyms_enabled TINYINT(1) NOT NULL DEFAULT 1,
        warehouse_enabled TINYINT(1) NOT NULL DEFAULT 1,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    await db.query(`
      INSERT IGNORE INTO system_config (id, cyms_enabled, warehouse_enabled)
      VALUES (1, 1, 1)
    `);

    // 3. Warehouse outside customers
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_customers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        company_name VARCHAR(150) NULL,
        phone VARCHAR(50) NULL,
        address TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 3b. Warehouse Item Master
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_item_master (
        id INT AUTO_INCREMENT PRIMARY KEY,
        item_code VARCHAR(50) NOT NULL UNIQUE,
        item_name VARCHAR(200) NOT NULL,
        category VARCHAR(100) NULL,
        default_unit VARCHAR(50) NOT NULL DEFAULT 'boxes',
        default_temp VARCHAR(30) NULL,
        description TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 4. Warehouse cooling storage slab plans & tiers (for outside customers)
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_slab_plans (
        id INT AUTO_INCREMENT PRIMARY KEY,
        plan_name VARCHAR(120) NOT NULL,
        default_item_name VARCHAR(150) NULL,
        default_category VARCHAR(100) NULL,
        is_default TINYINT(1) NOT NULL DEFAULT 0,
        description VARCHAR(200) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await ensureColumn("warehouse_slab_plans", "default_category", "VARCHAR(100) NULL");

    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_slabs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        plan_id INT NULL,
        item_name VARCHAR(150) NULL,
        min_days INT NOT NULL,
        max_days INT NULL,
        rate_per_day DECIMAL(10, 2) NOT NULL,
        description VARCHAR(150) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await ensureColumn("warehouse_slabs", "plan_id", "INT NULL");
    await ensureColumn("warehouse_slabs", "item_name", "VARCHAR(150) NULL");

    const [slabCount] = await db.query(
      "SELECT COUNT(*) AS count FROM warehouse_slabs"
    );
    if (slabCount[0].count === 0) {
      const [planRes] = await db.query(
        "INSERT INTO warehouse_slab_plans (plan_name, default_item_name, is_default, description) VALUES ('Standard Cooling Slab', NULL, 1, 'Default storage slab rates')"
      );
      await db.query(
        `INSERT INTO warehouse_slabs (plan_id, min_days, max_days, rate_per_day, description) VALUES
        (?, 0, 15, 10.00, '0 to 15 Days Slab'),
        (?, 16, 30, 15.00, '16 to 30 Days Slab'),
        (?, 31, NULL, 20.00, 'Above 30 Days Slab')`,
        [planRes.insertId, planRes.insertId, planRes.insertId]
      );
    } else {
      const [planCount] = await db.query("SELECT COUNT(*) AS count FROM warehouse_slab_plans");
      if (planCount[0].count === 0) {
        const [planRes] = await db.query(
          "INSERT INTO warehouse_slab_plans (plan_name, default_item_name, is_default, description) VALUES ('Standard Cooling Slab', NULL, 1, 'Default storage slab rates')"
        );
        await db.query("UPDATE warehouse_slabs SET plan_id = ? WHERE plan_id IS NULL", [planRes.insertId]);
      }
    }

    // 5. Warehouse cooling store items (internal store stock + outside customer items)
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        batch_code VARCHAR(50) NOT NULL UNIQUE,
        item_master_id INT NULL,
        owner_type ENUM('internal', 'outside') NOT NULL DEFAULT 'internal',
        customer_id INT NULL,
        item_name VARCHAR(200) NOT NULL,
        category VARCHAR(100) NULL,
        quantity DECIMAL(10, 2) NOT NULL DEFAULT 0,
        remaining_quantity DECIMAL(10, 2) NOT NULL DEFAULT 0,
        unit VARCHAR(50) NOT NULL DEFAULT 'boxes',
        storage_temp VARCHAR(30) NULL,
        in_date DATE NOT NULL,
        expected_out_date DATE NULL,
        lorry_no VARCHAR(50) NULL,
        driver_name VARCHAR(120) NULL,
        token_no VARCHAR(50) NULL,
        status ENUM('in_store', 'partial_out', 'out') NOT NULL DEFAULT 'in_store',
        notes TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES warehouse_customers(id) ON DELETE SET NULL
      )
    `);
    await ensureColumn("warehouse_items", "item_master_id", "INT NULL");
    await ensureColumn("warehouse_items", "storage_location", "VARCHAR(100) NULL");

    // 6. Gate Passes & Tokens (for lorry & human entry/exit)
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_gate_passes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        pass_no VARCHAR(50) NOT NULL UNIQUE,
        pass_type ENUM('in', 'out_store', 'out_invoice', 'out_outside') NOT NULL,
        item_id INT NULL,
        owner_type ENUM('internal', 'outside') NOT NULL DEFAULT 'outside',
        customer_id INT NULL,
        lorry_no VARCHAR(50) NULL,
        person_name VARCHAR(120) NOT NULL,
        person_id_no VARCHAR(60) NULL,
        quantity_moved DECIMAL(10, 2) NOT NULL DEFAULT 0,
        unit VARCHAR(50) NULL,
        invoice_ref VARCHAR(80) NULL,
        slab_days INT DEFAULT 0,
        slab_amount DECIMAL(10, 2) DEFAULT 0,
        status ENUM('active', 'used', 'cancelled') NOT NULL DEFAULT 'active',
        issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        used_at TIMESTAMP NULL,
        FOREIGN KEY (item_id) REFERENCES warehouse_items(id) ON DELETE SET NULL,
        FOREIGN KEY (customer_id) REFERENCES warehouse_customers(id) ON DELETE SET NULL
      )
    `);
    await ensureColumn("warehouse_items", "item_master_id", "INT NULL");
    await ensureColumn("warehouse_items", "storage_location", "VARCHAR(100) NULL");

    // 7. Outbound logs (tracks all 3 outbound paths)
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_outbound_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        item_id INT NOT NULL,
        outbound_path ENUM('direct_to_store', 'store_invoice_pickup', 'outside_customer_pickup') NOT NULL,
        quantity_out DECIMAL(10, 2) NOT NULL,
        out_date DATE NOT NULL,
        invoice_no VARCHAR(80) NULL,
        gate_pass_id INT NULL,
        days_stored INT DEFAULT 0,
        slab_rate DECIMAL(10, 2) DEFAULT 0,
        total_storage_charge DECIMAL(10, 2) DEFAULT 0,
        notes TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (item_id) REFERENCES warehouse_items(id) ON DELETE CASCADE,
        FOREIGN KEY (gate_pass_id) REFERENCES warehouse_gate_passes(id) ON DELETE SET NULL
      )
    `);
    await ensureColumn(
      "warehouse_outbound_logs",
      "payment_status",
      "ENUM('paid', 'pending') NOT NULL DEFAULT 'paid'"
    );
    await ensureColumn(
      "warehouse_outbound_logs",
      "payment_method",
      "VARCHAR(50) NULL"
    );
    await ensureColumn(
      "warehouse_outbound_logs",
      "advance_used",
      "DECIMAL(12, 2) NOT NULL DEFAULT 0"
    );

    // 7b. Storage Rent / Advance Payments (paid while stock is still in cooling store)
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_rent_payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        receipt_no VARCHAR(50) NOT NULL UNIQUE,
        item_id INT NOT NULL,
        customer_id INT NULL,
        amount DECIMAL(12, 2) NOT NULL,
        payment_date DATE NOT NULL,
        payment_method VARCHAR(50) NOT NULL DEFAULT 'Cash',
        notes VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (item_id) REFERENCES warehouse_items(id) ON DELETE CASCADE,
        FOREIGN KEY (customer_id) REFERENCES warehouse_customers(id) ON DELETE SET NULL
      )
    `);

    // 8. Staff Audit Logs
    await db.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        username VARCHAR(100) NULL,
        system_name VARCHAR(30) NOT NULL DEFAULT 'warehouse',
        action VARCHAR(120) NOT NULL,
        details TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 9. Number Series Configuration
    await db.query(`
      CREATE TABLE IF NOT EXISTS number_series (
        id INT AUTO_INCREMENT PRIMARY KEY,
        series_key VARCHAR(60) NOT NULL UNIQUE,
        label VARCHAR(120) NOT NULL,
        system_name VARCHAR(30) NOT NULL DEFAULT 'warehouse',
        mode ENUM('auto', 'manual') NOT NULL DEFAULT 'auto',
        prefix VARCHAR(30) NOT NULL DEFAULT '',
        suffix VARCHAR(30) NOT NULL DEFAULT '',
        reset_type ENUM('never', 'monthly', 'yearly') NOT NULL DEFAULT 'monthly',
        include_period TINYINT(1) NOT NULL DEFAULT 1,
        digits INT NOT NULL DEFAULT 4,
        next_number INT NOT NULL DEFAULT 1,
        last_period VARCHAR(10) NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    const [nsCount] = await db.query("SELECT COUNT(*) AS count FROM number_series");
    if (nsCount[0].count === 0) {
      await db.query(`
        INSERT INTO number_series
          (series_key, label, system_name, mode, prefix, suffix, reset_type, include_period, digits, next_number)
        VALUES
          ('warehouse_batch', 'Cooling Store Batch Code', 'warehouse', 'auto', 'WH-', '', 'monthly', 1, 4, 1),
          ('warehouse_token', 'Cooling IN Token / Pass', 'warehouse', 'auto', 'TKN-', '', 'monthly', 1, 4, 1),
          ('warehouse_gate_pass', 'Outbound Gate Pass No', 'warehouse', 'auto', 'GP-', '', 'monthly', 1, 4, 1),
          ('cyms_invoice', 'CYMS Invoice Number', 'cyms', 'auto', 'INV-', '', 'yearly', 1, 4, 1)
      `);
    }

    // 10. Warehouse Company Settings
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_company_settings (
        id INT PRIMARY KEY DEFAULT 1,
        company_name VARCHAR(200) NOT NULL DEFAULT 'Cooling Warehouse Management',
        tagline VARCHAR(200) NULL,
        address TEXT NULL,
        phone VARCHAR(80) NULL,
        email VARCHAR(120) NULL,
        website VARCHAR(120) NULL,
        tax_reg_no VARCHAR(80) NULL,
        logo_data LONGTEXT NULL,
        auto_prompt_print TINYINT(1) NOT NULL DEFAULT 1,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    await ensureColumn("warehouse_company_settings", "auto_prompt_print", "TINYINT(1) NOT NULL DEFAULT 1");
    await db.query(`
      INSERT IGNORE INTO warehouse_company_settings (id, company_name, tagline)
      VALUES (1, 'Cooling Warehouse Management', 'Cold Storage & Logistics')
    `);

    // 11. Editable Print Templates (No-Code Word-like Editor)
    await db.query(`
      CREATE TABLE IF NOT EXISTS print_templates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        template_key VARCHAR(60) NOT NULL UNIQUE,
        title VARCHAR(150) NOT NULL,
        header_title VARCHAR(200) NOT NULL,
        sub_header VARCHAR(200) NULL,
        body_html LONGTEXT NULL,
        footer_html LONGTEXT NULL,
        show_logo TINYINT(1) NOT NULL DEFAULT 1,
        show_signatures TINYINT(1) NOT NULL DEFAULT 1,
        accent_color VARCHAR(20) NOT NULL DEFAULT '#0f172a',
        paper_size VARCHAR(30) NOT NULL DEFAULT 'A4',
        font_size INT NOT NULL DEFAULT 13,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    await ensureColumn("print_templates", "layout_json", "LONGTEXT NULL");
    await ensureColumn("print_templates", "orientation", "ENUM('portrait', 'landscape') NOT NULL DEFAULT 'portrait'");
    await ensureColumn("print_templates", "preprinted_mode", "TINYINT(1) NOT NULL DEFAULT 0");
    await ensureColumn("print_templates", "bg_image", "LONGTEXT NULL");
    await ensureColumn("print_templates", "doc_type", "VARCHAR(60) NULL");
    await ensureColumn("print_templates", "is_default", "TINYINT(1) NOT NULL DEFAULT 1");
    await ensureColumn("print_templates", "auto_prompt_print", "TINYINT(1) NOT NULL DEFAULT 1");

    await db.query(
      "ALTER TABLE print_templates MODIFY COLUMN paper_size VARCHAR(30) NOT NULL DEFAULT 'A4'"
    );

    await db.query(
      "UPDATE print_templates SET doc_type = template_key WHERE doc_type IS NULL"
    );

    await db.query(`
      INSERT IGNORE INTO print_templates
        (template_key, doc_type, title, header_title, sub_header, paper_size, orientation, is_default, auto_prompt_print)
      VALUES
        ('temp_invoice', 'temp_invoice', 'Temporary / Proforma Token Invoice', 'TEMPORARY / PROFORMA TOKEN INVOICE', 'Estimated Storage Charge', 'A4', 'portrait', 1, 1),
        ('rent_receipt', 'rent_receipt', 'Storage Rent / Advance Receipt', 'STORAGE RENT / ADVANCE PAYMENT RECEIPT', 'Advance / Interim Storage Rent', 'A4', 'portrait', 1, 1)
    `);

    const [ptCount] = await db.query("SELECT COUNT(*) AS count FROM print_templates");
    if (ptCount[0].count === 0) {
      await db.query(`
        INSERT INTO print_templates
          (template_key, title, header_title, sub_header, body_html, footer_html, show_logo, show_signatures, accent_color, paper_size, font_size)
        VALUES
          ('gate_pass_in', 'Cooling Store IN Token', 'COOLING STORE IN — TOKEN / GATE PASS', 'Authorized Entry Slip', '<p><strong>Token / Pass No:</strong> {{pass_no}}</p><p><strong>Date &amp; Time:</strong> {{date}}</p><p><strong>Customer:</strong> {{customer_name}} {{customer_phone}}</p><p><strong>Batch:</strong> {{batch_code}} | <strong>Item:</strong> {{item_name}} ({{quantity}})</p><p><strong>Lorry No:</strong> {{lorry_no}} | <strong>Driver / Person:</strong> {{person_name}}</p>', '<p>Please keep this token safely for item collection.</p>', 1, 1, '#0e7490', 'A4', 13),
          ('gate_pass_out', 'Outbound Gate Pass', 'WAREHOUSE OUTBOUND GATE PASS', 'Authorized Exit Slip', '<p><strong>Gate Pass No:</strong> {{pass_no}}</p><p><strong>Date &amp; Time:</strong> {{date}}</p><p><strong>Invoice / Ref:</strong> {{invoice_ref}}</p><p><strong>Batch:</strong> {{batch_code}} | <strong>Item:</strong> {{item_name}} ({{quantity}})</p><p><strong>Lorry No:</strong> {{lorry_no}} | <strong>Receiver:</strong> {{person_name}} ({{person_id_no}})</p>', '<p>Verified at warehouse gate prior to vehicle exit.</p>', 1, 1, '#1d4ed8', 'A4', 13),
          ('path3_receipt', 'Outside Customer Pickup & Slab Receipt', 'GATE PASS &amp; COOLING STORAGE RECEIPT', 'Outside Customer Collection', '<p><strong>Gate Pass No:</strong> {{pass_no}}</p><p><strong>Date &amp; Time:</strong> {{date}}</p><p><strong>Outside Customer:</strong> {{customer_name}} {{customer_phone}}</p><p><strong>Batch:</strong> {{batch_code}} | <strong>Item:</strong> {{item_name}} ({{quantity}})</p><p><strong>Lorry No:</strong> {{lorry_no}} | <strong>Person:</strong> {{person_name}}</p><p><strong>Days Stored:</strong> {{days_stored}} days | <strong>Total Storage Charge:</strong> Rs. {{total_charge}}</p>', '<p>Thank you for storing with {{company_name}}.</p>', 1, 1, '#b45309', 'A4', 13),
          ('warehouse_report', 'Cooling Warehouse Report Header', 'COOLING WAREHOUSE REPORT', 'Management Summary', '<p>Generated for <strong>{{company_name}}</strong></p>', '<p>Confidential — Internal &amp; Management Use</p>', 1, 0, '#0f172a', 'A4', 12)
      `);
    }

    // 12. Warehouse Units
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_units (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(40) NOT NULL UNIQUE,
        label VARCHAR(60) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const [unitCount] = await db.query("SELECT COUNT(*) AS count FROM warehouse_units");
    if (unitCount[0].count === 0) {
      await db.query(`
        INSERT INTO warehouse_units (name, label)
        VALUES
          ('boxes', 'Boxes'),
          ('kg', 'Kg'),
          ('pallets', 'Pallets'),
          ('bags', 'Bags'),
          ('crates', 'Crates')
      `);
    }


    // 13. Warehouse Rooms / Rack Locations
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_rooms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL UNIQUE,
        default_temp VARCHAR(30) NULL,
        notes VARCHAR(200) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const [roomCount] = await db.query("SELECT COUNT(*) AS count FROM warehouse_rooms");
    if (roomCount[0].count === 0) {
      await db.query(`
        INSERT INTO warehouse_rooms (name, default_temp)
        VALUES
          ('Room A - Rack 1', '-18°C'),
          ('Room A - Rack 2', '-18°C'),
          ('Room B - Rack 1', '-4°C'),
          ('Freezer Bay 1', '-20°C')
      `);
    }

    // 14. Warehouse Categories
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const [whCatCount] = await db.query("SELECT COUNT(*) AS count FROM warehouse_categories");
    if (whCatCount[0].count === 0) {
      await db.query(`
        INSERT INTO warehouse_categories (name)
        VALUES
          ('Seafood'),
          ('Meat & Poultry'),
          ('Dairy'),
          ('Vegetables & Fruits'),
          ('Oil & Fats'),
          ('Beverages'),
          ('General')
      `);
    }

    console.log("Database schema initialized successfully");
  } catch (err) {
    console.error("Database initialization error:", err);
  }
}

module.exports = initDb;
