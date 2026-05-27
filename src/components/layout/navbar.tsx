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
