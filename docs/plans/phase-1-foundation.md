# Phase 1: Foundation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Set up the project from scratch — Next.js app, database, authentication, and app shell — so that a user can sign up, log in, and see a protected dashboard layout.

**Architecture:** Next.js 14 App Router monolith. Prisma ORM connects to PostgreSQL (Supabase). NextAuth handles email/password auth with JWT sessions. App shell uses a sidebar + top navbar layout for authenticated pages.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, Prisma, NextAuth.js, Zod, bcryptjs, PostgreSQL

---

## File Map

```
finance-tracker/
├── .env.example                          # Environment variable template (committed)
├── .env.local                            # Actual env vars (gitignored)
├── .gitignore
├── next.config.js
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── postcss.config.js
├── prisma/
│   ├── schema.prisma                     # Full database schema
│   └── seed.ts                           # Seeds default categories for new users
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout — html, body, font, providers
│   │   ├── page.tsx                      # Landing page (public)
│   │   ├── login/
│   │   │   └── page.tsx                  # Login form
│   │   ├── signup/
│   │   │   └── page.tsx                  # Signup form
│   │   ├── (app)/
│   │   │   ├── layout.tsx                # Authenticated layout — sidebar + navbar
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx              # Dashboard placeholder
│   │   │   ├── transactions/
│   │   │   │   └── page.tsx              # Transactions placeholder
│   │   │   ├── import/
│   │   │   │   └── page.tsx              # Import placeholder
│   │   │   ├── budgets/
│   │   │   │   └── page.tsx              # Budgets placeholder
│   │   │   ├── analytics/
│   │   │   │   └── page.tsx              # Analytics placeholder
│   │   │   └── settings/
│   │   │       └── page.tsx              # Settings placeholder
│   │   └── api/
│   │       ├── auth/
│   │       │   └── [...nextauth]/
│   │       │       └── route.ts          # NextAuth API route
│   │       └── signup/
│   │           └── route.ts              # Signup API endpoint
│   ├── components/
│   │   ├── ui/
│   │   │   ├── button.tsx                # Reusable button
│   │   │   ├── input.tsx                 # Reusable form input
│   │   │   └── card.tsx                  # Reusable card wrapper
│   │   └── layout/
│   │       ├── navbar.tsx                # Top navigation bar
│   │       ├── sidebar.tsx               # Side navigation
│   │       └── providers.tsx             # SessionProvider wrapper
│   ├── lib/
│   │   ├── prisma.ts                     # Prisma client singleton
│   │   ├── auth.ts                       # NextAuth configuration
│   │   └── validators.ts                 # Zod schemas (signup, login)
│   └── middleware.ts                     # Route protection middleware
```

---

### Task 1: Initialize Next.js Project

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.js`, `tailwind.config.ts`, `postcss.config.js`, `.gitignore`, `.env.example`, `.env.local`

- [ ] **Step 1: Create the Next.js project**

```bash
cd C:/Users/vyn13
npx create-next-app@14 finance-tracker --typescript --tailwind --eslint --app --src-dir --no-import-alias
```

When prompted:
- Would you like to use TypeScript? **Yes**
- Would you like to use ESLint? **Yes**
- Would you like to use Tailwind CSS? **Yes**
- Would you like to use `src/` directory? **Yes**
- Would you like to use App Router? **Yes**
- Would you like to customize the default import alias? **No**

- [ ] **Step 2: Verify the project runs**

```bash
cd C:/Users/vyn13/finance-tracker
npm run dev
```

Expected: Dev server starts at http://localhost:3000 with the default Next.js page.

Stop the server with Ctrl+C.

- [ ] **Step 3: Create `.env.example`**

Write to `C:/Users/vyn13/finance-tracker/.env.example`:

```env
# Database (Supabase PostgreSQL)
DATABASE_URL="postgresql://postgres:your-password@db.your-project.supabase.co:5432/postgres"

# NextAuth
NEXTAUTH_SECRET="run: openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"

# Claude API
ANTHROPIC_API_KEY="sk-ant-your-key-here"
```

- [ ] **Step 4: Create `.env.local` with placeholder values**

Write to `C:/Users/vyn13/finance-tracker/.env.local`:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/cashflow"
NEXTAUTH_SECRET="dev-secret-change-in-production"
NEXTAUTH_URL="http://localhost:3000"
ANTHROPIC_API_KEY=""
```

- [ ] **Step 5: Verify `.env.local` is in `.gitignore`**

Read `.gitignore` and confirm `.env*.local` is listed. Next.js includes this by default.

- [ ] **Step 6: Initialize git and commit**

```bash
cd C:/Users/vyn13/finance-tracker
git init && git add -A && git commit -m "$(cat <<'EOF'
chore: initialize Next.js 14 project with TypeScript and Tailwind

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 2: Set Up Prisma and Database Schema

**Files:**
- Create: `prisma/schema.prisma`
- Create: `src/lib/prisma.ts`

- [ ] **Step 1: Install Prisma**

```bash
cd C:/Users/vyn13/finance-tracker
npm install prisma --save-dev && npm install @prisma/client
```

- [ ] **Step 2: Initialize Prisma**

```bash
cd C:/Users/vyn13/finance-tracker
npx prisma init
```

This creates `prisma/schema.prisma` and updates `.env` (we use `.env.local` instead — Next.js auto-loads it).

- [ ] **Step 3: Write the full database schema**

Write to `C:/Users/vyn13/finance-tracker/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id           String        @id @default(uuid())
  email        String        @unique
  passwordHash String
  name         String
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  transactions Transaction[]
  categories   Category[]
  budgets      Budget[]
  importLogs   ImportLog[]
  alerts       Alert[]
}

model Transaction {
  id               String   @id @default(uuid())
  userId           String
  date             DateTime
  description      String
  rawDescription   String
  amount           Decimal  @db.Decimal(10, 2)
  categoryId       String?
  isManualCategory Boolean  @default(false)
  source           String   @default("td_csv")
  importLogId      String?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  category  Category?  @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  importLog ImportLog? @relation(fields: [importLogId], references: [id], onDelete: SetNull)

  @@index([userId, date])
  @@index([userId, categoryId])
}

model Category {
  id        String   @id @default(uuid())
  userId    String?
  name      String
  color     String
  icon      String
  isDefault Boolean  @default(false)
  createdAt DateTime @default(now())

  user         User?         @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions Transaction[]
  budgets      Budget[]

  @@index([userId])
}

model Budget {
  id           String   @id @default(uuid())
  userId       String
  categoryId   String
  monthlyLimit Decimal  @db.Decimal(10, 2)
  month        String   // format: "2026-05"
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  category Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)

  @@unique([userId, categoryId, month])
  @@index([userId, month])
}

model ImportLog {
  id           String   @id @default(uuid())
  userId       String
  filename     String
  rowCount     Int
  skippedCount Int      @default(0)
  importedAt   DateTime @default(now())

  user         User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions Transaction[]

  @@index([userId])
}

model Alert {
  id          String   @id @default(uuid())
  userId      String
  type        String   // spending_spike | new_merchant | budget_warning | unusual_transaction
  title       String
  message     String
  isDismissed Boolean  @default(false)
  metadata    Json?
  createdAt   DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, isDismissed])
}
```

**Why these choices (for your interview):**
- `@db.Decimal(10, 2)` — money should never be a float. Floats have rounding errors. Decimal is exact.
- `onDelete: Cascade` on User relations — when a user is deleted, all their data goes with them.
- `onDelete: SetNull` on Transaction→Category — if a category is deleted, transactions aren't lost, they become uncategorized.
- `@@index` — database indexes speed up queries we'll run frequently (e.g., "get all transactions for this user sorted by date").
- `@@unique([userId, categoryId, month])` on Budget — prevents duplicate budgets for the same category in the same month.

- [ ] **Step 4: Create Prisma client singleton**

Write to `C:/Users/vyn13/finance-tracker/src/lib/prisma.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

**Why a singleton (for your interview):** In development, Next.js hot-reloads your code. Without this, every reload creates a new database connection. Eventually you run out of connections and the app crashes. The singleton stores the client on `globalThis` so it survives hot reloads.

- [ ] **Step 5: Set up your database and run the migration**

You need a PostgreSQL database. Two options:

**Option A — Supabase (recommended for deployment later):**
1. Go to supabase.com, create a free project
2. Go to Settings → Database → Connection string (URI)
3. Copy it into `.env.local` as `DATABASE_URL`

**Option B — Local PostgreSQL:**
1. If you have PostgreSQL installed locally, create a database: `createdb cashflow`
2. Use `DATABASE_URL="postgresql://postgres:password@localhost:5432/cashflow"`

Then run the migration:

```bash
cd C:/Users/vyn13/finance-tracker
npx prisma migrate dev --name init
```

Expected: Migration succeeds, creates tables in the database, generates Prisma Client.

- [ ] **Step 6: Verify the schema with Prisma Studio**

```bash
cd C:/Users/vyn13/finance-tracker
npx prisma studio
```

Expected: Opens browser at http://localhost:5555 showing all 6 tables (User, Transaction, Category, Budget, ImportLog, Alert), all empty.

Close with Ctrl+C.

- [ ] **Step 7: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add -A && git commit -m "$(cat <<'EOF'
feat: add Prisma schema with all database tables

Tables: User, Transaction, Category, Budget, ImportLog, Alert
Includes indexes for common queries and proper cascade rules.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 3: Seed Script for Default Categories

**Files:**
- Create: `prisma/seed.ts`
- Modify: `package.json` (add prisma seed config)

- [ ] **Step 1: Install ts-node for running TypeScript seeds**

```bash
cd C:/Users/vyn13/finance-tracker
npm install ts-node --save-dev
```

- [ ] **Step 2: Write the seed script**

Write to `C:/Users/vyn13/finance-tracker/prisma/seed.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: "Groceries", color: "#4CAF50", icon: "cart" },
  { name: "Dining", color: "#FF9800", icon: "utensils" },
  { name: "Transport", color: "#2196F3", icon: "car" },
  { name: "Entertainment", color: "#9C27B0", icon: "film" },
  { name: "Shopping", color: "#E91E63", icon: "bag" },
  { name: "Bills & Utilities", color: "#607D8B", icon: "zap" },
  { name: "Health", color: "#F44336", icon: "heart" },
  { name: "Subscriptions", color: "#673AB7", icon: "repeat" },
  { name: "Income", color: "#00BCD4", icon: "dollar-sign" },
  { name: "Transfer", color: "#795548", icon: "arrow-right-left" },
  { name: "Other", color: "#9E9E9E", icon: "circle" },
];

export async function seedCategoriesForUser(userId: string) {
  const categories = DEFAULT_CATEGORIES.map((cat) => ({
    ...cat,
    userId,
    isDefault: true,
  }));

  await prisma.category.createMany({ data: categories });
}

async function main() {
  console.log("Seed script ready.");
  console.log("Categories are seeded per-user during signup, not globally.");
  console.log("Default categories:", DEFAULT_CATEGORIES.map((c) => c.name).join(", "));
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
```

**Why per-user categories (for your interview):** Categories belong to each user so they can customize them later (rename, delete, add new ones). If categories were global, one user changing "Dining" to "Restaurants" would affect everyone. The `seedCategoriesForUser` function is called during signup.

- [ ] **Step 3: Add seed config to `package.json`**

Add this to `package.json` at the top level (not inside `scripts`):

```json
"prisma": {
  "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts"
}
```

- [ ] **Step 4: Test the seed script**

```bash
cd C:/Users/vyn13/finance-tracker
npx prisma db seed
```

Expected: Prints "Seed script ready." and the category names.

- [ ] **Step 5: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add prisma/seed.ts package.json && git commit -m "$(cat <<'EOF'
feat: add seed script with default categories

Categories are seeded per-user on signup, not globally.
Exported seedCategoriesForUser function for use in signup flow.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 4: Zod Validators

**Files:**
- Create: `src/lib/validators.ts`

- [ ] **Step 1: Install Zod**

```bash
cd C:/Users/vyn13/finance-tracker
npm install zod
```

- [ ] **Step 2: Write validation schemas**

Write to `C:/Users/vyn13/finance-tracker/src/lib/validators.ts`:

```typescript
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
```

**Why Zod (for your interview):** TypeScript types disappear at runtime — they only exist during development. When a user submits a form or sends an API request, the data could be anything. Zod validates it at runtime and gives clear error messages. We define the schema once and get both the validation logic and the TypeScript type from it (`z.infer`).

- [ ] **Step 3: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add src/lib/validators.ts package.json package-lock.json && git commit -m "$(cat <<'EOF'
feat: add Zod validation schemas for signup and login

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 5: NextAuth Configuration

**Files:**
- Create: `src/lib/auth.ts`
- Create: `src/app/api/auth/[...nextauth]/route.ts`

- [ ] **Step 1: Install NextAuth and bcryptjs**

```bash
cd C:/Users/vyn13/finance-tracker
npm install next-auth@4 bcryptjs && npm install @types/bcryptjs --save-dev
```

We use NextAuth v4 (stable). v5 is still beta and has breaking changes — not worth the risk for a portfolio project.

- [ ] **Step 2: Write the NextAuth configuration**

Write to `C:/Users/vyn13/finance-tracker/src/lib/auth.ts`:

```typescript
import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { loginSchema } from "./validators";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        // Validate input shape
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        // Find user by email
        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
        });

        if (!user) {
          return null;
        }

        // Verify password
        const passwordMatch = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );

        if (!passwordMatch) {
          return null;
        }

        // Return user object (this becomes the JWT payload)
        return {
          id: user.id,
          email: user.email,
          name: user.name,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      // On initial sign-in, add user id to the token
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      // Make user id available in the session
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
};
```

**How this works (for your interview):**
1. User submits email + password → `authorize()` runs
2. We validate the input with Zod, then look up the user in the database
3. `bcrypt.compare()` checks the password against the stored hash — we never store plain passwords
4. If valid, we return a user object. NextAuth creates a JWT (JSON Web Token) containing this data
5. The JWT is stored in a cookie. On every request, NextAuth reads the cookie and provides the session
6. The `callbacks` add the user's `id` to the JWT and session so we can use it in API routes

- [ ] **Step 3: Create the NextAuth API route**

Write to `C:/Users/vyn13/finance-tracker/src/app/api/auth/[...nextauth]/route.ts`:

```typescript
import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
```

**Why `[...nextauth]` (for your interview):** The `[...]` is a catch-all route. NextAuth needs multiple endpoints (`/api/auth/signin`, `/api/auth/signout`, `/api/auth/session`, etc.). Instead of creating a file for each, the catch-all handles them all in one place.

- [ ] **Step 4: Add NextAuth type augmentation**

We need to tell TypeScript that `session.user` has an `id` field. Write to `C:/Users/vyn13/finance-tracker/src/types/next-auth.d.ts`:

```typescript
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }
}
```

- [ ] **Step 5: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add src/lib/auth.ts src/app/api/auth src/types/next-auth.d.ts package.json package-lock.json && git commit -m "$(cat <<'EOF'
feat: configure NextAuth with credentials provider

JWT session strategy, bcrypt password verification,
user ID available in session via callbacks.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 6: Signup API Route

**Files:**
- Create: `src/app/api/signup/route.ts`

- [ ] **Step 1: Write the signup endpoint**

Write to `C:/Users/vyn13/finance-tracker/src/app/api/signup/route.ts`:

```typescript
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signupSchema } from "@/lib/validators";
import { seedCategoriesForUser } from "../../../prisma/seed";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate input
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    // Hash password — cost factor 10 is standard
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
    });

    // Seed default categories for this user
    await seedCategoriesForUser(user.id);

    return NextResponse.json(
      { message: "Account created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
```

**How this works (for your interview):**
1. Request comes in → we parse the JSON body
2. Zod validates all fields (name, email, password, confirmPassword match)
3. We check if the email is taken — return 409 if so
4. `bcrypt.hash(password, 10)` hashes the password with 10 rounds of salting. The salt is random and included in the hash, so two users with the same password get different hashes
5. We create the user, then seed their default categories
6. We never return the user object or password hash — just a success message

- [ ] **Step 2: Fix the seed import**

The import path for `seedCategoriesForUser` from an API route is awkward with relative paths. Let's update the seed file to export from a cleaner location.

Write to `C:/Users/vyn13/finance-tracker/src/lib/seed-categories.ts`:

```typescript
import { prisma } from "./prisma";

const DEFAULT_CATEGORIES = [
  { name: "Groceries", color: "#4CAF50", icon: "cart" },
  { name: "Dining", color: "#FF9800", icon: "utensils" },
  { name: "Transport", color: "#2196F3", icon: "car" },
  { name: "Entertainment", color: "#9C27B0", icon: "film" },
  { name: "Shopping", color: "#E91E63", icon: "bag" },
  { name: "Bills & Utilities", color: "#607D8B", icon: "zap" },
  { name: "Health", color: "#F44336", icon: "heart" },
  { name: "Subscriptions", color: "#673AB7", icon: "repeat" },
  { name: "Income", color: "#00BCD4", icon: "dollar-sign" },
  { name: "Transfer", color: "#795548", icon: "arrow-right-left" },
  { name: "Other", color: "#9E9E9E", icon: "circle" },
];

export async function seedCategoriesForUser(userId: string) {
  const categories = DEFAULT_CATEGORIES.map((cat) => ({
    ...cat,
    userId,
    isDefault: true,
  }));

  await prisma.category.createMany({ data: categories });
}
```

Then update the import in the signup route to:

```typescript
import { seedCategoriesForUser } from "@/lib/seed-categories";
```

- [ ] **Step 3: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add src/app/api/signup src/lib/seed-categories.ts && git commit -m "$(cat <<'EOF'
feat: add signup API route with password hashing and category seeding

Validates input with Zod, checks for duplicate emails,
hashes password with bcrypt, seeds default categories on signup.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 7: Reusable UI Components

**Files:**
- Create: `src/components/ui/button.tsx`
- Create: `src/components/ui/input.tsx`
- Create: `src/components/ui/card.tsx`

- [ ] **Step 1: Write the Button component**

Write to `C:/Users/vyn13/finance-tracker/src/components/ui/button.tsx`:

```tsx
import { ButtonHTMLAttributes, forwardRef } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "primary", size = "md", isLoading, children, disabled, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";

    const variants = {
      primary: "bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500",
      secondary: "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 focus:ring-zinc-500",
      ghost: "text-zinc-600 hover:bg-zinc-100 focus:ring-zinc-500",
    };

    const sizes = {
      sm: "px-3 py-1.5 text-sm",
      md: "px-4 py-2 text-sm",
      lg: "px-6 py-3 text-base",
    };

    return (
      <button
        ref={ref}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : null}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

export { Button };
```

- [ ] **Step 2: Write the Input component**

Write to `C:/Users/vyn13/finance-tracker/src/components/ui/input.tsx`:

```tsx
import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", id, ...props }, ref) => {
    const inputId = id || label.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="space-y-1">
        <label htmlFor={inputId} className="block text-sm font-medium text-zinc-700">
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          className={`block w-full rounded-lg border px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent ${
            error
              ? "border-red-500 focus:ring-red-500"
              : "border-zinc-300 hover:border-zinc-400"
          } ${className}`}
          {...props}
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </div>
    );
  }
);

Input.displayName = "Input";

export { Input };
```

- [ ] **Step 3: Write the Card component**

Write to `C:/Users/vyn13/finance-tracker/src/components/ui/card.tsx`:

```tsx
import { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: "sm" | "md" | "lg";
}

export function Card({ children, className = "", padding = "md", ...props }: CardProps) {
  const paddings = {
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
  };

  return (
    <div
      className={`rounded-xl border border-zinc-200 bg-white shadow-sm ${paddings[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
```

**Why we build our own components (for your interview):** Libraries like shadcn/ui are great, but for a portfolio project you should be able to explain every line. These components are simple — a button with variants, an input with labels and error states, a card wrapper. You understand the Tailwind classes, the `forwardRef` pattern, and how TypeScript props work. No magic.

- [ ] **Step 4: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add src/components/ui && git commit -m "$(cat <<'EOF'
feat: add reusable UI components (Button, Input, Card)

Custom components with Tailwind — no external UI library.
Button supports variants, loading state. Input has labels and error display.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 8: Session Provider

**Files:**
- Create: `src/components/layout/providers.tsx`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Write the providers wrapper**

Write to `C:/Users/vyn13/finance-tracker/src/components/layout/providers.tsx`:

```tsx
"use client";

import { SessionProvider } from "next-auth/react";

export function Providers({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
```

**Why "use client" (for your interview):** Next.js 14 uses Server Components by default — they run on the server and can't use browser APIs or React hooks. `SessionProvider` uses React Context (a client-side feature), so it must be a Client Component. We wrap it in its own file so the rest of the app can stay as Server Components where possible.

- [ ] **Step 2: Update the root layout**

Write to `C:/Users/vyn13/finance-tracker/src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/layout/providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CashFlow — Personal Finance Tracker",
  description: "Track your spending, set budgets, and get smart insights from your TD bank statements.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-zinc-50 text-zinc-900 antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add src/components/layout/providers.tsx src/app/layout.tsx && git commit -m "$(cat <<'EOF'
feat: add SessionProvider and update root layout

Wraps app in NextAuth SessionProvider for client-side session access.
Sets Inter font, base background color, and page metadata.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 9: Signup Page

**Files:**
- Create: `src/app/signup/page.tsx`

- [ ] **Step 1: Write the signup page**

Write to `C:/Users/vyn13/finance-tracker/src/app/signup/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { signupSchema } from "@/lib/validators";

export default function SignupPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    setServerError("");

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      password: formData.get("password") as string,
      confirmPassword: formData.get("confirmPassword") as string,
    };

    // Client-side validation
    const parsed = signupSchema.safeParse(data);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.errors.forEach((err) => {
        const field = err.path[0] as string;
        fieldErrors[field] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsLoading(true);

    try {
      // Create account
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        setServerError(result.error);
        setIsLoading(false);
        return;
      }

      // Auto-login after signup
      const signInResult = await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (signInResult?.error) {
        setServerError("Account created but login failed. Please log in manually.");
        router.push("/login");
        return;
      }

      router.push("/dashboard");
    } catch {
      setServerError("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-zinc-900">Create your account</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Start tracking your finances in minutes
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full name"
              name="name"
              type="text"
              placeholder="John Doe"
              autoComplete="name"
              error={errors.name}
            />

            <Input
              label="Email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email}
            />

            <Input
              label="Password"
              name="password"
              type="password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              error={errors.password}
            />

            <Input
              label="Confirm password"
              name="confirmPassword"
              type="password"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              error={errors.confirmPassword}
            />

            {serverError ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {serverError}
              </p>
            ) : null}

            <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
              Create account
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm text-zinc-600">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-emerald-600 hover:text-emerald-700">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add src/app/signup && git commit -m "$(cat <<'EOF'
feat: add signup page with form validation and auto-login

Client-side Zod validation, server error display,
auto-login after successful account creation.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 10: Login Page

**Files:**
- Create: `src/app/login/page.tsx`

- [ ] **Step 1: Write the login page**

Write to `C:/Users/vyn13/finance-tracker/src/app/login/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { loginSchema } from "@/lib/validators";

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    setServerError("");

    const formData = new FormData(e.currentTarget);
    const data = {
      email: formData.get("email") as string,
      password: formData.get("password") as string,
    };

    // Client-side validation
    const parsed = loginSchema.safeParse(data);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.errors.forEach((err) => {
        const field = err.path[0] as string;
        fieldErrors[field] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsLoading(true);

    try {
      const result = await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (result?.error) {
        setServerError("Invalid email or password");
        setIsLoading(false);
        return;
      }

      router.push("/dashboard");
    } catch {
      setServerError("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-zinc-900">Welcome back</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Log in to your CashFlow account
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email}
            />

            <Input
              label="Password"
              name="password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              error={errors.password}
            />

            {serverError ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {serverError}
              </p>
            ) : null}

            <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
              Log in
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm text-zinc-600">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-emerald-600 hover:text-emerald-700">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add src/app/login && git commit -m "$(cat <<'EOF'
feat: add login page with credentials authentication

Client-side validation, NextAuth signIn integration,
error display for invalid credentials.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 11: Route Protection Middleware

**Files:**
- Create: `src/middleware.ts`

- [ ] **Step 1: Write the middleware**

Write to `C:/Users/vyn13/finance-tracker/src/middleware.ts`:

```typescript
import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/transactions/:path*",
    "/import/:path*",
    "/budgets/:path*",
    "/analytics/:path*",
    "/settings/:path*",
  ],
};
```

**How this works (for your interview):**
- Next.js middleware runs *before* a page loads — it intercepts the request
- `withAuth` checks if the user has a valid JWT session
- If not, it redirects them to `/login`
- The `matcher` config says which routes are protected. The landing page (`/`), login, and signup are public — everything else requires auth
- This runs on the Edge Runtime (fast, runs at the CDN level on Vercel)

- [ ] **Step 2: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add src/middleware.ts && git commit -m "$(cat <<'EOF'
feat: add route protection middleware

Redirects unauthenticated users to /login for all app routes.
Landing, login, and signup pages remain public.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 12: App Shell — Sidebar and Navbar

**Files:**
- Create: `src/components/layout/sidebar.tsx`
- Create: `src/components/layout/navbar.tsx`
- Create: `src/app/(app)/layout.tsx`

- [ ] **Step 1: Write the Sidebar**

Write to `C:/Users/vyn13/finance-tracker/src/components/layout/sidebar.tsx`:

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/transactions", label: "Transactions", icon: "ArrowLeftRight" },
  { href: "/import", label: "Import", icon: "Upload" },
  { href: "/budgets", label: "Budgets", icon: "Target" },
  { href: "/analytics", label: "Analytics", icon: "BarChart3" },
  { href: "/settings", label: "Settings", icon: "Settings" },
];

// Simple SVG icons — no icon library needed
const icons: Record<string, JSX.Element> = {
  LayoutDashboard: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
    </svg>
  ),
  ArrowLeftRight: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
    </svg>
  ),
  Upload: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
    </svg>
  ),
  Target: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0-4.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z" />
    </svg>
  ),
  BarChart3: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v18h18M7 16v-3m4 3V8m4 8v-5m4 5V5" />
    </svg>
  ),
  Settings: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  ),
};

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col border-r border-zinc-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center border-b border-zinc-200 px-6">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600">
            <span className="text-sm font-bold text-white">$</span>
          </div>
          <span className="text-lg font-bold text-zinc-900">CashFlow</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-emerald-50 text-emerald-700"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
              }`}
            >
              {icons[item.icon]}
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
```

- [ ] **Step 2: Write the Navbar**

Write to `C:/Users/vyn13/finance-tracker/src/components/layout/navbar.tsx`:

```tsx
"use client";

import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-zinc-200 bg-white px-6">
      <div />

      <div className="flex items-center gap-4">
        {session?.user ? (
          <>
            <span className="text-sm text-zinc-600">{session.user.name}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/" })}
            >
              Log out
            </Button>
          </>
        ) : null}
      </div>
    </header>
  );
}
```

- [ ] **Step 3: Write the authenticated layout**

Write to `C:/Users/vyn13/finance-tracker/src/app/(app)/layout.tsx`:

```tsx
import { Sidebar } from "@/components/layout/sidebar";
import { Navbar } from "@/components/layout/navbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="pl-64">
        <Navbar />
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
```

**Why `(app)` in parentheses (for your interview):** Next.js App Router uses parentheses for "route groups." The `(app)` folder creates a shared layout for all authenticated pages without adding `/app` to the URL. So `/dashboard`, `/transactions`, etc. all share the sidebar and navbar layout, but the URL stays clean.

- [ ] **Step 4: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add src/components/layout/sidebar.tsx src/components/layout/navbar.tsx src/app/"(app)"/layout.tsx && git commit -m "$(cat <<'EOF'
feat: add app shell with sidebar navigation and top navbar

Sidebar with nav links and active state highlighting.
Navbar with user name display and logout button.
Route group (app) shares layout across all authenticated pages.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 13: Placeholder Pages for All Routes

**Files:**
- Create: `src/app/(app)/dashboard/page.tsx`
- Create: `src/app/(app)/transactions/page.tsx`
- Create: `src/app/(app)/import/page.tsx`
- Create: `src/app/(app)/budgets/page.tsx`
- Create: `src/app/(app)/analytics/page.tsx`
- Create: `src/app/(app)/settings/page.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Create all placeholder pages**

Write to `C:/Users/vyn13/finance-tracker/src/app/(app)/dashboard/page.tsx`:

```tsx
export default function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900">Dashboard</h1>
      <p className="mt-2 text-zinc-600">Your financial overview will appear here.</p>
    </div>
  );
}
```

Write to `C:/Users/vyn13/finance-tracker/src/app/(app)/transactions/page.tsx`:

```tsx
export default function TransactionsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900">Transactions</h1>
      <p className="mt-2 text-zinc-600">Your transaction list will appear here.</p>
    </div>
  );
}
```

Write to `C:/Users/vyn13/finance-tracker/src/app/(app)/import/page.tsx`:

```tsx
export default function ImportPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900">Import</h1>
      <p className="mt-2 text-zinc-600">Upload your TD bank CSV here.</p>
    </div>
  );
}
```

Write to `C:/Users/vyn13/finance-tracker/src/app/(app)/budgets/page.tsx`:

```tsx
export default function BudgetsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900">Budgets</h1>
      <p className="mt-2 text-zinc-600">Your budget goals will appear here.</p>
    </div>
  );
}
```

Write to `C:/Users/vyn13/finance-tracker/src/app/(app)/analytics/page.tsx`:

```tsx
export default function AnalyticsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900">Analytics</h1>
      <p className="mt-2 text-zinc-600">Your spending charts will appear here.</p>
    </div>
  );
}
```

Write to `C:/Users/vyn13/finance-tracker/src/app/(app)/settings/page.tsx`:

```tsx
export default function SettingsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900">Settings</h1>
      <p className="mt-2 text-zinc-600">Account settings will appear here.</p>
    </div>
  );
}
```

- [ ] **Step 2: Create a simple landing page**

Write to `C:/Users/vyn13/finance-tracker/src/app/page.tsx`:

```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600">
        <span className="text-2xl font-bold text-white">$</span>
      </div>

      <h1 className="mt-6 text-4xl font-bold text-zinc-900">CashFlow</h1>

      <p className="mt-4 max-w-md text-center text-lg text-zinc-600">
        Import your TD bank statements, track spending, set budgets, and get smart alerts when your habits change.
      </p>

      <div className="mt-8 flex gap-4">
        <Link href="/signup">
          <Button size="lg">Get started</Button>
        </Link>
        <Link href="/login">
          <Button variant="secondary" size="lg">Log in</Button>
        </Link>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add src/app/page.tsx src/app/"(app)" && git commit -m "$(cat <<'EOF'
feat: add landing page and placeholder pages for all app routes

Landing page with CTA buttons. Dashboard, transactions, import,
budgets, analytics, and settings pages with placeholder content.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

### Task 14: End-to-End Smoke Test

- [ ] **Step 1: Make sure your database is connected**

Verify `DATABASE_URL` in `.env.local` points to your Supabase or local PostgreSQL.

```bash
cd C:/Users/vyn13/finance-tracker
npx prisma migrate dev
```

Expected: "Already in sync" or applies pending migrations.

- [ ] **Step 2: Generate Prisma Client**

```bash
cd C:/Users/vyn13/finance-tracker
npx prisma generate
```

Expected: "Generated Prisma Client"

- [ ] **Step 3: Start the dev server and test the full flow**

```bash
cd C:/Users/vyn13/finance-tracker
npm run dev
```

Test this flow manually:

1. Open http://localhost:3000 → see landing page with "Get started" and "Log in" buttons
2. Click "Get started" → redirected to `/signup`
3. Fill out signup form with test data → click "Create account"
4. Redirected to `/dashboard` → see sidebar, navbar with your name, "Dashboard" heading
5. Click each sidebar link → each page loads with its placeholder content
6. Click "Log out" in the navbar → redirected to landing page
7. Click "Log in" → log in with the credentials you just created → back to dashboard
8. Try visiting `/dashboard` while logged out → redirected to `/login`

- [ ] **Step 4: Final commit**

```bash
cd C:/Users/vyn13/finance-tracker
git add -A && git commit -m "$(cat <<'EOF'
chore: Phase 1 complete — foundation with auth and app shell

Working: signup, login, logout, route protection, sidebar navigation,
all placeholder pages. Ready for Phase 2 (CSV import + transactions).

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
EOF
)"
```

---

## Phase 1 Checklist

After completing all tasks, you should have:

- [x] Next.js 14 project with TypeScript and Tailwind
- [x] PostgreSQL database with all 6 tables
- [x] Prisma ORM with migrations and client singleton
- [x] Default categories seeded on user signup
- [x] Zod validation schemas for signup and login
- [x] NextAuth with email/password credentials and JWT sessions
- [x] Signup API route with password hashing
- [x] Signup page with client-side validation and auto-login
- [x] Login page with error handling
- [x] Route protection middleware
- [x] App shell with sidebar navigation and top navbar
- [x] Placeholder pages for all 6 app routes
- [x] Landing page
- [x] Full flow tested end-to-end
