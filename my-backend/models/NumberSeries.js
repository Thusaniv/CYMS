const db = require("../config/db");

const getCurrentPeriod = (resetType) => {
  const now = new Date();
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, "0");
  if (resetType === "monthly") return `${y}${m}`;
  if (resetType === "yearly") return y;
  return "";
};

const formatPreview = (row, overrideNumber = null) => {
  const period = row.include_period ? getCurrentPeriod(row.reset_type) : "";
  const effectiveNum =
    overrideNumber !== null
      ? overrideNumber
      : row.reset_type !== "never" &&
        row.last_period &&
        row.last_period !== getCurrentPeriod(row.reset_type)
      ? 1
      : Number(row.next_number || 1);

  const padded = String(effectiveNum).padStart(Number(row.digits || 4), "0");
  const mid = period ? `${period}-${padded}` : padded;
  return `${row.prefix || ""}${mid}${row.suffix || ""}`;
};

class NumberSeries {
  static async getAll() {
    const [rows] = await db.query("SELECT * FROM number_series ORDER BY id ASC");
    return rows.map((r) => ({
      ...r,
      include_period: Boolean(r.include_period),
      preview: formatPreview(r),
    }));
  }

  static async getByKey(seriesKey) {
    const [rows] = await db.query("SELECT * FROM number_series WHERE series_key = ?", [seriesKey]);
    if (!rows[0]) return null;
    return {
      ...rows[0],
      include_period: Boolean(rows[0].include_period),
      preview: formatPreview(rows[0]),
    };
  }

  static async update(seriesKey, data) {
    const {
      mode,
      prefix,
      suffix,
      reset_type,
      include_period,
      digits,
      next_number,
    } = data;

    const [res] = await db.query(
      `UPDATE number_series
       SET mode = ?, prefix = ?, suffix = ?, reset_type = ?, include_period = ?, digits = ?, next_number = ?
       WHERE series_key = ?`,
      [
        mode === "manual" ? "manual" : "auto",
        prefix ?? "",
        suffix ?? "",
        ["never", "monthly", "yearly"].includes(reset_type) ? reset_type : "monthly",
        include_period ? 1 : 0,
        Math.max(1, Math.min(8, Number(digits || 4))),
        Math.max(1, Number(next_number || 1)),
        seriesKey,
      ]
    );
    return res.affectedRows > 0;
  }

  static async generateNext(seriesKey, manualValue = null) {
    if (manualValue && String(manualValue).trim()) {
      return String(manualValue).trim();
    }

    const [rows] = await db.query("SELECT * FROM number_series WHERE series_key = ?", [seriesKey]);
    const row = rows[0];
    if (!row) {
      const rand = Math.floor(1000 + Math.random() * 9000);
      return `${seriesKey.toUpperCase()}-${rand}`;
    }

    const currentPeriod = getCurrentPeriod(row.reset_type);
    let num = Number(row.next_number || 1);

    if (row.reset_type !== "never" && row.last_period && row.last_period !== currentPeriod) {
      num = 1;
    }

    const generated = formatPreview(row, num);

    await db.query(
      "UPDATE number_series SET next_number = ?, last_period = ? WHERE series_key = ?",
      [num + 1, currentPeriod || row.last_period, seriesKey]
    );

    return generated;
  }
}

module.exports = NumberSeries;
