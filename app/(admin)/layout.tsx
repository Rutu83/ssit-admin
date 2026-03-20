import { Sidebar } from "@/components/Sidebar";
import { RequireAdmin } from "@/components/RequireAdmin";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAdmin>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />
        <main className="flex-1 p-6 md:p-8">{children}</main>
      </div>
    </RequireAdmin>
  );
}
