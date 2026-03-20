"use client";

import { useState } from "react";
import { Topbar } from "@/components/Topbar";
import { UploadPanel } from "@/components/UploadPanel";
import { ManualTimetableForm } from "@/components/ManualTimetableForm";

export default function UploadTimetablePage() {
  const [activeTab, setActiveTab] = useState<"bulk" | "manual">("bulk");

  return (
    <div>
      <Topbar
        title="Upload Timetable"
        subtitle="Manage subject-wise exam schedule. Sessions will be created automatically if they do not already exist."
      />
      
      <div className="px-6 py-6 max-w-5xl mx-auto">
        {/* Tabs */}
        <div className="mb-6 flex space-x-1 rounded-xl bg-slate-100 p-1 w-full max-w-md">
          <button
            onClick={() => setActiveTab("bulk")}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "bulk"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            CSV / Excel Upload
          </button>
          <button
            onClick={() => setActiveTab("manual")}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "manual"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Manual Entry
          </button>
        </div>

        {/* Content */}
        {activeTab === "bulk" ? (
          <UploadPanel
            type="timetable"
            title="Timetable Upload"
            description="Upload exam dates and subject schedule. This page creates or reuses exam sessions and then inserts timetable entries."
            expectedColumns={[
              "session_title",
              "exam_type",
              "academic_year",
              "semester",
              "subject_code",
              "subject_name",
              "exam_date",
              "start_time",
              "end_time",
              "reporting_time",
              "notes"
            ]}
            samplePath="/samples/timetable_sample.csv"
          />
        ) : (
          <ManualTimetableForm />
        )}
      </div>
    </div>
  );
}
