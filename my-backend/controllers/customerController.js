const Customer = require("../models/Customer");
const pool = require("../config/db");

exports.getAllCustomers = async (req, res) => {
  try {
    const customers = await Customer.getAll();
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: "Error fetching customers", error });
  }
};

exports.getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.getById(req.params.id);
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: "Error fetching customer", error });
  }
};

exports.createCustomer = async (req, res) => {
  try {
    const id = await Customer.create(req.body);
    res.status(201).json({ message: "Customer created", id });
  } catch (error) {
    res.status(500).json({ message: "Error creating customer", error });
  }
};

exports.updateCustomer = async (req, res) => {
  try {
    const affectedRows = await Customer.update(req.params.id, req.body);
    if (!affectedRows) return res.status(404).json({ message: "Customer not found" });
    res.json({ message: "Customer updated" });
  } catch (error) {
    res.status(500).json({ message: "Error updating customer", error });
  }
};

exports.deleteCustomer = async (req, res) => {
  try {
    const customerId = req.params.id;

    // Check if customer has associated containers
    const [containers] = await pool.query(
      "SELECT COUNT(*) as count FROM containers WHERE customer_id = ?",
      [customerId]
    );

    // Check if customer has associated invoices
    const [invoices] = await pool.query(
      "SELECT COUNT(*) as count FROM invoices WHERE customer_id = ?",
      [customerId]
    );

    if (containers[0].count > 0 || invoices[0].count > 0) {
      return res.status(400).json({ 
        message: "Cannot delete customer. Customer has associated containers or invoices." 
      });
    }

    const affectedRows = await Customer.delete(customerId);
    if (!affectedRows) return res.status(404).json({ message: "Customer not found" });
    res.json({ message: "Customer deleted" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting customer", error });
  }
};
