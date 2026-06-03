import { Sidebar } from "@/components/layout/sidebar";
import { Navbar } from "@/components/layout/navbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-bg">
      <Sidebar />
      <div className="md:pl-60">
        <Navbar />
        <main className="px-4 py-6 md:px-8 max-w-6xl">{children}</main>
      </div>
    </div>
  );
}
