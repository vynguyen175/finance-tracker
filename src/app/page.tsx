import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 bg-white">
      <div className="max-w-md text-center">
        <h1 className="text-4xl font-bold text-gray-900 tracking-tight">
          CashFlow
        </h1>

        <p className="mt-4 text-lg text-gray-500 leading-relaxed">
          Import your TD bank statements, track spending, set budgets, and get smart alerts when your habits change.
        </p>

        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href="/signup">
            <Button size="lg">Get started</Button>
          </Link>
          <Link href="/login">
            <Button variant="secondary" size="lg">Log in</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
