"use client";

import { useEffect, useState } from "react";
import { CalendarRange, FileClock, Rows3, Users } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { Topbar } from "@/components/Topbar";
import { supabase } from "@/lib/supabase/client";
import type { UploadBatch } from "@/lib/types";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    students: 0,
    sessions: 0,
    timetable: 0,
    seating: 0
  });
  const [recentUploads, setRecentUploads] = useState<UploadBatch[]>([]);

  useEffect(() => {
    async function loadData() {
      const [studentsRes, sessionsRes, timetableRes, seatingRes, uploadRes] = await Promise.all([
        supabase.from("students").select("id", { count: "exact", head: true }),
        supabase.from("exam_sessions").select("id", { count: "exact", head: true }),
        supabase.from("timetable_entries").select("id", { count: "exact", head: true }),
        supabase.from("seating_arrangements").select("id", { count: "exact", head: true }),
        supabase
          .from("upload_batches")
          .select("id, upload_type, file_name, status, total_rows, success_rows, failed_rows, created_at")
          .order("created_at", { ascending: false })
          .limit(8)
      ]);

      setStats({
        students: studentsRes.count ?? 0,
        sessions: sessionsRes.count ?? 0,
        timetable: timetableRes.count ?? 0,
        seating: seatingRes.count ?? 0
      });

      setRecentUploads((uploadRes.data ?? []) as UploadBatch[]);
    }

    loadData();
  }, []);

  return (
    <div>
      <Topbar
        title="Dashboard"
        subtitle="Track your current records and review recent upload activity."
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Students" value={stats.students} icon={Users} />
        <StatCard title="Exam Sessions" value={stats.sessions} icon={CalendarRange} accent="bg-violet-50 text-violet-700" />
        <StatCard title="Timetable Entries" value={stats.timetable} icon={FileClock} accent="bg-amber-50 text-amber-700" />
        <StatCard title="Seating Entries" value={stats.seating} icon={Rows3} accent="bg-emerald-50 text-emerald-700" />
      </div>

      <div className="card mt-8 overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="text-base font-semibold text-slate-900">Recent Uploads</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">File</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Rows</th>
                <th className="px-4 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {recentUploads.length ? (
                recentUploads.map((item) => (
                  <tr key={item.id} className="border-t border-slate-100">
                    <td className="px-4 py-3 text-slate-700">{item.file_name ?? "-"}</td>
                    <td className="px-4 py-3 capitalize text-slate-700">{item.upload_type}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        item.status === "completed"
                          ? "bg-emerald-100 text-emerald-700"
                          : item.status === "failed"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-700"
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {item.success_rows}/{item.total_rows}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{new Date(item.created_at).toLocaleString()}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    No uploads yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
