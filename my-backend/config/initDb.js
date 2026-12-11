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

    // 4. Warehouse cooling storage slab pricing (for outside customers)
    await db.query(`
      CREATE TABLE IF NOT EXISTS warehouse_slabs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        min_days INT NOT NULL,
        max_days INT NULL,
        rate_per_day DECIMAL(10, 2) NOT NULL,
        description VARCHAR(150) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const [slabCount] = await db.query(
      "SELECT COUNT(*) AS count FROM warehouse_slabs"
    );
    if (slabCount[0].count === 0) {
      await db.query(`
        INSERT INTO warehouse_slabs (min_days, max_days, rate_per_day, description) VALUES
        (0, 15, 10.00, '0 to 15 Days Slab'),
        (16, 30, 15.00, '16 to 30 Days Slab'),
        (31, NULL, 20.00, 'Above 30 Days Slab')
      `);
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

    console.log("Database schema initialized successfully");
  } catch (err) {
    console.error("Database initialization error:", err);
  }
}

module.exports = initDb;
