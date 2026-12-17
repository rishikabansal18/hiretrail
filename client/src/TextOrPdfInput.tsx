import { useState, type ChangeEvent } from "react";
import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

type Mode = "text" | "pdf" | null;

async function extractPdfText(file: File): Promise<string> {
  const data = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  let text = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((item) => ("str" in item ? item.str : "")).join(" ") + "\n";
  }

  return text.trim();
}

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

export default function TextOrPdfInput({ label, value, onChange, placeholder }: Props) {
  const [mode, setMode] = useState<Mode>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  function chooseMode(next: Mode) {
    setMode(next);
    setError("");
  }

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    setError("");
    setReading(true);

    try {
      if (file.type !== "application/pdf") throw new Error("Please choose a PDF file");
      if (file.size > 5 * 1024 * 1024) throw new Error("The PDF is larger than 5 MB");

      const text = await extractPdfText(file);
      if (text.length < 50) {
        throw new Error("No readable text found. This PDF may be a scan. Use Paste text instead.");
      }

      onChange(text.slice(0, 15000));
      setFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read the PDF");
    } finally {
      setReading(false);
      input.value = "";
    }
  }

  return (
    <div className="text-or-pdf">
      <div className="input-head">
        <label>{label}</label>
        {mode !== null && (
          <button type="button" className="link-btn" onClick={() => chooseMode(null)}>
            Change option
          </button>
        )}
      </div>

      {mode === null && (
        <>
          {value && (
            <p className="pdf-status">
              Saved text: {value.length} characters. Choose an option below to replace or edit it.
            </p>
          )}
          <div className="option-row">
            <button type="button" className="option-btn" onClick={() => chooseMode("text")}>
              Paste text
            </button>
            <button type="button" className="option-btn" onClick={() => chooseMode("pdf")}>
              Upload PDF
            </button>
          </div>
        </>
      )}

      {mode === "text" && (
        <textarea
          rows={6}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {mode === "pdf" && (
        <div className="pdf-box">
          <input type="file" accept="application/pdf" onChange={handleFile} />

          {reading ? (
            <p className="pdf-status">Reading PDF...</p>
          ) : fileName ? (
            <p className="pdf-status">
              Ready: {fileName} ({value.length} characters read)
            </p>
          ) : (
            <p className="pdf-status">No file chosen</p>
          )}

          {error && <p className="error">{error}</p>}
        </div>
      )}
    </div>
  );
}