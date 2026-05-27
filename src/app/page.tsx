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
