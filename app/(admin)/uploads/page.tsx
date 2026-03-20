"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/Topbar";
import { supabase } from "@/lib/supabase/client";
import type { UploadBatch } from "@/lib/types";

export default function UploadsPage() {
  const [rows, setRows] = useState<UploadBatch[]>([]);

  useEffect(() => {
    async function loadRows() {
      const { data } = await supabase
        .from("upload_batches")
        .select("id, upload_type, file_name, status, total_rows, success_rows, failed_rows, created_at")
        .order("created_at", { ascending: false });
      setRows((data ?? []) as UploadBatch[]);
    }

    loadRows();
  }, []);

  return (
    <div>
      <Topbar
        title="Upload History"
        subtitle="Review all upload batches and their completion status."
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">File Name</th>
                <th className="px-4 py-3 font-medium">Upload Type</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Total Rows</th>
                <th className="px-4 py-3 font-medium">Success Rows</th>
                <th className="px-4 py-3 font-medium">Failed Rows</th>
                <th className="px-4 py-3 font-medium">Uploaded At</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((item) => (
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
                    <td className="px-4 py-3 text-slate-700">{item.total_rows}</td>
                    <td className="px-4 py-3 text-slate-700">{item.success_rows}</td>
                    <td className="px-4 py-3 text-slate-700">{item.failed_rows}</td>
                    <td className="px-4 py-3 text-slate-500">{new Date(item.created_at).toLocaleString()}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">No upload history found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
