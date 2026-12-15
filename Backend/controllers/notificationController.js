const notificationService = require('../services/notificationService');
const { ok } = require('../utils/sendResponse');

// GET /api/notifications
exports.getNotifications = async (req, res, next) => {
  try {
    const notifications = await notificationService.listForUser(req.user._id);
    return ok(res, notifications);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/notifications/:id/read
exports.markRead = async (req, res, next) => {
  try {
    const notification = await notificationService.markRead(req.params.id, req.user._id);
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    return ok(res, notification);
  } catch (error) {
    return next(error);
  }
};

// PUT /api/notifications/read-all
exports.markAllRead = async (req, res, next) => {
  try {
    await notificationService.markAllRead(req.user._id);
    return ok(res, { message: 'All notifications marked as read' });
  } catch (error) {
    return next(error);
  }
};