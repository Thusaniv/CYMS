import { useState, useEffect } from "react";
import { MainLayout } from "../components/layouts/MainLayout";
import { PageHeader } from "../components/ui/page-header";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import { Users, Search, Plus, Edit, Trash2, Building, Phone, Mail } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "../hooks/use-toast";
import api from "../api/axios";

const Customers = () => {
  const { toast } = useToast();

  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    address: "",
    contact: "",
    
  });

  // Fetch customers from backend
 const fetchCustomers = async () => {
    try {
      const { data } = await api.get("/customers");
      setCustomers(data);
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch customers." });
    }
  };


  useEffect(() => {
    fetchCustomers();
  }, []);

  // Filtered customers for search
  const filteredCustomers = customers.filter((customer) =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Open dialog for editing
  const handleEdit = (customer) => {
    setSelectedCustomer(customer);
    setFormData({
      name: customer.name,
      address: customer.address,
      contact: customer.contact,
      
    });
    setIsDialogOpen(true);
  };

  // Delete customer
  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this customer?")) return;
    try {
      await api.delete(`/customers/${id}`);
      toast({ title: "Customer Deleted" });
      fetchCustomers();
    } catch (error) {
      const errorMessage = error.response?.data?.message || "Failed to delete customer.";
      if (errorMessage.includes("associated containers or invoices")) {
        toast({ 
          title: "Cannot Delete Customer", 
          description: "Customer has associated containers or invoices.", 
          variant: "destructive" 
        });
      } else {
        toast({ title: "Error", description: errorMessage });
      }
    }
  };

  const handleSubmit = async (e) => {
  e.preventDefault();

  try {
    if (selectedCustomer) {
      // UPDATE
      await api.put(`/customers/${selectedCustomer.id}`, formData);

      toast({
        title: "Customer Updated",
        description: `${formData.name} updated.`,
      });
    } else {
      // CREATE
      await api.post("/customers", formData);

      toast({
        title: "Customer Added",
        description: `${formData.name} added.`,
      });
    }

    setIsDialogOpen(false);
    setFormData({ name: "", address: "", contact: "" });
    setSelectedCustomer(null);
    fetchCustomers();
  } catch (error) {
    console.error(error.response?.data || error);
    toast({
      title: "Error",
      description: error.response?.data?.message || "Failed to save customer.",
    });
  }
};


  return (
    <MainLayout>
      <PageHeader
        title="Customer Management"
        description="Manage your customer database"
        icon={Users}
      >
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              {selectedCustomer ? "Edit Customer" : "Add Customer"}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{selectedCustomer ? "Edit Customer" : "Add New Customer"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Company Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter company name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address *</Label>
                <Input
                  id="address"
                  placeholder="Enter address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact">Contact Number *</Label>
                <Input
                  id="contact"
                  placeholder="+91 XXXXX XXXXX"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  required
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => { setIsDialogOpen(false); setSelectedCustomer(null); }}>
                  Cancel
                </Button>
                <Button type="submit">{selectedCustomer ? "Update Customer" : "Add Customer"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="space-y-6">
        {/* Search */}
        <div className="stat-card">
          <div className="relative max-w-md">
            <Search className="absolute w-4 h-4 -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
            <Input
              placeholder="Search customers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Customer Table */}
        <div className="hidden p-0 overflow-hidden md:block stat-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="font-semibold">Customer</TableHead>
                <TableHead className="font-semibold">Contact</TableHead>
                <TableHead className="font-semibold text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.map((customer, index) => (
                <motion.tr key={customer.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2, delay: index * 0.03 }}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{customer.name}</p>
                      <p className="text-sm text-muted-foreground">{customer.address}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-3 h-3 text-muted-foreground" />
                        {customer.contact}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => handleEdit(customer)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="w-8 h-8 text-destructive" onClick={() => handleDelete(customer.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </motion.tr>
              ))}
            </TableBody>
          </Table>
        </div>
      </motion.div>
    </MainLayout>
  );
};

export default Customers;
