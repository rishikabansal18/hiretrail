import { Pool, types } from "pg";
import dotenv from "dotenv";

dotenv.config();

// Return DATE columns as plain "YYYY-MM-DD" text (avoids timezone shifts)
types.setTypeParser(1082, (value: string) => value);

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});