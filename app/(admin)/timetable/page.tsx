"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Loader2 } from "lucide-react";
import { Topbar } from "@/components/Topbar";
import { supabase } from "@/lib/supabase/client";

interface TimetableEntry {
  id: string;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  reporting_time: string | null;
  notes: string | null;
  exam_session_id: string;
  seating_count?: number;
  session?: { title: string; exam_type: string; academic_year: string | null; semester: number | null };
}

export default function MasterTimetablePage() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  useEffect(() => {
    async function load() {
      const { data: timetableData } = await supabase
        .from("timetable_entries")
        .select("*, exam_sessions(title, exam_type, academic_year, semester)")
        .order("exam_date", { ascending: true })
        .order("start_time", { ascending: true })
        .limit(1000);

      if (timetableData) {
        // Get seating counts per timetable entry
        const ids = timetableData.map((t) => t.id);
        const countMap = new Map<string, number>();

        if (ids.length > 0) {
          const { data: seatingData } = await supabase
            .from("seating_arrangements")
            .select("timetable_entry_id")
            .in("timetable_entry_id", ids);

          if (seatingData) {
            for (const s of seatingData) {
              countMap.set(s.timetable_entry_id, (countMap.get(s.timetable_entry_id) || 0) + 1);
            }
          }
        }

        setEntries(
          timetableData.map((t) => ({
            ...t,
            seating_count: countMap.get(t.id) || 0,
            session: Array.isArray(t.exam_sessions) ? t.exam_sessions[0] : t.exam_sessions,
          }))
        );
      }
      setLoading(false);
    }
    load();
  }, []);

  const totalPages = Math.ceil(entries.length / itemsPerPage);
  const paginatedData = entries.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div>
      <Topbar
        title="Master Timetable"
        subtitle="View all exam timetable entries grouped by session. Shows seating counts per entry."
      />

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        </div>
      ) : entries.length === 0 ? (
        <div className="card px-6 py-16 text-center">
          <CalendarDays className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-4 text-sm text-slate-500">No timetable entries yet. Upload exam data first.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-auto max-h-[600px] relative scrollbar-thin scrollbar-thumb-slate-200">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-4 py-3 font-semibold">Session</th>
                  <th className="px-4 py-3 font-semibold">Subject Code</th>
                  <th className="px-4 py-3 font-semibold">Subject Name</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Time</th>
                  <th className="px-4 py-3 font-semibold">Seating</th>
                  <th className="px-4 py-3 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((entry) => (
                  <tr key={entry.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-700">
                      <div className="font-medium">{entry.session?.title || "-"}</div>
                      <div className="text-xs text-slate-400">
                        {entry.session?.exam_type} {entry.session?.academic_year ? `• ${entry.session.academic_year}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm text-slate-700">{entry.subject_code}</td>
                    <td className="px-4 py-3 text-slate-700">{entry.subject_name}</td>
                    <td className="px-4 py-3 text-slate-700">{entry.exam_date}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {entry.start_time} – {entry.end_time}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        (entry.seating_count ?? 0) > 0
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}>
                        {entry.seating_count ?? 0} seats
                      </span>
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3 text-slate-500">{entry.notes || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 p-4 bg-slate-50">
              <p className="text-sm text-slate-500 font-medium">
                Showing <span className="text-slate-900">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="text-slate-900">{Math.min(currentPage * itemsPerPage, entries.length)}</span> of <span className="text-slate-900">{entries.length}</span> entries
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-white transition-colors"
                >
                  Previous
                </button>
                <div className="flex items-center px-2 text-sm font-medium text-slate-600">
                  Page {currentPage} of {totalPages}
                </div>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-white transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
