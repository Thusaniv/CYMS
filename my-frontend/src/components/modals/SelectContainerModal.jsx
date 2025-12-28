import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "../ui/table";
import { Search } from "lucide-react";
import api from "../../api/axios";

const SelectContainerModal = ({ open, onOpenChange, onSelect }) => {
    const [containers, setContainers] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (open) {
            fetchPendingContainers();
        }
    }, [open]);

    const fetchPendingContainers = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            const res = await api.get("/containers", {
                headers: { Authorization: `Bearer ${token}` }
            });

            // Filter only pending invoice status (assuming backend join logic "pending" means no invoice)
            // But wait, my previous logic in ContainerList used invoice_id check in the Frontend to determine status?
            // Or backend returns raw data?
            // ContainerList does logic: 
            // invoiceStatus: c.invoice_id ? ... : "pending"

            // So we need to replicate that logic or trust backend
            // Let's filter for ones where invoice_id is NULL
            const pending = res.data.filter(c => !c.invoice_id);

            setContainers(pending);
        } catch (error) {
            console.error("Failed to fetch containers:", error);
        } finally {
            setLoading(false);
        }
    };

    const filtered = containers.filter(c =>
        c.container_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.customer_name || "").toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[700px]">
                <DialogHeader>
                    <DialogTitle>Select Container for Invoice</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Search container..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    <div className="border rounded-md max-h-[400px] overflow-y-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Container No</TableHead>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Received</TableHead>
                                    <TableHead></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center py-4">Loading...</TableCell>
                                    </TableRow>
                                ) : filtered.length > 0 ? (
                                    filtered.map((c) => (
                                        <TableRow key={c.id}>
                                            <TableCell className="font-medium">{c.container_no}</TableCell>
                                            <TableCell>{c.customer_name}</TableCell>
                                            <TableCell>{new Date(c.receive_date).toLocaleDateString()}</TableCell>
                                            <TableCell className="text-right">
                                                <Button size="sm" onClick={() => onSelect(c)}>
                                                    Select
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">
                                            No pending containers found
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default SelectContainerModal;
