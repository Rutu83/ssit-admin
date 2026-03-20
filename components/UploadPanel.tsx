"use client";

import { useMemo, useState } from "react";
import { FileSpreadsheet, Loader2, UploadCloud } from "lucide-react";
import {
  createUploadBatch,
  finalizeUploadBatch,
  normalizeSeatingRows,
  normalizeStudentRows,
  normalizeTimetableRows,
  parseUploadFile,
  saveUploadErrors,
  uploadSeating,
  uploadStudents,
  uploadTimetable,
  validateColumns
} from "@/lib/upload";
import type { UploadErrorRow, UploadType } from "@/lib/types";

type UploadPanelProps = {
  type: UploadType;
  title: string;
  description: string;
  expectedColumns: string[];
  samplePath: string;
};

export function UploadPanel({ type, title, description, expectedColumns, samplePath }: UploadPanelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<Record<string, unknown>[]>([]);
  const [errors, setErrors] = useState<UploadErrorRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const fileInfo = useMemo(() => {
    if (!file) return null;
    return `${file.name} • ${(file.size / 1024).toFixed(1)} KB`;
  }, [file]);

  async function handleFileChange(selectedFile: File | null) {
    setMessage(null);
    setErrors([]);
    setPreviewRows([]);
    setFile(selectedFile);

    if (!selectedFile) return;

    try {
      const rows = await parseUploadFile(selectedFile);
      const missingColumns = validateColumns(rows, type);
      if (missingColumns.length) {
        setErrors(
          missingColumns.map((column) => ({
            rowNumber: 1,
            field: column,
            message: `Missing required column: ${column}`
          }))
        );
      }
      setPreviewRows(rows.slice(0, 10));
    } catch (error) {
      setErrors([
        {
          rowNumber: 0,
          field: "file",
          message: error instanceof Error ? error.message : "Unable to parse file."
        }
      ]);
    }
  }

  async function handleUpload() {
    if (!file) {
      setErrors([{ rowNumber: 0, field: "file", message: "Please choose a file first." }]);
      return;
    }

    setIsUploading(true);
    setErrors([]);
    setMessage(null);

    try {
      const rawRows = await parseUploadFile(file);
      const missingColumns = validateColumns(rawRows, type);
      if (missingColumns.length) {
        throw new Error(`Missing required columns: ${missingColumns.join(", ")}`);
      }

      const batchId = await createUploadBatch(type, file.name, rawRows.length);
      let validationErrors: UploadErrorRow[] = [];
      let successRows = 0;

      if (type === "students") {
        const normalized = normalizeStudentRows(rawRows);
        validationErrors = normalized.errors;
        if (normalized.validRows.length) {
          successRows = await uploadStudents(normalized.validRows);
        }
      }

      if (type === "timetable") {
        const normalized = normalizeTimetableRows(rawRows);
        validationErrors = normalized.errors;
        if (normalized.validRows.length) {
          successRows = await uploadTimetable(normalized.validRows);
        }
      }

      if (type === "seating") {
        const normalized = normalizeSeatingRows(rawRows);
        validationErrors = normalized.errors;
        if (normalized.validRows.length) {
          const result = await uploadSeating(normalized.validRows);
          successRows = result.affected;
          validationErrors = [...validationErrors, ...result.errors];
        }
      }

      await saveUploadErrors(batchId, validationErrors);
      await finalizeUploadBatch(batchId, {
        status: validationErrors.length && successRows === 0 ? "failed" : "completed",
        successRows,
        failedRows: validationErrors.length
      });

      setErrors(validationErrors.slice(0, 20));
      setMessage(`Upload finished. Success rows: ${successRows}. Failed rows: ${validationErrors.length}.`);
    } catch (error) {
      setErrors([
        {
          rowNumber: 0,
          field: "upload",
          message: error instanceof Error ? error.message : "Upload failed."
        }
      ]);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
          </div>
          <a href={samplePath} download className="btn-secondary whitespace-nowrap">
            Download Sample CSV
          </a>
        </div>

        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6">
          <div className="flex flex-col items-center justify-center gap-4 text-center">
            <div className="rounded-full bg-white p-4 shadow-sm">
              <UploadCloud className="h-6 w-6 text-brand-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-900">Upload CSV or Excel file</p>
              <p className="mt-1 text-xs text-slate-500">CSV, XLSX, XLS • Max size depends on your browser and network</p>
            </div>
            <label className="btn-primary cursor-pointer">
              Choose File
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </div>

        {fileInfo ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              {fileInfo}
            </div>
          </div>
        ) : null}

        <div className="mt-6">
          <p className="text-sm font-semibold text-slate-900">Expected Columns</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {expectedColumns.map((column) => (
              <span key={column} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {column}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn-primary gap-2" onClick={handleUpload} disabled={isUploading}>
            {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {isUploading ? "Uploading..." : `Upload ${type.charAt(0).toUpperCase() + type.slice(1)}`}
          </button>
          <button className="btn-secondary" onClick={() => handleFileChange(null)} disabled={isUploading}>
            Reset
          </button>
        </div>

        {message ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {message}
          </div>
        ) : null}

        {errors.length ? (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-sm font-semibold text-rose-700">Validation / Upload Errors</p>
            <div className="mt-3 max-h-72 space-y-2 overflow-auto text-sm text-rose-700">
              {errors.map((error, index) => (
                <div key={`${error.rowNumber}-${index}`} className="rounded-xl bg-white px-3 py-2">
                  Row {error.rowNumber} • {error.field} • {error.message}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h4 className="text-base font-semibold text-slate-900">Preview (first 10 rows)</h4>
        </div>
        <div className="overflow-x-auto">
          {previewRows.length ? (
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  {Object.keys(previewRows[0]).map((key) => (
                    <th key={key} className="whitespace-nowrap px-4 py-3 font-medium">{key}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row, index) => (
                  <tr key={index} className="border-t border-slate-100">
                    {Object.keys(previewRows[0]).map((key) => (
                      <td key={`${index}-${key}`} className="whitespace-nowrap px-4 py-3 text-slate-700">
                        {String(row[key] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="px-6 py-12 text-center text-sm text-slate-500">Upload a file to preview rows here.</div>
          )}
        </div>
      </div>
    </div>
  );
}
