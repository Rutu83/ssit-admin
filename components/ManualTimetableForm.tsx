"use client";

import { useState } from "react";
import { Loader2, Plus, ListPlus, CheckCircle2, Trash2 } from "lucide-react";
import { uploadTimetable } from "@/lib/upload";
import type { TimetableRow } from "@/lib/types";

export function ManualTimetableForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Common session details
  const [sessionData, setSessionData] = useState({
    session_title: "",
    exam_type: "mid_sem",
    academic_year: new Date().getFullYear().toString(),
    semester: 1 as number | null,
  });

  // Array of subject entries
  const [subjects, setSubjects] = useState([
    {
      subject_code: "",
      subject_name: "",
      exam_date: "",
      start_time: "",
      end_time: "",
      reporting_time: "",
      notes: "",
    },
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      // Build the array of rows to upload
      const rowsToUpload: TimetableRow[] = subjects.map((subj) => ({
        ...sessionData,
        ...subj,
      }));

      await uploadTimetable(rowsToUpload);
      setSuccess(true);
      
      // Reset subjects but keep 1 empty row and the session details for quick consecutive entry
      setSubjects([
        {
          subject_code: "",
          subject_name: "",
          exam_date: "",
          start_time: "",
          end_time: "",
          reporting_time: "",
          notes: "",
        },
      ]);
      
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to add timetable entries.");
    } finally {
      setLoading(false);
    }
  };

  const handleSessionChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setSessionData((prev) => ({
      ...prev,
      [name]: name === "semester" ? (value ? parseInt(value) : null) : value,
    }));
  };

  const handleSubjectChange = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;
    setSubjects((prev) => {
      const newSubjects = [...prev];
      newSubjects[index] = { ...newSubjects[index], [name]: value };
      return newSubjects;
    });
  };

  const addSubjectRow = () => {
    setSubjects((prev) => [
      ...prev,
      {
        subject_code: "",
        subject_name: "",
        exam_date: "",
        start_time: "",
        end_time: "",
        reporting_time: "",
        notes: "",
      },
    ]);
  };

  const removeSubjectRow = (index: number) => {
    if (subjects.length > 1) {
      setSubjects((prev) => prev.filter((_, i) => i !== index));
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
          <ListPlus className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Manual Entry Form</h2>
          <p className="text-sm text-slate-500">
            Add a single exam session and one or more timetable entries.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Session Details */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 rounded-xl bg-slate-50 p-4 border border-slate-100">
          <div className="col-span-1 md:col-span-2 lg:col-span-4 pb-2">
            <h3 className="text-sm font-semibold text-slate-700">Exam Session Details</h3>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Session Title *</label>
            <input
              required
              name="session_title"
              value={sessionData.session_title}
              onChange={handleSessionChange}
              placeholder="e.g. Winter 2026 Mid Sem"
              className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Exam Type</label>
            <select
              name="exam_type"
              value={sessionData.exam_type}
              onChange={handleSessionChange}
              className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="mid_sem">Mid Semester</option>
              <option value="end_sem">End Semester</option>
              <option value="remedial">Remedial</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Academic Year</label>
            <input
              name="academic_year"
              value={sessionData.academic_year}
              onChange={handleSessionChange}
              placeholder="e.g. 2025-26"
              className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Semester</label>
            <input
              type="number"
              name="semester"
              value={sessionData.semester || ""}
              onChange={handleSessionChange}
              placeholder="e.g. 2"
              className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
        </div>

        {/* Dynamic Subject Details */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-semibold text-slate-700">Subject & Timing Details</h3>
            <button
              type="button"
              onClick={addSubjectRow}
              className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              <Plus className="h-4 w-4" /> Add Subject
            </button>
          </div>

          {subjects.map((subject, index) => (
            <div key={index} className="relative grid gap-4 md:grid-cols-2 lg:grid-cols-4 rounded-xl border border-slate-200 p-4 pt-6 group transition-colors hover:border-brand-200">
              {subjects.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSubjectRow(index)}
                  className="absolute right-2 top-2 rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Remove Subject"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              
              <div className="absolute left-2 top-2 rounded-full bg-slate-100 px-2 flex items-center justify-center text-[10px] font-bold text-slate-500">
                #{index + 1}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Subject Code *</label>
                <input
                  required
                  name="subject_code"
                  value={subject.subject_code}
                  onChange={(e) => handleSubjectChange(index, e)}
                  placeholder="e.g. BE01R00111"
                  className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Subject Name *</label>
                <input
                  required
                  name="subject_name"
                  value={subject.subject_name}
                  onChange={(e) => handleSubjectChange(index, e)}
                  placeholder="e.g. Basic Electronics"
                  className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Exam Date *</label>
                <input
                  required
                  type="date"
                  name="exam_date"
                  value={subject.exam_date}
                  onChange={(e) => handleSubjectChange(index, e)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Start Time *</label>
                <input
                  required
                  type="time"
                  name="start_time"
                  value={subject.start_time}
                  onChange={(e) => handleSubjectChange(index, e)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">End Time *</label>
                <input
                  required
                  type="time"
                  name="end_time"
                  value={subject.end_time}
                  onChange={(e) => handleSubjectChange(index, e)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Reporting Time</label>
                <input
                  type="time"
                  name="reporting_time"
                  value={subject.reporting_time}
                  onChange={(e) => handleSubjectChange(index, e)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Notes (Optional)</label>
                <input
                  name="notes"
                  value={subject.notes || ""}
                  onChange={(e) => handleSubjectChange(index, e)}
                  placeholder="e.g. Bring calculators"
                  className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Error / Success Messages */}
        {error && (
          <div className="rounded-md bg-rose-50 p-3 text-sm text-rose-600 border border-rose-100">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-600 border border-emerald-100 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Saved successfully! {subjects.length} subject(s) added to the timetable.
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={addSubjectRow}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Another Subject
          </button>
          
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-700 disabled:opacity-50 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {loading ? "Saving..." : `Save ${subjects.length} Entry${subjects.length > 1 ? 's' : ''}`}
          </button>
        </div>
      </form>
    </div>
  );
}
