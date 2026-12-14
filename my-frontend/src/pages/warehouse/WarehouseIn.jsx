import { WarehouseLayout } from "../../components/layouts/WarehouseLayout";
import CoolingStoreInModal from "../../components/warehouse/CoolingStoreInModal";
import IncomingStockTable from "../../components/warehouse/IncomingStockTable";
import { useState } from "react";

export default function WarehouseIn() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [editingItem, setEditingItem] = useState(null);

  return (
    <WarehouseLayout>
      <div className="mx-auto max-w-7xl">
        <IncomingStockTable
          refreshKey={refreshKey}
          onEdit={(item) => setEditingItem(item)}
          action={
            <CoolingStoreInModal
              editingItem={editingItem}
              onCancelEdit={() => setEditingItem(null)}
              onCreated={() => setRefreshKey((key) => key + 1)}
            />
          }
        />
      </div>
    </WarehouseLayout>
  );
}
