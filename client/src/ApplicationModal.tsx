import { useEffect, useState, type FormEvent } from "react";
import { api } from "./api";
import type { Application, ApplicationDetail, Status } from "./types";

const STATUS_LABELS: Record<Status, string> = {
  applied: "Applied",
  oa: "Online Assessment",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

interface Props {
  id: number;
  onClose: () => void;
  onSaved: (app: Application) => void;
}

export default function ApplicationModal({ id, onClose, onSaved }: Props) {
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [form, setForm] = useState({
    company: "",
    role: "",
    location: "",
    job_url: "",
    follow_up_date: "",
    notes: "",
    status: "applied" as Status,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<ApplicationDetail>(`/applications/${id}`)
      .then((d) => {
        setDetail(d);
        setForm({
          company: d.company,
          role: d.role,
          location: d.location ?? "",
          job_url: d.job_url ?? "",
          follow_up_date: d.follow_up_date ?? "",
          notes: d.notes ?? "",
          status: d.status,
        });
      })
      .catch(() => setError("Could not load this application"));
  }, [id]);

  function set(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const updated = await api<Application>(`/applications/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          company: form.company,
          role: form.role,
          status: form.status,
          location: form.location || null,
          job_url: form.job_url || null,
          follow_up_date: form.follow_up_date || null,
          notes: form.notes || null,
        }),
      });
      onSaved(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Application details</h3>
          <button className="secondary" onClick={onClose}>
            Close
          </button>
        </div>

        {!detail ? (
          <p>{error || "Loading..."}</p>
        ) : (
          <>
            <form onSubmit={handleSubmit}>
              <div className="modal-grid">
                <label>
                  Company
                  <input value={form.company} onChange={(e) => set("company", e.target.value)} required />
                </label>
                <label>
                  Role
                  <input value={form.role} onChange={(e) => set("role", e.target.value)} required />
                </label>
                <label>
                  Location
                  <input value={form.location} onChange={(e) => set("location", e.target.value)} />
                </label>
                <label>
                  Job link
                  <input value={form.job_url} onChange={(e) => set("job_url", e.target.value)} />
                </label>
                <label>
                  Status
                  <select value={form.status} onChange={(e) => set("status", e.target.value)}>
                    {(Object.keys(STATUS_LABELS) as Status[]).map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Follow-up date
                  <input
                    type="date"
                    value={form.follow_up_date}
                    onChange={(e) => set("follow_up_date", e.target.value)}
                  />
                </label>
              </div>

              <label>
                Notes
                <textarea
                  rows={4}
                  placeholder="Interview rounds, contacts, questions asked..."
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                />
              </label>

              {error && <p className="error">{error}</p>}

              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </button>
            </form>

            <h4>Status timeline</h4>
            <ol className="timeline">
              {detail.history.map((h, i) => (
                <li key={i}>
                  <strong>{STATUS_LABELS[h.status]}</strong>
                  <span>{new Date(h.changed_at).toLocaleString()}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}