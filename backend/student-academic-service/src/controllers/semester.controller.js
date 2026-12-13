const semesterService = require("../services/semester.service");

// Express 5 forwards errors thrown in these async handlers to the error handler.

const listMySemesters = async (req, res) => {
  const semesters = await semesterService.listSemesters(req.user.id);
  res.status(200).json({ status: "success", semesters });
};

const getMySemester = async (req, res) => {
  const semester = await semesterService.getSemester(req.user.id, req.params.semesterId);
  res.status(200).json({ status: "success", semester });
};

const createMySemester = async (req, res) => {
  const semester = await semesterService.createSemester(req.user.id, req.body);
  res.status(201).json({ status: "success", message: "Semester created", semester });
};

const updateMySemester = async (req, res) => {
  const semester = await semesterService.updateSemester(req.user.id, req.params.semesterId, req.body);
  res.status(200).json({ status: "success", message: "Semester updated", semester });
};

const deleteMySemester = async (req, res) => {
  await semesterService.deleteSemester(req.user.id, req.params.semesterId);
  res.status(204).end(); // 204 No Content: deleted, nothing to send back
};

const createMySubject = async (req, res) => {
  const subject = await semesterService.createSubject(req.user.id, req.params.semesterId, req.body);
  res.status(201).json({ status: "success", message: "Subject created", subject });
};

const updateMySubject = async (req, res) => {
  const subject = await semesterService.updateSubject(req.user.id, req.params.subjectId, req.body);
  res.status(200).json({ status: "success", message: "Subject updated", subject });
};

const deleteMySubject = async (req, res) => {
  await semesterService.deleteSubject(req.user.id, req.params.subjectId);
  res.status(204).end();
};

module.exports = {
  listMySemesters,
  getMySemester,
  createMySemester,
  updateMySemester,
  deleteMySemester,
  createMySubject,
  updateMySubject,
  deleteMySubject
};