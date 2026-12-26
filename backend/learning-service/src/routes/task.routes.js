const express = require("express");

const { validateBody, validateParams, validateQuery } = require("../middleware/validate.middleware");
const {
  taskIdParams,
  createTaskSchema,
  updateTaskSchema,
  listTasksQuery
} = require("../validators/task.validator");
const controller = require("../controllers/task.controller");

const router = express.Router();

router.get("/tasks", validateQuery(listTasksQuery), controller.listMyTasks);
router.post("/tasks", validateBody(createTaskSchema), controller.createMyTask);
router.get("/tasks/:taskId", validateParams(taskIdParams), controller.getMyTask);
router.patch("/tasks/:taskId", validateParams(taskIdParams), validateBody(updateTaskSchema), controller.updateMyTask);
router.delete("/tasks/:taskId", validateParams(taskIdParams), controller.deleteMyTask);

module.exports = router;