import { useEffect, useState } from "react";
import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import api from "../../api/axios";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { useToast } from "../../hooks/use-toast";
import { CheckCircle2, XCircle, Printer } from "lucide-react";
import { printGatePassSlip } from "../../lib/printGatePass";

const typeLabels = {
  in: "Cooling IN Token",
  out_store: "Path 1: Direct to Store",
  out_invoice: "Path 2: Store Invoice Pickup",
  out_outside: "Path 3: Outside Customer Pickup",
};

export default function WarehouseGatePasses() {
  const { toast } = useToast();
  const [passes, setPasses] = useState([]);

  const loadPasses = () => {
    api.get("/warehouse/gate-passes").then((res) => setPasses(res.data)).catch(console.error);
  };

  useEffect(() => {
    loadPasses();
  }, []);

  const handleVerify = async (id) => {
    try {
      await api.patch(`/warehouse/gate-passes/${id}/verify`);
      toast({ title: "Verified", description: "Gate pass marked as used / exited" });
      loadPasses();
    } catch (err) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed", variant: "destructive" });
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.patch(`/warehouse/gate-passes/${id}/cancel`);
      toast({ title: "Cancelled", description: "Gate pass cancelled" });
      loadPasses();
    } catch (err) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed", variant: "destructive" });
    }
  };

  return (
    <WarehouseLayout>
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 border-l-4 border-l-violet-500 bg-white px-5 py-4 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight">Gate Passes & Cooling Tokens</h1>
          <p className="text-sm text-muted-foreground">
            Verify lorries and people entering or exiting the cooling warehouse with goods.
          </p>
        </div>

        <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-slate-800 text-white text-xs uppercase tracking-wider [&_th]:border [&_th]:border-slate-700">
                <tr>
                  <th className="py-3 px-4">Pass / Token No</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Item / Qty</th>
                  <th className="py-3 px-4">Lorry & Person</th>
                  <th className="py-3 px-4">Ref / Slab Charge</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Gate Action</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border [&_td]:border-slate-200">
                {passes.filter((p) => p.pass_type !== "in").map((p) => (
                  <tr key={p.id} className="even:bg-slate-50/60 hover:bg-cyan-50/40 transition-colors">
                    <td className="py-3 px-4 font-semibold">{p.pass_no}</td>
                    <td className="py-3 px-4">{typeLabels[p.pass_type] || p.pass_type}</td>
                    <td className="py-3 px-4">
                      <div>{p.item_name || "—"}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.quantity_moved} {p.unit} {p.customer_name ? `• ${p.customer_name}` : ""}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div>{p.person_name}</div>
                      <div className="text-xs text-muted-foreground">
                        Lorry: {p.lorry_no || "N/A"} {p.person_id_no ? `• ID: ${p.person_id_no}` : ""}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {p.invoice_ref && <div className="text-xs">Inv: {p.invoice_ref}</div>}
                      {Number(p.slab_amount) > 0 && (
                        <div className="text-xs font-medium text-amber-700">
                          Rs. {Number(p.slab_amount).toFixed(2)} ({p.slab_days}d)
                        </div>
                      )}
                      {!p.invoice_ref && Number(p.slab_amount) === 0 && "—"}
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          p.status === "used"
                            ? "secondary"
                            : p.status === "cancelled"
                            ? "destructive"
                            : "default"
                        }
                      >
                        {p.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => printGatePassSlip(p)}
                        className="gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print
                      </Button>
                      {p.status === "active" && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => handleVerify(p.id)} className="gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Verify Exit
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => handleCancel(p.id)} className="text-red-500">
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {!passes.some((p) => p.pass_type !== "in") && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      No outbound gate passes generated yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </WarehouseLayout>
  );
}
