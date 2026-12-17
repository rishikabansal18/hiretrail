import fs from "fs";
import path from "path";
import { pool } from "./db";

async function initDb() {
  const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
  await pool.query(sql);
  console.log("Tables created successfully");
  await pool.end();
}

initDb().catch((err) => {
  console.error("Failed to create tables:", err);
  process.exit(1);
});