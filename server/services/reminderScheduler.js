const cron = require('node-cron');
const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');
const pushService = require('./pushService');

let cronJob = null;
let isProcessing = false;

/**
 * Checks if current time is within user's configured quiet hours
 * @param {Object} quietHours - { enabled, start: "HH:mm", end: "HH:mm" }
 * @param {Date} [testDate] - Optional date to evaluate against (defaults to now)
 * @returns {boolean}
 */
function isQuietHours(quietHours, testDate = new Date()) {
  if (!quietHours || !quietHours.enabled || !quietHours.start || !quietHours.end) {
    return false;
  }

  const now = testDate;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const [startHour, startMin] = quietHours.start.split(':').map(Number);
  const [endHour, endMin] = quietHours.end.split(':').map(Number);

  const startMinutes = (startHour || 0) * 60 + (startMin || 0);
  const endMinutes = (endHour || 0) * 60 + (endMin || 0);

  if (startMinutes <= endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  } else {
    // Over midnight (e.g. 22:00 to 07:00)
    return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
  }
}

/**
 * Processes all due reminders across the database with atomic locking
 * to ensure strict idempotency and zero duplicate deliveries
 */
async function processDueReminders() {
  if (isProcessing) {
    return { processedCount: 0, pushedCount: 0, skipped: 'Already running' };
  }

  isProcessing = true;
  let processedCount = 0;
  let pushedCount = 0;

  try {
    const now = new Date();

    // 1. Find candidate tasks due for reminder
    // Condition: reminderAt <= now, reminderSent = false, status != 'completed'
    const candidateTasks = await Task.find({
      reminderAt: { $ne: null, $lte: now },
      reminderSent: { $ne: true },
      status: { $ne: 'completed' },
    })
      .limit(50)
      .select('_id title description dueDate priority category user reminderAt');

    for (const task of candidateTasks) {
      if (!task.user) {
        continue;
      }

      // 2. ATOMIC LOCK: Claim this task atomically so no other worker/interval processes it
      const claimedTask = await Task.findOneAndUpdate(
        {
          _id: task._id,
          reminderSent: { $ne: true },
          status: { $ne: 'completed' },
        },
        {
          $set: {
            reminderSent: true,
            reminderSentAt: new Date(),
          },
        },
        { new: true }
      );

      // If another worker claimed it or it was completed in the interim, skip
      if (!claimedTask) {
        continue;
      }

      processedCount++;

      // 3. Fetch user and check notification preferences
      const user = await User.findById(claimedTask.user);
      const prefs = user?.notificationPreferences || {
        pushEnabled: true,
        taskReminders: true,
        dueDateReminders: true,
        quietHours: { enabled: false },
      };

      // 4. Always record in-app notification record
      const notificationMessage = claimedTask.description
        ? claimedTask.description.slice(0, 150)
        : `Your task "${claimedTask.title}" has a scheduled mindful reminder.`;

      const notification = await Notification.create({
        user: claimedTask.user,
        task: claimedTask._id,
        title: `Reminder: ${claimedTask.title}`,
        message: notificationMessage,
        type: 'reminder',
        metadata: {
          dueDate: claimedTask.dueDate,
          priority: claimedTask.priority,
          category: claimedTask.category,
        },
      });

      // 5. Send Web Push if user has reminders enabled and is not in quiet hours
      const shouldPush =
        prefs.pushEnabled !== false &&
        prefs.taskReminders !== false &&
        !isQuietHours(prefs.quietHours);

      if (shouldPush) {
        try {
          const pushResult = await pushService.sendNotificationToUser(claimedTask.user, {
            title: `Reminder: ${claimedTask.title}`,
            body: notificationMessage,
            taskId: claimedTask._id,
            notificationId: notification._id,
            url: `/dashboard?task=${claimedTask._id}`,
          });
          pushedCount += pushResult.sentCount || 0;
        } catch (pushErr) {
          console.error(`[Scheduler] Push delivery failed for task ${claimedTask._id}:`, pushErr.message);
        }
      }
    }
  } catch (error) {
    console.error('[ReminderScheduler Error]:', error.message);
  } finally {
    isProcessing = false;
  }

  return { processedCount, pushedCount };
}

/**
 * Initializes and starts the automated cron scheduler (every minute)
 */
function startReminderScheduler() {
  if (cronJob) {
    return cronJob;
  }

  console.log('[ReminderScheduler] Initializing automated reminder cron job (every minute)...');
  // Runs every minute
  cronJob = cron.schedule('* * * * *', async () => {
    try {
      await processDueReminders();
    } catch (err) {
      console.error('[ReminderScheduler] Cron iteration error:', err.message);
    }
  });

  return cronJob;
}

/**
 * Stops the automated cron scheduler (for testing and graceful shutdown)
 */
function stopReminderScheduler() {
  if (cronJob) {
    cronJob.stop();
    cronJob = null;
    console.log('[ReminderScheduler] Reminder scheduler stopped.');
  }
}

module.exports = {
  processDueReminders,
  startReminderScheduler,
  stopReminderScheduler,
  isQuietHours,
};
