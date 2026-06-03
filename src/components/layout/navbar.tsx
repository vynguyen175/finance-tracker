"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useTheme } from "@/components/ui/theme-provider";

export function Navbar() {
  const { data: session } = useSession();
  const [showLogout, setShowLogout] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-end border-b border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface px-4 md:px-6 pl-14 md:pl-6">
        <div className="flex items-center gap-4">
          <button
            onClick={toggleTheme}
            className="rounded p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-dark-bg transition-colors"
          >
            {theme === "light" ? (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
              </svg>
            )}
          </button>
          {session?.user ? (
            <>
              <span className="text-sm text-gray-600 dark:text-dark-muted">{session.user.name}</span>
              <button
                onClick={() => setShowLogout(true)}
                className="text-sm text-gray-500 hover:text-gray-900 dark:hover:text-dark-text transition-colors"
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
