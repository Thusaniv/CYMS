const db = require("../config/db");

class YardSettings {
  static async get() {
    const [rows] = await db.query(
      "SELECT * FROM yard_settings WHERE id = 1"
    );
    return rows[0];
  }

  static async save(data) {
    const {
      yardName,
      address,
      contact,
      email,
      groundRent20ft,
      groundRent40ft,
      pluggingRate,
      overstayDays,
      currency,
      logo,
    } = data;

    await db.query(
      `INSERT INTO yard_settings
       (id, yard_name, address, contact, email,
        ground_rent_20ft, ground_rent_40ft, plugging_rate,
        overstay_days, currency, logo)
       VALUES (1,?,?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE
        yard_name = VALUES(yard_name),
        address = VALUES(address),
        contact = VALUES(contact),
        email = VALUES(email),
        ground_rent_20ft = VALUES(ground_rent_20ft),
        ground_rent_40ft = VALUES(ground_rent_40ft),
        plugging_rate = VALUES(plugging_rate),
        overstay_days = VALUES(overstay_days),
        currency = VALUES(currency),
        logo = VALUES(logo)
      `,
      [
        yardName,
        address,
        contact,
        email,
        groundRent20ft,
        groundRent40ft,
        pluggingRate,
        overstayDays,
        currency,
        logo || null,
      ]
    );
  }
}

module.exports = YardSettings;
