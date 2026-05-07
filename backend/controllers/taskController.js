const Project = require("../models/Project");
const Task = require("../models/Task");
const { isValidObjectId } = require("../middleware/authMiddleware");

const taskPopulate = [
  { path: "assignedTo", select: "name email role" },
  { path: "createdBy", select: "name email role" },
  { path: "project", select: "name" }
];

const getProjectMembership = (project, userId) =>
  project.members.find((member) => member.user.toString() === userId.toString());

const isProjectMember = (project, userId) =>
  Boolean(getProjectMembership(project, userId));

const normalizeTaskInput = (body) => {
  const allowed = ["title", "description", "dueDate", "priority", "status", "assignedTo"];
  const updates = {};

  allowed.forEach((key) => {
    if (body[key] !== undefined) {
      updates[key] = typeof body[key] === "string" ? body[key].trim() : body[key];
    }
  });

  if (updates.dueDate === "") {
    updates.dueDate = null;
  }

  return updates;
};

exports.getProjectTasks = async (req, res) => {
  try {
    const query = { project: req.project._id };

    if (req.projectRole !== "admin") {
      query.assignedTo = req.user._id;
    }

    const tasks = await Task.find(query)
      .populate(taskPopulate)
      .sort({ status: 1, dueDate: 1, createdAt: -1 });

    res.json({ tasks });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createTask = async (req, res) => {
  try {
    const { title, description = "", dueDate, priority = "Medium", assignedTo } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Task title is required" });
    }

    if (!assignedTo || !isValidObjectId(assignedTo)) {
      return res.status(400).json({ message: "Valid assignee is required" });
    }

    if (!isProjectMember(req.project, assignedTo)) {
      return res.status(400).json({ message: "Assignee must be a project member" });
    }

    const task = await Task.create({
      title: title.trim(),
      description: description.trim(),
      dueDate: dueDate || undefined,
      priority,
      project: req.project._id,
      assignedTo,
      createdBy: req.user._id
    });

    const populatedTask = await Task.findById(task._id).populate(taskPopulate);

    res.status(201).json({ task: populatedTask });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const { taskId } = req.params;

    if (!isValidObjectId(taskId)) {
      return res.status(400).json({ message: "Invalid task id" });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const project = await Project.findById(task.project);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const membership = getProjectMembership(project, req.user._id);
    if (!membership) {
      return res.status(403).json({ message: "You do not have access to this task" });
    }

    const updates = normalizeTaskInput(req.body);
    const changedFields = Object.keys(updates);

    if (membership.role !== "admin") {
      const isAssignedUser = task.assignedTo.toString() === req.user._id.toString();
      const onlyStatusUpdate = changedFields.length > 0 && changedFields.every((field) => field === "status");

      if (!isAssignedUser || !onlyStatusUpdate) {
        return res.status(403).json({ message: "Members can only update their assigned task status" });
      }
    }

    if (updates.assignedTo && !isValidObjectId(updates.assignedTo)) {
      return res.status(400).json({ message: "Invalid assignee id" });
    }

    if (updates.assignedTo && !isProjectMember(project, updates.assignedTo)) {
      return res.status(400).json({ message: "Assignee must be a project member" });
    }

    Object.assign(task, updates);
    await task.save();

    const populatedTask = await Task.findById(task._id).populate(taskPopulate);

    res.json({ task: populatedTask });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { taskId } = req.params;

    if (!isValidObjectId(taskId)) {
      return res.status(400).json({ message: "Invalid task id" });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const project = await Project.findById(task.project);
    const membership = project ? getProjectMembership(project, req.user._id) : null;

    if (!membership || membership.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    await task.deleteOne();

    res.json({ message: "Task deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
