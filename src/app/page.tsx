import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-5 max-w-6xl mx-auto">
        <span className="text-xl font-bold text-gray-900 tracking-tight">CashFlow</span>
        <div className="flex items-center gap-6">
          <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">
            Log in
          </Link>
          <Link
            href="/signup"
            className="bg-gray-900 text-white px-5 py-2 rounded text-sm font-semibold hover:bg-gray-800"
          >
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero: split layout */}
      <section className="px-4 md:px-8 py-12 md:py-20 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
        <div>
          <h1 className="text-[44px] font-bold text-gray-900 leading-[1.15] tracking-tight">
            Your finances, finally clear
          </h1>
          <p className="mt-5 text-lg text-gray-500 leading-relaxed">
            Import TD bank statements, auto-categorize spending with AI, set budgets, and get alerts when your habits change.
          </p>
          <div className="mt-8">
            <Link
              href="/signup"
              className="bg-gray-900 text-white px-7 py-3 rounded text-sm font-semibold hover:bg-gray-800 inline-block"
            >
              Get started free
            </Link>
          </div>
          <p className="mt-4 text-xs text-gray-400">Works with TD Bank CSV exports. No credit card needed.</p>
        </div>

        {/* Preview panel */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-8">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-5">This month</p>
          <div className="space-y-0">
            <div className="flex justify-between py-3 border-b border-gray-200 text-sm">
              <span className="text-gray-700">Tim Hortons</span>
              <span className="font-semibold text-red-600 tabular-nums">-$4.75</span>
            </div>
            <div className="flex justify-between py-3 border-b border-gray-200 text-sm">
              <span className="text-gray-700">Uber Trip</span>
              <span className="font-semibold text-red-600 tabular-nums">-$23.40</span>
            </div>
            <div className="flex justify-between py-3 border-b border-gray-200 text-sm">
              <span className="text-gray-700">Payroll Deposit</span>
              <span className="font-semibold text-green-600 tabular-nums">+$2,500.00</span>
            </div>
            <div className="flex justify-between py-3 border-b border-gray-200 text-sm">
              <span className="text-gray-700">Shoppers Drug Mart</span>
              <span className="font-semibold text-red-600 tabular-nums">-$32.15</span>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="font-semibold text-gray-900">Dining</span>
                <span className="text-gray-500">$342 / $500</span>
              </div>
              <div className="h-1.5 bg-gray-200 rounded-full">
                <div className="h-1.5 bg-gray-900 rounded-full" style={{ width: "68%" }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="font-semibold text-gray-900">Groceries</span>
                <span className="text-gray-500">$189 / $400</span>
              </div>
              <div className="h-1.5 bg-gray-200 rounded-full">
                <div className="h-1.5 bg-gray-900 rounded-full" style={{ width: "47%" }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <div className="border-t border-b border-gray-200">
        <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16 py-10 max-w-4xl mx-auto text-center">
          <div>
            <p className="text-3xl font-bold text-gray-900">11</p>
            <p className="mt-1 text-sm text-gray-500">Categories</p>
          </div>
          <div className="h-10 w-px bg-gray-200" />
          <div>
            <p className="text-3xl font-bold text-gray-900">4</p>
            <p className="mt-1 text-sm text-gray-500">Alert types</p>
          </div>
          <div className="h-10 w-px bg-gray-200" />
          <div>
            <p className="text-3xl font-bold text-gray-900">4</p>
            <p className="mt-1 text-sm text-gray-500">Chart views</p>
          </div>
          <div className="h-10 w-px bg-gray-200" />
          <div>
            <p className="text-3xl font-bold text-gray-900">CSV</p>
            <p className="mt-1 text-sm text-gray-500">Import & Export</p>
          </div>
        </div>
      </div>

      {/* Features */}
      <section className="px-8 py-20 max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-900">Built for Canadian banking</h2>
        <p className="mt-2 text-gray-500">Designed for TD Bank users who want to understand their spending.</p>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="border border-gray-200 rounded-lg p-6">
            <h3 className="text-sm font-bold text-gray-900">Smart CSV Parsing</h3>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">Handles TD&apos;s format, cleans merchant names, removes location codes, detects duplicates.</p>
          </div>
          <div className="border border-gray-200 rounded-lg p-6">
            <h3 className="text-sm font-bold text-gray-900">AI + Keyword Categorization</h3>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">100+ Canadian merchants mapped. Claude AI handles the rest. Review before importing.</p>
          </div>
          <div className="border border-gray-200 rounded-lg p-6">
            <h3 className="text-sm font-bold text-gray-900">Budget Progress Tracking</h3>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">Set monthly limits. Progress bars change color as you approach. Alerts at 80%.</p>
          </div>
          <div className="border border-gray-200 rounded-lg p-6">
            <h3 className="text-sm font-bold text-gray-900">Spending Intelligence</h3>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">Detect spending spikes, unusual transactions, and new merchants automatically.</p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gray-50 px-8 py-20">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900">Take control of your finances</h2>
          <p className="mt-4 text-gray-500">Stop guessing. Import your bank statement and find out in seconds.</p>
          <div className="mt-8">
            <Link
              href="/signup"
              className="bg-gray-900 text-white px-7 py-3 rounded text-sm font-semibold hover:bg-gray-800 inline-block"
            >
              Get started free
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 px-8 py-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-900">CashFlow</span>
          <span className="text-sm text-gray-400">Next.js / TypeScript / PostgreSQL / Prisma</span>
        </div>
      </footer>
    </div>
  );
}
