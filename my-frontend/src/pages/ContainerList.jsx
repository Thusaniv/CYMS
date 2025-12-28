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
import { List, Search, Filter, Eye, Edit, FileText, Download } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "../lib/utils";
import api from "../api/axios";
import ViewContainerModal from "../components/modals/ViewContainerModal";
import EditContainerModal from "../components/modals/EditContainerModal";
import * as XLSX from 'xlsx';


const ContainerList = () => {
  const [containers, setContainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");

  // Modal State
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const [selectedContainer, setSelectedContainer] = useState(null);

  const fetchContainers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await api.get("/containers", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setContainers(res.data);
    } catch (error) {
      console.error("Failed to fetch containers:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContainers();
  }, []);

  // Helper to calculate days stayed
  const calculateDaysStayed = (receiveDate, outDate) => {
    if (!receiveDate) return 0;
    const start = new Date(receiveDate);
    const end = outDate ? new Date(outDate) : new Date();
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Map backend data to frontend structure for easier filtering/display
  const processedContainers = containers.map(c => {
    const isOut = c.is_out === 1;
    return {
      id: c.id,
      containerNo: c.container_no,
      customer: c.customer_name || "Unknown",
      size: c.size,
      status: c.status,
      inVehicle: c.vehicle_no,
      outVehicle: c.out_vehicle_no,
      inDate: c.receive_date,
      outDate: c.out_date,
      daysStayed: calculateDaysStayed(c.receive_date, c.out_date),
      // If we have an invoice_id, then it is generated (or completed/paid). 
      // If linked_invoice_status is "paid" or "completed", assume completed.
      // Otherwise if invoice_id exists, it's "generated".
      // Fallback: If no invoice_id, use "pending".
      invoiceStatus: c.invoice_id ? (c.linked_invoice_status === "paid" || c.linked_invoice_status === "completed" ? "completed" : "generated") : "pending",
      location: isOut ? "departed" : "in-yard",
      rawRequest: c // keep raw data needed
    };
  });

  const filteredContainers = processedContainers.filter((container) => {
    const matchesSearch =
      container.containerNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      container.customer.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCustomer = customerFilter === "all" || container.customer === customerFilter;
    const matchesLocation = locationFilter === "all" || container.location === locationFilter;

    return matchesSearch && matchesCustomer && matchesLocation;
  });

  const uniqueCustomers = [...new Set(processedContainers.map((c) => c.customer))];

  // Export to Excel function
  const handleExport = () => {
    // Prepare data for export
    const exportData = filteredContainers.map((container) => ({
      'Container No': container.containerNo,
      'Customer': container.customer,
      'Size': container.size,
      'Status': container.status,
      'IN Vehicle': container.inVehicle,
      'OUT Vehicle': container.outVehicle || '-',
      'IN Date': container.inDate ? new Date(container.inDate).toLocaleDateString() : '-',
      'OUT Date': container.outDate ? new Date(container.outDate).toLocaleDateString() : '-',
      'Days Stayed': container.daysStayed,
      'Invoice Status': container.invoiceStatus,
      'Location': container.location === 'in-yard' ? 'In Yard' : 'Departed'
    }));

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(exportData);

    // Set column widths
    const columnWidths = [
      { wch: 15 }, // Container No
      { wch: 20 }, // Customer
      { wch: 8 },  // Size
      { wch: 10 }, // Status
      { wch: 12 }, // IN Vehicle
      { wch: 12 }, // OUT Vehicle
      { wch: 12 }, // IN Date
      { wch: 12 }, // OUT Date
      { wch: 12 }, // Days Stayed
      { wch: 15 }, // Invoice Status
      { wch: 12 }  // Location
    ];
    worksheet['!cols'] = columnWidths;

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Containers');

    // Generate filename with current date
    const date = new Date().toISOString().split('T')[0];
    const filename = `Container_List_${date}.xlsx`;

    // Download file
    XLSX.writeFile(workbook, filename);
  };



  return (
    <MainLayout>
      <PageHeader
        title="Container List"
        description="View and manage all containers"
        icon={List}
      >
        <Button variant="outline" className="gap-2" onClick={handleExport}>
          <Download className="w-4 h-4" />
          Export
        </Button>
      </PageHeader>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-6"
      >
        {/* Filters */}
        <div className="stat-card">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by container number or customer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 input-focus"
              />
            </div>

            <div className="flex gap-3">
              <Select value={customerFilter} onValueChange={setCustomerFilter}>
                <SelectTrigger className="w-[180px] input-focus">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Customer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Customers</SelectItem>
                  {uniqueCustomers.map((customer) => (
                    <SelectItem key={customer} value={customer}>
                      {customer}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={locationFilter} onValueChange={setLocationFilter}>
                <SelectTrigger className="w-[150px] input-focus">
                  <SelectValue placeholder="Location" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="in-yard">In Yard</SelectItem>
                  <SelectItem value="departed">Departed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="stat-card p-0 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="font-semibold">Container No</TableHead>
                <TableHead className="font-semibold">Customer</TableHead>
                <TableHead className="font-semibold">Size</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold">IN Vehicle</TableHead>
                <TableHead className="font-semibold">OUT Vehicle</TableHead>
                <TableHead className="font-semibold">Days</TableHead>
                <TableHead className="font-semibold">Invoice</TableHead>
                <TableHead className="font-semibold text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-10 text-muted-foreground">
                    Loading containers...
                  </TableCell>
                </TableRow>
              ) : filteredContainers.length > 0 ? (
                filteredContainers.map((container, index) => (
                  <motion.tr
                    key={container.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2, delay: index * 0.03 }}
                    className={cn(
                      "table-row-hover",
                      container.daysStayed > 14 && // Example threshold
                      container.location === "in-yard" &&
                      "bg-destructive/5"
                    )}
                  >
                    <TableCell className="font-medium">{container.containerNo}</TableCell>
                    <TableCell>{container.customer}</TableCell>

                    <TableCell>
                      <Badge variant="secondary">{container.size}</Badge>
                    </TableCell>

                    <TableCell>
                      <Badge variant={container.status === "full" ? "default" : "outline"}>
                        {container.status}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-muted-foreground">{container.inVehicle}</TableCell>
                    <TableCell className="text-muted-foreground">{container.outVehicle || "—"}</TableCell>

                    <TableCell>
                      <span
                        className={cn(
                          "font-medium",
                          container.daysStayed > 14 &&
                          container.location === "in-yard" &&
                          "text-destructive"
                        )}
                      >
                        {container.daysStayed}
                      </span>
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          container.invoiceStatus === "completed"
                            ? "default"
                            : container.invoiceStatus === "pending"
                              ? "secondary"
                              : "outline"
                        }
                        className={cn(
                          container.invoiceStatus === "completed" &&
                          "bg-success text-success-foreground",
                          container.invoiceStatus === "pending" &&
                          "bg-warning/10 text-warning border-warning/20"
                        )}
                      >
                        {container.invoiceStatus}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            setSelectedContainer(container);
                            setViewModalOpen(true);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            setSelectedContainer(container);
                            setEditModalOpen(true);
                          }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>

                      </div>
                    </TableCell>
                  </motion.tr>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-10 text-muted-foreground">
                    No containers found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Summary */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <p>
            Showing {filteredContainers.length} of {containers.length} containers
          </p>
          <p>{processedContainers.filter((c) => c.location === "in-yard").length} currently in yard</p>
        </div>

        {/* Modals */}
        <ViewContainerModal
          open={viewModalOpen}
          onOpenChange={setViewModalOpen}
          container={selectedContainer}
        />

        <EditContainerModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          container={selectedContainer}
          onUpdate={fetchContainers}
        />


      </motion.div>
    </MainLayout>
  );
};

export default ContainerList;
