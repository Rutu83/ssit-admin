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
  admin_overrides?: AdminOverrides | null;
};

// ===== New types for 3-layer architecture =====

export type AdminOverrides = {
  department?: string;
  semester?: number;
  exam_date?: string;
  session_title?: string;
  academic_year?: string;
};

export type RawUpload = {
  id: string;
  upload_batch_id: string;
  file_name: string;
  file_size_bytes: number | null;
  file_type: string | null;
  parser_type: string;
  detected_department: string | null;
  detected_semester: number | null;
  detected_exam_date: string | null;
  admin_override_department: string | null;
  admin_override_semester: number | null;
  admin_override_exam_date: string | null;
  admin_override_session_title: string | null;
  admin_override_academic_year: string | null;
  status: string;
  total_rows: number;
  parsed_rows: number;
  error_log: unknown;
  created_at: string;
};

export type NormalizedRowDB = {
  id: string;
  raw_upload_id: string;
  source_row_number: number | null;
  department: string | null;
  program: string | null;
  semester: number | null;
  exam_date: string | null;
  start_time: string | null;
  end_time: string | null;
  subject_name: string | null;
  subject_code: string | null;
  enrollment_no: string | null;
  student_name: string | null;
  room_no: string | null;
  block_no: string | null;
  bench_no: string | null;
  seat_no: string | null;
  remarks: string | null;
  validation_status: string;
  validation_errors: unknown;
  created_at: string;
};

export type SmartUploadFileStatus = {
  file: File;
  fileName: string;
  status: "pending" | "parsing" | "parsed" | "importing" | "done" | "error";
  totalRows: number;
  validRows: number;
  invalidRows: number;
  errorMessage?: string;
  rawUploadId?: string;
};
