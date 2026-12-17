import { type Dispatch, type SetStateAction } from "react";
import { api } from "./api";
import type { Application, Status } from "./types";

const COLUMNS: { status: Status; label: string }[] = [
  { status: "applied", label: "Applied" },
  { status: "oa", label: "Online Assessment" },
  { status: "interview", label: "Interview" },
  { status: "offer", label: "Offer" },
  { status: "rejected", label: "Rejected" },
];

interface Props {
  applications: Application[];
  setApplications: Dispatch<SetStateAction<Application[]>>;
  onOpen: (id: number) => void;
}

export default function Board({ applications, setApplications, onOpen }: Props) {
  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

  async function moveCard(id: number, status: Status) {
    const current = applications.find((a) => a.id === id);
    if (!current || current.status === status) return;

    setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));

    try {
      await api(`/applications/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
    } catch {
      setApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: current.status } : a))
      );
      alert("Could not update the status");
    }
  }

  async function deleteCard(id: number) {
    if (!confirm("Delete this application?")) return;
    try {
      await api(`/applications/${id}`, { method: "DELETE" });
      setApplications((prev) => prev.filter((a) => a.id !== id));
    } catch {
      alert("Could not delete");
    }
  }

  return (
    <div className="board">
      {COLUMNS.map((col) => {
        const items = applications.filter((a) => a.status === col.status);

        return (
          <div
            key={col.status}
            className={`column col-${col.status}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => moveCard(Number(e.dataTransfer.getData("text/plain")), col.status)}
          >
            <h4>
              {col.label} <span className="count">{items.length}</span>
            </h4>

            {items.length === 0 && <p className="empty">No applications</p>}

            {items.map((a) => {
              const overdue =
                a.follow_up_date &&
                a.follow_up_date < today &&
                a.status !== "offer" &&
                a.status !== "rejected";

              return (
                <div
                  key={a.id}
                  className="card"
                  draggable
                  onClick={() => onOpen(a.id)}
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", String(a.id))}
                >
                  <strong>{a.company}</strong>
                  <div>{a.role}</div>
                  {a.location && <div className="muted">{a.location}</div>}
                  {a.follow_up_date && (
                    <div className={overdue ? "overdue" : "muted"}>
                      Follow up: {a.follow_up_date}
                      {overdue && " (overdue)"}
                    </div>
                  )}
                  <div className="card-actions">
                    {a.job_url ? (
                      <a
                        href={a.job_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Link
                      </a>
                    ) : (
                      <span />
                    )}
                    <span
                      className="delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCard(a.id);
                      }}
                    >
                      Delete
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}