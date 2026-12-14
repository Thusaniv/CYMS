import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import SlabPricing from "../../components/warehouse/SlabPricing";

export default function WarehouseSlabs() {
  return (
    <WarehouseLayout>
      <div className="mx-auto max-w-7xl">
        <SlabPricing />
      </div>
    </WarehouseLayout>
  );
}
