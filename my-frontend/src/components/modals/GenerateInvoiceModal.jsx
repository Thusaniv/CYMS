import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Separator } from "../ui/separator";
import { useToast } from "../../hooks/use-toast";
import api from "../../api/axios";

const GenerateInvoiceModal = ({ open, onOpenChange, container, onInvoiceGenerated, existingInvoice }) => {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [rates, setRates] = useState(null);
    const [calculation, setCalculation] = useState({
        groundRent: 0,
        pluggingCharges: 0,
        total: 0
    });

    const isUpdateMode = !!existingInvoice;

    // Fetch rates on mount
    useEffect(() => {
        const fetchRates = async () => {
            try {
                const token = localStorage.getItem("token");
                const res = await api.get("/yard-settings", {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setRates(res.data);
            } catch (error) {
                console.error("Failed to fetch rates:", error);
            }
        };

        if (open) {
            fetchRates();
        }
    }, [open]);

    useEffect(() => {
        if (open && container) {
            if (isUpdateMode && existingInvoice) {
                // Pre-fill from existing invoice
                setCalculation({
                    groundRent: Number(existingInvoice.ground_rent ?? existingInvoice.groundRent ?? 0),
                    pluggingCharges: Number(existingInvoice.plugging_charges ?? existingInvoice.pluggingCharges ?? 0),
                    total: Number(existingInvoice.total_amount ?? existingInvoice.total ?? 0)
                });
            } else if (rates) {
                // Calculate new
                const days = container.daysStayed || 1;
                let dailyRate = 0;
                if (container.size === "20") {
                    dailyRate = Number(rates.ground_rent_20ft) || 0;
                } else if (container.size === "40") {
                    dailyRate = Number(rates.ground_rent_40ft) || 0;
                } else {
                    dailyRate = Number(rates.ground_rent_40ft) || 0;
                }

                const rent = days * dailyRate;
                const plugging = 0;

                setCalculation({
                    groundRent: rent,
                    pluggingCharges: plugging,
                    total: rent + plugging
                });
            }
        }
    }, [container, rates, open, isUpdateMode, existingInvoice]);

    const handleGenerate = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const payload = {
                // If updating, we only need amounts and status usually, but let's be safe
                containerId: container.id,
                customerId: container.rawRequest?.customer_id || 0,
                inDate: container.inDate,
                outDate: container.outDate || new Date().toISOString().split('T')[0],
                daysStayed: container.daysStayed,
                groundRent: calculation.groundRent,
                pluggingCharges: calculation.pluggingCharges,
                totalAmount: calculation.total,
                status: existingInvoice?.status || "pending",
                invoiceNo: isUpdateMode ? (existingInvoice.invoice_no || existingInvoice.invoiceNo) : `INV-${Date.now()}`
            };

            if (isUpdateMode) {
                await api.put(`/invoices/${existingInvoice.id}`, payload, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                toast({ title: "Success", description: "Invoice updated successfully" });
            } else {
                await api.post("/invoices", payload, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                // Container status is now updated by the backend
                toast({ title: "Success", description: "Invoice generated successfully" });
            }

            onInvoiceGenerated();
            onOpenChange(false);
        } catch (error) {
            console.error("Invoice error:", error);
            toast({
                title: "Error",
                description: isUpdateMode ? "Failed to update invoice" : "Failed to generate invoice",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    if (!container) return null;

    const currency = rates?.currency || "LKR";

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{isUpdateMode ? "Update Invoice" : "Generate Invoice"}</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="p-3 border rounded-md bg-muted/50">
                        <div className="flex justify-between mb-2">
                            <span className="text-sm font-medium">Container</span>
                            <span className="text-sm">{container.containerNo}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-sm font-medium">Customer</span>
                            <span className="text-sm">{container.customer}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-sm font-medium">Size</span>
                            <span className="text-sm">{container.size}ft</span>
                        </div>
                        {isUpdateMode && (
                            <div className="flex justify-between mt-2 pt-2 border-t border-dashed">
                                <span className="text-sm font-medium text-muted-foreground">Invoice No</span>
                                <span className="text-sm font-mono">{existingInvoice.invoice_no || existingInvoice.invoiceNo}</span>
                            </div>
                        )}
                    </div>

                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <Label>Days Stayed</Label>
                            <span className="font-mono">{container.daysStayed}</span>
                        </div>

                        {!isUpdateMode && (
                            <div className="flex justify-between items-center text-sm text-muted-foreground">
                                <span>Rate per day ({container.size}ft)</span>
                                <span>{currency} {container.size === "20" ? rates?.ground_rent_20ft : rates?.ground_rent_40ft || '-'}</span>
                            </div>
                        )}

                        <Separator />

                        <div className="flex justify-between items-center">
                            <Label>Ground Rent</Label>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{currency}</span>
                                <Input
                                    className="w-24 h-8 text-right"
                                    type="number"
                                    value={calculation.groundRent}
                                    onChange={(e) => {
                                        const val = Number(e.target.value);
                                        setCalculation(prev => ({
                                            ...prev,
                                            groundRent: val,
                                            total: val + prev.pluggingCharges
                                        }));
                                    }}
                                />
                            </div>
                        </div>

                        <div className="flex justify-between items-center">
                            <Label>Plugging Charges</Label>
                            <div className="flex items-center gap-2">
                                <Input
                                    className="w-20 h-8 text-right"
                                    type="number"
                                    value={calculation.pluggingCharges}
                                    onChange={(e) => {
                                        const val = Number(e.target.value);
                                        setCalculation(prev => ({
                                            ...prev,
                                            pluggingCharges: val,
                                            total: prev.groundRent + val
                                        }));
                                    }}
                                />
                            </div>
                        </div>

                        <Separator className="my-2" />

                        <div className="flex justify-between items-center">
                            <span className="text-lg font-bold">Total</span>
                            <span className="text-lg font-bold text-primary">{currency} {calculation.total}</span>
                        </div>
                    </div>

                    <DialogFooter className="mt-4">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button onClick={handleGenerate} disabled={loading || (!rates && !isUpdateMode)}>
                            {loading ? (isUpdateMode ? "Updating..." : "Generating...") : (isUpdateMode ? "Update Invoice" : "Generate Invoice")}
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default GenerateInvoiceModal;
