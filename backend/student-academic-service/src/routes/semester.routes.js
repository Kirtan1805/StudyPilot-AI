const express = require("express");

const { validateBody, validateParams } = require("../middleware/validate.middleware");
const {
  semesterIdParams,
  subjectIdParams,
  createSemesterSchema,
  updateSemesterSchema,
  createSubjectSchema,
  updateSubjectSchema
} = require("../validators/semester.validator");
const controller = require("../controllers/semester.controller");

const router = express.Router();

// Semesters
router.get("/semesters", controller.listMySemesters);
router.post("/semesters", validateBody(createSemesterSchema), controller.createMySemester);
router.get("/semesters/:semesterId", validateParams(semesterIdParams), controller.getMySemester);
router.patch("/semesters/:semesterId", validateParams(semesterIdParams), validateBody(updateSemesterSchema), controller.updateMySemester);
router.delete("/semesters/:semesterId", validateParams(semesterIdParams), controller.deleteMySemester);

// Subjects (created inside a semester, then addressed by their own id)
router.post("/semesters/:semesterId/subjects", validateParams(semesterIdParams), validateBody(createSubjectSchema), controller.createMySubject);
router.patch("/subjects/:subjectId", validateParams(subjectIdParams), validateBody(updateSubjectSchema), controller.updateMySubject);
router.delete("/subjects/:subjectId", validateParams(subjectIdParams), controller.deleteMySubject);

module.exports = router;