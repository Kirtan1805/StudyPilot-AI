const taskService = require("../services/task.service");

const listMyTasks = async (req, res) => {
  const result = await taskService.listTasks(req.user.id, req.validatedQuery);
  res.status(200).json({ status: "success", ...result });
};

const getMyTask = async (req, res) => {
  const task = await taskService.getTask(req.user.id, req.params.taskId);
  res.status(200).json({ status: "success", task });
};

const createMyTask = async (req, res) => {
  const task = await taskService.createTask(req.user.id, req.body);
  res.status(201).json({ status: "success", message: "Task created", task });
};

const updateMyTask = async (req, res) => {
  const task = await taskService.updateTask(req.user.id, req.params.taskId, req.body);
  res.status(200).json({ status: "success", message: "Task updated", task });
};

const deleteMyTask = async (req, res) => {
  await taskService.deleteTask(req.user.id, req.params.taskId);
  res.status(204).end();
};

module.exports = { listMyTasks, getMyTask, createMyTask, updateMyTask, deleteMyTask };