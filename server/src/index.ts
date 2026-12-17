import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import applicationsRouter from "./routes/applications";
import authRouter from "./routes/auth";
import aiRouter from "./routes/ai";
import { requireAuth } from "./middleware/auth";

dotenv.config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("JWT_SECRET is missing or too short (use at least 16 characters)");
  process.exit(1);
}

const app = express();

// Needed on Render so rate limits see the real visitor IP
app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "200kb" }));

// Failed logins and signups: 20 per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please try again in 15 minutes." },
});

// AI calls: 30 per hour per IP (protects your free Gemini quota)
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "AI limit reached. Please try again in an hour." },
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", app: "HireTrail" });
});

app.use("/api/auth", authLimiter, authRouter);
app.use("/api/applications", requireAuth, applicationsRouter);
app.use("/api/ai", requireAuth, aiLimiter, aiRouter);

// Catches any error thrown inside a route, so users never see raw errors
app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: "Invalid request" });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});