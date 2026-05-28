# CashFlow Full Roadmap (Phases 2-7)

## Security Principles (Apply to Every Phase)

### Authentication and Authorization
- Every API route checks session with `getServerSession(authOptions)` before doing anything
- Every database query filters by `userId` from the session, never trust client-sent user IDs
- Passwords hashed with bcrypt (cost factor 10), never stored or logged as plain text
- JWT tokens expire after 30 days (configurable in NextAuth)
- CSRF protection built into NextAuth by default

### Input Validation
- All user input validated with Zod on both client and server
- CSV file validation: check file type, size limit (5MB max), row count limit (10,000)
- API request bodies validated before any database operation
- Never interpolate user input into raw SQL (Prisma handles this via parameterized queries)

### Data Protection
- Environment variables never exposed to client (no NEXT_PUBLIC_ prefix on secrets)
- Database credentials only in .env.local (gitignored)
- API keys (Anthropic) only used server-side in API routes
- No sensitive data in JWT payload (only user id, email, name)
- Error messages never expose internal details to the client

### Rate Limiting and Abuse Prevention
- CSV import limited to one file at a time per user
- AI categorization batched (max 30 per batch) to prevent API abuse
- File upload size capped at 5MB
- Duplicate transaction detection prevents accidental double imports

---

## Phase 2: Core Data (CSV Import + Transactions)

### 2.1 TD CSV Parser (`src/lib/csv-parser.ts`)
- Parse CSV text into rows, handling quoted fields and commas inside quotes
- Detect whether first row is a header (TD sometimes includes it, sometimes not)
- Extract: date (MM/DD/YYYY), description, debit amount, credit amount
- Convert debit to negative, credit to positive
- Zod schema validates each row: date must be valid, amount must be a number, description must be non-empty
- Return array of parsed transactions plus array of errors (malformed rows)
- Handle encoding issues (TD sometimes uses different encodings)
- **Security:** Validate file is actually CSV (check MIME type and content), cap at 5MB and 10,000 rows

### 2.2 Description Cleaner (`src/lib/description-cleaner.ts`)
- Remove trailing numbers and codes: "TIM HORTONS #4521" becomes "Tim Hortons"
- Remove city/province suffixes: "SHOPPERS DRUG MART TORONTO ON" becomes "Shoppers Drug Mart"
- Remove asterisks and special chars: "UBER *TRIP" becomes "Uber Trip"
- Convert to title case
- Store both raw (original) and cleaned versions in the database

### 2.3 Duplicate Detection
- Before importing, check existing transactions for same date + amount + rawDescription combo
- Mark duplicates in the preview so user can see what will be skipped
- Store import log with row count and skipped count

### 2.4 Import Page (`src/app/(app)/import/page.tsx`)
- **Step 1: Upload** - drag and drop zone or file picker, accepts only .csv files
- **Step 2: Preview** - table showing parsed transactions (date, description, amount)
  - Red rows for parsing errors with explanation
  - Yellow rows for detected duplicates
  - Show count: "42 new, 3 duplicates, 1 error"
- **Step 3: Confirm** - button to import, creates transactions in database
  - Progress bar during import
  - Success summary after completion
- **Import history** - table at bottom showing past imports (date, filename, rows imported, rows skipped)
- **Security:** File is read client-side with FileReader API, parsed in the browser, then only the parsed data (not the file) is sent to the API route. This means the raw CSV never hits the server.

### 2.5 Transactions Page (`src/app/(app)/transactions/page.tsx`)
- Full transaction table with columns: date, description, amount, category
- **Search** - text input that filters by description (server-side, debounced 300ms)
- **Filters** - date range picker, category dropdown, min/max amount inputs
- **Sort** - click column headers to sort by date (default), amount, or category
- **Pagination** - 25 per page, page numbers at bottom, total count shown
- **Inline category edit** - click category badge to open dropdown, select new category, saves immediately
- **Empty state** - when no transactions: "No transactions yet. Import your first CSV." with link to /import
- **Security:** All filtering and pagination happens server-side via Prisma queries. Client sends search params, server validates them with Zod before querying.

### 2.6 API Routes
- `POST /api/import` - receives parsed transaction data, validates with Zod, checks for duplicates, creates transactions and import log
- `GET /api/transactions` - returns paginated, filtered, sorted transactions for the current user
- `PATCH /api/transactions/[id]` - update a transaction's category (inline edit)
- All routes: check session, validate input, filter by userId

---

## Phase 3: AI Integration

### 3.1 Claude API Client (`src/lib/categorizer.ts`)
- Direct HTTP calls to the Anthropic API (no SDK wrapper, you understand every line)
- Send transaction descriptions in batches of 20-30
- Prompt tells Claude to categorize into our exact category list and return JSON
- Parse response, map category names to category IDs from the database
- **Error handling:**
  - API unreachable: mark all as "Other", show warning to user
  - Invalid JSON response: retry once, then fall back to "Other"
  - Unknown category in response: map to "Other"
  - Rate limit hit: wait and retry with exponential backoff
- **Security:** API key only used server-side, never exposed to client. Requests go through our API route, not directly from the browser.

### 3.2 Categorization Prompt
- System prompt establishes context (Canadian bank statements)
- Provides exact category list (must match database categories)
- Asks for JSON array response format
- Includes 3-4 examples for accuracy
- Prompt is version-controlled (stored as a constant, not hardcoded in the function)

### 3.3 Import Flow Update
- After CSV preview (Step 2), add Step 3: "Categorize with AI"
- Progress indicator showing batch progress (e.g., "Categorizing 20/42...")
- Each transaction gets a category badge after categorization
- User can review and change categories before confirming import
- "Skip AI" option for users who want to categorize manually
- **Security:** Rate limit AI categorization to prevent API cost abuse. Max 500 transactions per import session.

### 3.4 Manual Category Override
- Click any transaction's category to change it
- Dropdown shows all user's categories with color dots
- Save immediately on selection
- Set `isManualCategory = true` on the transaction (for potential future AI learning)

---

## Phase 4: Budgets and Alerts

### 4.1 Budget CRUD
- `POST /api/budgets` - create a budget (userId, categoryId, monthlyLimit, month)
- `PATCH /api/budgets/[id]` - update the monthly limit
- `DELETE /api/budgets/[id]` - delete a budget
- `GET /api/budgets?month=2026-05` - get all budgets for a month with spent amounts
- Spent amount calculated by summing transactions for that category in that month
- **Security:** All routes check session, validate input with Zod, filter by userId

### 4.2 Budgets Page (`src/app/(app)/budgets/page.tsx`)
- Month selector at top (prev/next arrows with month name)
- Grid of budget cards, each showing:
  - Category name and color dot
  - Progress bar (green under 50%, yellow 50-80%, orange 80-100%, red over 100%)
  - Dollar amounts: "$342 / $500 spent"
  - Click to edit the limit
- "Add Budget" button opens a form to select category and set limit
- Unbudgeted categories shown in a separate section below
- Empty state when no budgets set for the month

### 4.3 Alert Generation (`src/lib/alerts.ts`)
- Runs after each CSV import, checks new transactions against alert rules
- **Spending Spike:** category spending this month > 130% of 3-month average
  - Query: sum transactions by category for current month, compare to average of previous 3 months
- **New Merchant:** first transaction from a merchant not seen in user's history
  - Query: compare cleaned description against all historical transaction descriptions
- **Budget Warning:** budget usage hits 80% with more than 7 days left in month
  - Query: sum transactions for category this month, compare to budget limit
- **Unusual Transaction:** amount > 3x the user's average at that merchant
  - Query: average transaction amount at that merchant, compare to new transaction
- Each alert stored in Alert table with type, title, message, metadata (JSON)

### 4.4 Alert Display
- Dashboard shows alert cards at the top
- Each card has: icon (based on type), title, message, dismiss button
- Dismissing sets `isDismissed = true` in the database
- `GET /api/alerts` returns undismissed alerts for the current user
- `PATCH /api/alerts/[id]` dismisses an alert
- **Security:** Users can only see and dismiss their own alerts

---

## Phase 5: Analytics

### 5.1 Data Aggregation API Routes
- `GET /api/analytics/spending-over-time?months=12` - monthly spending totals
- `GET /api/analytics/category-breakdown?month=2026-05` - spending per category for a month
- `GET /api/analytics/month-comparison?month=2026-05` - this month vs last month per category
- `GET /api/analytics/top-merchants?month=2026-05&limit=10` - top merchants by total spend
- All aggregation done in Prisma queries (groupBy, aggregate), not in JavaScript
- **Security:** All routes check session, filter by userId, validate query params with Zod

### 5.2 Analytics Page (`src/app/(app)/analytics/page.tsx`)
- Date range selector at top (month picker or custom range)
- **Section 1: Spending Over Time** - Recharts LineChart, monthly totals, last 12 months
- **Section 2: Category Breakdown** - Recharts PieChart/donut for selected month, uses category colors
- **Section 3: Month vs Month** - Recharts BarChart, grouped bars comparing this month to previous
- **Section 4: Top Merchants** - Recharts horizontal BarChart, top 10 merchants
- Each chart in a Card component with a title
- Charts resize responsively
- Loading skeletons while data fetches

### 5.3 Dashboard Updates (`src/app/(app)/dashboard/page.tsx`)
- **Top row:** 3 stat cards showing total spent this month, total income, net (income minus expenses)
- **Alerts section:** smart alert cards (from Phase 4)
- **Budget overview:** top 3 budgets with mini progress bars, link to full budgets page
- **Recent transactions:** last 10 transactions in a compact list, link to full transactions page
- **Mini chart:** small category donut chart for current month

---

## Phase 6: Polish and Design

### 6.1 Visual Design Overhaul (use frontend-design skill)
- Replace basic Tailwind with distinctive, professional design
- Custom color palette built around emerald green
- Distinctive typography (not Inter, not system fonts)
- Micro-interactions and transitions on buttons, cards, navigation
- Page load animations (staggered reveals)
- Hover effects on interactive elements

### 6.2 Empty States
- Every page that can be empty gets a custom empty state
- Transactions: illustration + "No transactions yet. Import your first CSV." + button
- Budgets: "Set your first budget to start tracking spending." + button
- Analytics: "Import some transactions to see your spending insights."
- Alerts: "No new alerts. You're on track."

### 6.3 Loading States
- Skeleton loaders for transaction list, budget cards, charts
- Shimmer animation on skeletons (not just grey boxes)
- Button loading spinners (already built)
- Page transition loading indicator

### 6.4 Error Handling
- Error boundary component wrapping each page section
- Friendly error messages (not stack traces)
- Retry buttons on failed data fetches
- Toast notifications for actions (category changed, budget saved, alert dismissed)

### 6.5 Responsive Design
- Sidebar collapses to hamburger menu on mobile (under 768px)
- Transaction table becomes card-based on mobile
- Charts stack vertically and resize
- Forms fill full width on mobile
- Touch-friendly tap targets (min 44px)

### 6.6 Settings Page
- **Profile tab:** edit name, email, change password (with current password verification)
- **Categories tab:** list all categories, add new, edit name/color/icon, delete (warn if transactions exist)
- **Data tab:** export all transactions as CSV download, delete account (type "DELETE" to confirm)
- **Security:** Password change requires current password. Account deletion is irreversible with confirmation.

### 6.7 Landing Page Redesign
- Hero section with app screenshot/mockup
- 3 feature cards with icons and descriptions
- Social proof section (even if placeholder)
- Footer with links
- Should look like a real SaaS product page

---

## Phase 7: Deploy and Document

### 7.1 Deployment
- Push to GitHub (private repo until ready, then public)
- Deploy to Vercel (connect GitHub repo)
- Set environment variables in Vercel dashboard
- Supabase database already accessible from Vercel
- Custom domain optional but recommended (cashflow-app.vercel.app or similar)
- Test the full flow on production URL

### 7.2 Security Hardening for Production
- Generate a strong NEXTAUTH_SECRET (openssl rand -base64 32)
- Set NEXTAUTH_URL to production domain
- Enable Supabase Row Level Security (RLS) as an extra layer
- Review all API routes for proper auth checks
- Add rate limiting middleware (optional but impressive for portfolio)
- Set security headers (X-Frame-Options, X-Content-Type-Options, etc.) in next.config.js

### 7.3 README
- Project name and one-line description
- Screenshot or demo GIF of the dashboard
- Tech stack with brief explanations of why each tool
- Features list
- How to run locally (step by step)
- Environment variables needed
- Architecture decisions (brief)
- What you'd do differently or add with more time

### 7.4 Demo Preparation
- Seed some realistic demo data (3 months of transactions)
- Record a 60-second demo video or GIF walking through the app
- Prepare interview talking points for each feature
