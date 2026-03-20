/**
 * Main orchestrator: converts raw parsed rows into canonical normalized rows.
 * Applies column mapping, metadata extraction, time parsing, date parsing, and admin overrides.
 */

import { buildColumnMapping, applyMapping, type ColumnMapping } from "./columnMapper";
import { extractMetadataFromFilename } from "./metadataExtractor";
import { parseTimingString, normalizeTimeString } from "./timeParser";

export interface AdminOverrides {
  department?: string;
  semester?: number;
  exam_date?: string;
  session_title?: string;
  academic_year?: string;
}

export interface NormalizedRow {
  source_row_number: number;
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
  validation_status: "valid" | "invalid";
  validation_errors: string[];
}

export interface NormalizationResult {
  rows: NormalizedRow[];
  columnMapping: ColumnMapping;
  detectedDepartment: string | null;
  detectedSemester: number | null;
  totalRows: number;
  validRows: number;
  invalidRows: number;
}

/**
 * Normalize a date string from various formats into ISO YYYY-MM-DD.
 * Handles:
 *   "1/4/2026"     (d/m/yyyy)
 *   "24/03/2026"   (dd/mm/yyyy)
 *   "27-03-2026"   (dd-mm-yyyy)
 *   "2026-03-27"   (already ISO)
 *   "03/24/2026"   ambiguous — we assume DD/MM/YYYY if day ≤ 12, else MM/DD/YYYY
 */
function normalizeDateString(dateStr: string): string | null {
  if (!dateStr) return null;
  const cleaned = dateStr.trim();

  // Already ISO: YYYY-MM-DD
  const isoMatch = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY (most common in Indian exam sheets)
  const dmyMatch = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const first = parseInt(dmyMatch[1], 10);
    const second = parseInt(dmyMatch[2], 10);
    const year = parseInt(dmyMatch[3], 10);

    // If first > 12, it must be the day (DD/MM/YYYY)
    if (first > 12) {
      return `${year}-${String(second).padStart(2, "0")}-${String(first).padStart(2, "0")}`;
    }
    // If second > 12, it must be the day, so first is month (MM/DD/YYYY)
    if (second > 12) {
      return `${year}-${String(first).padStart(2, "0")}-${String(second).padStart(2, "0")}`;
    }
    // Both ≤ 12: assume DD/MM/YYYY (Indian convention)
    return `${year}-${String(second).padStart(2, "0")}-${String(first).padStart(2, "0")}`;
  }

  return null;
}

/**
 * Normalize an array of raw parsed rows into canonical format.
 */
export function normalizeRows(
  rawRows: Record<string, unknown>[],
  fileName: string,
  overrides: AdminOverrides = {}
): NormalizationResult {
  if (!rawRows.length) {
    return {
      rows: [],
      columnMapping: {},
      detectedDepartment: null,
      detectedSemester: null,
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
    };
  }

  // Step 1: Build column mapping from headers
  const headers = Object.keys(rawRows[0]);
  const columnMapping = buildColumnMapping(headers);

  // Step 2: Extract metadata from filename
  const fileMeta = extractMetadataFromFilename(fileName);

  const result: NormalizedRow[] = [];
  let validCount = 0;
  let invalidCount = 0;

  for (let i = 0; i < rawRows.length; i++) {
    const raw = rawRows[i];
    const mapped = applyMapping(raw, columnMapping);
    const errors: string[] = [];

    // Step 3: Handle timing field (split if combined)
    let startTime = mapped.start_time || null;
    let endTime = mapped.end_time || null;

    if (!startTime && !endTime && mapped.timing) {
      const parsed = parseTimingString(mapped.timing);
      if (parsed) {
        startTime = parsed.start_time;
        endTime = parsed.end_time;
      } else {
        errors.push(`Could not parse timing: "${mapped.timing}"`);
      }
    }

    // Normalize standalone time strings
    if (startTime) startTime = normalizeTimeString(startTime);
    if (endTime) endTime = normalizeTimeString(endTime);

    // Step 4: Resolve department (row → filename → admin override)
    let department = mapped.department || null;
    if (!department) department = fileMeta.department;
    if (overrides.department) department = overrides.department;

    // Step 5: Resolve semester (row → filename → admin override)
    let semester: number | null = null;
    if (mapped.semester) {
      const parsed = parseInt(mapped.semester, 10);
      if (!isNaN(parsed)) semester = parsed;
    }
    if (semester === null) semester = fileMeta.semester;
    if (overrides.semester) semester = overrides.semester;

    // Step 6: Resolve exam_date (row → admin override) + normalize to ISO
    let examDate: string | null = null;
    if (mapped.exam_date) {
      examDate = normalizeDateString(mapped.exam_date);
      if (!examDate) {
        errors.push(`Could not parse date: "${mapped.exam_date}"`);
      }
    }
    if (overrides.exam_date) {
      const overrideDate = normalizeDateString(overrides.exam_date);
      if (overrideDate) examDate = overrideDate;
      else examDate = overrides.exam_date; // assume already valid if from date input
    }

    // Step 7: Resolve student name (student_name or full_name)
    const studentName = mapped.student_name || mapped.full_name || null;

    // Step 8: Resolve enrollment number
    const enrollmentNo = mapped.enrollment_no || null;

    // Step 9: Validation
    if (!enrollmentNo) {
      errors.push("Enrollment number is required");
    }

    const row: NormalizedRow = {
      source_row_number: i + 2, // +2 because 1-indexed and header row
      department,
      program: mapped.program || null,
      semester,
      exam_date: examDate,
      start_time: startTime,
      end_time: endTime,
      subject_name: mapped.subject_name || null,
      subject_code: mapped.subject_code || null,
      enrollment_no: enrollmentNo,
      student_name: studentName,
      room_no: mapped.room_no || null,
      block_no: mapped.block_no || null,
      bench_no: mapped.bench_no || null,
      seat_no: mapped.seat_no || "1",
      remarks: mapped.remarks || null,
      validation_status: errors.length > 0 ? "invalid" : "valid",
      validation_errors: errors,
    };

    if (errors.length > 0) {
      invalidCount++;
    } else {
      validCount++;
    }

    result.push(row);
  }

  return {
    rows: result,
    columnMapping,
    detectedDepartment: fileMeta.department,
    detectedSemester: fileMeta.semester,
    totalRows: rawRows.length,
    validRows: validCount,
    invalidRows: invalidCount,
  };
}
