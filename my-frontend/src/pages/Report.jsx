import { useState, useEffect } from "react";
import { MainLayout } from "../components/layouts/MainLayout";
import { PageHeader } from "../components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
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
import { Badge } from "../components/ui/badge";
import { Calendar } from "../components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { motion } from "framer-motion";
import {
  FileText,
  Download,
  Calendar as CalendarIcon,
  Search,
  Container,
  DollarSign,
  Clock,
  TrendingUp,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "../lib/utils";
import api from "../api/axios";

// Remote data
const initialCustomers = [];
const initialContainers = [];
const initialInvoices = [];

export default function Reports() {
  const [selectedCustomer, setSelectedCustomer] = useState("all");
  const [dateFrom, setDateFrom] = useState();
  const [dateTo, setDateTo] = useState();
  const [searchTerm, setSearchTerm] = useState("");
  const [customers, setCustomers] = useState(initialCustomers);
  const [containers, setContainers] = useState(initialContainers);
  const [invoices, setInvoices] = useState(initialInvoices);
  const [summary, setSummary] = useState({
    totalContainers: 0,
    containersInYard: 0,
    totalRevenue: 0,
    avgStorageDays: 0,
  });

  // Fetch customers and report data; refetch when filters change
  useEffect(() => {
    const fetchData = async () => {
      try {
        const params = {};
        if (selectedCustomer && selectedCustomer !== 'all') params.customer = selectedCustomer;
        if (dateFrom) params.from = format(dateFrom, 'yyyy-MM-dd');
        if (dateTo) params.to = format(dateTo, 'yyyy-MM-dd');

        const [r1, r2] = await Promise.all([
          api.get('/reports', { params }),
          api.get('/customers')
        ]);

        if (r1.data) {
          setSummary(r1.data.summary || {});
          setContainers(r1.data.containers || []);
          setInvoices(r1.data.invoices || []);
        }

        if (r2.data) {
          setCustomers(r2.data || []);
        }
      } catch (err) {
        console.error('Failed to load report data', err);
      }
    };

    fetchData();
  }, [selectedCustomer, dateFrom, dateTo]);

  const filteredContainers = containers.filter((record) => {
    const matchesCustomer =
      selectedCustomer === "all" ||
      record.customer === customers.find((c) => c.id === selectedCustomer)?.name ||
      record.customer_id === Number(selectedCustomer);

    const matchesSearch = record.containerNo
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    return matchesCustomer && matchesSearch;
  });

  const filteredInvoices = invoices.filter((record) => {
    return (
      selectedCustomer === "all" ||
      record.customer === customers.find((c) => c.id === selectedCustomer)?.name ||
      record.customer_id === Number(selectedCustomer)
    );
  });

  const totalContainers = summary.totalContainers ?? filteredContainers.length;
  const containersInYard = summary.containersInYard ?? filteredContainers.filter(
    (c) => c.status === "In Yard"
  ).length;

  const totalRevenue = summary.totalRevenue ?? filteredInvoices.reduce(
    (sum, inv) => sum + (inv.amount || 0),
    0
  );

  const avgStorageDays = summary.avgStorageDays ?? (
    filteredContainers.length > 0
      ? Math.round(
          filteredContainers.reduce((sum, c) => sum + (c.daysStored || 0), 0) /
            filteredContainers.length
        )
      : 0
  );

  const getStatusBadge = (status) => {
    const styles = {
      Completed: "bg-green-500/10 text-green-500 border-green-500/20",
      "In Yard": "bg-blue-500/10 text-blue-500 border-blue-500/20",
      Paid: "bg-green-500/10 text-green-500 border-green-500/20",
      Pending: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
      Overdue: "bg-red-500/10 text-red-500 border-red-500/20",
    };
     return (
      <Badge className={styles[status] || ""}>
        {status}
      </Badge>
    );
  };
   return (
    <MainLayout>
      <div className="space-y-6">
        <PageHeader
          title="Reports"
          description="View customer-based records and generate reports"
        >
         
        </PageHeader>

        {/* Filters Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Search className="w-5 h-5" />
                Filter Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Customer</label>
                  <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Customers</SelectItem>
                      {customers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">From Date</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !dateFrom && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="w-4 h-4 mr-2" />
                        {dateFrom ? format(dateFrom, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dateFrom}
                        onSelect={setDateFrom}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">To Date</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !dateTo && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="w-4 h-4 mr-2" />
                        {dateTo ? format(dateTo, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dateTo}
                        onSelect={setDateTo}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Search Container</label>
                  <Input
                    placeholder="Container number..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Summary Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="grid grid-cols-1 gap-4 md:grid-cols-4"
        >
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-primary/10">
                  <Container className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Containers</p>
                  <p className="text-2xl font-bold">{totalContainers}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-blue-500/10">
                  <Clock className="w-6 h-6 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Currently In Yard</p>
                  <p className="text-2xl font-bold">{containersInYard}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-green-500/10">
                  <DollarSign className="w-6 h-6 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <p className="text-2xl font-bold">${totalRevenue.toLocaleString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-orange-500/10">
                  <TrendingUp className="w-6 h-6 text-orange-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Avg. Storage Days</p>
                  <p className="text-2xl font-bold">{avgStorageDays}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Data Tables */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <Tabs defaultValue="containers" className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="containers" className="gap-2">
                <Container className="w-4 h-4" />
                Container Records
              </TabsTrigger>
              <TabsTrigger value="invoices" className="gap-2">
                <FileText className="w-4 h-4" />
                Invoice Records
              </TabsTrigger>
            </TabsList>

            <TabsContent value="containers">
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Container No.</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>In Date</TableHead>
                        <TableHead>Out Date</TableHead>
                        <TableHead>Days Stored</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Charges</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredContainers.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell className="font-mono font-medium">
                            {record.containerNo}
                          </TableCell>
                          <TableCell>{record.customer}</TableCell>
                          <TableCell>{record.inDate}</TableCell>
                          <TableCell>{record.outDate || "-"}</TableCell>
                          <TableCell>{record.daysStored}</TableCell>
                          <TableCell>{getStatusBadge(record.status)}</TableCell>
                          <TableCell className="font-medium text-right">
                            ${record.charges}
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredContainers.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                            No container records found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="invoices">
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Containers</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredInvoices.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell className="font-mono font-medium">
                            {record.id}
                          </TableCell>
                          <TableCell>{record.customer}</TableCell>
                          <TableCell>{record.date}</TableCell>
                          <TableCell>{record.containers}</TableCell>
                          <TableCell>{getStatusBadge(record.status)}</TableCell>
                          <TableCell className="font-medium text-right">
                            ${record.amount.toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredInvoices.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                            No invoice records found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </MainLayout>
  );
}
