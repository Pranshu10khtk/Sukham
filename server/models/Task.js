const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },

    dueDate: {
      type: Date,
      default: null,
    },

    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high'],
        message: '{VALUE} is not a valid priority',
      },
      default: 'medium',
    },

    status: {
      type: String,
      enum: {
        values: ['pending', 'in-progress', 'completed'],
        message: '{VALUE} is not a valid status',
      },
      default: 'pending',
    },

    category: {
      type: String,
      enum: {
        values: ['Personal', 'Study', 'Work', 'Health', 'Other'],
        message: '{VALUE} is not a valid category',
      },
      default: 'Personal',
      trim: true,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    reminderAt: {
      type: Date,
      default: null,
    },

    reminderSent: {
      type: Boolean,
      default: false,
    },

    reminderSentAt: {
      type: Date,
      default: null,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index to improve search, filter queries, and automated reminder scheduling
taskSchema.index({ user: 1, status: 1, priority: 1, category: 1 });
taskSchema.index({ status: 1, reminderAt: 1, reminderSent: 1 });
taskSchema.index({ user: 1, createdAt: -1 });
taskSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Task', taskSchema);
