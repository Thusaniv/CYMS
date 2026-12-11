import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import InventoryTable from "../../components/warehouse/InventoryTable";

export default function WarehouseInventory() {
  return (
    <WarehouseLayout>
      <div className="mx-auto max-w-7xl">
        <InventoryTable />
      </div>
    </WarehouseLayout>
  );
}
