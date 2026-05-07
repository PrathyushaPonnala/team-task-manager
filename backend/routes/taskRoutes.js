const express = require("express");
const taskController = require("../controllers/taskController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router
  .route("/:taskId")
  .patch(taskController.updateTask)
  .delete(taskController.deleteTask);

module.exports = router;
