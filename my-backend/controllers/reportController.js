const db = require("../config/db");

// Helper to format date strings to YYYY-MM-DD
const formatDate = (d) => {
  if (!d) return null;
  const dt = new Date(d);
  return dt.toISOString().split("T")[0];
};

exports.getReport = async (req, res) => {
  try {
    const { customer, from, to } = req.query;

    // Build filter clauses without alias so we can apply any alias when building queries
    const baseClauses = [];
    const params = [];

    if (customer) {
      baseClauses.push("customer_id = ?");
      params.push(customer);
    }

    if (from) {
      baseClauses.push("receive_date >= ?");
      params.push(from);
    }

    if (to) {
      baseClauses.push("receive_date <= ?");
      params.push(to);
    }

    const makeWhere = (alias) => {
      if (!baseClauses.length) return "";
      return `WHERE ${baseClauses.map((c) => `${alias}.${c}`).join(" AND ")}`;
    };

    // Summary values (containers)
    const whereC = makeWhere('c');
    const [totalContainers] = await db.query(
      `SELECT COUNT(*) as count FROM containers c ${whereC}`,
      params
    );

    // Containers currently in yard (needs its own condition)
    const containersInYardWhere = whereC ? `${whereC} AND (c.is_out = 0 OR c.is_out IS NULL)` : `WHERE (c.is_out = 0 OR c.is_out IS NULL)`;
    const [containersInYard] = await db.query(
      `SELECT COUNT(*) as count FROM containers c ${containersInYardWhere}`,
      params
    );

    // Revenue (join invoices -> containers as c2)
    const whereC2 = makeWhere('c2');
    const [revenue] = await db.query(
      `SELECT COALESCE(SUM(total_amount),0) as total FROM invoices i
       JOIN containers c2 ON i.container_id = c2.id
       ${whereC2}`,
      params
    );

    // Average storage days (for containers)
    const [avgDays] = await db.query(
      `SELECT AVG(DATEDIFF(COALESCE(c.out_date, NOW()), c.receive_date)) as avg_days
       FROM containers c ${whereC}`,
      params
    );

    // Container records
    const [containers] = await db.query(
      `SELECT c.id, c.container_no as containerNo, cust.name as customer,
              DATE_FORMAT(c.receive_date, '%Y-%m-%d') as inDate,
              IF(c.out_date IS NULL, NULL, DATE_FORMAT(c.out_date, '%Y-%m-%d')) as outDate,
              DATEDIFF(COALESCE(c.out_date, NOW()), c.receive_date) as daysStored,
              CASE WHEN c.is_out = 1 THEN 'Completed' ELSE 'In Yard' END as status,
              COALESCE((SELECT total_amount FROM invoices i WHERE i.container_id = c.id ORDER BY i.id DESC LIMIT 1), 0) as charges
       FROM containers c
       LEFT JOIN customers cust ON c.customer_id = cust.id
       ${whereC}
       ORDER BY c.receive_date DESC
       LIMIT 100`,
      params
    );

    // Invoice records
    const [invoices] = await db.query(
      `SELECT i.invoice_no as id, cust.name as customer, DATE_FORMAT(i.created_at, '%Y-%m-%d') as date,
              i.total_amount as amount, i.status, i.container_id as containers
       FROM invoices i
       JOIN customers cust ON i.customer_id = cust.id
       JOIN containers c ON i.container_id = c.id
       ${whereC}
       ORDER BY i.created_at DESC
       LIMIT 100`,
      params
    );

    res.json({
      summary: {
        totalContainers: Number(totalContainers[0].count || 0),
        containersInYard: Number(containersInYard[0].count || 0),
        totalRevenue: Number(revenue[0].total || 0),
        avgStorageDays: Math.round(Number(avgDays[0].avg_days || 0)),
      },
      containers,
      invoices,
    });
  } catch (error) {
    console.error("GET REPORT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
};
