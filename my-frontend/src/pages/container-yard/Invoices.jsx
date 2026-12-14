import { useState, useEffect } from "react";
import { MainLayout } from "../../components/layouts/MainLayout";
import api from "../../api/axios";
import SelectContainerModal from "../../components/modals/SelectContainerModal";
import GenerateInvoiceModal from "../../components/modals/GenerateInvoiceModal";
import { useToast } from "../../hooks/use-toast";
import { formatCurrency } from "../../lib/currency";
import InvoiceOverview from "../../components/cyms/InvoiceOverview";
import { buildInvoiceHtml } from "../../lib/invoiceDocument";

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
  const [customerFilter, setCustomerFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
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
        customerId: inv.customer_id,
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

const handlePrintInvoice = (invoice) => {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    toast({ title: "Print window blocked", description: "Allow pop-ups for this site and try again.", variant: "destructive" });
    return;
  }
  printWindow.document.write(buildInvoiceHtml(invoice, currency, yardSettings, true));
  printWindow.document.close();
};


  const handleDeleteInvoice = async (id, scope) => {
    try {
      await api.post(`/invoices/${id}/delete-related`, { scope });
      toast({ title: "Success", description: "Selected records deleted" });
      await fetchInvoices();
      return null;
    } catch (error) {
      return error.response?.data?.message || "Failed to delete selected records";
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

  const handleMarkAsPaid = async (invoice, onSuccess) => {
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
      onSuccess?.();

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
      (inv.containerNo || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.customer || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchesSearch && matchesStatus && (!customerFilter || String(inv.customerId) === customerFilter) && (!fromDate || (inv.date && inv.date >= fromDate)) && (!toDate || (inv.date && inv.date <= toDate));
  });

  const totalPending = invoices
    .filter((i) => i.status === "pending")
    .reduce((sum, i) => sum + i.total, 0);
  const totalPaid = invoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + i.total, 0);

  return (
    <MainLayout>
      <InvoiceOverview invoices={invoices} filteredInvoices={filteredInvoices} loading={loading} searchTerm={searchTerm} setSearchTerm={setSearchTerm} statusFilter={statusFilter} setStatusFilter={setStatusFilter} customerFilter={customerFilter} setCustomerFilter={setCustomerFilter} fromDate={fromDate} setFromDate={setFromDate} toDate={toDate} setToDate={setToDate} totalPending={totalPending} totalPaid={totalPaid} currency={currency} yardSettings={yardSettings} onCreate={() => setSelectContainerOpen(true)} onPrint={handlePrintInvoice} onEdit={handleEditInvoice} onDelete={handleDeleteInvoice} onMarkPaid={handleMarkAsPaid} />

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
