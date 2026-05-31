"use client";

import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  isDefault: boolean;
}

type Tab = "profile" | "categories" | "data";

export default function SettingsPage() {
  const { data: session } = useSession();
  const [tab, setTab] = useState<Tab>("profile");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState("#4CAF50");
  const [catError, setCatError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (session?.user) {
      setName(session.user.name ?? "");
      setEmail(session.user.email ?? "");
    }
  }, [session]);

  useEffect(() => {
    fetchCategories();
  }, []);

  async function fetchCategories() {
    try {
      const res = await fetch("/api/categories");
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories);
      }
    } catch {}
  }

  async function handleProfileUpdate() {
    setProfileMsg("");
    setIsLoading(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json();
      setProfileMsg(res.ok ? "Profile updated" : data.error);
    } catch {
      setProfileMsg("Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePasswordChange() {
    setPasswordMsg("");
    setIsLoading(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      setPasswordMsg(res.ok ? "Password updated" : data.error);
      if (res.ok) {
        setCurrentPassword("");
        setNewPassword("");
      }
    } catch {
      setPasswordMsg("Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAddCategory() {
    if (!newCatName) return;
    setCatError("");
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName, color: newCatColor, icon: "circle" }),
      });
      if (res.ok) {
        setNewCatName("");
        fetchCategories();
      } else {
        const data = await res.json();
        setCatError(data.error);
      }
    } catch {
      setCatError("Something went wrong.");
    }
  }

  async function handleDeleteCategory(id: string) {
    setCatError("");
    try {
      const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchCategories();
      } else {
        const data = await res.json();
        setCatError(data.error);
      }
    } catch {
      setCatError("Something went wrong.");
    }
  }

  async function handleExport() {
    try {
      const res = await fetch("/api/transactions?page=1&sortBy=date&sortOrder=desc");
      if (!res.ok) return;
      const data = await res.json();

      const header = "Date,Description,Amount,Category\n";
      const rows = data.transactions.map((tx: { date: string; description: string; amount: string; category?: { name: string } }) =>
        `${new Date(tx.date).toLocaleDateString("en-CA")},"${tx.description}",${tx.amount},${tx.category?.name ?? "Uncategorized"}`
      ).join("\n");

      const blob = new Blob([header + rows], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cashflow-transactions.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch {}
  }

  async function handleDeleteAccount() {
    if (deleteConfirm !== "DELETE") return;
    try {
      const res = await fetch("/api/settings", { method: "DELETE" });
      if (res.ok) {
        signOut({ callbackUrl: "/" });
      }
    } catch {}
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "profile", label: "Profile" },
    { key: "categories", label: "Categories" },
    { key: "data", label: "Data" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="page-title">Settings</h1>

      <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.key
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "profile" ? (
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Profile</h2>
            <div className="space-y-4">
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {profileMsg ? (
                <p className={`text-sm ${profileMsg.includes("updated") ? "text-[#0d6efd]" : "text-red-600"}`}>
                  {profileMsg}
                </p>
              ) : null}
              <Button onClick={handleProfileUpdate} isLoading={isLoading}>Save Changes</Button>
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Change Password</h2>
            <div className="space-y-4">
              <Input
                label="Current password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                label="New password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
              {passwordMsg ? (
                <p className={`text-sm ${passwordMsg.includes("updated") ? "text-[#0d6efd]" : "text-red-600"}`}>
                  {passwordMsg}
                </p>
              ) : null}
              <Button onClick={handlePasswordChange} isLoading={isLoading}>Update Password</Button>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "categories" ? (
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Manage Categories</h2>

          {catError ? (
            <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{catError}</p>
          ) : null}

          <div className="mb-4 flex gap-3">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Category name"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              type="color"
              value={newCatColor}
              onChange={(e) => setNewCatColor(e.target.value)}
              className="h-9 w-12 cursor-pointer rounded-lg border border-gray-300"
            />
            <Button onClick={handleAddCategory}>Add</Button>
          </div>

          <div className="divide-y divide-gray-100">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <span className="h-4 w-4 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="text-sm text-gray-900">{cat.name}</span>
                </div>
                <button
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="text-gray-400 hover:text-red-600 transition-colors"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {tab === "data" ? (
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Export Data</h2>
            <p className="mb-4 text-sm text-gray-600">Download all your transactions as a CSV file.</p>
            <Button variant="secondary" onClick={handleExport}>Export Transactions</Button>
          </Card>

          <Card>
            <h2 className="mb-4 text-lg font-semibold text-gray-900 text-red-600">Delete Account</h2>
            <p className="mb-4 text-sm text-gray-600">
              This will permanently delete your account and all data. This cannot be undone.
            </p>
            <div className="space-y-3">
              <Input
                label='Type "DELETE" to confirm'
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder="DELETE"
              />
              <Button
                variant="ghost"
                onClick={handleDeleteAccount}
                disabled={deleteConfirm !== "DELETE"}
                className="text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                Delete My Account
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
