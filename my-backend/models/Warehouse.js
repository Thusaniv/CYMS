const db = require("../config/db");
const NumberSeries = require("./NumberSeries");

const generateCode = (prefix) => {
  const now = new Date();
  const ymd = now.toISOString().slice(2, 10).replace(/-/g, "");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${ymd}-${rand}`;
};

class Warehouse {
  // ---------------- DASHBOARD ----------------
  static async getDashboardStats() {
    const [inStore] = await db.query(
      "SELECT COUNT(*) AS count, COALESCE(SUM(remaining_quantity), 0) AS qty FROM warehouse_items WHERE status IN ('in_store', 'partial_out')"
    );
    const [internalCount] = await db.query(
      "SELECT COUNT(*) AS count FROM warehouse_items WHERE owner_type = 'internal' AND status IN ('in_store', 'partial_out')"
    );
    const [outsideCount] = await db.query(
      "SELECT COUNT(*) AS count FROM warehouse_items WHERE owner_type = 'outside' AND status IN ('in_store', 'partial_out')"
    );
    const [activePasses] = await db.query(
      "SELECT COUNT(*) AS count FROM warehouse_gate_passes WHERE status = 'active'"
    );
    const [revenue] = await db.query(
      `SELECT
        COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_storage_charge ELSE 0 END), 0) AS paid,
        COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN total_storage_charge ELSE 0 END), 0) AS pending,
        COALESCE(SUM(total_storage_charge), 0) AS total
       FROM warehouse_outbound_logs
       WHERE outbound_path = 'outside_customer_pickup'`
    );
    const [overdueRows] = await db.query(
      `SELECT i.id, i.batch_code, i.item_name, i.remaining_quantity, i.unit, i.expected_out_date, i.storage_location,
              c.name AS customer_name, c.phone AS customer_phone
       FROM warehouse_items i
       LEFT JOIN warehouse_customers c ON i.customer_id = c.id
       WHERE i.owner_type = 'outside'
         AND i.status IN ('in_store', 'partial_out')
         AND i.expected_out_date IS NOT NULL
         AND i.expected_out_date < CURDATE()
       ORDER BY i.expected_out_date ASC`
    );
    const [recentOutbound] = await db.query(
      `SELECT o.*, i.batch_code, i.item_name, i.unit, i.owner_type,
              c.name AS customer_name, gp.pass_no
       FROM warehouse_outbound_logs o
       JOIN warehouse_items i ON o.item_id = i.id
       LEFT JOIN warehouse_customers c ON i.customer_id = c.id
       LEFT JOIN warehouse_gate_passes gp ON o.gate_pass_id = gp.id
       ORDER BY o.created_at DESC
       LIMIT 10`
    );

    const [pathStats] = await db.query(
      `SELECT outbound_path, COUNT(*) AS count
       FROM warehouse_outbound_logs
       GROUP BY outbound_path`
    );

    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const weeklyMovement = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ymd = d.toISOString().slice(0, 10);
      const [inRows] = await db.query(
        "SELECT COUNT(*) AS count FROM warehouse_items WHERE in_date = ?",
        [ymd]
      );
      const [outRows] = await db.query(
        "SELECT COUNT(*) AS count FROM warehouse_outbound_logs WHERE out_date = ?",
        [ymd]
      );
      weeklyMovement.push({
        day: days[d.getDay()],
        in: Number(inRows[0].count || 0),
        out: Number(outRows[0].count || 0),
      });
    }

    return {
      totalItemsInStore: Number(inStore[0].count || 0),
      totalQuantityInStore: Number(inStore[0].qty || 0),
      internalBatches: Number(internalCount[0].count || 0),
      outsideBatches: Number(outsideCount[0].count || 0),
      activeGatePasses: Number(activePasses[0].count || 0),
      outsideStorageRevenue: Number(revenue[0].total || 0),
      outsideRevenuePaid: Number(revenue[0].paid || 0),
      outsideRevenuePending: Number(revenue[0].pending || 0),
      overdueCount: overdueRows.length,
      overdueList: overdueRows,
      pathBreakdown: {
        path1: Number(pathStats.find((p) => p.outbound_path === "direct_to_store")?.count || 0),
        path2: Number(pathStats.find((p) => p.outbound_path === "store_invoice_pickup")?.count || 0),
        path3: Number(pathStats.find((p) => p.outbound_path === "outside_customer_pickup")?.count || 0),
      },
      weeklyMovement,
      recentOutbound,
    };
  }

  // ---------------- CUSTOMERS (OUTSIDE) ----------------
  static async getCustomers() {
    const [rows] = await db.query(
      "SELECT * FROM warehouse_customers ORDER BY created_at DESC"
    );
    return rows;
  }

  static async createCustomer({ name, company_name, phone, address }) {
    const [res] = await db.query(
      "INSERT INTO warehouse_customers (name, company_name, phone, address) VALUES (?, ?, ?, ?)",
      [name, company_name || null, phone || null, address || null]
    );
    return res.insertId;
  }

  static async updateCustomer(id, { name, company_name, phone, address }) {
    const [res] = await db.query(
      "UPDATE warehouse_customers SET name = ?, company_name = ?, phone = ?, address = ? WHERE id = ?",
      [name, company_name || null, phone || null, address || null, id]
    );
    return res.affectedRows > 0;
  }

  static async deleteCustomer(id) {
    const [res] = await db.query("DELETE FROM warehouse_customers WHERE id = ?", [id]);
    return res.affectedRows > 0;
  }

  // ---------------- SLABS ----------------
  static async getSlabs() {
    const [rows] = await db.query(
      "SELECT * FROM warehouse_slabs ORDER BY min_days ASC"
    );
    return rows;
  }

  static async createSlab({ min_days, max_days, rate_per_day, description }) {
    const [res] = await db.query(
      "INSERT INTO warehouse_slabs (min_days, max_days, rate_per_day, description) VALUES (?, ?, ?, ?)",
      [
        Number(min_days),
        max_days !== "" && max_days !== null && max_days !== undefined ? Number(max_days) : null,
        Number(rate_per_day),
        description || null,
      ]
    );
    return res.insertId;
  }

  static async updateSlab(id, { min_days, max_days, rate_per_day, description }) {
    const [res] = await db.query(
      "UPDATE warehouse_slabs SET min_days = ?, max_days = ?, rate_per_day = ?, description = ? WHERE id = ?",
      [
        Number(min_days),
        max_days !== "" && max_days !== null && max_days !== undefined ? Number(max_days) : null,
        Number(rate_per_day),
        description || null,
        id,
      ]
    );
    return res.affectedRows > 0;
  }

  static async deleteSlab(id) {
    const [res] = await db.query("DELETE FROM warehouse_slabs WHERE id = ?", [id]);
    return res.affectedRows > 0;
  }

  static async calculateSlabCharge(inDate, outDate, quantity = 1) {
    const start = new Date(inDate);
    const end = new Date(outDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    const diffMs = end.getTime() - start.getTime();
    const daysStored = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

    const slabs = await this.getSlabs();
    let matchedSlab = slabs.find(
      (s) =>
        daysStored >= Number(s.min_days) &&
        (s.max_days === null || daysStored <= Number(s.max_days))
    );

    if (!matchedSlab && slabs.length > 0) {
      matchedSlab = slabs[slabs.length - 1];
    }

    const ratePerDay = matchedSlab ? Number(matchedSlab.rate_per_day) : 0;
    const totalCharge = daysStored * ratePerDay * Number(quantity || 1);

    return {
      daysStored,
      ratePerDay,
      slabDescription: matchedSlab?.description || `${daysStored} days`,
      totalCharge: Number(totalCharge.toFixed(2)),
    };
  }

  // ---------------- ITEM MASTER ----------------
  static async getItemMaster() {
    const [rows] = await db.query(
      "SELECT * FROM warehouse_item_master ORDER BY item_name ASC"
    );
    return rows;
  }

  static async createItemMaster({ item_code, item_name, category, default_unit, default_temp, description }) {
    const code = item_code && item_code.trim() ? item_code.trim() : generateCode("ITM");
    const [res] = await db.query(
      `INSERT INTO warehouse_item_master (item_code, item_name, category, default_unit, default_temp, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [code, item_name, category || null, default_unit || "boxes", default_temp || null, description || null]
    );
    return { id: res.insertId, item_code: code };
  }

  static async updateItemMaster(id, { item_code, item_name, category, default_unit, default_temp, description }) {
    const [res] = await db.query(
      `UPDATE warehouse_item_master
       SET item_code = ?, item_name = ?, category = ?, default_unit = ?, default_temp = ?, description = ?
       WHERE id = ?`,
      [item_code, item_name, category || null, default_unit || "boxes", default_temp || null, description || null, id]
    );
    return res.affectedRows > 0;
  }

  static async deleteItemMaster(id) {
    const [res] = await db.query("DELETE FROM warehouse_item_master WHERE id = ?", [id]);
    return res.affectedRows > 0;
  }

  // ---------------- ITEMS (COOLING STORE IN / INVENTORY) ----------------
  static async getItems(filters = {}) {
    let query = `
      SELECT i.*, c.name AS customer_name, c.company_name, c.phone AS customer_phone
      FROM warehouse_items i
      LEFT JOIN warehouse_customers c ON i.customer_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.owner_type) {
      query += " AND i.owner_type = ?";
      params.push(filters.owner_type);
    }
    if (filters.status) {
      query += " AND i.status = ?";
      params.push(filters.status);
    }

    query += " ORDER BY i.created_at DESC";
    const [rows] = await db.query(query, params);
    return rows;
  }

  static async getItemById(id) {
    const [rows] = await db.query(
      `SELECT i.*, c.name AS customer_name, c.company_name, c.phone AS customer_phone
       FROM warehouse_items i
       LEFT JOIN warehouse_customers c ON i.customer_id = c.id
       WHERE i.id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async getIncoming() {
    const [rows] = await db.query(
      `SELECT i.id, i.batch_code, i.item_name, i.quantity, i.unit, DATE_FORMAT(i.in_date, '%Y-%m-%d') AS in_date,
              i.owner_type, i.lorry_no, i.driver_name, c.name AS customer_name,
              c.phone AS customer_phone, gp.id AS gate_pass_id, gp.pass_no,
              gp.pass_type, gp.status AS gate_status, gp.person_name,
              gp.quantity_moved, gp.issued_at
       FROM warehouse_items i
       LEFT JOIN warehouse_customers c ON c.id = i.customer_id
       LEFT JOIN warehouse_gate_passes gp ON gp.id = (
         SELECT MAX(entry.id) FROM warehouse_gate_passes entry
         WHERE entry.item_id = i.id AND entry.pass_type = 'in'
       )
       ORDER BY i.created_at DESC, i.id DESC`
    );
    return rows;
  }

  static async createItem(data) {
    const batchCode = await NumberSeries.generateNext("warehouse_batch", data.batch_code);
    const tokenNo =
      data.owner_type === "outside"
        ? await NumberSeries.generateNext("warehouse_token", data.token_no)
        : null;
    const qty = Number(data.quantity || 0);

    const [res] = await db.query(
      `INSERT INTO warehouse_items
       (batch_code, item_master_id, owner_type, customer_id, item_name, category, quantity, remaining_quantity,
        unit, storage_temp, storage_location, in_date, expected_out_date, lorry_no, driver_name, token_no, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'in_store', ?)`,
      [
        batchCode,
        data.item_master_id || null,
        data.owner_type || "internal",
        data.owner_type === "outside" ? data.customer_id || null : null,
        data.item_name,
        data.category || null,
        qty,
        qty,
        data.unit || "boxes",
        data.storage_temp || null,
        data.storage_location || null,
        data.in_date,
        data.expected_out_date || null,
        data.lorry_no || null,
        data.driver_name || null,
        tokenNo,
        data.notes || null,
      ]
    );

    const itemId = res.insertId;

    // Auto-create an entry Gate Pass / Token for outside customers (or if lorry/driver provided)
    let gatePass = null;
    if (data.owner_type === "outside" || data.lorry_no) {
      const passNo = tokenNo || (await NumberSeries.generateNext("warehouse_token"));
      const [gpRes] = await db.query(
        `INSERT INTO warehouse_gate_passes
         (pass_no, pass_type, item_id, owner_type, customer_id, lorry_no, person_name,
          quantity_moved, unit, status)
         VALUES (?, 'in', ?, ?, ?, ?, ?, ?, ?, 'active')`,
        [
          passNo,
          itemId,
          data.owner_type || "internal",
          data.owner_type === "outside" ? data.customer_id || null : null,
          data.lorry_no || null,
          data.driver_name || "Driver / Customer",
          qty,
          data.unit || "boxes",
        ]
      );
      gatePass = { id: gpRes.insertId, pass_no: passNo };
    }

    return { id: itemId, batch_code: batchCode, token_no: tokenNo, gatePass };
  }

  static async updateItem(id, data) {
    const existing = await this.getItemById(id);
    if (!existing) return false;

    const newQty =
      data.quantity !== undefined && data.quantity !== ""
        ? Number(data.quantity)
        : Number(existing.quantity);
    const alreadyOut = Number(existing.quantity) - Number(existing.remaining_quantity);
    const newRemaining = Math.max(0, newQty - alreadyOut);

    const [res] = await db.query(
      `UPDATE warehouse_items
       SET item_name = ?, category = ?, quantity = ?, remaining_quantity = ?, unit = ?,
           in_date = ?, storage_location = ?, storage_temp = ?, expected_out_date = ?,
           lorry_no = ?, driver_name = ?, notes = ?
       WHERE id = ?`,
      [
        data.item_name ?? existing.item_name,
        data.category !== undefined ? data.category || null : existing.category,
        newQty,
        newRemaining,
        data.unit || existing.unit,
        data.in_date ? String(data.in_date).slice(0, 10) : existing.in_date,
        data.storage_location !== undefined ? data.storage_location || null : existing.storage_location,
        data.storage_temp !== undefined ? data.storage_temp || null : existing.storage_temp,
        data.expected_out_date !== undefined ? data.expected_out_date || null : existing.expected_out_date,
        data.lorry_no !== undefined ? data.lorry_no || null : existing.lorry_no,
        data.driver_name !== undefined ? data.driver_name || null : existing.driver_name,
        data.notes !== undefined ? data.notes || null : existing.notes,
        id,
      ]
    );
    return res.affectedRows > 0;
  }

  static async deleteItem(id) {
    const [res] = await db.query("DELETE FROM warehouse_items WHERE id = ?", [id]);
    return res.affectedRows > 0;
  }

  // ---------------- OUTBOUND (3 PATHS) ----------------
  static async processOutbound({
    item_id,
    outbound_path,
    quantity_out,
    out_date,
    invoice_no,
    pass_no,
    lorry_no,
    person_name,
    person_id_no,
    payment_status,
    payment_method,
    notes,
  }) {
    const item = await this.getItemById(item_id);
    if (!item) {
      throw new Error("Item not found");
    }

    const qtyOut = Number(quantity_out);
    if (qtyOut <= 0 || qtyOut > Number(item.remaining_quantity)) {
      throw new Error("Invalid outbound quantity");
    }

    // Validate path rules
    if (outbound_path === "outside_customer_pickup" && item.owner_type !== "outside") {
      throw new Error("Path 3 is only for Outside Customer items");
    }
    if (
      (outbound_path === "direct_to_store" || outbound_path === "store_invoice_pickup") &&
      item.owner_type !== "internal"
    ) {
      throw new Error("Paths 1 and 2 are only for Internal Store items");
    }

    // Calculate slab charge ONLY for Path 3 (Outside Customer)
    let daysStored = 0;
    let slabRate = 0;
    let totalCharge = 0;

    if (outbound_path === "outside_customer_pickup") {
      const calc = await this.calculateSlabCharge(item.in_date, out_date, qtyOut);
      daysStored = calc.daysStored;
      slabRate = calc.ratePerDay;
      totalCharge = calc.totalCharge;
    }

    // Create Gate Pass / Token for Path 2 & Path 3 (and optionally Path 1 if person/lorry provided)
    let gatePassId = null;
    let passNo = null;
    if (outbound_path !== "direct_to_store" || lorry_no || person_name) {
      const passType =
        outbound_path === "direct_to_store"
          ? "out_store"
          : outbound_path === "store_invoice_pickup"
          ? "out_invoice"
          : "out_outside";

      passNo = await NumberSeries.generateNext("warehouse_gate_pass", pass_no);
      const [gpRes] = await db.query(
        `INSERT INTO warehouse_gate_passes
         (pass_no, pass_type, item_id, owner_type, customer_id, lorry_no, person_name,
          person_id_no, quantity_moved, unit, invoice_ref, slab_days, slab_amount, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
        [
          passNo,
          passType,
          item.id,
          item.owner_type,
          item.customer_id || null,
          lorry_no || null,
          person_name || "Store Staff",
          person_id_no || null,
          qtyOut,
          item.unit,
          invoice_no || null,
          daysStored,
          totalCharge,
        ]
      );
      gatePassId = gpRes.insertId;
    }

    // Update item remaining quantity and status
    const newRemaining = Number(item.remaining_quantity) - qtyOut;
    const newStatus = newRemaining <= 0 ? "out" : "partial_out";

    await db.query(
      "UPDATE warehouse_items SET remaining_quantity = ?, status = ? WHERE id = ?",
      [newRemaining, newStatus, item.id]
    );

    // Log outbound
    const payStatus =
      outbound_path === "outside_customer_pickup"
        ? payment_status === "pending"
          ? "pending"
          : "paid"
        : "paid";

    const [logRes] = await db.query(
      `INSERT INTO warehouse_outbound_logs
       (item_id, outbound_path, quantity_out, out_date, invoice_no, gate_pass_id,
        days_stored, slab_rate, total_storage_charge, payment_status, payment_method, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        outbound_path,
        qtyOut,
        out_date,
        invoice_no || null,
        gatePassId,
        daysStored,
        slabRate,
        totalCharge,
        payStatus,
        payment_method || null,
        notes || null,
      ]
    );

    return {
      outboundId: logRes.insertId,
      gatePassId,
      passNo,
      daysStored,
      slabRate,
      totalCharge,
      remainingQuantity: newRemaining,
      status: newStatus,
    };
  }

  static async markOutboundPaid(id, payment_method = "Cash") {
    const [res] = await db.query(
      "UPDATE warehouse_outbound_logs SET payment_status = 'paid', payment_method = ? WHERE id = ?",
      [payment_method || "Cash", id]
    );
    return res.affectedRows > 0;
  }

  static async getOutboundLogs() {
    const [rows] = await db.query(
      `SELECT o.*, DATE_FORMAT(o.out_date, '%Y-%m-%d') AS out_date, i.batch_code, i.item_name, i.unit, i.owner_type,
              c.name AS customer_name, c.phone AS customer_phone, gp.pass_no, gp.pass_type, gp.status AS gate_status, gp.issued_at, gp.lorry_no, gp.person_name, gp.person_id_no
       FROM warehouse_outbound_logs o
       JOIN warehouse_items i ON o.item_id = i.id
       LEFT JOIN warehouse_customers c ON i.customer_id = c.id
       LEFT JOIN warehouse_gate_passes gp ON o.gate_pass_id = gp.id
       ORDER BY o.created_at DESC`
    );
    return rows;
  }

  // ---------------- GATE PASSES / TOKENS ----------------
  static async getGatePasses() {
    const [rows] = await db.query(
      `SELECT gp.*, i.batch_code, i.item_name, c.name AS customer_name, c.phone AS customer_phone
       FROM warehouse_gate_passes gp
       LEFT JOIN warehouse_items i ON gp.item_id = i.id
       LEFT JOIN warehouse_customers c ON gp.customer_id = c.id
       ORDER BY gp.issued_at DESC`
    );
    return rows;
  }

  static async verifyGatePass(id) {
    const [res] = await db.query(
      "UPDATE warehouse_gate_passes SET status = 'used', used_at = NOW() WHERE id = ? AND status = 'active'",
      [id]
    );
    return res.affectedRows > 0;
  }

  static async cancelGatePass(id) {
    const [res] = await db.query(
      "UPDATE warehouse_gate_passes SET status = 'cancelled' WHERE id = ? AND status = 'active'",
      [id]
    );
    return res.affectedRows > 0;
  }

  // ---------------- REPORTS ----------------
  static async getReport(filters = {}) {
    const { from, to, owner_type, customer_id, outbound_path, payment_status } = filters;

    const itemClauses = [];
    const itemParams = [];
    if (from) {
      itemClauses.push("i.in_date >= ?");
      itemParams.push(from);
    }
    if (to) {
      itemClauses.push("i.in_date <= ?");
      itemParams.push(to);
    }
    if (owner_type && owner_type !== "all") {
      itemClauses.push("i.owner_type = ?");
      itemParams.push(owner_type);
    }
    if (customer_id) {
      itemClauses.push("i.customer_id = ?");
      itemParams.push(customer_id);
    }
    const itemWhere = itemClauses.length ? `WHERE ${itemClauses.join(" AND ")}` : "";

    const [items] = await db.query(
      `SELECT i.*, c.name AS customer_name, c.phone AS customer_phone,
              DATEDIFF(CURDATE(), i.in_date) AS days_in_cooling
       FROM warehouse_items i
       LEFT JOIN warehouse_customers c ON i.customer_id = c.id
       ${itemWhere}
       ORDER BY i.in_date DESC, i.id DESC`,
      itemParams
    );

    const outClauses = [];
    const outParams = [];
    if (from) {
      outClauses.push("o.out_date >= ?");
      outParams.push(from);
    }
    if (to) {
      outClauses.push("o.out_date <= ?");
      outParams.push(to);
    }
    if (owner_type && owner_type !== "all") {
      outClauses.push("i.owner_type = ?");
      outParams.push(owner_type);
    }
    if (customer_id) {
      outClauses.push("i.customer_id = ?");
      outParams.push(customer_id);
    }
    if (outbound_path && outbound_path !== "all") {
      outClauses.push("o.outbound_path = ?");
      outParams.push(outbound_path);
    }
    if (payment_status && payment_status !== "all") {
      outClauses.push("o.payment_status = ?");
      outParams.push(payment_status);
    }
    const outWhere = outClauses.length ? `WHERE ${outClauses.join(" AND ")}` : "";

    const [outboundLogs] = await db.query(
      `SELECT o.*, i.batch_code, i.item_name, i.unit, i.owner_type,
              c.name AS customer_name, c.phone AS customer_phone,
              gp.pass_no, gp.pass_type, gp.lorry_no, gp.person_name, gp.person_id_no,
              gp.quantity_moved, gp.invoice_ref, gp.slab_days, gp.slab_amount, gp.status AS pass_status
       FROM warehouse_outbound_logs o
       JOIN warehouse_items i ON o.item_id = i.id
       LEFT JOIN warehouse_customers c ON i.customer_id = c.id
       LEFT JOIN warehouse_gate_passes gp ON o.gate_pass_id = gp.id
       ${outWhere}
       ORDER BY o.out_date DESC, o.id DESC`,
      outParams
    );

    const pendingDues = outboundLogs.filter(
      (o) => o.outbound_path === "outside_customer_pickup" && o.payment_status === "pending"
    );

    const agingItems = items
      .filter((i) => i.status !== "out")
      .map((i) => {
        const d = Math.max(0, Number(i.days_in_cooling || 0));
        const slabBucket = d <= 15 ? "0-15 Days" : d <= 30 ? "16-30 Days" : "31+ Days";
        return { ...i, days_in_cooling: d, slabBucket };
      });

    const itemMap = new Map();
    for (const i of items) {
      const key = `${i.item_name}__${i.unit}`;
      if (!itemMap.has(key)) {
        itemMap.set(key, {
          item_name: i.item_name,
          unit: i.unit,
          total_in: 0,
          remaining: 0,
          total_out: 0,
          batches: 0,
        });
      }
      const entry = itemMap.get(key);
      entry.total_in += Number(i.quantity || 0);
      entry.remaining += Number(i.remaining_quantity || 0);
      entry.total_out += Number(i.quantity || 0) - Number(i.remaining_quantity || 0);
      entry.batches += 1;
    }

    const outsideLogs = outboundLogs.filter((o) => o.outbound_path === "outside_customer_pickup");
    const totalOutsideRevenue = outsideLogs.reduce((s, o) => s + Number(o.total_storage_charge || 0), 0);
    const totalOutsidePaid = outsideLogs
      .filter((o) => o.payment_status === "paid")
      .reduce((s, o) => s + Number(o.total_storage_charge || 0), 0);
    const totalOutsidePending = outsideLogs
      .filter((o) => o.payment_status === "pending")
      .reduce((s, o) => s + Number(o.total_storage_charge || 0), 0);

    const summary = {
      totalBatchesIn: items.length,
      activeBatchesInCooling: agingItems.length,
      totalOutboundCount: outboundLogs.length,
      path1Count: outboundLogs.filter((o) => o.outbound_path === "direct_to_store").length,
      path2Count: outboundLogs.filter((o) => o.outbound_path === "store_invoice_pickup").length,
      path3Count: outsideLogs.length,
      totalOutsideRevenue,
      totalOutsidePaid,
      totalOutsidePending,
    };

    return {
      summary,
      items,
      outboundLogs,
      pendingDues,
      agingItems,
      itemSummary: Array.from(itemMap.values()),
    };
  }
}

module.exports = Warehouse;
