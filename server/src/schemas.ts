import { z } from "zod";

export const STATUSES = ["applied", "oa", "interview", "offer", "rejected"] as const;

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const createApplicationSchema = z.object({
  company: z.string().min(1, "Company is required").max(150),
  role: z.string().min(1, "Role is required").max(150),
  job_url: z.string().optional(),
  location: z.string().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  applied_date: dateString.optional(),
  follow_up_date: dateString.optional(),
  notes: z.string().optional(),
});

export const updateApplicationSchema = createApplicationSchema.partial().extend({
  location: z.string().max(100).nullable().optional(),
  job_url: z.string().nullable().optional(),
  follow_up_date: dateString.nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const signupSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

export const matchSchema = z.object({
  resumeText: z.string().min(50, "Add your resume as text or PDF").max(15000),
  jobDescription: z.string().min(50, "Add the job description as text or PDF").max(15000),
});

export const coverLetterSchema = matchSchema.extend({
  company: z.string().min(1, "Company is required").max(150),
  role: z.string().min(1, "Role is required").max(150),
});