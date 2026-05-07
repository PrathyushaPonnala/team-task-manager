const Project = require("../models/Project");
const Task = require("../models/Task");
const User = require("../models/User");
const { isValidObjectId } = require("../middleware/authMiddleware");

const populateProject = (query) =>
  query
    .populate("createdBy", "name email role")
    .populate("members.user", "name email role");

const memberUserId = (member) =>
  (member.user && member.user._id ? member.user._id : member.user).toString();

const getProjectRole = (project, userId) => {
  const membership = project.members.find(
    (member) => memberUserId(member) === userId.toString()
  );

  return membership ? membership.role : null;
};

exports.createProject = async (req, res) => {
  try {
    const { name, description = "" } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Project name is required" });
    }

    const project = await Project.create({
      name: name.trim(),
      description: description.trim(),
      createdBy: req.user._id,
      members: [{ user: req.user._id, role: "admin" }]
    });

    const populatedProject = await populateProject(Project.findById(project._id));

    res.status(201).json({
      project: populatedProject,
      role: "admin"
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getProjects = async (req, res) => {
  try {
    const projects = await populateProject(
      Project.find({ "members.user": req.user._id }).sort({ updatedAt: -1 })
    );

    const payload = projects.map((project) => ({
      project,
      role: getProjectRole(project, req.user._id)
    }));

    res.json({ projects: payload });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getProject = async (req, res) => {
  try {
    const project = await populateProject(Project.findById(req.project._id));

    res.json({
      project,
      role: req.projectRole
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateProject = async (req, res) => {
  try {
    const updates = {};

    if (typeof req.body.name === "string") {
      if (!req.body.name.trim()) {
        return res.status(400).json({ message: "Project name cannot be empty" });
      }
      updates.name = req.body.name.trim();
    }

    if (typeof req.body.description === "string") {
      updates.description = req.body.description.trim();
    }

    const project = await Project.findByIdAndUpdate(
      req.project._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    const populatedProject = await populateProject(Project.findById(project._id));

    res.json({
      project: populatedProject,
      role: "admin"
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.addMember = async (req, res) => {
  try {
    const { email, role = "member" } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Member email is required" });
    }

    if (!["admin", "member"].includes(role)) {
      return res.status(400).json({ message: "Invalid project role" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ message: "No user found with that email" });
    }

    const alreadyMember = req.project.members.some(
      (member) => member.user.toString() === user._id.toString()
    );

    if (alreadyMember) {
      return res.status(400).json({ message: "User is already a project member" });
    }

    req.project.members.push({ user: user._id, role });
    await req.project.save();

    const project = await populateProject(Project.findById(req.project._id));

    res.json({
      message: "Member added",
      project,
      role: "admin"
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.removeMember = async (req, res) => {
  try {
    const { memberId } = req.params;

    if (!isValidObjectId(memberId)) {
      return res.status(400).json({ message: "Invalid member id" });
    }

    const membership = req.project.members.find(
      (member) => member.user.toString() === memberId
    );

    if (!membership) {
      return res.status(404).json({ message: "Member not found in this project" });
    }

    const adminCount = req.project.members.filter((member) => member.role === "admin").length;
    if (membership.role === "admin" && adminCount === 1) {
      return res.status(400).json({ message: "Project must keep at least one admin" });
    }

    req.project.members = req.project.members.filter(
      (member) => member.user.toString() !== memberId
    );

    await req.project.save();
    await Task.updateMany(
      { project: req.project._id, assignedTo: memberId, status: { $ne: "Done" } },
      { $set: { assignedTo: req.user._id } }
    );

    const project = await populateProject(Project.findById(req.project._id));

    res.json({
      message: "Member removed",
      project,
      role: "admin"
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
