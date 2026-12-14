import { useState, useEffect } from "react";
import { MainLayout } from "../../components/layouts/MainLayout";
import { Link } from "react-router-dom";
import { StatCard } from "../../components/dashboard/StatCard";
import { ContainerChart } from "../../components/dashboard/ContainerChart";
import { RecentContainers } from "../../components/dashboard/RecentContainers";
import { CustomerBreakdown } from "../../components/dashboard/CustomerBreakdown";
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
import api from "../../api/axios";
import { formatCurrency } from "../../lib/currency";

const DashboardHeader = () => (
  <section className="incoming-header [padding:16px_20px] [border:1px_solid_#e2e8f0] [border-left:4px_solid_#8b5cf6] [border-radius:12px] [background:#fff] [box-shadow:0_1px_3px_rgb(15_23_42_/_6%)] cyms-dashboard-header [&_h1]:text-[17px] [&_h1]:font-bold [&_h1]:leading-[1.3] [&_h1]:text-slate-900 [&_p]:mt-[3px] [&_p]:text-xs [&_p]:text-slate-500 [&_.incoming-register-button]:h-[34px] [&_.incoming-register-button]:bg-slate-900 [&_.incoming-register-button]:px-3 [&_.incoming-register-button]:text-xs [&_.incoming-register-button]:text-white [&_.incoming-register-button]:shadow-[0_2px_4px_rgb(15_23_42_/_12%)] [&_.incoming-register-button:hover]:bg-[#26324a]">
    <div className="incoming-header-row [display:flex] [flex-wrap:wrap] [align-items:center] [justify-content:space-between] [gap:14px]">
      <div>
        <nav aria-label="Breadcrumb" className="incoming-breadcrumb [display:flex] [align-items:center] [gap:8px] [margin-bottom:7px] [font-size:11px] [font-weight:500] [color:#64748b] [&_a]:text-slate-400 [&_a:hover]:text-violet-600"><Home size={16} /><ChevronRight size={14} /><span>Dashboard</span></nav>
        <h1>Container Yard Dashboard</h1>
        <p>Overview of container movements, yard activity and revenue.</p>
      </div>
      <div className="cyms-dashboard-actions [&_a]:[display:inline-flex] [&_a]:[align-items:center] [&_a]:[gap:7px] [&_a]:[padding:9px_12px] [&_a]:[border:1px_solid_rgb(185_232_242_/_30%)] [&_a]:[border-radius:9px] [&_a]:[background:rgb(255_255_255_/_10%)] [&_a]:[color:#fff] [&_a]:[font-size:12px] [&_a]:[font-weight:600] [&_a:hover]:[background:rgb(255_255_255_/_18%)] [display:flex] [flex-wrap:wrap] [gap:8px]">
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
        <div className="cyms-container-page incoming-page [--chart-1:195_91%_43%] [--chart-2:217_85%_58%] [&_.cyms-dashboard-header]:[margin-bottom:16px] [&_.cyms-dashboard-header]:[border-color:#183b53] [&_.cyms-dashboard-header]:[border-left-color:#22b8dd] [&_.cyms-dashboard-header]:[background:linear-gradient(110deg,_#0b1425_0%,_#102d44_58%,_#07566d_100%)] [&_.cyms-dashboard-header_h1]:[color:#fff] [&_.cyms-dashboard-header_p]:[color:#cbdde7] [&_.cyms-dashboard-header_.incoming-breadcrumb]:[color:#9eddeb] [&_.stat-card]:[border:1px_solid_#e2e8f0] [&_.stat-card]:[border-radius:12px] [&_.stat-card]:[background:#fff] [&_.stat-card]:[box-shadow:0_1px_3px_rgb(15_23_42_/_5%)] [&_>_.grid:first-of-type_>_.stat-card]:[border-color:transparent] [&_>_.grid:first-of-type_>_.stat-card:nth-child(1)]:[background:linear-gradient(115deg,_#def7fa,_#f8feff)] [&_>_.grid:first-of-type_>_.stat-card:nth-child(2)]:[background:linear-gradient(115deg,_#e4efff,_#f9fcff)] [&_>_.grid:first-of-type_>_.stat-card:nth-child(3)]:[background:linear-gradient(115deg,_#e4f8f2,_#f9fffc)] [&_>_.grid:first-of-type_>_.stat-card:nth-child(4)]:[background:linear-gradient(115deg,_#fff1e7,_#fffaf7)] [&_>_.grid:first-of-type_>_.stat-card:nth-child(5)]:[background:linear-gradient(115deg,_#e9f2ff,_#fafcff)] [&_>_.grid:first-of-type_>_.stat-card_h3]:[color:#0f172a] [&_>_.grid:first-of-type_>_.stat-card_p]:[color:#526981] [&_>_.grid:first-of-type_>_.stat-card]:[min-width:0] [&_>_.grid:first-of-type_>_.stat-card]:[padding:18px] [&_.dashboard-card-content,_.cyms-dashboard_.dashboard-card-details]:[min-width:0] [&_.dashboard-card-heading]:[display:flex] [&_.dashboard-card-heading]:[align-items:flex-start] [&_.dashboard-card-heading]:[justify-content:space-between] [&_.dashboard-card-heading]:[gap:8px] [&_.dashboard-card-heading]:[min-height:48px] [&_.dashboard-card-heading_p]:[min-width:0] [&_.dashboard-card-heading_p]:[line-height:1.35] [&_.dashboard-card-icon]:[display:flex] [&_.dashboard-card-icon]:[flex:none] [&_.dashboard-card-icon]:[align-items:center] [&_.dashboard-card-icon]:[justify-content:center] [&_.dashboard-card-icon]:[width:40px] [&_.dashboard-card-icon]:[height:40px] [&_.dashboard-card-icon]:[padding:0] [&_.dashboard-card-details_h3]:[font-size:clamp(1.1rem,_1.35vw,_1.5rem)] [&_.dashboard-card-details_h3]:[overflow-wrap:anywhere] [&_>_.grid:first-of-type_>_.stat-card:nth-child(1)_.dashboard-card-icon]:[background:#cceff4] [&_>_.grid:first-of-type_>_.stat-card:nth-child(1)_.dashboard-card-icon]:[color:#0789a4] [&_>_.grid:first-of-type_>_.stat-card:nth-child(2)_.dashboard-card-icon]:[background:#dceafe] [&_>_.grid:first-of-type_>_.stat-card:nth-child(2)_.dashboard-card-icon]:[color:#2563c7] [&_>_.grid:first-of-type_>_.stat-card:nth-child(3)_.dashboard-card-icon]:[background:#d2f2e5] [&_>_.grid:first-of-type_>_.stat-card:nth-child(3)_.dashboard-card-icon]:[color:#138a69] [&_>_.grid:first-of-type_>_.stat-card:nth-child(4)_.dashboard-card-icon]:[background:#ffe2d9] [&_>_.grid:first-of-type_>_.stat-card:nth-child(4)_.dashboard-card-icon]:[color:#cf5745] [&_>_.grid:first-of-type_>_.stat-card:nth-child(5)_.dashboard-card-icon]:[background:#dceafe] [&_>_.grid:first-of-type_>_.stat-card:nth-child(5)_.dashboard-card-icon]:[color:#2563c7] [&_.incoming-header]:border-l-[#22b8dd] [&_.incoming-breadcrumb_a:hover]:text-sky-600 [&_.incoming-header_.incoming-register-button]:bg-[linear-gradient(135deg,#2589e8,#0fb9d0)] [&_.incoming-header_.incoming-register-button:hover]:bg-[#168fc1]"><DashboardHeader /></div>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="cyms-container-page incoming-page [--chart-1:195_91%_43%] [--chart-2:217_85%_58%] [&_.cyms-dashboard-header]:[margin-bottom:16px] [&_.cyms-dashboard-header]:[border-color:#183b53] [&_.cyms-dashboard-header]:[border-left-color:#22b8dd] [&_.cyms-dashboard-header]:[background:linear-gradient(110deg,_#0b1425_0%,_#102d44_58%,_#07566d_100%)] [&_.cyms-dashboard-header_h1]:[color:#fff] [&_.cyms-dashboard-header_p]:[color:#cbdde7] [&_.cyms-dashboard-header_.incoming-breadcrumb]:[color:#9eddeb] [&_.stat-card]:[border:1px_solid_#e2e8f0] [&_.stat-card]:[border-radius:12px] [&_.stat-card]:[background:#fff] [&_.stat-card]:[box-shadow:0_1px_3px_rgb(15_23_42_/_5%)] [&_>_.grid:first-of-type_>_.stat-card]:[border-color:transparent] [&_>_.grid:first-of-type_>_.stat-card:nth-child(1)]:[background:linear-gradient(115deg,_#def7fa,_#f8feff)] [&_>_.grid:first-of-type_>_.stat-card:nth-child(2)]:[background:linear-gradient(115deg,_#e4efff,_#f9fcff)] [&_>_.grid:first-of-type_>_.stat-card:nth-child(3)]:[background:linear-gradient(115deg,_#e4f8f2,_#f9fffc)] [&_>_.grid:first-of-type_>_.stat-card:nth-child(4)]:[background:linear-gradient(115deg,_#fff1e7,_#fffaf7)] [&_>_.grid:first-of-type_>_.stat-card:nth-child(5)]:[background:linear-gradient(115deg,_#e9f2ff,_#fafcff)] [&_>_.grid:first-of-type_>_.stat-card_h3]:[color:#0f172a] [&_>_.grid:first-of-type_>_.stat-card_p]:[color:#526981] [&_>_.grid:first-of-type_>_.stat-card]:[min-width:0] [&_>_.grid:first-of-type_>_.stat-card]:[padding:18px] [&_.dashboard-card-content,_.cyms-dashboard_.dashboard-card-details]:[min-width:0] [&_.dashboard-card-heading]:[display:flex] [&_.dashboard-card-heading]:[align-items:flex-start] [&_.dashboard-card-heading]:[justify-content:space-between] [&_.dashboard-card-heading]:[gap:8px] [&_.dashboard-card-heading]:[min-height:48px] [&_.dashboard-card-heading_p]:[min-width:0] [&_.dashboard-card-heading_p]:[line-height:1.35] [&_.dashboard-card-icon]:[display:flex] [&_.dashboard-card-icon]:[flex:none] [&_.dashboard-card-icon]:[align-items:center] [&_.dashboard-card-icon]:[justify-content:center] [&_.dashboard-card-icon]:[width:40px] [&_.dashboard-card-icon]:[height:40px] [&_.dashboard-card-icon]:[padding:0] [&_.dashboard-card-details_h3]:[font-size:clamp(1.1rem,_1.35vw,_1.5rem)] [&_.dashboard-card-details_h3]:[overflow-wrap:anywhere] [&_>_.grid:first-of-type_>_.stat-card:nth-child(1)_.dashboard-card-icon]:[background:#cceff4] [&_>_.grid:first-of-type_>_.stat-card:nth-child(1)_.dashboard-card-icon]:[color:#0789a4] [&_>_.grid:first-of-type_>_.stat-card:nth-child(2)_.dashboard-card-icon]:[background:#dceafe] [&_>_.grid:first-of-type_>_.stat-card:nth-child(2)_.dashboard-card-icon]:[color:#2563c7] [&_>_.grid:first-of-type_>_.stat-card:nth-child(3)_.dashboard-card-icon]:[background:#d2f2e5] [&_>_.grid:first-of-type_>_.stat-card:nth-child(3)_.dashboard-card-icon]:[color:#138a69] [&_>_.grid:first-of-type_>_.stat-card:nth-child(4)_.dashboard-card-icon]:[background:#ffe2d9] [&_>_.grid:first-of-type_>_.stat-card:nth-child(4)_.dashboard-card-icon]:[color:#cf5745] [&_>_.grid:first-of-type_>_.stat-card:nth-child(5)_.dashboard-card-icon]:[background:#dceafe] [&_>_.grid:first-of-type_>_.stat-card:nth-child(5)_.dashboard-card-icon]:[color:#2563c7] [&_.incoming-header]:border-l-[#22b8dd] [&_.incoming-breadcrumb_a:hover]:text-sky-600 [&_.incoming-header_.incoming-register-button]:bg-[linear-gradient(135deg,#2589e8,#0fb9d0)] [&_.incoming-header_.incoming-register-button:hover]:bg-[#168fc1]">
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
