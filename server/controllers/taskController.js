const Task = require('../models/Task');
const Notification = require('../models/Notification');
const mongoose = require('mongoose');

// Allowed categories matching model enum
const ALLOWED_CATEGORIES = ['Personal', 'Study', 'Work', 'Health', 'Other'];
const ALLOWED_PRIORITIES = ['low', 'medium', 'high'];
const ALLOWED_STATUSES = ['pending', 'in-progress', 'completed'];

/**
 * @desc    Get all tasks with optional filters and search
 * @route   GET /api/tasks
 * @access  Public (Local Dev)
 */
exports.getTasks = async (req, res, next) => {
  try {
    const { status, priority, category, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

    const filter = {};

    // Ensure user can only view their own tasks
    if (req.user && req.user._id) {
      filter.user = req.user._id;
    }

    // Validate and apply status filter (prevent object injection)
    if (status && typeof status === 'string' && ALLOWED_STATUSES.includes(status)) {
      filter.status = status;
    }

    // Validate and apply priority filter
    if (priority && typeof priority === 'string' && ALLOWED_PRIORITIES.includes(priority)) {
      filter.priority = priority;
    }

    // Validate and apply category filter
    if (category && typeof category === 'string' && ALLOWED_CATEGORIES.includes(category)) {
      filter.category = category;
    }

    // Text search in title or description
    if (search && typeof search === 'string' && search.trim() !== '') {
      // Escape special regex characters to prevent ReDoS
      const sanitized = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: sanitized, $options: 'i' } },
        { description: { $regex: sanitized, $options: 'i' } },
      ];
    }

    // Determine sorting
    const sortField = ['createdAt', 'dueDate', 'priority', 'title'].includes(sortBy) ? sortBy : 'createdAt';
    const sortDirection = sortOrder === 'asc' ? 1 : -1;

    const tasks = await Task.find(filter).sort({ [sortField]: sortDirection });

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single task by ID
 * @route   GET /api/tasks/:id
 * @access  Public (Local Dev)
 */
exports.getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID format',
      });
    }

    const query = { _id: id };
    if (req.user && req.user._id) {
      query.user = req.user._id;
    }

    const task = await Task.findOne(query);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new task
 * @route   POST /api/tasks
 * @access  Public (Local Dev)
 */
exports.createTask = async (req, res, next) => {
  try {
    const { title, description, dueDate, priority, status, category, reminderAt } = req.body;

    // Reject empty or missing titles before db hit
    if (!title || typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Task title is required',
      });
    }

    if (title.trim().length > 120) {
      return res.status(400).json({
        success: false,
        message: 'Title cannot exceed 120 characters',
      });
    }

    if (description && typeof description === 'string' && description.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Description cannot exceed 1000 characters',
      });
    }

    if (priority && !ALLOWED_PRIORITIES.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: `Invalid priority. Must be one of: ${ALLOWED_PRIORITIES.join(', ')}`,
      });
    }

    if (status && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}`,
      });
    }

    if (category && !ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${ALLOWED_CATEGORIES.join(', ')}`,
      });
    }

    const taskData = {
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      dueDate: dueDate ? new Date(dueDate) : null,
      priority: priority || 'medium',
      status: status || 'pending',
      category: category || 'Personal',
      completedAt: status === 'completed' ? new Date() : null,
      reminderAt: reminderAt ? new Date(reminderAt) : null,
      reminderSent: status === 'completed',
      reminderSentAt: null,
      user: req.user ? req.user._id : null,
    };

    const task = await Task.create(taskData);

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

/**
 * @desc    Update an existing task
 * @route   PUT /api/tasks/:id
 * @access  Public (Local Dev)
 */
exports.updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID format',
      });
    }

    const query = { _id: id };
    if (req.user && req.user._id) {
      query.user = req.user._id;
    }

    const existingTask = await Task.findOne(query);
    if (!existingTask) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const allowedFields = ['title', 'description', 'dueDate', 'priority', 'status', 'category', 'reminderAt'];
    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    // Validate updates
    if (updates.title !== undefined) {
      if (typeof updates.title !== 'string' || updates.title.trim() === '') {
        return res.status(400).json({
          success: false,
          message: 'Task title cannot be empty',
        });
      }
      if (updates.title.trim().length > 120) {
        return res.status(400).json({
          success: false,
          message: 'Title cannot exceed 120 characters',
        });
      }
      updates.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      if (typeof updates.description === 'string' && updates.description.length > 1000) {
        return res.status(400).json({
          success: false,
          message: 'Description cannot exceed 1000 characters',
        });
      }
      updates.description = typeof updates.description === 'string' ? updates.description.trim() : '';
    }

    if (updates.priority !== undefined && !ALLOWED_PRIORITIES.includes(updates.priority)) {
      return res.status(400).json({
        success: false,
        message: `Invalid priority. Must be one of: ${ALLOWED_PRIORITIES.join(', ')}`,
      });
    }

    if (updates.status !== undefined && !ALLOWED_STATUSES.includes(updates.status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}`,
      });
    }

    if (updates.category !== undefined && !ALLOWED_CATEGORIES.includes(updates.category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Must be one of: ${ALLOWED_CATEGORIES.join(', ')}`,
      });
    }

    if (updates.dueDate !== undefined) {
      updates.dueDate = updates.dueDate ? new Date(updates.dueDate) : null;
    }

    if (updates.reminderAt !== undefined) {
      if (updates.reminderAt) {
        updates.reminderAt = new Date(updates.reminderAt);
        updates.reminderSent = false;
        updates.reminderSentAt = null;
      } else {
        updates.reminderAt = null;
        updates.reminderSent = false;
        updates.reminderSentAt = null;
      }
    }

    // Keep completedAt consistent with status
    if (updates.status === 'completed') {
      updates.completedAt = existingTask.completedAt || new Date();
      updates.reminderSent = true; // Never trigger reminders for completed tasks
    } else if (updates.status && updates.status !== 'completed') {
      updates.completedAt = null;
      if (existingTask.reminderAt && new Date(existingTask.reminderAt) > new Date()) {
        updates.reminderSent = false;
      }
    }

    const updatedTask = await Task.findOneAndUpdate(
      query,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      task: updatedTask,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

/**
 * @desc    Toggle task completion status
 * @route   PATCH /api/tasks/:id/complete
 * @access  Public (Local Dev)
 */
exports.completeTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID format',
      });
    }

    const { completed } = req.body;

    if (typeof completed !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'The completed field must be a boolean (true or false)',
      });
    }

    const query = { _id: id };
    if (req.user && req.user._id) {
      query.user = req.user._id;
    }

    const task = await Task.findOne(query);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    task.status = completed ? 'completed' : 'pending';
    task.completedAt = completed ? new Date() : null;
    if (completed) {
      task.reminderSent = true; // Avoid sending reminders for completed tasks
    } else if (task.reminderAt && new Date(task.reminderAt) > new Date()) {
      task.reminderSent = false; // Re-arm reminder if reopened and reminder is in the future
    }

    await task.save();

    res.status(200).json({
      success: true,
      message: completed ? 'Task marked as completed' : 'Task reopened as pending',
      task,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a task
 * @route   DELETE /api/tasks/:id
 * @access  Public (Local Dev)
 */
exports.deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task ID format',
      });
    }

    const query = { _id: id };
    if (req.user && req.user._id) {
      query.user = req.user._id;
    }

    const task = await Task.findOneAndDelete(query);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    // Clean up notifications linked to deleted task
    await Notification.deleteMany({ task: id });

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
      deletedId: id,
    });
  } catch (error) {
    next(error);
  }
};
