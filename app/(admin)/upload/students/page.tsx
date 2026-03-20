import { Topbar } from "@/components/Topbar";
import { UploadPanel } from "@/components/UploadPanel";

export default function UploadStudentsPage() {
  return (
    <div>
      <Topbar
        title="Upload Students"
        subtitle="Upload the student master file using CSV or Excel. Required fields are enrollment number and full name."
      />
      <UploadPanel
        type="students"
        title="Student Master Upload"
        description="Use this page to upload or update the student master. Existing records are upserted using enrollment number."
        expectedColumns={[
          "enrollment_no",
          "full_name",
          "department",
          "program",
          "semester",
          "section",
          "email",
          "phone"
        ]}
        samplePath="/samples/students_sample.csv"
      />
    </div>
  );
}
