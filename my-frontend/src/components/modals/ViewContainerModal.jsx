import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "../ui/dialog";
import { Badge } from "../ui/badge";
import { Label } from "../ui/label";
import { Separator } from "../ui/separator";

const ViewContainerModal = ({ open, onOpenChange, container }) => {
    if (!container) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Container Details</DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Header Info */}
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-2xl font-bold">{container.containerNo}</p>
                            <p className="text-sm text-muted-foreground">{container.customer}</p>
                        </div>
                        <Badge variant={container.status === "full" ? "default" : "outline"}>
                            {container.status}
                        </Badge>
                    </div>

                    <Separator />

                    {/* Details Grid */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Size</Label>
                            <p className="font-medium">{container.size}</p>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Days Stayed</Label>
                            <p className="font-medium">{container.daysStayed} days</p>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">IN Vehicle</Label>
                            <p className="font-medium">{container.inVehicle || "—"}</p>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">OUT Vehicle</Label>
                            <p className="font-medium">{container.outVehicle || "—"}</p>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">IN Date</Label>
                            <p className="font-medium">{container.inDate ? new Date(container.inDate).toLocaleDateString() : "—"}</p>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">OUT Date</Label>
                            <p className="font-medium">{container.outDate ? new Date(container.outDate).toLocaleDateString() : "—"}</p>
                        </div>
                    </div>

                    <Separator />

                    {/* Additional Info */}
                    <div className="space-y-2">
                        <div>
                            <Label className="text-xs text-muted-foreground">Location</Label>
                            <div className="flex items-center gap-2 mt-1">
                                <span className={`w-2 h-2 rounded-full ${container.location === "in-yard" ? "bg-green-500" : "bg-gray-400"}`} />
                                <span className="font-medium capitalize">{container.location?.replace("-", " ")}</span>
                            </div>
                        </div>
                        <div>
                            <Label className="text-xs text-muted-foreground">Cargo Description</Label>
                            <p className="text-sm mt-1">{container.rawRequest?.cargo || "No description provided"}</p>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default ViewContainerModal;
