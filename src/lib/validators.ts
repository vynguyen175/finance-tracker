import { z } from "zod";

export const signupSchema = z
  .object({
    name: z
      .string()
      .min(1, "Name is required")
      .max(100, "Name must be 100 characters or less"),
    email: z
      .string()
      .min(1, "Email is required")
      .email("Invalid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100, "Password must be 100 characters or less"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Invalid email address"),
  password: z
    .string()
    .min(1, "Password is required"),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export const importTransactionSchema = z.object({
  date: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, "Invalid date format"),
  rawDescription: z.string().min(1, "Description is required"),
  description: z.string().min(1, "Cleaned description is required"),
  amount: z.number().refine((n) => n !== 0, "Amount cannot be zero"),
  categoryId: z.string().nullable().optional(),
});

export const importRequestSchema = z.object({
  filename: z.string().min(1, "Filename is required"),
  transactions: z
    .array(importTransactionSchema)
    .min(1, "No transactions to import")
    .max(10000, "Too many transactions (max 10,000)"),
});

export const transactionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  search: z.string().optional().default(""),
  category: z.string().optional().default(""),
  dateFrom: z.string().optional().default(""),
  dateTo: z.string().optional().default(""),
  minAmount: z.coerce.number().optional(),
  maxAmount: z.coerce.number().optional(),
  sortBy: z.enum(["date", "amount", "description", "category"]).default("date"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const categoryUpdateSchema = z.object({
  categoryId: z.string().nullable(),
});

export const transactionUpdateSchema = z.object({
  description: z.string().min(1, "Description is required").optional(),
  amount: z.number().refine((n) => n !== 0, "Amount cannot be zero").optional(),
  date: z.string().optional(),
  categoryId: z.string().nullable().optional(),
});

export const createBudgetSchema = z.object({
  categoryId: z.string().min(1, "Category is required"),
  monthlyLimit: z.number().positive("Limit must be greater than 0"),
  month: z.string().regex(/^\d{4}-\d{2}$/, "Month must be YYYY-MM format"),
});

export const updateBudgetSchema = z.object({
  monthlyLimit: z.number().positive("Limit must be greater than 0"),
});

export type ImportTransaction = z.infer<typeof importTransactionSchema>;
export type ImportRequest = z.infer<typeof importRequestSchema>;
export type TransactionQuery = z.infer<typeof transactionQuerySchema>;
