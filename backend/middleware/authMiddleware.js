const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Project = require("../models/Project");
const User = require("../models/User");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

const requireProjectMember = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    if (!isValidObjectId(projectId)) {
      return res.status(400).json({ message: "Invalid project id" });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    const membership = project.members.find(
      (member) => member.user.toString() === req.user._id.toString()
    );

    if (!membership) {
      return res.status(403).json({ message: "You do not have access to this project" });
    }

    req.project = project;
    req.projectRole = membership.role;
    next();
  } catch (err) {
    next(err);
  }
};

const requireProjectAdmin = (req, res, next) => {
  if (req.projectRole !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }

  next();
};

module.exports = {
  isValidObjectId,
  protect,
  requireProjectAdmin,
  requireProjectMember
};
