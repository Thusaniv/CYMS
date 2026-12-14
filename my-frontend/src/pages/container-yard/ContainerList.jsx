import { useState, useEffect } from "react";
import { MainLayout } from "../../components/layouts/MainLayout";
import { PageHeader } from "../../components/ui/page-header";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { List, Search, Filter, Eye, Edit, FileText, Download, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";
import { useToast } from "../../hooks/use-toast";
import api from "../../api/axios";
import ViewContainerModal from "../../components/modals/ViewContainerModal";
import EditContainerModal from "../../components/modals/EditContainerModal";
import * as XLSX from 'xlsx';


const ContainerList = () => {
  const { toast } = useToast();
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

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this container?")) return;
    try {
      const token = localStorage.getItem("token");
      await api.delete(`/containers/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({ title: "Container Deleted" });
      fetchContainers();
    } catch (error) {
      console.error("Failed to delete container:", error);
      if (error.response?.status === 400) {
        toast({ 
          title: "Cannot Delete", 
          description: error.response?.data?.message || "Container cannot be deleted.",
          variant: "destructive"
        });
      } else {
        toast({ title: "Error", description: "Failed to delete container.", variant: "destructive" });
      }
    }
  };

  const calculateDaysStayed = (receiveDate, outDate) => {
    if (!receiveDate) return 0;
    const start = new Date(receiveDate);
    const end = outDate ? new Date(outDate) : new Date();
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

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
      invoiceStatus: c.invoice_id ? (c.linked_invoice_status === "paid" || c.linked_invoice_status === "completed" ? "completed" : "generated") : "pending",
      location: isOut ? "departed" : "in-yard",
      rawRequest: c 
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

  const handleExport = () => {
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

    const worksheet = XLSX.utils.json_to_sheet(exportData);

    const columnWidths = [
      { wch: 15 }, 
      { wch: 20 }, 
      { wch: 8 },  
      { wch: 10 }, 
      { wch: 12 }, 
      { wch: 12 }, 
      { wch: 12 }, 
      { wch: 12 }, 
      { wch: 12 },
      { wch: 15 }, 
      { wch: 12 }  
    ];
    worksheet['!cols'] = columnWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Containers');

    const date = new Date().toISOString().split('T')[0];
    const filename = `Container_List_${date}.xlsx`;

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
        <div className="stat-card rounded-2xl border border-border/50 bg-card p-6 shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-all duration-200 hover:border-border hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)]">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute w-4 h-4 -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by container number or customer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200"
              />
            </div>

            <div className="flex gap-3">
              <Select value={customerFilter} onValueChange={setCustomerFilter}>
                <SelectTrigger className="w-[180px] input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200">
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
                <SelectTrigger className="w-[150px] input-focus focus:border-primary focus:outline-none focus:shadow-[0_0_0_2px_hsl(var(--ring)/0.2)] focus:transition-all focus:duration-200">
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

        <div className="p-0 overflow-hidden stat-card rounded-2xl border border-border/50 bg-card p-6 shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-all duration-200 hover:border-border hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)]">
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
                  <TableCell colSpan={9} className="py-10 text-center text-muted-foreground">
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
                      "table-row-hover transition-colors duration-200 hover:bg-muted/50",
                      container.daysStayed > 14 && 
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
                          className="w-8 h-8"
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
                          className="w-8 h-8"
                          onClick={() => {
                            setSelectedContainer(container);
                            setEditModalOpen(true);
                          }}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-8 h-8 text-destructive"
                          onClick={() => handleDelete(container.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </motion.tr>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={9} className="py-10 text-center text-muted-foreground">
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
