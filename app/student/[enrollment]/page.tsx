"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarDays, GraduationCap, Loader2, MapPin, Printer } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

interface Student {
  id: string;
  enrollment_no: string;
  full_name: string;
  department: string | null;
  program: string | null;
  semester: number | null;
  section: string | null;
  email: string | null;
  phone: string | null;
}

interface TimetableEntry {
  id: string;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  reporting_time: string | null;
  notes: string | null;
}

interface SeatingRecord {
  id: string;
  room_no: string;
  block_no: string | null;
  bench_no: string;
  seat_no: string;
  building_name: string | null;
  floor_no: string | null;
  remarks: string | null;
  timetable_entry_id: string;
}

function formatTime(timeStr: string) {
  if (!timeStr) return "-";
  const [h, m] = timeStr.split(":");
  const d = new Date();
  d.setHours(parseInt(h, 10), parseInt(m, 10));
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function formatDate(dateStr: string) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function StudentResultPage() {
  const params = useParams();
  const router = useRouter();
  const enrollment = decodeURIComponent(params.enrollment as string);

  const [student, setStudent] = useState<Student | null>(null);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [seating, setSeating] = useState<SeatingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function load() {
      // Fetch student
      const { data: studentData } = await supabase
        .from("students")
        .select("*")
        .eq("enrollment_no", enrollment)
        .limit(1)
        .maybeSingle();

      if (!studentData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setStudent(studentData as Student);

      // Fetch seating arrangements for this student
      const { data: seatingData } = await supabase
        .from("seating_arrangements")
        .select(
          "*, timetable_entries(id, subject_code, subject_name, exam_date, start_time, end_time, reporting_time, notes)"
        )
        .eq("student_id", studentData.id);

      if (seatingData) {
        const ttEntries: TimetableEntry[] = [];
        const seatRecords: SeatingRecord[] = [];
        const seenEntryIds = new Set<string>();

        for (const s of seatingData) {
          const entry = Array.isArray(s.timetable_entries)
            ? s.timetable_entries[0]
            : s.timetable_entries;
          if (entry && !seenEntryIds.has(entry.id)) {
            seenEntryIds.add(entry.id);
            ttEntries.push(entry);
          }
          seatRecords.push({
            id: s.id,
            room_no: s.room_no,
            block_no: s.block_no,
            bench_no: s.bench_no,
            seat_no: s.seat_no,
            building_name: s.building_name,
            floor_no: s.floor_no,
            remarks: s.remarks,
            timetable_entry_id: s.timetable_entry_id,
          });
        }

        // Sort timetable by date, then time
        ttEntries.sort((a, b) => {
          const dateCompare = a.exam_date.localeCompare(b.exam_date);
          if (dateCompare !== 0) return dateCompare;
          return a.start_time.localeCompare(b.start_time);
        });

        setTimetable(ttEntries);
        setSeating(seatRecords);
      }

      setLoading(false);
    }
    load();
  }, [enrollment]);

  function handlePrint() {
    window.print();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex flex-col items-center pt-20">
        <GraduationCap className="h-12 w-12 text-slate-300" />
        <h2 className="mt-4 text-xl font-semibold text-slate-900">Student Not Found</h2>
        <p className="mt-2 text-sm text-slate-500">
          No student found with enrollment number <strong>{enrollment}</strong>.
        </p>
        <Link href="/student" className="btn-primary mt-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Search Again
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Back + Print controls */}
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/student"
          className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-700 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Search
        </Link>
        <button onClick={handlePrint} className="btn-secondary gap-2">
          <Printer className="h-4 w-4" />
          Print
        </button>
      </div>

      {/* Student Profile Card */}
      <div className="card p-6">
        <div className="flex items-start gap-4">
          <div className="rounded-2xl bg-brand-100 p-3">
            <GraduationCap className="h-8 w-8 text-brand-700" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{student?.full_name}</h2>
            <p className="mt-1 font-mono text-sm text-slate-500">{student?.enrollment_no}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {student?.department && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {student.department}
                </span>
              )}
              {student?.program && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {student.program}
                </span>
              )}
              {student?.semester != null && (
                <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-700">
                  Semester {student.semester}
                </span>
              )}
              {student?.section && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  Section {student.section}
                </span>
              )}
              {!student?.department && !student?.program && student?.semester == null && !student?.section && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                  Profile details incomplete. Timetable based on enrolled subjects.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Exam Timetable */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-6 py-4">
          <CalendarDays className="h-5 w-5 text-brand-600" />
          <h3 className="text-base font-semibold text-slate-900">Exam Timetable</h3>
        </div>
        {timetable.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No exam schedule found for this student.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">Subject Code</th>
                  <th className="px-4 py-3 font-medium">Subject Name</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Time</th>
                  <th className="px-4 py-3 font-medium">Reporting</th>
                </tr>
              </thead>
              <tbody>
                {timetable.map((entry, i) => (
                  <tr key={entry.id} className="border-t border-slate-100">
                    <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                    <td className="px-4 py-3 font-mono text-sm text-slate-700">{entry.subject_code}</td>
                    <td className="px-4 py-3 text-slate-700">{entry.subject_name}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{formatDate(entry.exam_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {formatTime(entry.start_time)} – {formatTime(entry.end_time)}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{entry.reporting_time ? formatTime(entry.reporting_time) : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Seating Arrangement */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-6 py-4">
          <MapPin className="h-5 w-5 text-emerald-600" />
          <h3 className="text-base font-semibold text-slate-900">Seating Arrangement</h3>
        </div>
        {seating.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No seating arrangement found for this student.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Room</th>
                  <th className="px-4 py-3 font-medium">Block</th>
                  <th className="px-4 py-3 font-medium">Bench</th>
                  <th className="px-4 py-3 font-medium">Seat</th>
                  <th className="px-4 py-3 font-medium">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {seating.map((s) => {
                  const entry = timetable.find((t) => t.id === s.timetable_entry_id);
                  return (
                    <tr key={s.id} className="border-t border-slate-100">
                      <td className="px-4 py-3 text-slate-700">
                        {entry ? `${entry.subject_code} — ${entry.subject_name}` : "-"}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{entry ? formatDate(entry.exam_date) : "-"}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{s.room_no}</td>
                      <td className="px-4 py-3 text-slate-700">{s.block_no || "-"}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{s.bench_no}</td>
                      <td className="px-4 py-3 text-slate-700">{s.seat_no}</td>
                      <td className="max-w-[150px] truncate px-4 py-3 text-slate-500">{s.remarks || "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
