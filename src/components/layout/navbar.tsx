"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function Navbar() {
  const { data: session } = useSession();
  const [showLogout, setShowLogout] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-end border-b border-gray-200 bg-white px-4 md:px-6 pl-14 md:pl-6">
        <div className="flex items-center gap-4">
          {session?.user ? (
            <>
              <span className="text-sm text-gray-600">{session.user.name}</span>
              <button
                onClick={() => setShowLogout(true)}
                className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
              >
                Log out
              </button>
            </>
          ) : null}
        </div>
      </header>

      <ConfirmDialog
        isOpen={showLogout}
        title="Log out?"
        message="Are you sure you want to log out of your account?"
        confirmLabel="Log out"
        onConfirm={() => signOut({ callbackUrl: "/" })}
        onCancel={() => setShowLogout(false)}
      />
    </>
  );
}
