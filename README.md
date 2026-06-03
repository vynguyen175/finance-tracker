# CashFlow

Personal finance tracker for Canadian banks. Import TD CSV statements, auto-categorize transactions, set budgets, and get smart alerts when spending patterns change.

**Live Demo:** [finance-tracker-theta-ruby.vercel.app](https://finance-tracker-theta-ruby.vercel.app/)

![Dashboard](public/screenshots/dashboard.png)

## Features

**CSV Import** - Upload TD EasyWeb CSV exports. Transactions are parsed, cleaned (merchant names, location codes removed), and deduplicated automatically. Custom parser handles TD's specific format including quoted fields and encoding variations.

![Transactions](public/screenshots/transactions.png)

**AI Categorization** - Transactions are categorized using keyword matching with 100+ Canadian merchants mapped. Claude API integration is built in for ambiguous cases (activates when API key is provided). Users review and override categories before confirming import.

**Budget Tracking** - Set monthly spending limits per category. Progress bars change color as spending approaches the limit. Month-to-month navigation.

![Budgets](public/screenshots/budgets.png)

**Smart Alerts** - Four alert types generated automatically on each import:
- Spending spikes (category spending 30%+ above 3-month average)
- New merchant detection
- Budget warnings (80%+ used with 7+ days remaining)
- Unusual transactions (3x above merchant average)

**Spending Analytics** - Interactive Recharts visualizations: spending over time (line), category breakdown (donut), month-over-month comparison (bar), and top merchants (horizontal bar).

![Analytics](public/screenshots/analytics.png)

**Settings** - Profile management, custom category creation with color picker, CSV data export, and account deletion with confirmation.

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Framework | Next.js 14 (App Router) | Server components, API routes, file-based routing |
| Language | TypeScript | Type safety across frontend and backend |
| Database | PostgreSQL (Supabase) | Production-grade, relational data with Decimal precision for money |
| ORM | Prisma 7 | Type-safe queries, migrations, PrismaPg adapter for Supabase |
| Auth | NextAuth.js v4 | Credentials provider, JWT sessions with 7-day expiry |
| Validation | Zod | Runtime type checking on all API boundaries |
| Charts | Recharts | React-native chart components |
| Styling | Tailwind CSS | Utility-first, custom component library (no shadcn/ui) |

## Security

- Passwords hashed with bcrypt (cost factor 10)
- JWT sessions expire after 7 days
- Rate limiting on login (5 attempts, 15-minute block)
- Every API route checks session before any database operation
- Every database query filters by userId from session (never from client)
- All user input validated with Zod on both client and server
- CSV parsed client-side (raw files never sent to server)
- Password strength meter on signup
- Confirmation dialogs on all destructive actions

## Architecture Decisions

**Why CSV instead of Plaid?** Canadian banks don't offer public APIs. Plaid/Flinks cost money and require users to share bank credentials with a third party. CSV keeps it simple, private, and free. The `source` field on transactions supports adding more banks later.

**Why custom CSV parser?** TD's format is simple enough that a library is overkill. Writing it from scratch means understanding every edge case (quoted fields, missing headers, encoding) and being able to explain it in interviews.

**Why keyword categorization + AI fallback?** Keyword matching works offline and covers common Canadian merchants. AI handles ambiguous cases but degrades gracefully if unavailable. The system never fails because the AI is down.

**Why no external UI library?** Every component is custom-built with Tailwind. No shadcn/ui, no Material UI. This means being able to explain every line of UI code in an interview.

## Running Locally

```bash
git clone https://github.com/vynguyen175/finance-tracker.git
cd finance-tracker
npm install
```

Create `.env.local`:

```env
DATABASE_URL="your-supabase-pooler-url"
DIRECT_URL="your-supabase-direct-url"
NEXTAUTH_SECRET="run: openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"
ANTHROPIC_API_KEY=""  # optional, enables AI categorization
```

Set up the database:

```bash
npx prisma migrate dev
npx prisma generate
```

Start the dev server:

```bash
npm run dev
```

## Project Structure

```
src/
  app/
    (app)/          # Authenticated pages (dashboard, transactions, etc.)
    api/            # API routes (import, transactions, budgets, etc.)
    login/          # Public auth pages
    signup/
  components/
    ui/             # Reusable components (Button, Input, Card, Toast, etc.)
    layout/         # Sidebar, Navbar, Providers
    import/         # File upload, preview table, import history
    transactions/   # Category badge, pagination, search filters
  lib/
    auth.ts         # NextAuth configuration
    csv-parser.ts   # TD CSV parsing and description cleaning
    categorizer.ts  # Keyword + AI categorization
    alerts.ts       # Smart alert generation
    validators.ts   # Zod schemas
    prisma.ts       # Database client singleton
    rate-limit.ts   # Login rate limiting
```

## What I Would Add With More Time

- Mobile responsive layout (hamburger nav, card-based transaction list)
- Email verification on signup
- Multi-bank support (RBC, Scotiabank CSV formats)
- Transaction search with date range presets (last 7 days, this month, etc.)
- Recurring transaction detection
- Spending predictions based on historical data
