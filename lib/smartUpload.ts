/**
 * Smart Upload Pipeline — Layer 1 → Layer 2 → Layer 3
 * Handles multi-file batch uploads with parsing, normalization, and import.
 */

import { supabase } from "@/lib/supabase/client";
import { parseUploadFile } from "@/lib/upload";
import { normalizeRows, type AdminOverrides } from "@/lib/parsers/normalizer";
import type { NormalizedRow } from "@/lib/parsers/normalizer";

// ─── Helpers ───────────────────────────────────────────────

function chunkArray<T>(items: T[], size = 200): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

function fileExtension(name: string): string {
  return (name.split(".").pop() ?? "").toLowerCase();
}

// ─── Layer 1: Create batch + raw upload records ────────────

export async function createSmartBatch(
  files: File[],
  overrides: AdminOverrides
): Promise<string> {
  const { data, error } = await supabase
    .from("upload_batches")
    .insert({
      upload_type: "seating", // smart uploads are multi-purpose
      file_name: files.map((f) => f.name).join(", "),
      total_rows: 0,
      status: "processing",
      admin_overrides: overrides,
    })
    .select("id")
    .single();

  if (error) throw error;
  return data.id as string;
}

export async function createRawUpload(
  batchId: string,
  file: File,
  overrides: AdminOverrides
): Promise<string> {
  const { data, error } = await supabase
    .from("raw_uploads")
    .insert({
      upload_batch_id: batchId,
      file_name: file.name,
      file_size_bytes: file.size,
      file_type: fileExtension(file.name),
      admin_override_department: overrides.department || null,
      admin_override_semester: overrides.semester || null,
      admin_override_exam_date: overrides.exam_date || null,
      admin_override_session_title: overrides.session_title || null,
      admin_override_academic_year: overrides.academic_year || null,
      status: "parsing",
    })
    .select("id")
    .single();

  if (error) throw error;
  return data.id as string;
}

// ─── Layer 2: Parse + Normalize + Store ────────────────────

export async function parseAndNormalize(
  file: File,
  rawUploadId: string,
  overrides: AdminOverrides
) {
  // Parse the file
  const rawRows = await parseUploadFile(file);

  // Normalize with column mapping + metadata extraction
  const result = normalizeRows(rawRows, file.name, overrides);

  // Update raw_upload with detected metadata
  await supabase
    .from("raw_uploads")
    .update({
      detected_department: result.detectedDepartment,
      detected_semester: result.detectedSemester,
      total_rows: result.totalRows,
      parsed_rows: result.validRows,
      status: "parsed",
    })
    .eq("id", rawUploadId);

  // Insert normalized rows into DB
  if (result.rows.length > 0) {
    const dbRows = result.rows.map((row) => ({
      raw_upload_id: rawUploadId,
      source_row_number: row.source_row_number,
      department: row.department,
      program: row.program,
      semester: row.semester,
      exam_date: row.exam_date,
      start_time: row.start_time,
      end_time: row.end_time,
      subject_name: row.subject_name,
      subject_code: row.subject_code,
      enrollment_no: row.enrollment_no,
      student_name: row.student_name,
      room_no: row.room_no,
      block_no: row.block_no,
      bench_no: row.bench_no,
      seat_no: row.seat_no,
      remarks: row.remarks,
      validation_status: row.validation_status,
      validation_errors: row.validation_errors.length > 0 ? row.validation_errors : null,
    }));

    for (const chunk of chunkArray(dbRows, 200)) {
      const { error } = await supabase.from("normalized_rows").insert(chunk);
      if (error) throw error;
    }
  }

  return result;
}

// ─── Layer 3: Import normalized rows into final tables ─────

export async function importNormalizedRows(batchId: string, overrides: AdminOverrides) {
  // Fetch all valid normalized rows for this batch
  const { data: rawUploads } = await supabase
    .from("raw_uploads")
    .select("id")
    .eq("upload_batch_id", batchId);

  if (!rawUploads || rawUploads.length === 0) return { students: 0, timetable: 0, seating: 0 };

  const rawUploadIds = rawUploads.map((r) => r.id);

  const { data: rows, error: fetchError } = await supabase
    .from("normalized_rows")
    .select("*")
    .in("raw_upload_id", rawUploadIds)
    .eq("validation_status", "valid");

  if (fetchError) throw fetchError;
  if (!rows || rows.length === 0) return { students: 0, timetable: 0, seating: 0 };

  const typedRows = rows as NormalizedRowDBRow[];

  // ── Step 1: Upsert students ──
  const studentMap = new Map<string, { enrollment_no: string; student_name: string | null; department: string | null; program: string | null; semester: number | null }>();
  for (const row of typedRows) {
    if (row.enrollment_no && !studentMap.has(row.enrollment_no)) {
      studentMap.set(row.enrollment_no, {
        enrollment_no: row.enrollment_no,
        student_name: row.student_name,
        department: row.department,
        program: row.program,
        semester: row.semester,
      });
    }
  }

  let studentsUpserted = 0;
  if (studentMap.size > 0) {
    const studentPayload = [...studentMap.values()].map((s) => ({
      enrollment_no: s.enrollment_no,
      full_name: s.student_name || "Unknown",
      department: s.department || null,
      program: s.program || null,
      semester: s.semester,
    }));

    for (const chunk of chunkArray(studentPayload, 200)) {
      const { error } = await supabase
        .from("students")
        .upsert(chunk, { onConflict: "enrollment_no" });
      if (error) throw error;
      studentsUpserted += chunk.length;
    }
  }

  // ── Step 2: Create/find exam session ──
  const sessionTitle = overrides.session_title || "Auto-generated Session";
  const examType = "mid_sem";
  const academicYear = overrides.academic_year || null;

  let sessionId: string;
  const { data: existingSession } = await supabase
    .from("exam_sessions")
    .select("id")
    .eq("title", sessionTitle)
    .eq("exam_type", examType)
    .limit(1)
    .maybeSingle();

  if (existingSession?.id) {
    sessionId = existingSession.id;
  } else {
    const { data: newSession, error: sessionError } = await supabase
      .from("exam_sessions")
      .insert({
        title: sessionTitle,
        exam_type: examType,
        academic_year: academicYear,
        semester: overrides.semester || null,
        is_published: false,
      })
      .select("id")
      .single();
    if (sessionError) throw sessionError;
    sessionId = newSession.id;
  }

  // ── Step 3: Upsert timetable entries (merge logic) ──
  // Group rows by unique exam combination
  const timetableKeys = new Map<string, { subject_code: string; subject_name: string; exam_date: string; start_time: string; end_time: string }>();
  for (const row of typedRows) {
    if (row.subject_code && row.exam_date && row.start_time && row.end_time) {
      const key = `${row.subject_code}__${row.exam_date}__${row.start_time}`;
      if (!timetableKeys.has(key)) {
        timetableKeys.set(key, {
          subject_code: row.subject_code,
          subject_name: row.subject_name || row.subject_code,
          exam_date: row.exam_date,
          start_time: row.start_time,
          end_time: row.end_time,
        });
      }
    }
  }

  let timetableUpserted = 0;
  const timetableIdMap = new Map<string, string>();

  for (const [key, entry] of timetableKeys) {
    // Try to find existing entry (merge logic)
    const { data: existing } = await supabase
      .from("timetable_entries")
      .select("id")
      .eq("exam_session_id", sessionId)
      .eq("subject_code", entry.subject_code)
      .eq("exam_date", entry.exam_date)
      .eq("start_time", entry.start_time)
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      timetableIdMap.set(key, existing.id);
    } else {
      const { data: created, error: createError } = await supabase
        .from("timetable_entries")
        .insert({
          exam_session_id: sessionId,
          subject_code: entry.subject_code,
          subject_name: entry.subject_name,
          exam_date: entry.exam_date,
          start_time: entry.start_time,
          end_time: entry.end_time,
        })
        .select("id")
        .single();
      if (createError) throw createError;
      timetableIdMap.set(key, created.id);
      timetableUpserted++;
    }
  }

  // ── Step 4: Fetch student IDs for seating ──
  const enrollmentNos = [...new Set(typedRows.map((r) => r.enrollment_no).filter(Boolean))] as string[];
  const { data: studentsData } = await supabase
    .from("students")
    .select("id, enrollment_no")
    .in("enrollment_no", enrollmentNos);

  const studentIdMap = new Map((studentsData ?? []).map((s) => [s.enrollment_no, s.id]));

  // ── Step 5: Create seating arrangements ──
  const seatingMap = new Map<string, Record<string, unknown>>();
  for (const row of typedRows) {
    if (!row.enrollment_no || !row.subject_code || !row.exam_date || !row.start_time || !row.end_time) continue;
    if (!row.room_no && !row.bench_no) continue;

    const ttKey = `${row.subject_code}__${row.exam_date}__${row.start_time}`;
    const timetableEntryId = timetableIdMap.get(ttKey);
    const studentId = studentIdMap.get(row.enrollment_no);

    if (!timetableEntryId || !studentId) continue;

    const seatingKey = `${timetableEntryId}__${studentId}`;
    if (!seatingMap.has(seatingKey)) {
      seatingMap.set(seatingKey, {
        timetable_entry_id: timetableEntryId,
        student_id: studentId,
        room_no: row.room_no || "",
        block_no: row.block_no || null,
        bench_no: row.bench_no || "",
        seat_no: row.seat_no || "1",
        remarks: row.remarks || null,
      });
    }
  }
  
  const seatingPayload = Array.from(seatingMap.values());

  let seatingUpserted = 0;
  for (const chunk of chunkArray(seatingPayload, 200)) {
    const { error } = await supabase
      .from("seating_arrangements")
      .upsert(chunk, { onConflict: "timetable_entry_id,student_id" });
    if (error) throw error;
    seatingUpserted += chunk.length;
  }

  // ── Step 6: Mark normalized rows as imported ──
  for (const rawUploadId of rawUploadIds) {
    await supabase
      .from("normalized_rows")
      .update({ validation_status: "imported" })
      .eq("raw_upload_id", rawUploadId)
      .eq("validation_status", "valid");
  }

  // ── Step 7: Update batch status ──
  await supabase
    .from("upload_batches")
    .update({
      status: "completed",
      success_rows: typedRows.length,
      total_rows: typedRows.length,
    })
    .eq("id", batchId);

  return {
    students: studentsUpserted,
    timetable: timetableUpserted,
    seating: seatingUpserted,
  };
}

// Internal type for DB rows
interface NormalizedRowDBRow {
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
}
