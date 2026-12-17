import { Router, Request, Response } from "express";
import { pool } from "../db";
import { STATUSES, createApplicationSchema, updateApplicationSchema } from "../schemas";

const router = Router();

function formatErrors(issues: { path: PropertyKey[]; message: string }[]) {
  return issues.map((i) => ({ field: i.path.join("."), message: i.message }));
}

// CREATE
router.post("/", async (req: Request, res: Response) => {
  const USER_ID = res.locals.userId as number;

  const parsed = createApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ errors: formatErrors(parsed.error.issues) });
  }
  const d = parsed.data;

  const result = await pool.query(
    `INSERT INTO applications
      (user_id, company, role, job_url, location, status, applied_date, follow_up_date, notes)
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 'applied'), COALESCE($7::date, CURRENT_DATE), $8, $9)
     RETURNING *`,
    [USER_ID, d.company, d.role, d.job_url, d.location, d.status, d.applied_date, d.follow_up_date, d.notes]
  );
  const app = result.rows[0];

  await pool.query(
    "INSERT INTO status_history (application_id, status) VALUES ($1, $2)",
    [app.id, app.status]
  );

  res.status(201).json(app);
});

// LIST (optional ?status=interview&search=google)
router.get("/", async (req: Request, res: Response) => {
  const USER_ID = res.locals.userId as number;
  const status = req.query.status as string | undefined;
  const search = (req.query.search as string | undefined)?.trim();

  if (status && !(STATUSES as readonly string[]).includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }

  const conditions = ["user_id = $1"];
  const values: (string | number)[] = [USER_ID];

  if (status) {
    values.push(status);
    conditions.push(`status = $${values.length}`);
  }

  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(company ILIKE $${values.length} OR role ILIKE $${values.length})`);
  }

  const result = await pool.query(
    `SELECT * FROM applications WHERE ${conditions.join(" AND ")} ORDER BY created_at DESC`,
    values
  );

  res.json(result.rows);
});

// STATS (must stay above "/:id")
router.get("/stats", async (_req: Request, res: Response) => {
  const USER_ID = res.locals.userId as number;

  const byStatusResult = await pool.query(
    "SELECT status, COUNT(*)::int AS count FROM applications WHERE user_id = $1 GROUP BY status",
    [USER_ID]
  );

  const interviewResult = await pool.query(
    `SELECT COUNT(DISTINCT a.id)::int AS count
     FROM applications a
     JOIN status_history sh ON sh.application_id = a.id
     WHERE a.user_id = $1 AND sh.status = 'interview'`,
    [USER_ID]
  );

  const overdueResult = await pool.query(
    `SELECT COUNT(*)::int AS count FROM applications
     WHERE user_id = $1 AND follow_up_date < CURRENT_DATE
     AND status NOT IN ('offer', 'rejected')`,
    [USER_ID]
  );

  const byStatus: Record<string, number> = {};
  let total = 0;
  for (const row of byStatusResult.rows) {
    byStatus[row.status] = row.count;
    total += row.count;
  }

  const reachedInterview = interviewResult.rows[0].count;

  res.json({
    total,
    byStatus,
    offers: byStatus.offer ?? 0,
    interviewRate: total ? Math.round((reachedInterview / total) * 100) : 0,
    overdue: overdueResult.rows[0].count,
  });
});

// GET ONE (with status history)
router.get("/:id", async (req: Request, res: Response) => {
  const USER_ID = res.locals.userId as number;
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

  const appResult = await pool.query(
    "SELECT * FROM applications WHERE id = $1 AND user_id = $2",
    [id, USER_ID]
  );
  if (appResult.rows.length === 0) return res.status(404).json({ error: "Not found" });

  const history = await pool.query(
    "SELECT status, changed_at FROM status_history WHERE application_id = $1 ORDER BY changed_at",
    [id]
  );

  res.json({ ...appResult.rows[0], history: history.rows });
});

// UPDATE
router.patch("/:id", async (req: Request, res: Response) => {
  const USER_ID = res.locals.userId as number;
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

  const parsed = updateApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ errors: formatErrors(parsed.error.issues) });
  }
  const data = parsed.data;

  const fields = Object.keys(data);
  if (fields.length === 0) return res.status(400).json({ error: "Nothing to update" });

  const existing = await pool.query(
    "SELECT status FROM applications WHERE id = $1 AND user_id = $2",
    [id, USER_ID]
  );
  if (existing.rows.length === 0) return res.status(404).json({ error: "Not found" });

  const setClause = fields.map((f, i) => `${f} = $${i + 1}`).join(", ");
  const values = Object.values(data);

  const result = await pool.query(
    `UPDATE applications SET ${setClause}, updated_at = NOW()
     WHERE id = $${fields.length + 1} AND user_id = $${fields.length + 2}
     RETURNING *`,
    [...values, id, USER_ID]
  );

  if (data.status && data.status !== existing.rows[0].status) {
    await pool.query(
      "INSERT INTO status_history (application_id, status) VALUES ($1, $2)",
      [id, data.status]
    );
  }

  res.json(result.rows[0]);
});

// DELETE
router.delete("/:id", async (req: Request, res: Response) => {
  const USER_ID = res.locals.userId as number;
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });

  const result = await pool.query(
    "DELETE FROM applications WHERE id = $1 AND user_id = $2",
    [id, USER_ID]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: "Not found" });

  res.status(204).send();
});

export default router;