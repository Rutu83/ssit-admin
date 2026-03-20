import { Topbar } from "@/components/Topbar";
import { UploadPanel } from "@/components/UploadPanel";

export default function UploadTimetablePage() {
  return (
    <div>
      <Topbar
        title="Upload Timetable"
        subtitle="Upload subject-wise exam schedule. Sessions will be created automatically if they do not already exist."
      />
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
    </div>
  );
}
