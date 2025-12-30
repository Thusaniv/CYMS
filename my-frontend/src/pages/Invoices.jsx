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
  const [yardSettings, setYardSettings] = useState({});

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
      setYardSettings(res.data);
    } catch (err) {
      console.error("Failed to fetch currency:", err);
    }
  };

  const handleViewInvoice = (invoice) => {
    setSelectedInvoice(invoice);
  };

const handlePrintInvoice = (invoice) => {
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  const amountInWords = (num) => {
    // Simple amount to words (you can enhance later)
    return `LKR ${formatCurrency(num, currency)} Only`;
  };

  const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Invoice ${invoice.invoiceNo}</title>
  <style>
    body {
      font-family: Arial, Helvetica, sans-serif;
      padding: 30px;
      color: #000;
      font-size: 14px;
    }
    .header {
      text-align: center;
      font-weight: bold;
    }
    .company {
      font-size: 20px;
    }
    .address {
      margin-top: 4px;
      font-size: 13px;
    }
    .title {
      margin-top: 15px;
      font-size: 16px;
      text-decoration: underline;
    }
    .row {
      display: flex;
      justify-content: space-between;
      margin-top: 20px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
    }
    th, td {
      border: 1px solid #000;
      padding: 6px;
      text-align: center;
    }
    th {
      background: #f3f3f3;
    }
    .right {
      text-align: right;
    }
    .summary {
      margin-top: 10px;
      width: 100%;
    }
    .summary td {
      border: none;
      padding: 6px;
    }
    .grand {
      font-weight: bold;
      font-size: 16px;
    }
    .footer {
      margin-top: 40px;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>

<body>

  <div class="header">
    <div class="company">${yardSettings.yard_name || "AMRO LOGISTIC"}</div>
    <div class="address">${yardSettings.address || "NO.187/2, 5th Cross Street, Colombo-11"}</div>
    <div class="title">Cash / Credit Memo</div>
  </div>

  <div class="row">
    <div>
      <strong>Party Details :</strong><br/>
      ${invoice.customer}
    </div>
    <div>
      <strong>Invoice No :</strong> ${invoice.invoiceNo}<br/>
      <strong>Dated :</strong> ${new Date().toLocaleDateString()}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>S.N</th>
        <th>Description of Goods</th>
        <th>Qty</th>
        <th>Unit</th>
        <th>Price</th>
        <th>Amount (Rs.)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>1</td>
        <td>${invoice.containerNo}</td>
        <td>1.00</td>
        <td>Days</td>
        <td>${formatCurrency(invoice.groundRent / invoice.daysStayed, currency)}</td>
        <td>${formatCurrency(invoice.groundRent, currency)}</td>
      </tr>
    </tbody>
  </table>

  <table class="summary">
    <tr>
      <td class="right">Add : Plugging Charges</td>
      <td class="right">${formatCurrency(invoice.pluggingCharges, currency)}</td>
    </tr>
    <tr class="grand">
      <td class="right">Grand Total</td>
      <td class="right">${formatCurrency(invoice.total, currency)}</td>
    </tr>
  </table>

  <p><strong>${amountInWords(invoice.total)}</strong></p>

  <div class="footer">
    <div>
      <strong>Terms & Conditions</strong><br/>
      1. Goods once sold will not be taken back.<br/>
      2. Interest @ 18% p.a. if payment delayed.
    </div>

    <div style="text-align:right;">
      <br/><br/>
      ___________________________<br/>
      Authorised Signatory
    </div>
  </div>

  <script>
    window.onload = function () {
      window.print();
      window.close();
    }
  </script>

</body>
</html>
`;

  printWindow.document.write(html);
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
        existingInvoice: invoice,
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

  return (
    <MainLayout>
      <PageHeader title="Invoices" description="Manage billing and payments" icon={FileText}>
        <Button onClick={() => setSelectContainerOpen(true)}>
          <FileText className="w-4 h-4 mr-2" />
          New Invoice
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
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

          <div className="flex gap-4 stat-card">
            <div className="relative flex-1">
              <Search className="absolute w-4 h-4 left-3 top-3 text-muted-foreground" />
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

          <div className="p-0 overflow-hidden stat-card">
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
                    <TableCell colSpan={6} className="py-8 text-center">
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
                    <TableCell colSpan={6} className="py-8 text-center">
                      No invoices found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <div>
          {selectedInvoice ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="sticky space-y-4 stat-card top-6"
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

              <div className="flex gap-2 pt-4">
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
            <div className="py-12 text-center stat-card">
              <Eye className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p>Select an invoice to preview</p>
            </div>
          )}
        </div>
      </div>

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
            existingInvoice: null, 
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