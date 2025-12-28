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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "../ui/select";
import { useToast } from "../../hooks/use-toast";
import api from "../../api/axios";

const EditContainerModal = ({ open, onOpenChange, container, onUpdate }) => {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        containerNo: "",
        size: "",
        status: "",
        vehicleNo: "",
        cargo: "",
    });

    useEffect(() => {
        if (container) {
            setFormData({
                containerNo: container.containerNo || "",
                size: container.size || "",
                status: container.status || "",
                vehicleNo: container.inVehicle || "",
                cargo: container.rawRequest?.cargo || "",
            });
        }
    }, [container]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const token = localStorage.getItem("token");

            // Prepare payload - mapping frontend names back to what backend expects if specific names needed
            // Our backend updateDetails expects: containerNo, size, status, customer_id (not editing customer for now), vehicleNo, cargo
            // We'll only send what we allow editing.

            const payload = {
                containerNo: formData.containerNo,
                size: formData.size,
                status: formData.status,
                vehicleNo: formData.vehicleNo,
                cargo: formData.cargo,
                // Preserve other fields
                customer_id: container.rawRequest?.customer_id,
                receiveDate: container.rawRequest?.receive_date
            };

            await api.put(`/containers/${container.id}`, payload, {
                headers: { Authorization: `Bearer ${token}` },
            });

            toast({
                title: "Success",
                description: "Container details updated successfully",
            });

            onUpdate(); // Refresh list
            onOpenChange(false);
        } catch (error) {
            console.error("Update error:", error);
            toast({
                title: "Error",
                description: "Failed to update container",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit Container</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="containerNo">Container No</Label>
                        <Input
                            id="containerNo"
                            value={formData.containerNo}
                            onChange={(e) => setFormData({ ...formData, containerNo: e.target.value.toUpperCase() })}
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="size">Size</Label>
                            <Select
                                value={formData.size}
                                onValueChange={(value) => setFormData({ ...formData, size: value })}
                            >
                                <SelectTrigger id="size">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="20ft">20ft</SelectItem>
                                    <SelectItem value="40ft">40ft</SelectItem>
                                    <SelectItem value="45ft">45ft</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="status">Status</Label>
                            <Select
                                value={formData.status}
                                onValueChange={(value) => setFormData({ ...formData, status: value })}
                            >
                                <SelectTrigger id="status">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="full">Full</SelectItem>
                                    <SelectItem value="empty">Empty</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="vehicleNo">Vehicle No (IN)</Label>
                        <Input
                            id="vehicleNo"
                            value={formData.vehicleNo}
                            onChange={(e) => setFormData({ ...formData, vehicleNo: e.target.value.toUpperCase() })}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="cargo">Cargo Description</Label>
                        <Input
                            id="cargo"
                            value={formData.cargo}
                            onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default EditContainerModal;
