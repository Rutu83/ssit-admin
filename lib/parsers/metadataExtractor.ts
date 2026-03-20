/**
 * Extract department and semester from filenames.
 * Handles patterns like:
 *   "CSE_SEM4_seating.xlsx"
 *   "MCA-Sem-2-Room-301.csv"
 *   "IT_semester_6.xlsx"
 *   "ECE sem 3 exam.csv"
 */

export interface FileMetadata {
  department: string | null;
  semester: number | null;
}

// Common department abbreviations
const KNOWN_DEPARTMENTS = [
  "CSE", "CS", "IT", "ECE", "EEE", "EE", "ME", "CE", "CH", "BT",
  "MCA", "MBA", "BCA", "BBA", "AIML", "AIDS", "IOT", "CY", "PHY",
  "MATH", "CHEM", "CIVIL", "MECH", "AUTO", "BIOTECH", "PHARMA",
  "ARCH", "LAW", "BSC", "MSC", "BTECH", "MTECH", "PHD",
];

/**
 * Attempt to extract department from filename.
 */
function extractDepartment(filename: string): string | null {
  // Remove extension
  const name = filename.replace(/\.(csv|xlsx|xls)$/i, "");
  const upper = name.toUpperCase();

  // Try to find a known department in the filename
  for (const dept of KNOWN_DEPARTMENTS) {
    // Match as a standalone word/segment (bounded by non-alpha chars or start/end)
    const regex = new RegExp(`(?:^|[^A-Z])${dept}(?:[^A-Z]|$)`);
    if (regex.test(upper)) {
      return dept;
    }
  }

  return null;
}

/**
 * Attempt to extract semester from filename.
 */
function extractSemester(filename: string): number | null {
  const name = filename.replace(/\.(csv|xlsx|xls)$/i, "");

  // Pattern A: SEM4, Sem-2, semester_6, sem 3
  const semMatchA = name.match(/sem(?:ester)?[\s_\-]*(\d+)/i);
  if (semMatchA) {
    const num = parseInt(semMatchA[1], 10);
    if (num >= 1 && num <= 12) return num;
  }
  
  // Pattern B: 1st, 2nd, 3rd, 4th, etc.
  const semMatchB = name.match(/(\d+)(?:st|nd|rd|th)[\s_\-]*/i);
  if (semMatchB) {
    const num = parseInt(semMatchB[1], 10);
    if (num >= 1 && num <= 12) return num;
  }

  return null;
}

/**
 * Extract metadata from a filename.
 */
export function extractMetadataFromFilename(filename: string): FileMetadata {
  return {
    department: extractDepartment(filename),
    semester: extractSemester(filename),
  };
}
