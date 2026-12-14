import { MainLayout } from "../../components/layouts/MainLayout";
import CustomersManager from "../../components/cyms/CustomersManager";

export default function Customers() {
  return <MainLayout><div className="mx-auto max-w-7xl"><CustomersManager /></div></MainLayout>;
}
