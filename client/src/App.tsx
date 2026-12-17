import { useEffect, useState } from "react";
import AuthPage from "./AuthPage";
import Board from "./Board";
import AddApplicationForm from "./AddApplicationForm";
import ApplicationModal from "./ApplicationModal";
import AiPanel from "./AiPanel";
import Stats from "./Stats";
import { api, clearToken, getToken } from "./api";
import type { Application } from "./types";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!getToken());
  const [applications, setApplications] = useState<Application[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    if (!loggedIn) return;

    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (statusFilter) params.set("status", statusFilter);
      const query = params.toString();

      api<Application[]>(`/applications${query ? `?${query}` : ""}`)
        .then(setApplications)
        .catch(() => {
          clearToken();
          setLoggedIn(false);
        });
    }, 300);

    return () => clearTimeout(timer);
  }, [loggedIn, search, statusFilter]);

  function logout() {
    clearToken();
    setLoggedIn(false);
    setApplications([]);
  }

  if (!loggedIn) {
    return <AuthPage onLogin={() => setLoggedIn(true)} />;
  }

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <h2>HireTrail</h2>
          <p className="tagline">Track every application from applied to offer</p>
        </div>
        <button className="secondary" onClick={logout}>
          Log out
        </button>
      </header>

      <Stats applications={applications} />

      <section className="panel">
        <h3 className="panel-title">Add application</h3>
        <AddApplicationForm onAdded={(app) => setApplications((prev) => [app, ...prev])} />
      </section>

      <div className="filters">
        <input
          placeholder="Search company or role"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="applied">Applied</option>
          <option value="oa">Online Assessment</option>
          <option value="interview">Interview</option>
          <option value="offer">Offer</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <Board
        applications={applications}
        setApplications={setApplications}
        onOpen={setSelectedId}
      />

      <AiPanel />

      {selectedId !== null && (
        <ApplicationModal
          id={selectedId}
          onClose={() => setSelectedId(null)}
          onSaved={(updated) =>
            setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
          }
        />
      )}
    </div>
  );
}