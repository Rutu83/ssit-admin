"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, GraduationCap } from "lucide-react";

export default function StudentSearchPage() {
  const [enrollment, setEnrollment] = useState("");
  const router = useRouter();

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = enrollment.trim();
    if (trimmed) {
      router.push(`/student/${encodeURIComponent(trimmed)}`);
    }
  }

  return (
    <div className="flex flex-col items-center pt-16">
      <div className="rounded-full bg-brand-100 p-5">
        <GraduationCap className="h-10 w-10 text-brand-700" />
      </div>
      <h1 className="mt-6 text-3xl font-bold text-slate-900">Student Exam Portal</h1>
      <p className="mt-3 max-w-md text-center text-sm leading-6 text-slate-600">
        Enter your enrollment number to view your exam timetable and seating arrangement.
      </p>

      <form onSubmit={handleSearch} className="mt-8 w-full max-w-md">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Enter Enrollment Number"
            className="w-full rounded-2xl border border-slate-300 bg-white py-4 pl-12 pr-4 text-base text-slate-900 shadow-soft outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            value={enrollment}
            onChange={(e) => setEnrollment(e.target.value)}
            autoFocus
          />
        </div>
        <button type="submit" className="btn-primary mt-4 w-full py-3 text-base" disabled={!enrollment.trim()}>
          Search
        </button>
      </form>

      <div className="mt-12 grid w-full max-w-md gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-2xl font-bold text-brand-700">📋</p>
          <p className="mt-2 text-xs font-medium text-slate-600">Exam Schedule</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-2xl font-bold text-brand-700">🪑</p>
          <p className="mt-2 text-xs font-medium text-slate-600">Seating Info</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-2xl font-bold text-brand-700">🖨️</p>
          <p className="mt-2 text-xs font-medium text-slate-600">Print Ready</p>
        </div>
      </div>
    </div>
  );
}
