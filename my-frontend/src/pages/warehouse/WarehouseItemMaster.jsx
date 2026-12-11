import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import ItemMaster from "../../components/warehouse/ItemMaster";

export default function WarehouseItemMaster() {
  return (
    <WarehouseLayout>
      <div className="mx-auto max-w-7xl">
        <ItemMaster />
      </div>
    </WarehouseLayout>
  );
}
