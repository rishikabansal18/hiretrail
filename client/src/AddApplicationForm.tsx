import { useState, type FormEvent } from "react";
import { api } from "./api";
import type { Application } from "./types";

interface Props {
  onAdded: (app: Application) => void;
}

export default function AddApplicationForm({ onAdded }: Props) {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const body: Record<string, string> = { company, role };
    if (location) body.location = location;
    if (jobUrl) body.job_url = jobUrl;
    if (followUp) body.follow_up_date = followUp;

    try {
      const app = await api<Application>("/applications", {
        method: "POST",
        body: JSON.stringify(body),
      });
      onAdded(app);
      setCompany("");
      setRole("");
      setLocation("");
      setJobUrl("");
      setFollowUp("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="add-form" onSubmit={handleSubmit}>
      <input placeholder="Company *" value={company} onChange={(e) => setCompany(e.target.value)} required />
      <input placeholder="Role *" value={role} onChange={(e) => setRole(e.target.value)} required />
      <input placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
      <input placeholder="Job link" value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} />
      <input
        type="date"
        title="Follow-up date"
        value={followUp}
        onChange={(e) => setFollowUp(e.target.value)}
      />
      <button type="submit" disabled={loading}>
        {loading ? "Adding..." : "Add"}
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}