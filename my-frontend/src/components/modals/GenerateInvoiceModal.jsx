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

    const [form, setForm] = useState({
        ratePerDay: 0,
        groundRent: 0,
        pluggingCharges: 0,
        total: 0
    });

    const isUpdateMode = !!existingInvoice;

    // Initialize form on open
    useEffect(() => {
        const fetchPlugging = async () => {
            if (open && container && !isUpdateMode) {
                try {
                    const token = localStorage.getItem("token");
                    const res = await api.get(`/pluggings/charges/${container.id}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    const charges = Number(res.data.total || 0);
                    setForm(prev => ({
                        ...prev,
                        pluggingCharges: charges,
                        total: prev.groundRent + charges
                    }));
                } catch (error) {
                    console.error("Failed to fetch plugging charges:", error);
                }
            }
        };

        if (open && container) {
            if (isUpdateMode && existingInvoice) {
                setForm({
                    ratePerDay: Number(existingInvoice.rate_per_day || 0),
                    groundRent: Number(existingInvoice.ground_rent || existingInvoice.groundRent || 0),
                    pluggingCharges: Number(existingInvoice.plugging_charges || existingInvoice.pluggingCharges || 0),
                    total: Number(existingInvoice.total_amount || existingInvoice.total || 0)
                });
            } else {
                setForm({
                    ratePerDay: 0,
                    groundRent: 0,
                    pluggingCharges: 0,
                    total: 0
                });
                fetchPlugging();
            }
        }
    }, [open, container, existingInvoice, isUpdateMode]);

    // Recalculate ground rent when rate or days change
    useEffect(() => {
        if (!isUpdateMode || !existingInvoice) {
            const groundRent = (container?.daysStayed || 1) * form.ratePerDay;
            setForm(prev => ({
                ...prev,
                groundRent,
                total: groundRent + prev.pluggingCharges
            }));
        }
    }, [form.ratePerDay, container?.daysStayed, isUpdateMode, existingInvoice]);

    // Update total when plugging changes
    const updatePlugging = (val) => {
        setForm(prev => ({
            ...prev,
            pluggingCharges: val,
            total: prev.groundRent + val
        }));
    };

    const handleGenerate = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const payload = {
                containerId: container.id,
                customerId: container.rawRequest?.customer_id || 0,
                inDate: container.inDate,
                outDate: container.outDate || new Date().toISOString().split('T')[0],
                daysStayed: container.daysStayed,
                ratePerDay: form.ratePerDay,                    // NEW: saved to DB
                groundRent: form.groundRent,
                pluggingCharges: form.pluggingCharges,
                totalAmount: form.total,
                status: existingInvoice?.status || "pending",
                invoiceNo: isUpdateMode
                    ? (existingInvoice.invoice_no || existingInvoice.invoiceNo)
                    : `INV-${Date.now()}`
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

    const currency = "LKR"; // You can make this dynamic later

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[450px]">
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
                            <div className="flex justify-between pt-2 mt-2 border-t border-dashed">
                                <span className="text-sm font-medium text-muted-foreground">Invoice No</span>
                                <span className="font-mono text-sm">{existingInvoice.invoice_no || existingInvoice.invoiceNo}</span>
                            </div>
                        )}
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label>Days Stayed</Label>
                            <span className="font-mono text-lg">{container.daysStayed || 1}</span>
                        </div>

                        {/* NEW: Editable Rate per Day */}
                        <div className="flex items-center justify-between">
                            <Label>Rate per Day</Label>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{currency}</span>
                                <Input
                                    className="w-32 text-right h-9"
                                    type="number"
                                    value={form.ratePerDay}
                                    onChange={(e) => {
                                        const val = Number(e.target.value) || 0;
                                        setForm(prev => ({ ...prev, ratePerDay: val }));
                                    }}
                                    placeholder="0"
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>{container.daysStayed || 1} days × {currency} {form.ratePerDay} per day</span>
                            <span className="font-mono">→ Ground Rent: {currency} {form.groundRent.toLocaleString()}</span>
                        </div>

                        <Separator />

                        <div className="flex items-center justify-between">
                            <Label>Ground Rent</Label>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{currency}</span>
                                <Input
                                    className="w-32 text-right h-9"
                                    type="number"
                                    value={form.groundRent}
                                    onChange={(e) => {
                                        const val = Number(e.target.value) || 0;
                                        setForm(prev => ({
                                            ...prev,
                                            groundRent: val,
                                            total: val + prev.pluggingCharges
                                        }));
                                    }}
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between">
                            <Label>Plugging Charges</Label>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{currency}</span>
                                <Input
                                    className="w-32 text-right h-9"
                                    type="number"
                                    value={form.pluggingCharges}
                                    onChange={(e) => updatePlugging(Number(e.target.value) || 0)}
                                />
                            </div>
                        </div>

                        <Separator className="my-4" />

                        <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-muted/30">
                            <span className="text-lg font-bold">Total Amount</span>
                            <span className="text-xl font-bold text-primary">
                                {currency} {form.total.toLocaleString()}
                            </span>
                        </div>
                    </div>

                    <DialogFooter className="mt-6">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleGenerate} disabled={loading}>
                            {loading
                                ? (isUpdateMode ? "Updating..." : "Generating...")
                                : (isUpdateMode ? "Update Invoice" : "Generate Invoice")
                            }
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default GenerateInvoiceModal;