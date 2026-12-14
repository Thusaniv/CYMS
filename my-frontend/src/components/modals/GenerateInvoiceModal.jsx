import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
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
                ratePerDay: form.ratePerDay,                 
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

    const currency = "LKR"; 

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent onOpenAutoFocus={(event) => { event.preventDefault(); event.currentTarget.focus(); }} className="cooling-in-modal [--background:0_0%_100%] [--foreground:220_20%_16%] [--card:0_0%_100%] [--card-foreground:220_20%_16%] [--muted:220_20%_97%] [--muted-foreground:220_9%_46%] [--border:220_13%_91%] [--input:220_13%_85%] [--primary:259_80%_56%] [--primary-foreground:0_0%_100%] [--accent:220_20%_96%] [--accent-foreground:220_20%_16%] [--ring:259_80%_56%] [color-scheme:light] !w-[calc(100%-32px)] !max-h-[90dvh] !overflow-y-auto !rounded-xl !bg-slate-50 [&_input]:text-[13px] [&_select]:text-[13px] !max-w-[480px] !gap-0 !p-0 inventory-edit-modal cyms-in-modal [--ring:195_90%_45%] [&_.cooling-form-layout>div:last-child_button[type=submit]]:bg-[#089bc1] [&_.cooling-form-layout>div:last-child_button[type=submit]]:text-white [&_.cooling-form-card_input:focus-visible]:outline-[#22b8dd] [&_.cooling-form-card]:p-3.5 [&_.cooling-form-card_h3]:mb-3.5 [&_.cooling-form-card_h3]:text-[13px] [&_.cooling-form-card_.grid]:gap-3.5 [&_.cooling-form-card_label]:text-[11px] [&_.cooling-form-card_input]:h-[33px] [&_.cooling-form-card_input]:text-xs [&_.cooling-form-card_button[role=combobox]]:h-[33px] [&_.cooling-form-card_button[role=combobox]]:rounded-md [&_.cooling-form-card_button[role=combobox]]:border-slate-300 [&_.cooling-form-card_button[role=combobox]]:text-xs [&_.cyms-form-actions]:gap-2 [&_.cyms-form-actions_button]:h-[34px] [&_.cyms-form-actions_button]:px-3 [&_.cyms-form-actions_button]:text-xs [&_.cyms-form-actions_button_svg]:h-3.5 [&_.cyms-form-actions_button_svg]:w-3.5 cyms-invoice-modal">
                <DialogHeader className="cooling-form-header [&_h2]:[font-size:18px] [&_h2]:[line-height:1.4] [&_h2]:[color:#0f172a] [&_p]:[margin-top:4px] [&_p]:[font-size:12px] [&_p]:[line-height:1.5] [&_p]:[color:#64748b] [padding:18px_48px_16px_22px] [border-bottom:1px_solid_#e2e8f0] [background:#fff]">
                    <DialogTitle>{isUpdateMode ? "Update Invoice" : "Generate Invoice"}</DialogTitle>
                    <DialogDescription>Review the container and billing details.</DialogDescription>
                </DialogHeader>

                <div className="cyms-invoice-modal-body [display:flex] [flex-direction:column] [gap:12px] [padding:16px]">
                    <div className="cyms-invoice-info [&_>_div]:[gap:12px] [&_>_div]:[font-size:12px] [&_>_div_+_div]:[margin-top:8px] [&_>_div_>_span:first-child]:[color:#64748b] [&_>_div_>_span:first-child]:[font-size:12px] [&_>_div_>_span:first-child]:[font-weight:500] [&_>_div_>_span:last-child]:[overflow-wrap:anywhere] [&_>_div_>_span:last-child]:[color:#0f172a] [&_>_div_>_span:last-child]:[font-size:12px] [&_>_div_>_span:last-child]:[text-align:right] rounded-[9px] border border-slate-200 bg-white p-3.5">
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
                            <span className="text-sm">{container.size || "—"}</span>
                        </div>
                        {isUpdateMode && (
                            <div className="flex justify-between pt-2 mt-2 border-t border-dashed">
                                <span className="text-sm font-medium text-muted-foreground">Invoice No</span>
                                <span className="font-mono text-sm">{existingInvoice.invoice_no || existingInvoice.invoiceNo}</span>
                            </div>
                        )}
                    </div>

                    <div className="cyms-invoice-fields [&_label]:[color:#475569] [&_label]:[font-size:12px] [&_label]:[font-weight:600] [&_input]:[width:110px] [&_input]:[height:34px] [&_input]:[border-color:#cbd5e1] [&_input]:[font-size:12px] [&_input:focus-visible]:[outline:2px_solid_#22b8dd] [&_input:focus-visible]:[outline-offset:1px] [&_>_div]:[gap:10px] [&_>_div.text-sm]:[flex-wrap:wrap] [&_>_div.text-sm]:[font-size:11px] [&_.cyms-invoice-total]:[padding:12px] [&_.cyms-invoice-total]:[border:1px_solid_#ccebf2] [&_.cyms-invoice-total]:[background:#eefaff] [&_.cyms-invoice-total-value]:[color:#087b94] [&_.cyms-invoice-total-value]:[font-size:16px] space-y-4 rounded-[9px] border border-slate-200 bg-white p-3.5">
                        <div className="flex items-center justify-between">
                            <Label>Days Stayed</Label>
                            <span className="font-mono text-lg">{container.daysStayed || 1}</span>
                        </div>

                        <div className="flex items-center justify-between">
                            <Label htmlFor="invoice-rate">Rate per Day</Label>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{currency}</span>
                                <Input
                                    id="invoice-rate"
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
                            <Label htmlFor="invoice-ground-rent">Ground Rent</Label>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{currency}</span>
                                <Input
                                    id="invoice-ground-rent"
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
                            <Label htmlFor="invoice-plugging">Plugging Charges</Label>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{currency}</span>
                                <Input
                                    id="invoice-plugging"
                                    className="w-32 text-right h-9"
                                    type="number"
                                    value={form.pluggingCharges}
                                    onChange={(e) => updatePlugging(Number(e.target.value) || 0)}
                                />
                            </div>
                        </div>

                        <Separator className="my-4" />

                        <div className="cyms-invoice-total flex items-center justify-between px-4 py-3 rounded-lg bg-muted/30 [&>span:first-child]:text-[13px] [&>span:first-child]:text-slate-700">
                            <span className="text-lg font-bold">Total Amount</span>
                            <span className="cyms-invoice-total-value text-xl font-bold text-primary">
                                {currency} {form.total.toLocaleString()}
                            </span>
                        </div>
                    </div>

                    <DialogFooter className="cyms-invoice-actions [gap:8px] [margin:0] [&_button]:h-[34px] [&_button]:px-3 [&_button]:text-xs [&_.cyms-invoice-save]:bg-[#089bc1] [&_.cyms-invoice-save]:text-white [&_.cyms-invoice-save:hover]:bg-[#087b94]">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button className="cyms-invoice-save" onClick={handleGenerate} disabled={loading}>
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
