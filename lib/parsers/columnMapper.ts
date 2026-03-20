/**
 * Fuzzy column header mapping.
 * Maps varied column headers from uploaded files to canonical field names.
 */

export type CanonicalField =
  | "enrollment_no"
  | "student_name"
  | "room_no"
  | "block_no"
  | "bench_no"
  | "seat_no"
  | "exam_date"
  | "timing"
  | "start_time"
  | "end_time"
  | "subject_name"
  | "subject_code"
  | "department"
  | "program"
  | "semester"
  | "section"
  | "remarks"
  | "building_name"
  | "floor_no"
  | "session_title"
  | "exam_type"
  | "academic_year"
  | "reporting_time"
  | "notes"
  | "email"
  | "phone"
  | "full_name";

const ALIAS_MAP: Record<string, CanonicalField> = {
  // Enrollment
  "enrollment no": "enrollment_no",
  "enrollment no.": "enrollment_no",
  "enrollment_no": "enrollment_no",
  "enroll no": "enrollment_no",
  "enroll_no": "enrollment_no",
  "enrollmentno": "enrollment_no",
  "enrolment no": "enrollment_no",
  "enrolment_no": "enrollment_no",
  "roll no": "enrollment_no",
  "roll_no": "enrollment_no",
  "roll number": "enrollment_no",
  "enrollment number": "enrollment_no",

  // Student name
  "student name": "student_name",
  "student_name": "student_name",
  "name": "student_name",
  "full name": "full_name",
  "full_name": "full_name",
  "student": "student_name",

  // Room
  "room no": "room_no",
  "room no.": "room_no",
  "room_no": "room_no",
  "room": "room_no",
  "room number": "room_no",

  // Block
  "block no": "block_no",
  "block no.": "block_no",
  "block_no": "block_no",
  "block": "block_no",

  // Bench
  "bench no": "bench_no",
  "bench no.": "bench_no",
  "bench_no": "bench_no",
  "bench": "bench_no",

  // Seat
  "seat no": "seat_no",
  "seat no.": "seat_no",
  "seat_no": "seat_no",
  "seat": "seat_no",
  "seat number": "seat_no",

  // Exam date
  "date": "exam_date",
  "exam date": "exam_date",
  "exam_date": "exam_date",

  // Timing (combined start+end)
  "timing": "timing",
  "time": "timing",
  "exam timing": "timing",
  "exam time": "timing",

  // Start / End time
  "start time": "start_time",
  "start_time": "start_time",
  "from": "start_time",
  "end time": "end_time",
  "end_time": "end_time",
  "to": "end_time",

  // Subject
  "subject": "subject_name",
  "subject name": "subject_name",
  "subject_name": "subject_name",
  "sub name": "subject_name",
  "paper": "subject_name",

  // Subject code
  "subject code": "subject_code",
  "subject_code": "subject_code",
  "sub code": "subject_code",
  "paper code": "subject_code",
  "code": "subject_code",

  // Department
  "department": "department",
  "dept": "department",
  "dept.": "department",
  "branch": "department",

  // Program
  "program": "program",
  "programme": "program",
  "course": "program",

  // Semester
  "semester": "semester",
  "sem": "semester",
  "sem.": "semester",

  // Section
  "section": "section",
  "sec": "section",

  // Remarks
  "remarks": "remarks",
  "remark": "remarks",
  "note": "remarks",
  "comment": "remarks",

  // Building
  "building": "building_name",
  "building name": "building_name",
  "building_name": "building_name",

  // Floor
  "floor": "floor_no",
  "floor no": "floor_no",
  "floor_no": "floor_no",

  // Session
  "session title": "session_title",
  "session_title": "session_title",
  "session": "session_title",

  // Exam type
  "exam type": "exam_type",
  "exam_type": "exam_type",

  // Academic year
  "academic year": "academic_year",
  "academic_year": "academic_year",
  "year": "academic_year",

  // Reporting time
  "reporting time": "reporting_time",
  "reporting_time": "reporting_time",
  "report time": "reporting_time",

  // Notes
  "notes": "notes",

  // Email
  "email": "email",
  "email id": "email",
  "email_id": "email",

  // Phone
  "phone": "phone",
  "mobile": "phone",
  "contact": "phone",
  "phone no": "phone",
};

/** Normalize a column header for lookup */
function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .replace(/[_\-\.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type ColumnMapping = Record<string, CanonicalField>;

/**
 * Given an array of raw column headers from a file,
 * returns a mapping of original header → canonical field name.
 * Unrecognized headers are omitted.
 */
export function buildColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};

  for (const header of headers) {
    const normalized = normalizeHeader(header);
    const canonical = ALIAS_MAP[normalized];
    if (canonical) {
      mapping[header] = canonical;
    }
  }

  return mapping;
}

/**
 * Apply a column mapping to a single raw row.
 * Returns a new object with canonical field names as keys.
 */
export function applyMapping(
  row: Record<string, unknown>,
  mapping: ColumnMapping
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [originalHeader, canonicalField] of Object.entries(mapping)) {
    const value = String(row[originalHeader] ?? "").trim();
    if (value) {
      result[canonicalField] = value;
    }
  }

  return result;
}

/**
 * Get a list of canonical fields that were successfully mapped.
 */
export function getMappedFields(mapping: ColumnMapping): CanonicalField[] {
  return [...new Set(Object.values(mapping))];
}
