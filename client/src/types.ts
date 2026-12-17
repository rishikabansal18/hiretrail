export type Status = "applied" | "oa" | "interview" | "offer" | "rejected";

export interface Application {
  id: number;
  company: string;
  role: string;
  job_url: string | null;
  location: string | null;
  status: Status;
  applied_date: string | null;
  follow_up_date: string | null;
  notes: string | null;
}

export interface HistoryItem {
  status: Status;
  changed_at: string;
}

export interface ApplicationDetail extends Application {
  history: HistoryItem[];
}