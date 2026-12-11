import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import CoolingStoreInModal from "../../components/warehouse/CoolingStoreInModal";
import IncomingStockTable from "../../components/warehouse/IncomingStockTable";
import { useState } from "react";

export default function WarehouseIn() {
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <WarehouseLayout>
      <div className="mx-auto max-w-7xl">
        <IncomingStockTable refreshKey={refreshKey} action={<CoolingStoreInModal onCreated={() => setRefreshKey((key) => key + 1)} />} />
      </div>
    </WarehouseLayout>
  );
}
