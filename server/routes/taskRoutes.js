const express = require('express');
const router = express.Router();
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  completeTask,
  deleteTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');

// All task routes require authentication
router.use(protect);

// GET /api/tasks - Retrieve all tasks (with filters & search)
// POST /api/tasks - Create a new task
router.route('/')
  .get(getTasks)
  .post(createTask);

// GET /api/tasks/:id - Retrieve single task
// PUT /api/tasks/:id - Update task details
// DELETE /api/tasks/:id - Delete a task
router.route('/:id')
  .get(getTaskById)
  .put(updateTask)
  .delete(deleteTask);

// PATCH /api/tasks/:id/complete - Toggle completion
router.patch('/:id/complete', completeTask);

module.exports = router;
