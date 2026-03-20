import Link from "next/link";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div>
            <Link href="/student" className="text-lg font-bold text-slate-900 hover:text-brand-700 transition">
              Exam Portal
            </Link>
            <span className="ml-2 text-xs text-slate-400">Student View</span>
          </div>
          <div className="flex gap-3">
            <Link href="/student" className="text-sm font-medium text-slate-600 hover:text-brand-700 transition">
              Search
            </Link>
            {/* Admin access is hidden. Navigate to /admin or /login explicitly if needed. */}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
