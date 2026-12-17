import { useEffect, useState } from "react";
import { api } from "./api";
import type { Application } from "./types";

interface StatsData {
  total: number;
  byStatus: Record<string, number>;
  offers: number;
  interviewRate: number;
  overdue: number;
}

export default function Stats({ applications }: { applications: Application[] }) {
  const [stats, setStats] = useState<StatsData | null>(null);

  useEffect(() => {
    api<StatsData>("/applications/stats")
      .then(setStats)
      .catch(() => {});
  }, [applications]);

  if (!stats) return null;

  return (
    <div className="stats">
      <div className="stat">
        <span>{stats.total}</span>
        Total applied
      </div>
      <div className="stat">
        <span>{stats.interviewRate}%</span>
        Interview rate
      </div>
      <div className="stat">
        <span>{stats.offers}</span>
        Offers
      </div>
      <div className="stat">
        <span className={stats.overdue > 0 ? "overdue" : ""}>{stats.overdue}</span>
        Overdue follow-ups
      </div>
    </div>
  );
}