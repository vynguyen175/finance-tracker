# CashFlow — Personal Finance Tracker

## Design Specification

**Date:** 2026-05-23
**Stack:** Next.js 14 + TypeScript + PostgreSQL + Tailwind CSS
**Target Market:** Canadian / Toronto job market portfolio piece

---

## 1. Project Overview

CashFlow is a personal finance tracker built for the Canadian market. It imports transaction data from TD Bank CSV exports, uses AI to auto-categorize spending, tracks budgets, and surfaces smart alerts when spending patterns change.

This is a single-user application built with SaaS-level polish — authentication, clean data models, responsive design, and production-quality error handling. The goal is a portfolio project that demonstrates real-world engineering judgment, not tutorial-level CRUD.

### What Makes This Different From Other Portfolio Projects

- **Real bank data** — parses actual TD CSV exports, not fake seed data
- **AI-powered categorization** — Claude API auto-labels transactions on import
- **Smart alerts** — derives insights from data, not just displays it
- **Canadian-focused** — CAD currency, Canadian bank format, Canadian tax categories
- **Professional polish** — empty states, loading skeletons, error boundaries, responsive design

---

## 2. Tech Stack

| Layer | Tool | Why |
|-------|------|-----|
| Framework | Next.js 14 (App Router) | Industry standard, server components, API routes built-in |
| Language | TypeScript | Type safety, autocomplete, expected by employers |
| Database | PostgreSQL | Production-grade, used by banks and startups alike |
| ORM | Prisma | Type-safe database queries, easy migrations, generates TypeScript types |
| Auth | NextAuth.js | Standard auth for Next.js, handles sessions and security |
| AI | Claude API (direct HTTP calls) | Transaction categorization — no wrapper libraries, you understand every call |
| Charts | Recharts | Lightweight React chart library, easy to understand and customize |
| Styling | Tailwind CSS | Utility-first CSS, fast to build with |
| Validation | Zod | Runtime type checking for forms, CSV data, and API inputs |
| Deployment | Vercel (app) + Supabase (database) | Free tier, instant deploys, managed PostgreSQL |

### Tools Explained (For Interview Prep)

**Prisma** — An ORM (Object-Relational Mapper). Instead of writing raw SQL, you define your tables in a schema file and Prisma generates TypeScript functions to query them. When you change the schema, `prisma migrate dev` updates the database. You should be able to explain: what an ORM is, how migrations work, when you'd skip Prisma and write raw SQL.

**Claude API** — A REST API. You send a prompt (the transaction description), it returns a response (the category). It's like calling any backend service with fetch(). You should be able to explain: why AI categorization is better than regex/keyword matching, how you structured the prompt, how you handle API failures.

**Recharts** — A React component library for charts. You pass data as an array and it renders SVG charts. Example: `<BarChart data={spendingByCategory} />`. You should be able to explain: why you chose Recharts over Chart.js (React-native API, composable components), how you shaped the data for each chart.

**Zod** — Runtime validation. TypeScript only checks types at compile time — Zod checks them at runtime. Example: ensuring a CSV row has a valid date, a number for amount, and a non-empty description. You should be able to explain: the difference between compile-time and runtime validation, where you validate (API boundaries, user input, external data).

---

## 3. Features (Priority Order)

### P0 — Core (Must Have)

#### 3.1 Authentication
- Email/password signup and login
- NextAuth.js with credentials provider
- Protected routes — redirect to login if not authenticated
- Session management with JWT
- **Interview talking point:** How sessions work, JWT vs database sessions, why you chose one

#### 3.2 TD CSV Import
- Upload a TD Bank CSV file
- Parse and validate each row using Zod
- Preview transactions before confirming import
- Detect and skip duplicate transactions (by date + amount + description combo)
- Store the raw description separately from the cleaned version
- Track imports in ImportLog to show import history
- **No external CSV library** — we write our own parser (it's simple, and you'll understand it completely)
- **Interview talking point:** How you handle malformed rows, encoding issues, duplicate detection logic

#### 3.3 AI Auto-Categorization
- On import, send transaction descriptions to Claude API in batches
- Claude returns a category for each transaction
- Map Claude's response to your category list
- Handle API failures gracefully — if Claude is down, import still works (transactions land as "Uncategorized")
- **Interview talking point:** Prompt engineering, batch vs individual API calls, graceful degradation

#### 3.4 Transaction Dashboard
- List all transactions with date, description, amount, category
- Search by description or merchant name
- Filter by: date range, category, min/max amount
- Sort by: date (default), amount, category
- Pagination (not infinite scroll — easier to explain and more reliable)
- **Interview talking point:** Server-side vs client-side filtering, why pagination over infinite scroll

#### 3.5 Manual Category Override
- Click a transaction's category to change it
- Dropdown of all available categories
- Override is saved and persists
- Future: AI can learn from overrides (stretch goal)
- **Interview talking point:** Why you let users correct AI, how you'd implement learning from corrections

### P1 — Important (Should Have)

#### 3.6 Budget Goals
- Set a monthly spending limit per category
- Visual progress bar showing how much of the budget is used
- Color changes: green (under 50%), yellow (50-80%), orange (80-100%), red (over)
- Monthly view — select which month to view
- **Interview talking point:** How you calculate budget progress, how you handle months with no budget set

#### 3.7 Smart Alerts
- Generated when new transactions are imported
- Alert types:
  - "You spent 40% more on Dining this month compared to your 3-month average"
  - "New merchant detected: NETFLIX.COM — $15.99"
  - "You've reached 80% of your Groceries budget with 10 days left"
  - "Unusual transaction: $847.00 at BEST BUY (your average purchase there is $45)"
- Displayed on the dashboard as dismissible cards
- **Interview talking point:** How you calculate averages, what thresholds you chose and why, how alerts are generated (on import, not in real-time)

#### 3.8 Spending Charts (Analytics Page)
- **Monthly spending trend** — line chart showing total spending per month
- **Category breakdown** — pie/donut chart for current month
- **Category comparison** — bar chart comparing this month vs last month per category
- **Top merchants** — horizontal bar chart of most-spent-at merchants
- Date range selector to adjust the view
- **Interview talking point:** How you aggregate the data (SQL queries vs JS), why you chose each chart type

### P2 — Polish (Nice to Have)

#### 3.9 Responsive Design
- Dashboard adapts to mobile, tablet, desktop
- Transaction list becomes card-based on mobile
- Charts resize properly
- Navigation collapses to hamburger menu on mobile

#### 3.10 Settings Page
- Edit profile (name, email)
- Manage custom categories (add, rename, change color/icon)
- Export transactions as CSV
- Delete account

#### 3.11 Landing Page
- Clean marketing-style page for unauthenticated users
- Screenshots/mockups of the dashboard
- "Get Started" CTA leading to signup
- Shows this is a complete product, not just a dashboard

---

## 4. Data Model

### 4.1 Tables

```
User
├── id            String    @id @default(uuid)
├── email         String    @unique
├── passwordHash  String
├── name          String
├── createdAt     DateTime  @default(now())
└── updatedAt     DateTime  @updatedAt

Transaction
├── id              String    @id @default(uuid)
├── userId          String    (FK → User)
├── date            DateTime
├── description     String    (cleaned/friendly name)
├── rawDescription  String    (original TD CSV text)
├── amount          Decimal   (negative = expense, positive = income)
├── categoryId      String?   (FK → Category, nullable for uncategorized)
├── isManualCategory Boolean  @default(false)
├── source          String    @default("td_csv")
├── importLogId     String?   (FK → ImportLog)
├── createdAt       DateTime  @default(now())
└── updatedAt       DateTime  @updatedAt

Category
├── id        String   @id @default(uuid)
├── userId    String?  (FK → User, null = system default)
├── name      String
├── color     String   (hex color for charts/UI)
├── icon      String   (emoji or icon name)
├── isDefault Boolean  @default(false)
└── createdAt DateTime @default(now())

Budget
├── id            String   @id @default(uuid)
├── userId        String   (FK → User)
├── categoryId    String   (FK → Category)
├── monthlyLimit  Decimal
├── month         String   (format: "2026-05" — year-month)
├── createdAt     DateTime @default(now())
└── updatedAt     DateTime @updatedAt

ImportLog
├── id         String   @id @default(uuid)
├── userId     String   (FK → User)
├── filename   String
├── rowCount   Int
├── skippedCount Int    (duplicates skipped)
├── importedAt DateTime @default(now())

Alert
├── id          String   @id @default(uuid)
├── userId      String   (FK → User)
├── type        String   (spending_spike | new_merchant | budget_warning | unusual_transaction)
├── title       String
├── message     String
├── isDismissed Boolean  @default(false)
├── metadata    Json?    (extra data — category, amount, percentage, etc.)
├── createdAt   DateTime @default(now())
```

### 4.2 Relationships

- User → Transaction (one-to-many)
- User → Category (one-to-many, plus system defaults)
- User → Budget (one-to-many)
- User → ImportLog (one-to-many)
- User → Alert (one-to-many)
- Transaction → Category (many-to-one)
- Transaction → ImportLog (many-to-one)
- Budget → Category (many-to-one)

### 4.3 Default Categories (Seeded on Signup)

| Category | Color | Icon |
|----------|-------|------|
| Groceries | #4CAF50 | cart |
| Dining | #FF9800 | utensils |
| Transport | #2196F3 | car |
| Entertainment | #9C27B0 | film |
| Shopping | #E91E63 | bag |
| Bills & Utilities | #607D8B | zap |
| Health | #F44336 | heart |
| Subscriptions | #673AB7 | repeat |
| Income | #00BCD4 | dollar-sign |
| Transfer | #795548 | arrow-right-left |
| Other | #9E9E9E | circle |

---

## 5. Page-by-Page Breakdown

### 5.1 Landing Page (`/`)
- Hero section with app name and one-liner
- 3 feature highlights with icons
- Screenshot/mockup of the dashboard
- "Get Started" button → `/signup`
- Clean, minimal, not a wall of text

### 5.2 Login (`/login`)
- Email + password form
- "Don't have an account? Sign up" link
- Error messages for invalid credentials
- Redirect to `/dashboard` on success

### 5.3 Sign Up (`/signup`)
- Name, email, password, confirm password
- Zod validation on all fields
- Password requirements shown clearly
- Auto-login after signup
- Seed default categories on account creation
- Redirect to `/dashboard`

### 5.4 Dashboard (`/dashboard`)
- **Top row:** Total spent this month | Total income | Net (income - expenses)
- **Alerts section:** Smart alert cards (dismissible)
- **Budget overview:** Top 3 budgets with progress bars
- **Recent transactions:** Last 10 transactions
- **Quick chart:** Small spending by category donut chart
- All sections link to their full pages

### 5.5 Transactions (`/transactions`)
- Full transaction table/list
- **Search bar** at the top — searches description and merchant
- **Filters:** date range picker, category dropdown, amount range
- **Sort:** clickable column headers (date, amount, category)
- **Pagination:** 25 per page, page numbers at bottom
- **Inline category edit:** click category badge → dropdown to change
- **Bulk actions:** select multiple → bulk categorize (stretch goal)
- Empty state: "No transactions yet. Import your first CSV." with link to `/import`

### 5.6 Import (`/import`)
- **Step 1:** File upload zone (drag & drop or click to browse)
- **Step 2:** Preview parsed transactions in a table (date, description, amount)
  - Show any parsing errors/warnings
  - Highlight potential duplicates
- **Step 3:** AI categorization runs — show progress indicator
  - Each transaction gets a category badge
  - User can review and change categories before confirming
- **Step 4:** Confirm import — show summary (X new, Y duplicates skipped)
- Import history table at the bottom of the page

### 5.7 Budgets (`/budgets`)
- Month selector (prev/next arrows + month name)
- Grid of category cards, each showing:
  - Category name + icon
  - Progress bar (spent / limit)
  - Dollar amounts: "$342 / $500"
  - Editable limit (click to change)
- "Add Budget" button for categories without a budget
- Categories with no budget are shown in a separate "Unbudgeted" section

### 5.8 Analytics (`/analytics`)
- Date range selector at the top
- **Section 1: Spending Over Time** — line chart, monthly totals
- **Section 2: Category Breakdown** — donut chart for selected period
- **Section 3: Month vs Month** — grouped bar chart, this month vs previous
- **Section 4: Top Merchants** — horizontal bar chart, top 10 by total spend
- Each chart has a brief label explaining what it shows
- Responsive — charts stack vertically on mobile

### 5.9 Settings (`/settings`)
- **Profile tab:** Edit name, email, change password
- **Categories tab:** List all categories, add new, edit name/color/icon, delete (with warning if transactions exist)
- **Data tab:** Export all transactions as CSV, delete account (with confirmation)

---

## 6. TD Bank CSV Format

TD exports CSVs with this format:

```
MM/DD/YYYY,Description,Debit Amount,Credit Amount,Balance
01/15/2026,TIM HORTONS #4521,-4.75,,1245.30
01/15/2026,UBER *TRIP,-23.40,,1221.90
01/16/2026,PAYROLL DEPOSIT,,2500.00,3721.90
```

### Parsing Rules
- Date format: `MM/DD/YYYY`
- Debit = expense (negative), Credit = income (positive)
- Description is the raw merchant string — needs cleaning
- Balance column is ignored (we calculate our own)
- First row may or may not have headers — detect and handle both
- Handle encoding: TD sometimes exports in different encodings

### Description Cleaning
- Remove trailing numbers/codes: `TIM HORTONS #4521` → `Tim Hortons`
- Remove city/location suffixes: `SHOPPERS DRUG MART TORONTO ON` → `Shoppers Drug Mart`
- Title case the result
- Store both raw and cleaned versions

---

## 7. AI Categorization Flow

### How It Works
1. User uploads CSV → transactions are parsed and previewed
2. User clicks "Categorize" → we batch transaction descriptions
3. Send batches of 20-30 descriptions to Claude API
4. Prompt tells Claude: "Here are transaction descriptions from a Canadian bank statement. Categorize each into one of these categories: [list]. Return JSON."
5. Parse Claude's response, map to category IDs
6. Display results for user review before final import

### Prompt Design
```
You are a financial transaction categorizer for Canadian bank statements.

Given these transaction descriptions, categorize each one into exactly one
of the following categories:
[Groceries, Dining, Transport, Entertainment, Shopping, Bills & Utilities,
Health, Subscriptions, Income, Transfer, Other]

Return a JSON array with this format:
[{"description": "original text", "category": "category name"}]

Transactions:
1. TIM HORTONS #4521
2. UBER *TRIP TORONTO
3. SHOPPERS DRUG MART
...
```

### Error Handling
- If Claude API is unreachable → mark all as "Other", show warning to user
- If Claude returns invalid JSON → retry once, then fall back to "Other"
- If Claude returns an unknown category → map to "Other"
- Rate limiting → queue requests, don't fire all at once

---

## 8. Smart Alerts System

### Alert Types and Logic

**Spending Spike**
- Trigger: Category spending this month > 130% of 3-month average
- Example: "Dining spending is up 45% compared to your average"
- Calculation: `currentMonth / avg(previousThreeMonths)`

**New Merchant**
- Trigger: First transaction from a merchant not seen before
- Example: "New merchant: NETFLIX.COM — $15.99"
- Check: Compare cleaned merchant name against all historical transactions

**Budget Warning**
- Trigger: Budget usage hits 80% with more than 7 days left in month
- Example: "You've used 82% of your Groceries budget with 12 days remaining"
- Calculation: `(totalSpent / budgetLimit) >= 0.8 AND daysRemaining > 7`

**Unusual Transaction**
- Trigger: Transaction amount > 3x the average for that merchant
- Example: "Unusual: $340 at LOBLAWS (your average is $87)"
- Calculation: `amount > 3 * avg(previousTransactionsAtMerchant)`

### When Alerts Generate
- Alerts are generated on CSV import, not in real-time
- After import, run all alert checks against the new transactions
- Alerts are stored in the database with `isDismissed = false`
- User dismisses them from the dashboard

---

## 9. Project Structure

```
finance-tracker/
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── migrations/            # Database migrations
│   └── seed.ts                # Seed default categories
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout with providers
│   │   ├── page.tsx           # Landing page
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── signup/
│   │   │   └── page.tsx
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── transactions/
│   │   │   └── page.tsx
│   │   ├── import/
│   │   │   └── page.tsx
│   │   ├── budgets/
│   │   │   └── page.tsx
│   │   ├── analytics/
│   │   │   └── page.tsx
│   │   ├── settings/
│   │   │   └── page.tsx
│   │   └── api/
│   │       ├── auth/
│   │       │   └── [...nextauth]/
│   │       │       └── route.ts
│   │       ├── transactions/
│   │       │   └── route.ts
│   │       ├── import/
│   │       │   └── route.ts
│   │       ├── categories/
│   │       │   └── route.ts
│   │       ├── budgets/
│   │       │   └── route.ts
│   │       └── alerts/
│   │           └── route.ts
│   ├── components/
│   │   ├── ui/                # Reusable UI components (Button, Input, Card, etc.)
│   │   ├── layout/            # Navbar, Sidebar, Footer
│   │   ├── transactions/      # TransactionTable, TransactionRow, CategoryBadge
│   │   ├── import/            # FileUpload, PreviewTable, ImportProgress
│   │   ├── budgets/           # BudgetCard, BudgetProgressBar
│   │   ├── charts/            # SpendingChart, CategoryPie, MerchantBar
│   │   └── alerts/            # AlertCard, AlertList
│   ├── lib/
│   │   ├── prisma.ts          # Prisma client singleton
│   │   ├── auth.ts            # NextAuth config
│   │   ├── csv-parser.ts      # TD CSV parsing logic
│   │   ├── categorizer.ts     # Claude API categorization
│   │   ├── alerts.ts          # Alert generation logic
│   │   ├── description-cleaner.ts  # Transaction description cleaning
│   │   └── validators.ts      # Zod schemas for all data types
│   ├── hooks/                 # Custom React hooks
│   │   ├── useTransactions.ts
│   │   └── useBudgets.ts
│   └── types/                 # TypeScript type definitions
│       └── index.ts
├── public/                    # Static assets
├── .env.local                 # Environment variables (not committed)
├── .env.example               # Template for env vars (committed)
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## 10. Implementation Phases

### Phase 1: Foundation (Days 1-2)
- Initialize Next.js project with TypeScript and Tailwind
- Set up PostgreSQL on Supabase
- Configure Prisma schema and run initial migration
- Seed default categories
- Set up NextAuth with credentials provider
- Build login and signup pages
- Create protected route middleware
- Build the app shell (navbar, sidebar, layout)

### Phase 2: Core Data (Days 3-4)
- Build the TD CSV parser (`lib/csv-parser.ts`)
- Build description cleaner (`lib/description-cleaner.ts`)
- Create Zod validators for transaction data
- Build the import page (upload → preview → confirm flow)
- Build the transaction list page with search, filter, sort, pagination
- Build inline category editing
- Implement duplicate detection

### Phase 3: AI Integration (Day 5)
- Set up Claude API integration (`lib/categorizer.ts`)
- Design and test the categorization prompt
- Add AI categorization step to the import flow
- Handle errors gracefully (API down, bad response, rate limits)
- Add loading states and progress indication during categorization

### Phase 4: Budgets & Alerts (Days 6-7)
- Build budget CRUD (set limits, edit, delete)
- Build budget progress visualization
- Implement alert generation logic (`lib/alerts.ts`)
- Create alert cards on the dashboard
- Wire up alert dismissal

### Phase 5: Analytics (Day 8)
- Build spending over time line chart
- Build category breakdown donut chart
- Build month-over-month comparison bar chart
- Build top merchants bar chart
- Add date range filtering
- Make charts responsive

### Phase 6: Polish (Days 9-10)
- Landing page design
- Empty states for all pages
- Loading skeletons for data-heavy pages
- Error boundaries
- Responsive design pass (mobile + tablet)
- Settings page (profile, categories, export)
- Final visual design pass — make it look distinctive, not template-y

### Phase 7: Deploy & Document (Day 11)
- Deploy to Vercel
- Connect Supabase PostgreSQL
- Set up environment variables
- Write README (problem statement, screenshots, tech choices, how to run locally)
- Record a short demo GIF or video

---

## 11. Environment Variables

```env
# Database
DATABASE_URL="postgresql://user:pass@host:5432/cashflow"

# NextAuth
NEXTAUTH_SECRET="generate-a-random-secret"
NEXTAUTH_URL="http://localhost:3000"

# Claude API
ANTHROPIC_API_KEY="sk-ant-..."

# App
NEXT_PUBLIC_APP_NAME="CashFlow"
```

---

## 12. Interview Prep — Key Talking Points

After building this project, you should be able to answer:

**Architecture**
- Why did you choose Next.js App Router over Pages Router?
- Why a monolith instead of microservices?
- How does your API route structure work?

**Database**
- Walk me through your data model
- How do you prevent duplicate transaction imports?
- Why did you store rawDescription and description separately?

**AI Integration**
- How does the categorization work?
- What happens when the AI API is down?
- How did you design the prompt?
- How do you handle batch requests vs individual ones?

**Performance**
- How do you handle large CSV files?
- Why server-side filtering instead of loading everything client-side?
- How does pagination work in your queries?

**Security**
- How do you handle authentication?
- How do you prevent one user from seeing another user's data?
- How do you store passwords?

**Testing (if asked)**
- How would you test the CSV parser?
- How would you test the AI categorization without calling the real API?

**Design Decisions**
- Why Recharts over Chart.js?
- Why Zod for validation?
- Why write your own CSV parser instead of using a library?
- What would you change if this had to support multiple banks?

---

## 13. What Makes This Stand Out

1. **Solves a real problem** — you actually use it to track your own spending
2. **Real data** — imports from a real Canadian bank, not fake JSON
3. **AI integration done right** — graceful degradation, batch processing, user can override
4. **Data insights** — smart alerts show you think beyond CRUD
5. **Canadian-focused** — speaks directly to Toronto employers
6. **Clean architecture** — proper separation of concerns, typed throughout
7. **Professional polish** — empty states, error handling, responsive, loading states
