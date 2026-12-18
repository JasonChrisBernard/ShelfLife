import { useEffect, useMemo, useState } from "react";

import { getFoods, getExpiredFoods } from "../services/foodService";
import { getFoodHistory } from "../services/historyService";
import { useAuth } from "../context/AuthContext";
import { buildDashboardModel } from "../utils/dashboardData";

import DashboardHeader from "../components/dashboard/DashboardHeader";
import StatCard from "../components/dashboard/StatCard";
import TrendPill from "../components/dashboard/TrendPill";
import PantryPreview from "../components/dashboard/PantryPreview";
import ExpiryDonut from "../components/dashboard/ExpiryDonut";
import AiAssistantCard from "../components/dashboard/AiAssistantCard";
import UseFirstSection from "../components/dashboard/UseFirstSection";
import TrendCard from "../components/dashboard/TrendCard";
import WasteReasonsCard from "../components/dashboard/WasteReasonsCard";
import InsightsCard from "../components/dashboard/InsightsCard";
import RecentActivity from "../components/dashboard/RecentActivity";
import { DashboardError, DashboardSkeleton } from "../components/dashboard/DashboardStates";

import "./Dashboard.css";

// Data sources (unchanged API calls): GET /api/foods, GET /api/foods/expired, GET /api/history.
function Dashboard() {
  const { user } = useAuth();
  const [foods, setFoods] = useState([]);
  const [expiredFoods, setExpiredFoods] = useState([]);
  const [history, setHistory] = useState([]);
  const [now, setNow] = useState(() => new Date());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const [foodsData, expiredData, historyData] = await Promise.all([getFoods(), getExpiredFoods(), getFoodHistory()]);

        if (cancelled) return;
        setFoods(foodsData);
        setExpiredFoods(expiredData);
        setHistory(historyData);
        setNow(new Date());
      } catch (error) {
        console.error(error);
        if (!cancelled) setError(error.message || "Failed to load dashboard.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const model = useMemo(() => buildDashboardModel({ foods, expiredFoods, history, now }), [foods, expiredFoods, history, now]);

  if (loading) return <main className="dashboard-main"><DashboardSkeleton /></main>;

  if (error) {
    return (
      <main className="dashboard-main">
        <div className="dash">
          <DashboardError onRetry={() => setReloadKey((key) => key + 1)} />
        </div>
      </main>
    );
  }

  return (
    <main className="dashboard-main">
      <div className="dash">
        <DashboardHeader userName={user?.name} now={now} needsAttention={model.needsAttention} empty={model.pantryItems === 0} />

        <div className="dash-stats">
          <StatCard
            index={0}
            to="/"
            icon="pantry"
            tone="green"
            label="Pantry Items"
            value={model.pantryItems}
            hint={[model.expiringWithinWeek > 0 ? `${model.expiringWithinWeek} expiring within 7 days` : "Nothing expiring this week", model.expiredItems > 0 ? `${model.expiredItems} expired` : null].filter(Boolean).join(" · ")}
            linkLabel="View your pantry"
          />
          <StatCard
            index={1}
            to="/use-first"
            icon="hourglass"
            tone="amber"
            label="Use Soon"
            value={model.useSoonItems}
            hint="To use within 3 days"
            linkLabel="Open Use First"
          />
          <StatCard
            index={2}
            to="/history"
            icon="check-circle"
            tone="teal"
            label="Consumed"
            value={model.consumed.total}
            trend={<TrendPill changePercent={model.consumed.trend.changePercent} previous={model.consumed.trend.previous} goodWhen="up" />}
            hint={model.consumed.trend.changePercent === null ? `${model.consumed.trend.current} in the last 30 days` : undefined}
            linkLabel="View food history"
          />
          <StatCard
            index={3}
            to="/history"
            icon="trash"
            tone="coral"
            label="Wasted"
            value={model.wasted.total}
            trend={<TrendPill changePercent={model.wasted.trend.changePercent} previous={model.wasted.trend.previous} goodWhen="down" />}
            hint={model.wasted.trend.changePercent === null ? `${model.wasted.trend.current} in the last 30 days` : undefined}
            linkLabel="View food history"
          />
        </div>

        <div className="dash-grid">
          <div className="dash-area dash-area--pantry" style={{ "--i": 4 }}>
            <PantryPreview items={model.pantryPreview} total={model.pantryItems} />
          </div>
          <div className="dash-area dash-area--expiry" style={{ "--i": 5 }}>
            <ExpiryDonut counts={model.expiryCounts} total={model.expiryTotal} />
          </div>
          <div className="dash-area dash-area--ai" style={{ "--i": 6 }}>
            <AiAssistantCard />
          </div>
          <div className="dash-area dash-area--usefirst" style={{ "--i": 7 }}>
            <UseFirstSection useFirst={model.useFirst} expired={model.expired} />
          </div>
          <div className="dash-area dash-area--insights" style={{ "--i": 8 }}>
            <InsightsCard insights={model.insights} />
          </div>
          <div className="dash-area dash-area--trend" style={{ "--i": 9 }}>
            <TrendCard history={history} now={now} consumed={model.consumed} wasted={model.wasted} wasteRate={model.wasteRate} />
          </div>
          <div className="dash-area dash-area--reasons" style={{ "--i": 10 }}>
            <WasteReasonsCard reasons={model.wasteReasons} top={model.topWasteReason} totalWasted={model.wasted.total} />
          </div>
          <div className="dash-area dash-area--recent" style={{ "--i": 11 }}>
            <RecentActivity consumed={model.consumed.recent} wasted={model.wasted.recent} />
          </div>
        </div>
      </div>
    </main>
  );
}

export default Dashboard;
