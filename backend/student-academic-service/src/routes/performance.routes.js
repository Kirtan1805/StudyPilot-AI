const express = require("express");

const { validateBody, validateParams } = require("../middleware/validate.middleware");
const { semesterIdParams, subjectIdParams } = require("../validators/semester.validator");
const {
  assessmentIdParams,
  attendanceParams,
  createAssessmentSchema,
  updateAssessmentSchema,
  markAttendanceSchema
} = require("../validators/performance.validator");
const controller = require("../controllers/performance.controller");

const router = express.Router();

// Marks
router.get("/subjects/:subjectId/assessments", validateParams(subjectIdParams), controller.listAssessments);
router.post("/subjects/:subjectId/assessments", validateParams(subjectIdParams), validateBody(createAssessmentSchema), controller.createAssessment);
router.patch("/assessments/:assessmentId", validateParams(assessmentIdParams), validateBody(updateAssessmentSchema), controller.updateAssessment);
router.delete("/assessments/:assessmentId", validateParams(assessmentIdParams), controller.deleteAssessment);

// Attendance (one record per subject per day)
router.get("/subjects/:subjectId/attendance", validateParams(subjectIdParams), controller.getAttendance);
router.put("/subjects/:subjectId/attendance/:classDate", validateParams(attendanceParams), validateBody(markAttendanceSchema), controller.markAttendance);
router.delete("/subjects/:subjectId/attendance/:classDate", validateParams(attendanceParams), controller.deleteAttendance);

// Everything about one semester, calculated
router.get("/semesters/:semesterId/summary", validateParams(semesterIdParams), controller.getSemesterSummary);

module.exports = router;