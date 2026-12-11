import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import OutsideCustomers from "../../components/warehouse/OutsideCustomers";

export default function WarehouseCustomers() {
  return (
    <WarehouseLayout>
      <div className="mx-auto max-w-7xl">
        <OutsideCustomers />
      </div>
    </WarehouseLayout>
  );
}
