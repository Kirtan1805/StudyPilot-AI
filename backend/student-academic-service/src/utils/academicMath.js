// Pure calculation functions: no database, no Express.
// They only take numbers and return numbers, which makes them easy to test.

// Most Indian colleges require 75% attendance to sit the final exams.
const MIN_ATTENDANCE_PERCENT = 75;

// A common 10-point grading scale. Universities differ, so the result is an ESTIMATE.
const GRADE_BANDS = [
  { min: 90, grade: "O", points: 10 },
  { min: 80, grade: "A+", points: 9 },
  { min: 70, grade: "A", points: 8 },
  { min: 60, grade: "B+", points: 7 },
  { min: 50, grade: "B", points: 6 },
  { min: 45, grade: "C", points: 5 },
  { min: 40, grade: "P", points: 4 },
  { min: 0, grade: "F", points: 0 }
];

// Tiny allowance for floating-point maths (e.g. 0.1 + 0.2 = 0.30000000000000004).
const EPSILON = 1e-9;

function round(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

// percentage(18, 20) → 90. Returns null when there is nothing to divide by.
function percentage(part, whole) {
  return whole > 0 ? round((part / whole) * 100) : null;
}

// gradeFor(84.5) → { grade: "A+", points: 9 }
function gradeFor(percent) {
  if (percent === null) return null;
  const band = GRADE_BANDS.find((b) => percent >= b.min);
  return { grade: band.grade, points: band.points };
}

// How is my attendance, and what should I do about it?
//   held = 20, attended = 14 → 70%, LOW, attend the next 4 classes to reach 75%
//   held = 20, attended = 18 → 90%, OK, you could miss 4 classes and still be at 75%
function attendanceAdvice(held, attended, minPercent = MIN_ATTENDANCE_PERCENT) {
  if (held === 0) {
    return {
      percentage: null,
      status: "NO_CLASSES",
      classes_needed_for_minimum: 0,
      classes_can_skip: 0
    };
  }

  const ratio = minPercent / 100;
  const percent = percentage(attended, held);

  // Attend x more classes in a row:  (attended + x) / (held + x) >= ratio
  //                              →  x >= (ratio * held - attended) / (1 - ratio)
  const needed = Math.ceil((ratio * held - attended) / (1 - ratio) - EPSILON);

  // Miss y more classes:  attended / (held + y) >= ratio  →  y <= attended / ratio - held
  const canSkip = Math.floor(attended / ratio - held + EPSILON);

  return {
    percentage: percent,
    status: percent >= minPercent ? "OK" : "LOW",
    classes_needed_for_minimum: Math.max(0, needed),
    classes_can_skip: Math.max(0, canSkip)
  };
}

// SGPA = Σ(grade points × credits) / Σ(credits), over subjects that have both.
function estimateSgpa(subjects) {
  const graded = subjects.filter((s) => s.grade_points !== null && s.credits > 0);
  const totalCredits = graded.reduce((sum, s) => sum + s.credits, 0);

  if (totalCredits === 0) return { sgpa: null, credits_counted: 0 };

  const weighted = graded.reduce((sum, s) => sum + s.grade_points * s.credits, 0);
  return { sgpa: round(weighted / totalCredits), credits_counted: totalCredits };
}

module.exports = {
  MIN_ATTENDANCE_PERCENT,
  round,
  percentage,
  gradeFor,
  attendanceAdvice,
  estimateSgpa
};