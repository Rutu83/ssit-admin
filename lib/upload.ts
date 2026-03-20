import Papa from "papaparse";
import * as XLSX from "xlsx";
import { supabase } from "@/lib/supabase/client";
import type {
  SeatingRow,
  StudentRow,
  TimetableRow,
  UploadErrorRow,
  UploadType
} from "@/lib/types";

const REQUIRED_COLUMNS: Record<UploadType, string[]> = {
  students: ["enrollment_no", "full_name"],
  timetable: [
    "session_title",
    "subject_code",
    "subject_name",
    "exam_date",
    "start_time",
    "end_time"
  ],
  seating: ["enrollment_no", "subject_code", "exam_date", "room_no", "bench_no"]
};

export async function parseUploadFile(file: File): Promise<Record<string, unknown>[]> {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension === "csv") {
    const text = await file.text();
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim()
    });
    return parsed.data;
  }

  if (extension === "xlsx" || extension === "xls") {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: "array" });
    const firstSheet = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheet];
    return XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: "" });
  }

  throw new Error("Only CSV, XLSX, and XLS files are supported.");
}

export function validateColumns(rows: Record<string, unknown>[], type: UploadType): string[] {
  if (!rows.length) return ["The uploaded file is empty."];
  const availableColumns = Object.keys(rows[0] ?? {});
  return REQUIRED_COLUMNS[type].filter((column) => !availableColumns.includes(column));
}

export function normalizeStudentRows(rows: Record<string, unknown>[]) {
  const validRows: StudentRow[] = [];
  const errors: UploadErrorRow[] = [];

  rows.forEach((row, index) => {
    const enrollment_no = String(row.enrollment_no ?? "").trim();
    const full_name = String(row.full_name ?? "").trim();

    if (!enrollment_no) {
      errors.push({ rowNumber: index + 2, field: "enrollment_no", message: "Enrollment number is required.", rawData: row });
      return;
    }

    if (!full_name) {
      errors.push({ rowNumber: index + 2, field: "full_name", message: "Student name is required.", rawData: row });
      return;
    }

    validRows.push({
      enrollment_no,
      full_name,
      department: String(row.department ?? "").trim() || undefined,
      program: String(row.program ?? "").trim() || undefined,
      semester: row.semester === "" || row.semester == null ? null : Number(row.semester),
      section: String(row.section ?? "").trim() || undefined,
      email: String(row.email ?? "").trim() || undefined,
      phone: String(row.phone ?? "").trim() || undefined
    });
  });

  return { validRows, errors };
}

export function normalizeTimetableRows(rows: Record<string, unknown>[]) {
  const validRows: TimetableRow[] = [];
  const errors: UploadErrorRow[] = [];

  rows.forEach((row, index) => {
    const session_title = String(row.session_title ?? "").trim();
    const subject_code = String(row.subject_code ?? "").trim();
    const subject_name = String(row.subject_name ?? "").trim();
    const exam_date = String(row.exam_date ?? "").trim();
    const start_time = String(row.start_time ?? "").trim();
    const end_time = String(row.end_time ?? "").trim();

    if (!session_title || !subject_code || !subject_name || !exam_date || !start_time || !end_time) {
      errors.push({
        rowNumber: index + 2,
        field: "required",
        message: "session_title, subject_code, subject_name, exam_date, start_time, and end_time are required.",
        rawData: row
      });
      return;
    }

    validRows.push({
      session_title,
      exam_type: String(row.exam_type ?? "mid_sem").trim() || "mid_sem",
      academic_year: String(row.academic_year ?? "").trim() || undefined,
      semester: row.semester === "" || row.semester == null ? null : Number(row.semester),
      subject_code,
      subject_name,
      exam_date,
      start_time,
      end_time,
      reporting_time: String(row.reporting_time ?? "").trim() || undefined,
      notes: String(row.notes ?? "").trim() || undefined
    });
  });

  return { validRows, errors };
}

export function normalizeSeatingRows(rows: Record<string, unknown>[]) {
  const validRows: SeatingRow[] = [];
  const errors: UploadErrorRow[] = [];
  const seenSeatKeys = new Set<string>();

  rows.forEach((row, index) => {
    const enrollment_no = String(row.enrollment_no ?? "").trim();
    const subject_code = String(row.subject_code ?? "").trim();
    const exam_date = String(row.exam_date ?? "").trim();
    const room_no = String(row.room_no ?? "").trim();
    const bench_no = String(row.bench_no ?? "").trim();
    const seat_no = String(row.seat_no ?? "1").trim() || "1";

    if (!enrollment_no || !subject_code || !exam_date || !room_no || !bench_no) {
      errors.push({
        rowNumber: index + 2,
        field: "required",
        message: "enrollment_no, subject_code, exam_date, room_no, and bench_no are required.",
        rawData: row
      });
      return;
    }

    const seatKey = `${subject_code}__${exam_date}__${room_no}__${bench_no}__${seat_no}`;
    if (seenSeatKeys.has(seatKey)) {
      errors.push({
        rowNumber: index + 2,
        field: "seat_no",
        message: "Duplicate seat found inside uploaded file.",
        rawData: row
      });
      return;
    }

    seenSeatKeys.add(seatKey);

    validRows.push({
      enrollment_no,
      subject_code,
      exam_date,
      room_no,
      block_no: String(row.block_no ?? "").trim() || undefined,
      bench_no,
      seat_no,
      building_name: String(row.building_name ?? "").trim() || undefined,
      floor_no: String(row.floor_no ?? "").trim() || undefined,
      remarks: String(row.remarks ?? "").trim() || undefined
    });
  });

  return { validRows, errors };
}

function chunkArray<T>(items: T[], chunkSize = 200): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

export async function createUploadBatch(uploadType: UploadType, fileName: string, totalRows: number) {
  const { data, error } = await supabase
    .from("upload_batches")
    .insert({
      upload_type: uploadType,
      file_name: fileName,
      total_rows: totalRows,
      status: "processing"
    })
    .select("id")
    .single();

  if (error) throw error;
  return data.id as string;
}

export async function finalizeUploadBatch(batchId: string, payload: {
  status: "completed" | "failed";
  successRows: number;
  failedRows: number;
}) {
  const { error } = await supabase
    .from("upload_batches")
    .update({
      status: payload.status,
      success_rows: payload.successRows,
      failed_rows: payload.failedRows
    })
    .eq("id", batchId);

  if (error) throw error;
}

export async function saveUploadErrors(batchId: string, errors: UploadErrorRow[]) {
  if (!errors.length) return;
  const rows = errors.map((err) => ({
    upload_batch_id: batchId,
    row_number: err.rowNumber,
    field_name: err.field,
    error_message: err.message,
    raw_data: err.rawData ?? null
  }));

  const chunks = chunkArray(rows, 200);
  for (const chunk of chunks) {
    const { error } = await supabase.from("upload_errors").insert(chunk);
    if (error) throw error;
  }
}

export async function uploadStudents(rows: StudentRow[]) {
  let affected = 0;
  for (const chunk of chunkArray(rows, 200)) {
    const { error } = await supabase
      .from("students")
      .upsert(chunk, { onConflict: "enrollment_no" });
    if (error) throw error;
    affected += chunk.length;
  }
  return affected;
}

export async function uploadTimetable(rows: TimetableRow[]) {
  const sessionMap = new Map<string, string>();

  for (const row of rows) {
    const key = `${row.session_title}__${row.exam_type ?? "mid_sem"}__${row.academic_year ?? ""}__${row.semester ?? ""}`;
    if (sessionMap.has(key)) continue;

    const { data: existingSession, error: selectError } = await supabase
      .from("exam_sessions")
      .select("id")
      .eq("title", row.session_title)
      .eq("exam_type", row.exam_type ?? "mid_sem")
      .eq("academic_year", row.academic_year ?? null)
      .eq("semester", row.semester ?? null)
      .limit(1)
      .maybeSingle();

    if (selectError) throw selectError;

    if (existingSession?.id) {
      sessionMap.set(key, existingSession.id as string);
      continue;
    }

    const { data: createdSession, error: insertError } = await supabase
      .from("exam_sessions")
      .insert({
        title: row.session_title,
        exam_type: row.exam_type ?? "mid_sem",
        academic_year: row.academic_year ?? null,
        semester: row.semester ?? null,
        is_published: false
      })
      .select("id")
      .single();

    if (insertError) throw insertError;
    sessionMap.set(key, createdSession.id as string);
  }

  const payload = rows.map((row) => {
    const key = `${row.session_title}__${row.exam_type ?? "mid_sem"}__${row.academic_year ?? ""}__${row.semester ?? ""}`;
    return {
      exam_session_id: sessionMap.get(key),
      subject_code: row.subject_code,
      subject_name: row.subject_name,
      exam_date: row.exam_date,
      start_time: row.start_time,
      end_time: row.end_time,
      reporting_time: row.reporting_time ?? null,
      notes: row.notes ?? null
    };
  });

  let affected = 0;
  for (const chunk of chunkArray(payload, 200)) {
    const { error } = await supabase
      .from("timetable_entries")
      .upsert(chunk, {
        onConflict: "exam_session_id,subject_code,exam_date,start_time"
      });
    if (error) throw error;
    affected += chunk.length;
  }

  return affected;
}

export async function uploadSeating(rows: SeatingRow[]) {
  const enrollmentNumbers = [...new Set(rows.map((row) => row.enrollment_no))];
  const subjectCodes = [...new Set(rows.map((row) => row.subject_code))];
  const examDates = [...new Set(rows.map((row) => row.exam_date))];

  const { data: students, error: studentError } = await supabase
    .from("students")
    .select("id, enrollment_no")
    .in("enrollment_no", enrollmentNumbers);
  if (studentError) throw studentError;

  const studentMap = new Map((students ?? []).map((item) => [item.enrollment_no, item.id]));

  const { data: timetableEntries, error: timetableError } = await supabase
    .from("timetable_entries")
    .select("id, subject_code, exam_date")
    .in("subject_code", subjectCodes)
    .in("exam_date", examDates);
  if (timetableError) throw timetableError;

  const timetableMap = new Map(
    (timetableEntries ?? []).map((item) => [`${item.subject_code}__${item.exam_date}`, item.id])
  );

  const errors: UploadErrorRow[] = [];
  const payload: Array<Record<string, unknown>> = [];

  rows.forEach((row, index) => {
    const studentId = studentMap.get(row.enrollment_no);
    if (!studentId) {
      errors.push({
        rowNumber: index + 2,
        field: "enrollment_no",
        message: `Student not found for enrollment_no: ${row.enrollment_no}`,
        rawData: row as unknown as Record<string, unknown>
      });
      return;
    }

    const timetableEntryId = timetableMap.get(`${row.subject_code}__${row.exam_date}`);
    if (!timetableEntryId) {
      errors.push({
        rowNumber: index + 2,
        field: "subject_code",
        message: `Timetable entry not found for ${row.subject_code} on ${row.exam_date}`,
        rawData: row as unknown as Record<string, unknown>
      });
      return;
    }

    payload.push({
      timetable_entry_id: timetableEntryId,
      student_id: studentId,
      room_no: row.room_no,
      block_no: row.block_no ?? null,
      bench_no: row.bench_no,
      seat_no: row.seat_no ?? "1",
      building_name: row.building_name ?? null,
      floor_no: row.floor_no ?? null,
      remarks: row.remarks ?? null
    });
  });

  let affected = 0;
  for (const chunk of chunkArray(payload, 200)) {
    const { error } = await supabase
      .from("seating_arrangements")
      .upsert(chunk, { onConflict: "timetable_entry_id,student_id" });
    if (error) throw error;
    affected += chunk.length;
  }

  return { affected, errors };
}
