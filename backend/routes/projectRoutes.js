const express = require("express");
const projectController = require("../controllers/projectController");
const taskController = require("../controllers/taskController");
const {
  protect,
  requireProjectAdmin,
  requireProjectMember
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router
  .route("/")
  .get(projectController.getProjects)
  .post(projectController.createProject);

router
  .route("/:projectId")
  .get(requireProjectMember, projectController.getProject)
  .patch(requireProjectMember, requireProjectAdmin, projectController.updateProject);

router
  .route("/:projectId/members")
  .post(requireProjectMember, requireProjectAdmin, projectController.addMember);

router
  .route("/:projectId/members/:memberId")
  .delete(requireProjectMember, requireProjectAdmin, projectController.removeMember);

router
  .route("/:projectId/tasks")
  .get(requireProjectMember, taskController.getProjectTasks)
  .post(requireProjectMember, requireProjectAdmin, taskController.createTask);

module.exports = router;
