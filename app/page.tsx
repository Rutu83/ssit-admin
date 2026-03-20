import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-brand-50 to-white px-6 py-16">
      <div className="mx-auto max-w-5xl">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <section>
            <span className="inline-flex rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-medium text-brand-700">
              MVP Admin Portal
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Exam Admin Upload Panel
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-600">
              Manage student master, exam timetable, and seating arrangement uploads from one simple dashboard.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="btn-primary">Admin Login</Link>
              <Link href="/dashboard" className="btn-secondary">Open Dashboard</Link>
            </div>
          </section>

          <section className="card p-8">
            <h2 className="text-xl font-semibold text-slate-900">What is included?</h2>
            <ul className="mt-5 space-y-3 text-sm text-slate-600">
              <li>• Students upload with validation and preview</li>
              <li>• Timetable upload with session creation support</li>
              <li>• Seating upload with student and subject matching</li>
              <li>• Upload history with batch status</li>
              <li>• Sample CSV downloads</li>
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
