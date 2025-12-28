import { useState, useEffect } from "react";
import { MainLayout } from "../components/layouts/MainLayout";
import { PageHeader } from "../components/ui/page-header";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { FileText, Search, Printer, Eye, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "../lib/utils";
import api from "../api/axios";
import SelectContainerModal from "../components/modals/SelectContainerModal";
import GenerateInvoiceModal from "../components/modals/GenerateInvoiceModal";
import { useToast } from "../hooks/use-toast";
import { formatCurrency } from "../lib/currency";

/* ---------------- Helpers ---------------- */
const formatDate = (dateString) => {
  if (!dateString) return "-";
  return new Date(dateString).toISOString().split("T")[0];
};

const calculateDaysStayed = (receiveDate, outDate) => {
  if (!receiveDate) return 0;
  const start = new Date(receiveDate);
  const end = outDate ? new Date(outDate) : new Date();
  return Math.ceil((end - start) / (1000 * 60 * 60 * 24));
};

/* ---------------- Component ---------------- */
const Invoices = () => {
  const { toast } = useToast();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectContainerOpen, setSelectContainerOpen] = useState(false);
  const [generateInvoiceOpen, setGenerateInvoiceOpen] = useState(false);
  const [selectedContainerForInvoice, setSelectedContainerForInvoice] = useState(null);
  const [currency, setCurrency] = useState("INR");

  /* ---------------- Fetch invoices ---------------- */
  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await api.get("/invoices", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const mapped = res.data.map((inv) => ({
        id: inv.id,
        invoiceNo: inv.invoice_no,
        containerNo: inv.container_no,
        customer: inv.customer_name,
        daysStayed: inv.days_stayed,
        groundRent: Number(inv.ground_rent || 0),
        pluggingCharges: Number(inv.plugging_charges || 0),
        total: Number(inv.total_amount),
        status: inv.status,
        date: formatDate(inv.created_at),
      }));
      setInvoices(mapped);
    } catch (err) {
      console.error("Fetch invoices failed:", err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch invoices",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
    fetchCurrency();
  }, []);

  const fetchCurrency = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await api.get("/yard-settings", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data?.currency) {
        setCurrency(res.data.currency);
      }
    } catch (err) {
      console.error("Failed to fetch currency:", err);
    }
  };

  /* ---------------- Actions ---------------- */
  const handleViewInvoice = (invoice) => {
    setSelectedInvoice(invoice);
  };

 const handlePrintInvoice = (invoice) => {
  // Create a clean invoice HTML
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    toast({
      variant: "destructive",
      title: "Error",
      description: "Failed to open print window. Please allow popups.",
    });
    return;
  }

  const invoiceHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invoice ${invoice.invoiceNo || invoice.id}</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      padding: 40px;
      background: white;
      color: #1f2937;
      line-height: 1.6;
    }
    .invoice-container {
      max-width: 800px;
      margin: 0 auto;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      overflow: hidden;
    }
    .header {
      background: #111827;
      color: white;
      padding: 30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
      font-weight: bold;
    }
    .header p {
      margin: 8px 0 0;
      opacity: 0.9;
    }
    .content {
      padding: 40px;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 30px;
    }
    .section {
      margin-bottom: 30px;
    }
    .section h3 {
      border-bottom: 2px solid #e5e7eb;
      padding-bottom: 8px;
      margin-bottom: 16px;
      font-size: 18px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px dashed #e5e7eb;
    }
    .row:last-child {
      border-bottom: 2px solid #111827;
      font-weight: bold;
      font-size: 18px;
    }
    .total {
      font-size: 24px;
      font-weight: bold;
      color: #111827;
      text-align: right;
      margin-top: 20px;
    }
    .status {
      display: inline-block;
      padding: 8px 16px;
      border-radius: 999px;
      font-weight: bold;
      text-transform: uppercase;
      font-size: 14px;
    }
    .status.paid {
      background: #d4edda;
      color: #155724;
    }
    .status.pending {
      background: #fff3cd;
      color: #856404;
    }
    .footer {
      text-align: center;
      margin-top: 60px;
      color: #6b7280;
      font-size: 14px;
    }
    @media print {
      body { padding: 20px; }
      @page { margin: 1cm; }
    }
  </style>
</head>
<body>
  <div class="invoice-container">
    <div class="header">
      <h1>INVOICE</h1>
      <p>Invoice #${invoice.invoiceNo || invoice.id}</p>
      <p>Date: ${new Date().toLocaleDateString()}</p>
    </div>
    <div class="content">
      <div class="grid">
        <div>
          <strong>Container No:</strong> ${invoice.containerNo}<br/>
          <strong>Customer:</strong> ${invoice.customer}<br/>
          <strong>Days Stayed:</strong> ${invoice.daysStayed || calculateDaysStayed(/* you may pass dates if available */)} days
        </div>
        <div style="text-align: right;">
          <span class="status ${invoice.status}">${invoice.status}</span>
        </div>
      </div>

      <div class="section">
        <h3>Charges</h3>
        <div class="row">
          <span>Ground Rent</span>
          <span>${formatCurrency(invoice.groundRent || 0, currency)}</span>
        </div>
        <div class="row">
          <span>Plugging Charges</span>
          <span>${formatCurrency(invoice.pluggingCharges || 0, currency)}</span>
        </div>
        <div class="row">
          <span>Total Amount</span>
          <span>${formatCurrency(invoice.total, currency)}</span>
        </div>
      </div>

      <div class="total">
        Total: ${formatCurrency(invoice.total, currency)}
      </div>

      <div class="footer">
        <p>Thank you for your business!</p>
        <p>This is a computer-generated invoice.</p>
      </div>
    </div>
  </div>

  <script>
    window.onload = function() {
      window.print();
      window.close();
    };
  </script>
</body>
</html>
  `;

  printWindow.document.write(invoiceHtml);
  printWindow.document.close();
};

  const handleDeleteInvoice = async (id) => {
    if (!window.confirm("Are you sure you want to delete this invoice?")) return;
    try {
      const token = localStorage.getItem("token");
      await api.delete(`/invoices/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({ title: "Success", description: "Invoice deleted" });
      fetchInvoices();
      if (selectedInvoice?.id === id) setSelectedInvoice(null);
    } catch (error) {
      console.error("Delete failed:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to delete invoice" });
    }
  };

  const handleEditInvoice = async (invoice) => {
    if (invoice.status === "paid") {
      toast({ title: "Cannot edit", description: "Paid invoices cannot be modified" });
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const res = await api.get(`/containers/by-container-no/${invoice.containerNo}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const container = res.data;

      setSelectedContainerForInvoice({
        id: container.id,
        containerNo: container.container_no,
        customer: container.customer_name,
        size: container.size,
        inDate: container.receive_date,
        outDate: container.out_date,
        daysStayed: calculateDaysStayed(container.receive_date, container.out_date),
        rawRequest: container,
        existingInvoice: invoice, // Triggers "Update" mode in modal
      });
      setGenerateInvoiceOpen(true);
    } catch (error) {
      console.error("Load container for edit error:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load container details" });
    }
  };

  const handleMarkAsPaid = async (invoice) => {
    if (!window.confirm("Mark this invoice as paid?")) return;

    try {
      const token = localStorage.getItem("token");
      await api.patch(
        `/invoices/${invoice.id}/pay`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast({ title: "Success", description: "Invoice marked as paid" });
      fetchInvoices();

      if (selectedInvoice?.id === invoice.id) {
        setSelectedInvoice({ ...selectedInvoice, status: "paid" });
      }
    } catch (error) {
      console.error("Failed to mark as paid:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update invoice status",
      });
    }
  };

  /* ---------------- Filters ---------------- */
  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      (inv.invoiceNo || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.containerNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customer.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPending = invoices
    .filter((i) => i.status === "pending")
    .reduce((sum, i) => sum + i.total, 0);
  const totalPaid = invoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + i.total, 0);

  /* ---------------- UI ---------------- */
  return (
    <MainLayout>
      <PageHeader title="Invoices" description="Manage billing and payments" icon={FileText}>
        <Button onClick={() => setSelectContainerOpen(true)}>
          <FileText className="w-4 h-4 mr-2" />
          New Invoice
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Invoice List */}
        <div className="space-y-6 lg:col-span-2">
          {/* Summary */}
          <div className="grid grid-cols-2 gap-4">
            <div className="stat-card">
              <p className="text-sm text-muted-foreground">Pending</p>
              <p className="text-2xl font-bold text-warning">
                {formatCurrency(totalPending, currency)}
              </p>
            </div>
            <div className="stat-card">
              <p className="text-sm text-muted-foreground">Collected</p>
              <p className="text-2xl font-bold text-success">
                {formatCurrency(totalPaid, currency)}
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="stat-card flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search invoices..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <div className="stat-card p-0 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Container</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : filteredInvoices.length ? (
                  filteredInvoices.map((inv) => {
                    const isPaid = inv.status === "paid";

                    return (
                      <TableRow key={inv.id}>
                        <TableCell>{inv.invoiceNo || "-"}</TableCell>
                        <TableCell>{inv.containerNo}</TableCell>
                        <TableCell>{inv.customer}</TableCell>
                        <TableCell>{formatCurrency(inv.total, currency)}</TableCell>
                        <TableCell>{inv.status}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button size="icon" variant="ghost" onClick={() => handleViewInvoice(inv)}>
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => handlePrintInvoice(inv)}>
                              <Printer className="w-4 h-4" />
                            </Button>

                            {/* Update Invoice Button */}
                            <Button
                              size="icon"
                              variant="ghost"
                              title={isPaid ? "Cannot edit paid invoice" : "Update Invoice"}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditInvoice(inv);
                              }}
                              disabled={isPaid}
                            >
                              <FileText
                                className={cn(
                                  "w-4 h-4",
                                  isPaid ? "text-muted-foreground" : "text-primary"
                                )}
                              />
                            </Button>

                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleDeleteInvoice(inv.id)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      No invoices found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Preview Panel */}
        <div>
          {selectedInvoice ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="stat-card sticky top-6 space-y-4"
            >
              <h3 className="text-lg font-semibold">Invoice Preview</h3>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Invoice No</p>
                <p className="font-semibold">{selectedInvoice.invoiceNo || "-"}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Container No</p>
                <p>{selectedInvoice.containerNo}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Customer</p>
                <p>{selectedInvoice.customer}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Days Stayed</p>
                <p>{selectedInvoice.daysStayed} days</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Amount</p>
                <p className="text-xl font-bold">
                  {formatCurrency(selectedInvoice.total, currency)}
                </p>
              </div>
              <div>
                <Badge
                  className={cn(
                    "capitalize",
                    selectedInvoice.status === "paid" && "bg-success",
                    selectedInvoice.status === "pending" && "bg-warning"
                  )}
                >
                  {selectedInvoice.status}
                </Badge>
              </div>

              <div className="pt-4 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handlePrintInvoice(selectedInvoice)}
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Print
                </Button>

                {selectedInvoice.status === "pending" && (
                  <Button size="sm" onClick={() => handleMarkAsPaid(selectedInvoice)}>
                    Mark as Paid
                  </Button>
                )}
              </div>
            </motion.div>
          ) : (
            <div className="stat-card text-center py-12">
              <Eye className="mx-auto mb-4 w-12 h-12 text-muted-foreground" />
              <p>Select an invoice to preview</p>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <SelectContainerModal
        open={selectContainerOpen}
        onOpenChange={setSelectContainerOpen}
        onSelect={(container) => {
          setSelectedContainerForInvoice({
            id: container.id,
            containerNo: container.container_no,
            customer: container.customer_name,
            size: container.size,
            daysStayed: calculateDaysStayed(container.receive_date, container.out_date),
            inDate: container.receive_date,
            outDate: container.out_date,
            rawRequest: container,
            existingInvoice: null, // Generate new invoice
          });
          setGenerateInvoiceOpen(true);
        }}
      />

      <GenerateInvoiceModal
        open={generateInvoiceOpen}
        onOpenChange={setGenerateInvoiceOpen}
        container={selectedContainerForInvoice}
        existingInvoice={selectedContainerForInvoice?.existingInvoice || null}
        onInvoiceGenerated={fetchInvoices}
      />
    </MainLayout>
  );
};

export default Invoices;