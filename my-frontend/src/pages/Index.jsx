import { useState, useEffect } from "react";
import { MainLayout } from "../components/layouts/MainLayout";
import { Link } from "react-router-dom";
import { StatCard } from "../components/dashboard/StatCard";
import { ContainerChart } from "../components/dashboard/ContainerChart";
import { RecentContainers } from "../components/dashboard/RecentContainers";
import { CustomerBreakdown } from "../components/dashboard/CustomerBreakdown";
import {
  Home,
  ChevronRight,
  BarChart3,
  ArrowDownToLine,
  ArrowUpFromLine,
  Container,
  AlertTriangle,
  DollarSign,
} from "lucide-react";
import api from "../api/axios";
import { formatCurrency } from "../lib/currency";

const DashboardHeader = () => (
  <section className="incoming-header cyms-dashboard-header">
    <div className="incoming-header-row">
      <div>
        <nav aria-label="Breadcrumb" className="incoming-breadcrumb"><Home size={16} /><ChevronRight size={14} /><span>Dashboard</span></nav>
        <h1>Container Yard Dashboard</h1>
        <p>Overview of container movements, yard activity and revenue.</p>
      </div>
      <div className="cyms-dashboard-actions">
        <Link to="/container-in"><ArrowDownToLine size={16} /> Container IN</Link>
        <Link to="/container-out"><ArrowUpFromLine size={16} /> Container OUT</Link>
        <Link to="/reports"><BarChart3 size={16} /> Reports</Link>
      </div>
    </div>
  </section>
);

const Index = () => {
  const [stats, setStats] = useState(null);
  const [weeklyData, setWeeklyData] = useState([]);
  const [customerData, setCustomerData] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, weeklyRes, customerRes, activityRes] = await Promise.all([
        api.get("/dashboard/stats"),
        api.get("/dashboard/weekly-movement"),
        api.get("/dashboard/customer-breakdown"),
        api.get("/dashboard/recent-activity"),
      ]);

      setStats(statsRes.data);
      setWeeklyData(weeklyRes.data);
      setCustomerData(customerRes.data);
      setRecentActivity(activityRes.data);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="cyms-container-page incoming-page cyms-dashboard"><DashboardHeader /></div>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="cyms-container-page incoming-page cyms-dashboard">
      <DashboardHeader />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
        <StatCard
          title="Containers IN Today"
          value={stats?.containersInToday || 0}
          subtitle="New arrivals"
          icon={ArrowDownToLine}
          variant="success"
          delay={0}
        />
        <StatCard
          title="Containers OUT Today"
          value={stats?.containersOutToday || 0}
          subtitle="Dispatched"
          icon={ArrowUpFromLine}
          variant="primary"
          delay={0.05}
        />
        <StatCard
          title="Currently In Yard"
          value={stats?.currentlyInYard || 0}
          subtitle="Across all customers"
          icon={Container}
          variant="default"
          delay={0.1}
        />
        <StatCard
          title="Overstayed"
          value={stats?.overstayed || 0}
          subtitle="Requires attention"
          icon={AlertTriangle}
          variant="danger"
          delay={0.15}
        />
        <StatCard
          title="Revenue This Month"
          value={formatCurrency(stats?.revenue?.total, stats?.currency)}
          subtitle={`Pending: ${formatCurrency(stats?.revenue?.pending, stats?.currency)}`}
          icon={DollarSign}
          variant="warning"
          delay={0.2}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <ContainerChart data={weeklyData} />
        <CustomerBreakdown data={customerData} />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 gap-6">
        <RecentContainers data={recentActivity} />
      </div>
      </div>
    </MainLayout>
  );
};

export default Index;
