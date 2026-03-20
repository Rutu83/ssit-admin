"use client";

import { useEffect, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { Topbar } from "@/components/Topbar";
import { supabase } from "@/lib/supabase/client";

interface SeatingRecord {
  id: string;
  room_no: string;
  block_no: string | null;
  bench_no: string;
  seat_no: string;
  remarks: string | null;
  student: { enrollment_no: string; full_name: string } | null;
  timetable_entry: { subject_code: string; subject_name: string; exam_date: string; start_time: string; end_time: string } | null;
}

export default function SeatingReviewPage() {
  const [records, setRecords] = useState<SeatingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("seating_arrangements")
        .select("*, students(enrollment_no, full_name), timetable_entries(subject_code, subject_name, exam_date, start_time, end_time)")
        .order("created_at", { ascending: false })
        .limit(1000);

      if (data) {
        setRecords(
          data.map((d) => ({
            ...d,
            student: Array.isArray(d.students) ? d.students[0] : d.students,
            timetable_entry: Array.isArray(d.timetable_entries) ? d.timetable_entries[0] : d.timetable_entries,
          }))
        );
      }
      setLoading(false);
    }
    load();
  }, []);

  // Reset to page 1 when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  const filtered = filter
    ? records.filter(
        (r) =>
          r.student?.enrollment_no?.toLowerCase().includes(filter.toLowerCase()) ||
          r.student?.full_name?.toLowerCase().includes(filter.toLowerCase()) ||
          r.room_no?.toLowerCase().includes(filter.toLowerCase()) ||
          r.timetable_entry?.subject_code?.toLowerCase().includes(filter.toLowerCase())
      )
    : records;

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedData = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div>
      <Topbar
        title="Seating Review"
        subtitle="View all seating arrangements. Filter by enrollment number, room, or subject."
      />

      <div className="mb-4">
        <input
          className="input max-w-sm"
          placeholder="Filter by enrollment, name, room, or subject..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card px-6 py-16 text-center">
          <MapPin className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-4 text-sm text-slate-500">
            {records.length === 0 ? "No seating records yet." : "No records match your filter."}
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-auto max-h-[600px] relative scrollbar-thin scrollbar-thumb-slate-200">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-4 py-3 font-semibold">Enrollment</th>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Subject</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Time</th>
                  <th className="px-4 py-3 font-semibold">Room</th>
                  <th className="px-4 py-3 font-semibold">Block</th>
                  <th className="px-4 py-3 font-semibold">Bench</th>
                  <th className="px-4 py-3 font-semibold">Seat</th>
                  <th className="px-4 py-3 font-semibold">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-sm text-slate-700">{r.student?.enrollment_no || "-"}</td>
                    <td className="px-4 py-3 text-slate-700">{r.student?.full_name || "-"}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {r.timetable_entry?.subject_code || "-"}
                      {r.timetable_entry?.subject_name ? ` — ${r.timetable_entry.subject_name}` : ""}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{r.timetable_entry?.exam_date || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {r.timetable_entry ? `${r.timetable_entry.start_time} – ${r.timetable_entry.end_time}` : "-"}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{r.room_no}</td>
                    <td className="px-4 py-3 text-slate-700">{r.block_no || "-"}</td>
                    <td className="px-4 py-3 text-slate-700">{r.bench_no}</td>
                    <td className="px-4 py-3 text-slate-700">{r.seat_no}</td>
                    <td className="max-w-[150px] truncate px-4 py-3 text-slate-500">{r.remarks || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 p-4 bg-slate-50">
              <p className="text-sm text-slate-500 font-medium">
                Showing <span className="text-slate-900">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="text-slate-900">{Math.min(currentPage * itemsPerPage, filtered.length)}</span> of <span className="text-slate-900">{filtered.length}</span> records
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
