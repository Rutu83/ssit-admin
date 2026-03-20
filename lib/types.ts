export type UploadType = "students" | "timetable" | "seating";

export type StudentRow = {
  enrollment_no: string;
  full_name: string;
  department?: string;
  program?: string;
  semester?: number | null;
  section?: string;
  email?: string;
  phone?: string;
};

export type TimetableRow = {
  session_title: string;
  exam_type?: string;
  academic_year?: string;
  semester?: number | null;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  reporting_time?: string;
  notes?: string;
};

export type SeatingRow = {
  enrollment_no: string;
  subject_code: string;
  exam_date: string;
  room_no: string;
  block_no?: string;
  bench_no: string;
  seat_no?: string;
  building_name?: string;
  floor_no?: string;
  remarks?: string;
};

export type UploadErrorRow = {
  rowNumber: number;
  field: string;
  message: string;
  rawData?: Record<string, unknown>;
};

export type UploadBatch = {
  id: string;
  upload_type: UploadType;
  file_name: string | null;
  status: string;
  total_rows: number;
  success_rows: number;
  failed_rows: number;
  created_at: string;
};
