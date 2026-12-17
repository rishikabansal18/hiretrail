import { useState } from "react";
import { api } from "./api";
import TextOrPdfInput from "./TextOrPdfInput";

interface MatchResult {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  tips: string[];
}

export default function AiPanel() {
  const [resumeText, setResumeText] = useState(localStorage.getItem("resumeText") ?? "");
  const [jobDescription, setJobDescription] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [letter, setLetter] = useState("");
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");

  function saveResume(value: string) {
    setResumeText(value);
    localStorage.setItem("resumeText", value);
  }

  async function runMatch() {
    setError("");
    setLoading("match");
    try {
      const data = await api<MatchResult>("/ai/match", {
        method: "POST",
        body: JSON.stringify({ resumeText, jobDescription }),
      });
      setMatch(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading("");
    }
  }

  async function runLetter() {
    setError("");
    setLoading("letter");
    try {
      const data = await api<{ letter: string }>("/ai/cover-letter", {
        method: "POST",
        body: JSON.stringify({ resumeText, jobDescription, company, role }),
      });
      setLetter(data.letter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading("");
    }
  }

  return (
    <div className="ai-panel">
      <h3>AI tools</h3>

           <TextOrPdfInput
        label="Your resume (saved in this browser only)"
        value={resumeText}
        onChange={saveResume}
        placeholder="Paste your resume text here"
        
      />

      <TextOrPdfInput
        label="Job description"
        value={jobDescription}
        onChange={setJobDescription}
        placeholder="Paste the job description here"
        
      />

      <div className="ai-row">
        <input
          placeholder="Company (for cover letter)"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
        />
        <input
          placeholder="Role (for cover letter)"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        />
      </div>

      <div className="ai-row">
        <button onClick={runMatch} disabled={loading !== ""}>
          {loading === "match" ? "Analyzing..." : "Check match score"}
        </button>
        <button onClick={runLetter} disabled={loading !== ""}>
          {loading === "letter" ? "Writing..." : "Write cover letter"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {match && (
        <div className="ai-result">
          <h4>Match score: {match.score}%</h4>
          <p>
            <strong>Matched skills:</strong> {match.matchedSkills.join(", ") || "None found"}
          </p>
          <p>
            <strong>Missing skills:</strong> {match.missingSkills.join(", ") || "None"}
          </p>
          <strong>Tips</strong>
          <ul>
            {match.tips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      )}

      {letter && (
        <div className="ai-result">
          <h4>Cover letter draft</h4>
          <pre>{letter}</pre>
          <button onClick={() => navigator.clipboard.writeText(letter)}>Copy</button>
        </div>
      )}
    </div>
  );
}