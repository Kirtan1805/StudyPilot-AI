const assessmentService = require("../services/assessment.service");
const attendanceService = require("../services/attendance.service");
const summaryService = require("../services/summary.service");

// ── Assessments (marks) ──────────────────────────────────
const listAssessments = async (req, res) => {
  const assessments = await assessmentService.listAssessments(req.user.id, req.params.subjectId);
  res.status(200).json({ status: "success", assessments });
};

const createAssessment = async (req, res) => {
  const assessment = await assessmentService.createAssessment(req.user.id, req.params.subjectId, req.body);
  res.status(201).json({ status: "success", message: "Assessment added", assessment });
};

const updateAssessment = async (req, res) => {
  const assessment = await assessmentService.updateAssessment(req.user.id, req.params.assessmentId, req.body);
  res.status(200).json({ status: "success", message: "Assessment updated", assessment });
};

const deleteAssessment = async (req, res) => {
  await assessmentService.deleteAssessment(req.user.id, req.params.assessmentId);
  res.status(204).end();
};

// ── Attendance ───────────────────────────────────────────
const getAttendance = async (req, res) => {
  const attendance = await attendanceService.getAttendance(req.user.id, req.params.subjectId);
  res.status(200).json({ status: "success", attendance });
};

const markAttendance = async (req, res) => {
  const record = await attendanceService.markAttendance(
    req.user.id,
    req.params.subjectId,
    req.params.classDate,
    req.body.status
  );
  res.status(200).json({ status: "success", message: "Attendance saved", record });
};

const deleteAttendance = async (req, res) => {
  await attendanceService.deleteAttendance(req.user.id, req.params.subjectId, req.params.classDate);
  res.status(204).end();
};

// ── Semester summary ─────────────────────────────────────
const getSemesterSummary = async (req, res) => {
  const summary = await summaryService.getSemesterSummary(req.user.id, req.params.semesterId);
  res.status(200).json({ status: "success", summary });
};

module.exports = {
  listAssessments,
  createAssessment,
  updateAssessment,
  deleteAssessment,
  getAttendance,
  markAttendance,
  deleteAttendance,
  getSemesterSummary
};