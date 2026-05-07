const Project = require("../models/Project");
const Task = require("../models/Task");

exports.getDashboard = async (req, res) => {
  try {
    const projects = await Project.find({ "members.user": req.user._id });

    const adminProjectIds = [];
    const memberProjectIds = [];

    projects.forEach((project) => {
      const membership = project.members.find(
        (member) => member.user.toString() === req.user._id.toString()
      );

      if (membership && membership.role === "admin") {
        adminProjectIds.push(project._id);
      } else if (membership) {
        memberProjectIds.push(project._id);
      }
    });

    const taskQuery = {
      $or: [
        { project: { $in: adminProjectIds } },
        { project: { $in: memberProjectIds }, assignedTo: req.user._id }
      ]
    };

    const tasks = await Task.find(taskQuery)
      .populate("assignedTo", "name email")
      .populate("project", "name");

    const byStatus = {
      "To Do": 0,
      "In Progress": 0,
      Done: 0
    };
    const byUser = {};
    const now = new Date();

    tasks.forEach((task) => {
      byStatus[task.status] = (byStatus[task.status] || 0) + 1;

      const userKey = task.assignedTo ? task.assignedTo._id.toString() : "unassigned";
      const userName = task.assignedTo ? task.assignedTo.name : "Unassigned";

      if (!byUser[userKey]) {
        byUser[userKey] = { userId: userKey, name: userName, total: 0 };
      }
      byUser[userKey].total += 1;
    });

    const overdueTasks = tasks.filter(
      (task) => task.dueDate && task.dueDate < now && task.status !== "Done"
    );

    res.json({
      totalProjects: projects.length,
      totalTasks: tasks.length,
      byStatus,
      byUser: Object.values(byUser).sort((a, b) => b.total - a.total),
      overdueTasks
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
