"use client";

import { useState, useCallback, useRef } from "react";
import { FileSpreadsheet, Loader2, UploadCloud, X, Check, AlertCircle } from "lucide-react";
import { parseUploadFile } from "@/lib/upload";
import {
  createSmartBatch,
  createRawUpload,
  parseAndNormalize,
  importNormalizedRows,
} from "@/lib/smartUpload";
import type { AdminOverrides, SmartUploadFileStatus } from "@/lib/types";
import type { NormalizationResult } from "@/lib/parsers/normalizer";

export function SmartUploadForm() {
  const [files, setFiles] = useState<SmartUploadFileStatus[]>([]);
  const [overrides, setOverrides] = useState<AdminOverrides>({});
  const [phase, setPhase] = useState<"upload" | "review" | "importing" | "done">("upload");
  const [normResults, setNormResults] = useState<Map<string, NormalizationResult>>(new Map());
  const [importResult, setImportResult] = useState<{ students: number; timetable: number; seating: number } | null>(null);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesSelected = useCallback((selectedFiles: FileList | null) => {
    if (!selectedFiles) return;
    const newFiles: SmartUploadFileStatus[] = Array.from(selectedFiles).map((f) => ({
      file: f,
      fileName: f.name,
      status: "pending" as const,
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleFilesSelected(e.dataTransfer.files);
  };

  // PHASE 1 → 2: Parse all files, show preview
  async function handleParseAll() {
    if (files.length === 0) return;
    setError(null);

    try {
      // Create batch
      const bId = await createSmartBatch(
        files.map((f) => f.file),
        overrides
      );
      setBatchId(bId);

      const results = new Map<string, NormalizationResult>();

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setFiles((prev) =>
          prev.map((pf, idx) => (idx === i ? { ...pf, status: "parsing" } : pf))
        );

        try {
          const rawUploadId = await createRawUpload(bId, f.file, overrides);
          const result = await parseAndNormalize(f.file, rawUploadId, overrides);

          results.set(f.fileName, result);
          setFiles((prev) =>
            prev.map((pf, idx) =>
              idx === i
                ? {
                    ...pf,
                    status: "parsed",
                    totalRows: result.totalRows,
                    validRows: result.validRows,
                    invalidRows: result.invalidRows,
                    rawUploadId,
                  }
                : pf
            )
          );
        } catch (err) {
          setFiles((prev) =>
            prev.map((pf, idx) =>
              idx === i
                ? { ...pf, status: "error", errorMessage: err instanceof Error ? err.message : "Parse failed" }
                : pf
            )
          );
        }
      }

      setNormResults(results);
      setPhase("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Batch creation failed");
    }
  }

  // PHASE 2 → 3: Confirm import
  async function handleConfirmImport() {
    if (!batchId) return;
    setPhase("importing");
    setError(null);

    try {
      const result = await importNormalizedRows(batchId, overrides);
      setImportResult(result);
      setPhase("done");
    } catch (err: any) {
      console.error("Import error details:", err);
      setError(err instanceof Error ? err.message : err?.message || JSON.stringify(err) || "Import failed");
      setPhase("review");
    }
  }

  // Reset everything
  function handleReset() {
    setFiles([]);
    setOverrides({});
    setPhase("upload");
    setNormResults(new Map());
    setImportResult(null);
    setBatchId(null);
    setError(null);
  }

  const totalValid = files.reduce((sum, f) => sum + f.validRows, 0);
  const totalInvalid = files.reduce((sum, f) => sum + f.invalidRows, 0);

  return (
    <div className="space-y-6">
      {/* Admin Override Fields */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-slate-900">Admin Override Fields</h3>
        <p className="mt-1 text-sm text-slate-500">
          These values will be applied to all uploaded files when the data is missing from the file itself.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="label">Department</label>
            <input
              className="input"
              placeholder="e.g. CSE"
              value={overrides.department || ""}
              onChange={(e) => setOverrides((p) => ({ ...p, department: e.target.value || undefined }))}
              disabled={phase !== "upload"}
            />
          </div>
          <div>
            <label className="label">Semester</label>
            <input
              className="input"
              type="number"
              min={1}
              max={12}
              placeholder="e.g. 4"
              value={overrides.semester || ""}
              onChange={(e) => setOverrides((p) => ({ ...p, semester: e.target.value ? parseInt(e.target.value, 10) : undefined }))}
              disabled={phase !== "upload"}
            />
          </div>
          <div>
            <label className="label">Exam Date</label>
            <input
              className="input"
              type="date"
              value={overrides.exam_date || ""}
              onChange={(e) => setOverrides((p) => ({ ...p, exam_date: e.target.value || undefined }))}
              disabled={phase !== "upload"}
            />
          </div>
          <div>
            <label className="label">Session Title</label>
            <input
              className="input"
              placeholder="e.g. Mid Sem 2026"
              value={overrides.session_title || ""}
              onChange={(e) => setOverrides((p) => ({ ...p, session_title: e.target.value || undefined }))}
              disabled={phase !== "upload"}
            />
          </div>
          <div>
            <label className="label">Academic Year</label>
            <input
              className="input"
              placeholder="e.g. 2025-26"
              value={overrides.academic_year || ""}
              onChange={(e) => setOverrides((p) => ({ ...p, academic_year: e.target.value || undefined }))}
              disabled={phase !== "upload"}
            />
          </div>
        </div>
      </div>

      {/* File Drop Zone */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-slate-900">Upload Files</h3>
        <p className="mt-1 text-sm text-slate-500">
          Drag and drop or select multiple CSV/XLSX files. Column headers are mapped automatically.
        </p>

        {phase === "upload" && (
          <div
            className="mt-4 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 transition hover:border-brand-400 hover:bg-brand-50/30"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <div className="flex flex-col items-center justify-center gap-4 text-center">
              <div className="rounded-full bg-white p-4 shadow-sm">
                <UploadCloud className="h-8 w-8 text-brand-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Drop files here or click to browse
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  CSV, XLSX, XLS • Multiple files supported
                </p>
              </div>
              <label className="btn-primary cursor-pointer">
                Browse Files
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
              </label>
            </div>
          </div>
        )}

        {/* File List */}
        {files.length > 0 && (
          <div className="mt-4 space-y-2">
            {files.map((f, index) => (
              <div
                key={`${f.fileName}-${index}`}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
              >
                <FileSpreadsheet className="h-5 w-5 flex-shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{f.fileName}</p>
                  <p className="text-xs text-slate-500">
                    {f.status === "pending" && `${(f.file.size / 1024).toFixed(1)} KB — Ready`}
                    {f.status === "parsing" && "Parsing..."}
                    {f.status === "parsed" && `${f.validRows} valid, ${f.invalidRows} invalid of ${f.totalRows} rows`}
                    {f.status === "importing" && "Importing..."}
                    {f.status === "done" && "Import complete"}
                    {f.status === "error" && f.errorMessage}
                  </p>
                </div>
                <div className="flex-shrink-0">
                  {f.status === "pending" && phase === "upload" && (
                    <button
                      onClick={() => removeFile(index)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                  {f.status === "parsing" && <Loader2 className="h-4 w-4 animate-spin text-brand-600" />}
                  {f.status === "parsed" && <Check className="h-4 w-4 text-emerald-600" />}
                  {f.status === "error" && <AlertCircle className="h-4 w-4 text-rose-600" />}
                  {f.status === "done" && <Check className="h-4 w-4 text-emerald-600" />}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Normalized Rows Preview (review phase) */}
      {phase === "review" && normResults.size > 0 && (
        <div className="card overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-4">
            <h4 className="text-base font-semibold text-slate-900">
              Normalized Row Preview
            </h4>
            <p className="mt-1 text-sm text-slate-500">
              {totalValid} valid rows ready to import • {totalInvalid} invalid rows will be skipped
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 font-medium">File</th>
                  <th className="px-3 py-2.5 font-medium">Row</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Enrollment</th>
                  <th className="px-3 py-2.5 font-medium">Student</th>
                  <th className="px-3 py-2.5 font-medium">Subject</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 font-medium">Time</th>
                  <th className="px-3 py-2.5 font-medium">Room</th>
                  <th className="px-3 py-2.5 font-medium">Bench</th>
                  <th className="px-3 py-2.5 font-medium">Dept</th>
                </tr>
              </thead>
              <tbody>
                {[...normResults.entries()].flatMap(([fileName, result]) =>
                  result.rows.slice(0, 20).map((row, idx) => (
                    <tr key={`${fileName}-${idx}`} className="border-t border-slate-100">
                      <td className="max-w-[120px] truncate px-3 py-2.5 text-slate-500">{fileName}</td>
                      <td className="px-3 py-2.5 text-slate-700">{row.source_row_number}</td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            row.validation_status === "valid"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {row.validation_status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{row.enrollment_no || "-"}</td>
                      <td className="px-3 py-2.5 text-slate-700">{row.student_name || "-"}</td>
                      <td className="px-3 py-2.5 text-slate-700">{row.subject_code || row.subject_name || "-"}</td>
                      <td className="px-3 py-2.5 text-slate-700">{row.exam_date || "-"}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-700">
                        {row.start_time && row.end_time ? `${row.start_time} - ${row.end_time}` : "-"}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{row.room_no || "-"}</td>
                      <td className="px-3 py-2.5 text-slate-700">{row.bench_no || "-"}</td>
                      <td className="px-3 py-2.5 text-slate-700">{row.department || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Import result */}
      {phase === "done" && importResult && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-emerald-700">Import Complete</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-emerald-50 p-4 text-center">
              <p className="text-2xl font-bold text-emerald-700">{importResult.students}</p>
              <p className="text-sm text-emerald-600">Students Upserted</p>
            </div>
            <div className="rounded-xl bg-blue-50 p-4 text-center">
              <p className="text-2xl font-bold text-blue-700">{importResult.timetable}</p>
              <p className="text-sm text-blue-600">Timetable Entries</p>
            </div>
            <div className="rounded-xl bg-violet-50 p-4 text-center">
              <p className="text-2xl font-bold text-violet-700">{importResult.seating}</p>
              <p className="text-sm text-violet-600">Seating Records</p>
            </div>
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3">
        {phase === "upload" && files.length > 0 && (
          <button className="btn-primary gap-2" onClick={handleParseAll}>
            <UploadCloud className="h-4 w-4" />
            Parse & Preview ({files.length} file{files.length > 1 ? "s" : ""})
          </button>
        )}
        {phase === "review" && totalValid > 0 && (
          <button className="btn-primary gap-2" onClick={handleConfirmImport}>
            <Check className="h-4 w-4" />
            Confirm Import ({totalValid} rows)
          </button>
        )}
        {phase === "importing" && (
          <button className="btn-primary gap-2" disabled>
            <Loader2 className="h-4 w-4 animate-spin" />
            Importing...
          </button>
        )}
        <button className="btn-secondary" onClick={handleReset}>
          Reset
        </button>
      </div>
    </div>
  );
}
