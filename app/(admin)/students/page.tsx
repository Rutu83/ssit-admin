"use client";

import { useEffect, useState } from "react";
import { Loader2, Search, Users } from "lucide-react";
import { Topbar } from "@/components/Topbar";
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
  is_active: boolean;
}

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("students")
        .select("*")
        .order("enrollment_no", { ascending: true })
        .limit(1000); // Increased DB limit slightly since we paginate UI
      setStudents((data ?? []) as Student[]);
      setLoading(false);
    }
    load();
  }, []);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const filtered = search
    ? students.filter(
        (s) =>
          s.enrollment_no.toLowerCase().includes(search.toLowerCase()) ||
          s.full_name.toLowerCase().includes(search.toLowerCase()) ||
          (s.department && s.department.toLowerCase().includes(search.toLowerCase()))
      )
    : students;

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedData = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div>
      <Topbar
        title="Student Lookup"
        subtitle="Search and view all registered students."
      />

      <div className="mb-4 flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search by enrollment, name, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="text-sm text-slate-500">{filtered.length} students</span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card px-6 py-16 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-4 text-sm text-slate-500">
            {students.length === 0 ? "No students registered." : "No students match your search."}
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-auto max-h-[600px] relative scrollbar-thin scrollbar-thumb-slate-200">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-4 py-3 font-semibold">Enrollment No</th>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Program</th>
                  <th className="px-4 py-3 font-semibold">Semester</th>
                  <th className="px-4 py-3 font-semibold">Section</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((s) => (
                  <tr key={s.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-sm text-slate-700">{s.enrollment_no}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{s.full_name}</td>
                    <td className="px-4 py-3 text-slate-700">{s.department || "-"}</td>
                    <td className="px-4 py-3 text-slate-700">{s.program || "-"}</td>
                    <td className="px-4 py-3 text-slate-700">{s.semester ?? "-"}</td>
                    <td className="px-4 py-3 text-slate-700">{s.section || "-"}</td>
                    <td className="px-4 py-3 text-slate-500">{s.email || "-"}</td>
                    <td className="px-4 py-3 text-slate-500">{s.phone || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 p-4 bg-slate-50">
              <p className="text-sm text-slate-500 font-medium">
                Showing <span className="text-slate-900">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="text-slate-900">{Math.min(currentPage * itemsPerPage, filtered.length)}</span> of <span className="text-slate-900">{filtered.length}</span> students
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
