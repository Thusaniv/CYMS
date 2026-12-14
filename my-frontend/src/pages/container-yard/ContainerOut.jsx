import { MainLayout } from "../../components/layouts/MainLayout";
import ContainerInTable from "../../components/cyms/ContainerInTable";

export default function ContainerOut() {
  return <MainLayout><div className="mx-auto max-w-7xl"><ContainerInTable mode="out" /></div></MainLayout>;
}
