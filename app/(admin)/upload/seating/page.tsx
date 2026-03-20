import { Topbar } from "@/components/Topbar";
import { UploadPanel } from "@/components/UploadPanel";

export default function UploadSeatingPage() {
  return (
    <div>
      <Topbar
        title="Upload Seating Arrangement"
        subtitle="Upload student seating for each exam paper. Students and timetable records must already exist."
      />
      <UploadPanel
        type="seating"
        title="Seating Arrangement Upload"
        description="This page matches enrollment number and subject/date to create seating records. It also checks duplicate seats inside the uploaded file."
        expectedColumns={[
          "enrollment_no",
          "subject_code",
          "exam_date",
          "room_no",
          "block_no",
          "bench_no",
          "seat_no",
          "building_name",
          "floor_no",
          "remarks"
        ]}
        samplePath="/samples/seating_sample.csv"
      />
    </div>
  );
}
