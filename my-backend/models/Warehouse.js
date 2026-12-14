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

  // ---------------- SLAB PLANS & TIERS ----------------
  static async getSlabPlans() {
    const [plans] = await db.query(
      "SELECT * FROM warehouse_slab_plans ORDER BY is_default DESC, id ASC"
    );
    const [tiers] = await db.query(
      "SELECT * FROM warehouse_slabs ORDER BY min_days ASC, id ASC"
    );
    return plans.map((p) => ({
      ...p,
      is_default: Boolean(p.is_default),
      tiers: tiers.filter((t) => Number(t.plan_id) === Number(p.id)),
    }));
  }

  static async createSlabPlan({ plan_name, default_item_name, default_category, is_default, description, tiers = [] }) {
    const cleanName = String(plan_name || "").trim();
    if (!cleanName) throw new Error("Slab plan name is required");
    const cleanItem = default_item_name && String(default_item_name).trim()
      ? String(default_item_name).trim()
      : null;
    const cleanCat = default_category && String(default_category).trim()
      ? String(default_category).trim()
      : null;

    if (is_default) {
      await db.query("UPDATE warehouse_slab_plans SET is_default = 0");
    }

    const [planRes] = await db.query(
      "INSERT INTO warehouse_slab_plans (plan_name, default_item_name, default_category, is_default, description) VALUES (?, ?, ?, ?, ?)",
      [cleanName, cleanItem, cleanCat, is_default ? 1 : 0, description || null]
    );
    const planId = planRes.insertId;

    for (const t of tiers) {
      await db.query(
        "INSERT INTO warehouse_slabs (plan_id, item_name, min_days, max_days, rate_per_day, description) VALUES (?, ?, ?, ?, ?, ?)",
        [
          planId,
          cleanItem,
          Number(t.min_days || 0),
          t.max_days !== "" && t.max_days !== null && t.max_days !== undefined ? Number(t.max_days) : null,
          Number(t.rate_per_day || 0),
          t.description || null,
        ]
      );
    }
    return planId;
  }

  static async updateSlabPlan(id, { plan_name, default_item_name, default_category, is_default, description, tiers = [] }) {
    const cleanName = String(plan_name || "").trim();
    if (!cleanName) throw new Error("Slab plan name is required");
    const cleanItem = default_item_name && String(default_item_name).trim()
      ? String(default_item_name).trim()
      : null;
    const cleanCat = default_category && String(default_category).trim()
      ? String(default_category).trim()
      : null;

    if (is_default) {
      await db.query("UPDATE warehouse_slab_plans SET is_default = 0 WHERE id <> ?", [id]);
    }

    const [res] = await db.query(
      "UPDATE warehouse_slab_plans SET plan_name = ?, default_item_name = ?, default_category = ?, is_default = ?, description = ? WHERE id = ?",
      [cleanName, cleanItem, cleanCat, is_default ? 1 : 0, description || null, id]
    );
    if (res.affectedRows === 0) return false;

    await db.query("DELETE FROM warehouse_slabs WHERE plan_id = ?", [id]);
    for (const t of tiers) {
      await db.query(
        "INSERT INTO warehouse_slabs (plan_id, item_name, min_days, max_days, rate_per_day, description) VALUES (?, ?, ?, ?, ?, ?)",
        [
          id,
          cleanItem,
          Number(t.min_days || 0),
          t.max_days !== "" && t.max_days !== null && t.max_days !== undefined ? Number(t.max_days) : null,
          Number(t.rate_per_day || 0),
          t.description || null,
        ]
      );
    }
    return true;
  }

  static async deleteSlabPlan(id) {
    await db.query("DELETE FROM warehouse_slabs WHERE plan_id = ?", [id]);
    const [res] = await db.query("DELETE FROM warehouse_slab_plans WHERE id = ?", [id]);
    return res.affectedRows > 0;
  }

  static async getSlabs() {
    const [rows] = await db.query(
      "SELECT * FROM warehouse_slabs ORDER BY COALESCE(NULLIF(TRIM(item_name), ''), '___default___') ASC, min_days ASC"
    );
    return rows;
  }

  static async createSlab({ item_name, min_days, max_days, rate_per_day, description }) {
    const cleanItem = item_name && String(item_name).trim() ? String(item_name).trim() : null;
    const [res] = await db.query(
      "INSERT INTO warehouse_slabs (item_name, min_days, max_days, rate_per_day, description) VALUES (?, ?, ?, ?, ?)",
      [
        cleanItem,
        Number(min_days),
        max_days !== "" && max_days !== null && max_days !== undefined ? Number(max_days) : null,
        Number(rate_per_day),
        description || null,
      ]
    );
    return res.insertId;
  }

  static async updateSlab(id, { item_name, min_days, max_days, rate_per_day, description }) {
    const cleanItem = item_name && String(item_name).trim() ? String(item_name).trim() : null;
    const [res] = await db.query(
      "UPDATE warehouse_slabs SET item_name = ?, min_days = ?, max_days = ?, rate_per_day = ?, description = ? WHERE id = ?",
      [
        cleanItem,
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

  static async calculateSlabCharge(inDate, outDate, quantity = 1, itemName = null, planId = null, itemCategory = null) {
    const start = new Date(inDate);
    const end = new Date(outDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    const diffMs = end.getTime() - start.getTime();
    const daysStored = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

    const plans = await this.getSlabPlans();
    const targetItem = String(itemName || "").trim().toLowerCase();
    const targetCategory = String(itemCategory || "").trim().toLowerCase();

    let selectedPlan = null;
    if (planId) {
      selectedPlan = plans.find((p) => Number(p.id) === Number(planId)) || null;
    }
    if (!selectedPlan && targetItem) {
      selectedPlan =
        plans.find(
          (p) => String(p.default_item_name || "").trim().toLowerCase() === targetItem
        ) || null;
    }
    if (!selectedPlan && targetCategory) {
      selectedPlan =
        plans.find(
          (p) => String(p.default_category || "").trim().toLowerCase() === targetCategory
        ) || null;
    }
    if (!selectedPlan) {
      selectedPlan = plans.find((p) => p.is_default) || plans[0] || null;
    }

    let pool = selectedPlan?.tiers || [];
    if (pool.length === 0) {
      const slabs = await this.getSlabs();
      const itemSlabs = targetItem
        ? slabs.filter((s) => String(s.item_name || "").trim().toLowerCase() === targetItem)
        : [];
      const defaultSlabs = slabs.filter((s) => !String(s.item_name || "").trim());
      pool = itemSlabs.length > 0 ? itemSlabs : defaultSlabs.length > 0 ? defaultSlabs : slabs;
    }

    let matchedSlab = pool.find(
      (s) =>
        daysStored >= Number(s.min_days) &&
        (s.max_days === null || daysStored <= Number(s.max_days))
    );

    if (!matchedSlab && pool.length > 0) {
      matchedSlab = pool[pool.length - 1];
    }

    // Flat rate per unit/kg for the matched day-range slab (not multiplied by daysStored)
    const ratePerUnit = matchedSlab ? Number(matchedSlab.rate_per_day) : 0;
    const totalCharge = ratePerUnit * Number(quantity || 1);

    return {
      daysStored,
      ratePerDay: ratePerUnit,
      ratePerUnit,
      planId: selectedPlan?.id || null,
      planName: selectedPlan?.plan_name || "Standard Slab",
      slabItem: selectedPlan?.default_item_name || matchedSlab?.item_name || "All Items (Default)",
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
      SELECT i.*, c.name AS customer_name, c.company_name, c.phone AS customer_phone,
             COALESCE((SELECT SUM(rp.amount) FROM warehouse_rent_payments rp WHERE rp.item_id = i.id), 0) AS total_rent_paid,
             COALESCE((SELECT SUM(ol.advance_used) FROM warehouse_outbound_logs ol WHERE ol.item_id = i.id), 0) AS total_advance_used,
             GREATEST(0,
               COALESCE((SELECT SUM(rp.amount) FROM warehouse_rent_payments rp WHERE rp.item_id = i.id), 0) -
               COALESCE((SELECT SUM(ol.advance_used) FROM warehouse_outbound_logs ol WHERE ol.item_id = i.id), 0)
             ) AS available_advance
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
      `SELECT i.*, c.name AS customer_name, c.company_name, c.phone AS customer_phone,
              COALESCE((SELECT SUM(rp.amount) FROM warehouse_rent_payments rp WHERE rp.item_id = i.id), 0) AS total_rent_paid,
              COALESCE((SELECT SUM(ol.advance_used) FROM warehouse_outbound_logs ol WHERE ol.item_id = i.id), 0) AS total_advance_used,
              GREATEST(0,
                COALESCE((SELECT SUM(rp.amount) FROM warehouse_rent_payments rp WHERE rp.item_id = i.id), 0) -
                COALESCE((SELECT SUM(ol.advance_used) FROM warehouse_outbound_logs ol WHERE ol.item_id = i.id), 0)
              ) AS available_advance
       FROM warehouse_items i
       LEFT JOIN warehouse_customers c ON i.customer_id = c.id
       WHERE i.id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  // ---------------- STORAGE RENT / ADVANCE PAYMENTS ----------------
  static async getRentPayments(itemId = null) {
    const params = [];
    let where = "";
    if (itemId) {
      where = "WHERE rp.item_id = ?";
      params.push(itemId);
    }
    const [rows] = await db.query(
      `SELECT rp.*, i.batch_code, i.item_name, i.unit, c.name AS customer_name, c.phone AS customer_phone
       FROM warehouse_rent_payments rp
       JOIN warehouse_items i ON rp.item_id = i.id
       LEFT JOIN warehouse_customers c ON rp.customer_id = c.id
       ${where}
       ORDER BY rp.payment_date DESC, rp.id DESC`,
      params
    );
    return rows;
  }

  static async createRentPayment({ item_id, amount, payment_date, payment_method, notes }) {
    const item = await this.getItemById(item_id);
    if (!item) throw new Error("Batch not found");
    const amt = Number(amount || 0);
    if (amt <= 0) throw new Error("Payment amount must be greater than 0");
    const receiptNo = generateCode("RENT");
    const pDate = payment_date || new Date().toISOString().slice(0, 10);
    const [res] = await db.query(
      `INSERT INTO warehouse_rent_payments
       (receipt_no, item_id, customer_id, amount, payment_date, payment_method, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [receiptNo, item.id, item.customer_id || null, amt, pDate, payment_method || "Cash", notes || null]
    );
    return {
      id: res.insertId,
      receipt_no: receiptNo,
      item_id: item.id,
      batch_code: item.batch_code,
      item_name: item.item_name,
      customer_name: item.customer_name || "Outside Customer",
      amount: amt,
      payment_date: pDate,
      payment_method: payment_method || "Cash",
      notes: notes || "",
    };
  }

  static async deleteRentPayment(id) {
    const [res] = await db.query("DELETE FROM warehouse_rent_payments WHERE id = ?", [id]);
    return res.affectedRows > 0;
  }

  static async getIncoming() {
    const [rows] = await db.query(
      `SELECT i.id, i.batch_code, i.item_master_id, i.item_name, i.category, i.quantity, i.unit,
              DATE_FORMAT(i.in_date, '%Y-%m-%d') AS in_date,
              DATE_FORMAT(i.expected_out_date, '%Y-%m-%d') AS expected_out_date,
              i.storage_temp, i.storage_location, i.notes,
              i.owner_type, i.customer_id, i.lorry_no, i.driver_name, c.name AS customer_name,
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

    const nextOwnerType = data.owner_type || existing.owner_type;
    const nextCustomerId =
      nextOwnerType === "outside"
        ? data.customer_id !== undefined
          ? data.customer_id || null
          : existing.customer_id
        : null;
    const nextItemMasterId =
      data.item_master_id !== undefined ? data.item_master_id || null : existing.item_master_id;

    const [res] = await db.query(
      `UPDATE warehouse_items
       SET owner_type = ?, customer_id = ?, item_master_id = ?, item_name = ?, category = ?, quantity = ?, remaining_quantity = ?, unit = ?,
           in_date = ?, storage_location = ?, storage_temp = ?, expected_out_date = ?,
           lorry_no = ?, driver_name = ?, notes = ?
       WHERE id = ?`,
      [
        nextOwnerType,
        nextCustomerId,
        nextItemMasterId,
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
    slab_plan_id,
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
    let grossCharge = 0;
    let advanceUsed = 0;
    let totalCharge = 0;

    if (outbound_path === "outside_customer_pickup") {
      const calc = await this.calculateSlabCharge(item.in_date, out_date, qtyOut, item.item_name, slab_plan_id || null, item.category || null);
      daysStored = calc.daysStored;
      slabRate = calc.ratePerUnit;
      grossCharge = calc.totalCharge;
      advanceUsed = Math.min(grossCharge, Number(item.available_advance || 0));
      totalCharge = Math.max(0, Number((grossCharge - advanceUsed).toFixed(2)));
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
        days_stored, slab_rate, total_storage_charge, advance_used, payment_status, payment_method, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        advanceUsed,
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
      grossCharge,
      advanceUsed,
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

  static async updateOutbound(id, data) {
    const [rows] = await db.query("SELECT * FROM warehouse_outbound_logs WHERE id = ?", [id]);
    const existing = rows[0];
    if (!existing) return false;

    const {
      out_date,
      invoice_no,
      lorry_no,
      person_name,
      person_id_no,
      payment_status,
      payment_method,
      notes,
    } = data;

    await db.query(
      `UPDATE warehouse_outbound_logs
       SET out_date = ?, invoice_no = ?, payment_status = ?, payment_method = ?, notes = ?
       WHERE id = ?`,
      [
        out_date || existing.out_date,
        invoice_no !== undefined ? invoice_no || null : existing.invoice_no,
        payment_status || existing.payment_status,
        payment_method !== undefined ? payment_method || null : existing.payment_method,
        notes !== undefined ? notes || null : existing.notes,
        id,
      ]
    );

    if (existing.gate_pass_id) {
      await db.query(
        `UPDATE warehouse_gate_passes
         SET lorry_no = COALESCE(?, lorry_no),
             person_name = COALESCE(?, person_name),
             person_id_no = COALESCE(?, person_id_no),
             invoice_ref = COALESCE(?, invoice_ref)
         WHERE id = ?`,
        [
          lorry_no !== undefined ? lorry_no || null : null,
          person_name !== undefined ? person_name || null : null,
          person_id_no !== undefined ? person_id_no || null : null,
          invoice_no !== undefined ? invoice_no || null : null,
          existing.gate_pass_id,
        ]
      );
    }

    return true;
  }

  static async deleteOutbound(id) {
    const [rows] = await db.query("SELECT * FROM warehouse_outbound_logs WHERE id = ?", [id]);
    const existing = rows[0];
    if (!existing) return false;

    const [itemRows] = await db.query("SELECT id, quantity, remaining_quantity FROM warehouse_items WHERE id = ?", [
      existing.item_id,
    ]);
    if (itemRows[0]) {
      const restored = Math.min(
        Number(itemRows[0].quantity),
        Number(itemRows[0].remaining_quantity) + Number(existing.quantity_out || 0)
      );
      const restoredStatus = restored >= Number(itemRows[0].quantity) ? "in" : "partial_out";
      await db.query("UPDATE warehouse_items SET remaining_quantity = ?, status = ? WHERE id = ?", [
        restored,
        restoredStatus,
        itemRows[0].id,
      ]);
    }

    await db.query("DELETE FROM warehouse_outbound_logs WHERE id = ?", [id]);
    if (existing.gate_pass_id) {
      await db.query("DELETE FROM warehouse_gate_passes WHERE id = ?", [existing.gate_pass_id]);
    }
    return true;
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
      `SELECT gp.*, i.batch_code, i.item_name, c.name AS customer_name, c.phone AS customer_phone,
              o.payment_method, o.payment_status
       FROM warehouse_gate_passes gp
       LEFT JOIN warehouse_items i ON gp.item_id = i.id
       LEFT JOIN warehouse_customers c ON gp.customer_id = c.id
       LEFT JOIN warehouse_outbound_logs o ON o.gate_pass_id = gp.id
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

    // 1. Customer-wise full stock history (IN -> OUT -> Still Remaining)
    const outByItemId = new Map();
    for (const o of outboundLogs) {
      if (!outByItemId.has(o.item_id)) outByItemId.set(o.item_id, []);
      outByItemId.get(o.item_id).push(o);
    }

    const customerMap = new Map();
    const ensureCustomer = (ownerType, custId, custName, custPhone) => {
      const key = ownerType === "own_store" || !custId ? "own_store" : `cust_${custId}`;
      if (!customerMap.has(key)) {
        customerMap.set(key, {
          customer_key: key,
          owner_type: ownerType === "own_store" || !custId ? "own_store" : "outside_customer",
          customer_id: custId || null,
          customer_name: ownerType === "own_store" || !custId ? "Own Store Stock" : custName || "Outside Customer",
          customer_phone: custPhone || "—",
          total_batches: 0,
          total_in: 0,
          total_out: 0,
          total_remaining: 0,
          total_charges: 0,
          paid_charges: 0,
          pending_charges: 0,
          last_in_date: null,
          last_out_date: null,
          batches: [],
        });
      }
      return customerMap.get(key);
    };

    for (const i of items) {
      const cEntry = ensureCustomer(i.owner_type, i.customer_id, i.customer_name, i.customer_phone);
      const qtyIn = Number(i.quantity || 0);
      const qtyRem = Number(i.remaining_quantity || 0);
      const qtyOut = Math.max(0, qtyIn - qtyRem);
      const batchOuts = outByItemId.get(i.id) || [];

      cEntry.total_batches += 1;
      cEntry.total_in += qtyIn;
      cEntry.total_out += qtyOut;
      cEntry.total_remaining += qtyRem;
      if (!cEntry.last_in_date || String(i.in_date) > String(cEntry.last_in_date)) {
        cEntry.last_in_date = i.in_date;
      }

      cEntry.batches.push({
        id: i.id,
        batch_code: i.batch_code,
        item_name: i.item_name,
        unit: i.unit,
        in_date: i.in_date,
        expected_out_date: i.expected_out_date,
        storage_location: i.storage_location,
        lorry_no: i.lorry_no,
        driver_name: i.driver_name,
        status: i.status,
        days_in_cooling: Math.max(0, Number(i.days_in_cooling || 0)),
        qty_in: qtyIn,
        qty_out: qtyOut,
        qty_remaining: qtyRem,
        out_history: batchOuts,
      });
    }

    for (const o of outboundLogs) {
      const cEntry = ensureCustomer(o.owner_type, o.customer_id, o.customer_name, o.customer_phone);
      const amt = Number(o.total_storage_charge || 0);
      cEntry.total_charges += amt;
      if (o.payment_status === "paid") cEntry.paid_charges += amt;
      if (o.payment_status === "pending") cEntry.pending_charges += amt;
      if (!cEntry.last_out_date || String(o.out_date) > String(cEntry.last_out_date)) {
        cEntry.last_out_date = o.out_date;
      }
    }

    // 2. Lorry-wise report (IN deliveries + OUT pickups)
    const lorryMap = new Map();
    const recordLorryMove = (rawLorry, move) => {
      const clean = String(rawLorry || "").trim().toUpperCase();
      if (!clean) return;
      if (!lorryMap.has(clean)) {
        lorryMap.set(clean, {
          lorry_no: clean,
          total_trips: 0,
          in_trips: 0,
          out_trips: 0,
          total_in_qty: 0,
          total_out_qty: 0,
          drivers: [],
          customers: [],
          last_activity_date: null,
          movements: [],
        });
      }
      const entry = lorryMap.get(clean);
      entry.total_trips += 1;
      if (move.direction === "IN") {
        entry.in_trips += 1;
        entry.total_in_qty += Number(move.quantity || 0);
      } else {
        entry.out_trips += 1;
        entry.total_out_qty += Number(move.quantity || 0);
      }
      if (move.driver_name && !entry.drivers.includes(move.driver_name)) {
        entry.drivers.push(move.driver_name);
      }
      if (move.customer_name && !entry.customers.includes(move.customer_name)) {
        entry.customers.push(move.customer_name);
      }
      if (!entry.last_activity_date || String(move.date) > String(entry.last_activity_date)) {
        entry.last_activity_date = move.date;
      }
      entry.movements.push(move);
    };

    for (const i of items) {
      recordLorryMove(i.lorry_no, {
        direction: "IN",
        date: i.in_date,
        batch_code: i.batch_code,
        item_name: i.item_name,
        quantity: Number(i.quantity || 0),
        unit: i.unit,
        customer_name: i.owner_type === "own_store" ? "Own Store" : i.customer_name || "Outside Customer",
        driver_name: i.driver_name || "—",
        pass_no: "—",
        detail: i.storage_location || "Cooling Store IN",
      });
    }

    for (const o of outboundLogs) {
      recordLorryMove(o.lorry_no, {
        direction: "OUT",
        date: o.out_date,
        batch_code: o.batch_code,
        item_name: o.item_name,
        quantity: Number(o.quantity_taken || 0),
        unit: o.unit,
        customer_name: o.owner_type === "own_store" ? "Own Store" : o.customer_name || "Outside Customer",
        driver_name: o.person_name || "—",
        pass_no: o.pass_no || "—",
        detail: o.outbound_path,
      });
    }

    return {
      summary,
      items,
      outboundLogs,
      pendingDues,
      agingItems,
      itemSummary: Array.from(itemMap.values()),
      customerSummary: Array.from(customerMap.values()),
      lorrySummary: Array.from(lorryMap.values()).sort((a, b) => b.total_trips - a.total_trips),
    };
  }
}

module.exports = Warehouse;
