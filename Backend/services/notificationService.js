
const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendEmail } = require('./emailService');

// Notification types that should trigger emails.
const EMAIL_NOTIFICATION_TYPES = [
  'booking',
  'reminder',
  'doctor_availability',
  'consultation_started',
  'consultation_completed',
  'token_cancelled',
  'emergency',
];

// Escape dynamic text before inserting it into HTML.
const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

// Send an email notification.
const sendNotificationEmail = async (userId, notification) => {
  if (!EMAIL_NOTIFICATION_TYPES.includes(notification.type)) {
    return;
  }

  const user = await User.findById(userId).select('email');

  if (!user?.email) {
    return;
  }

  const title = escapeHtml(notification.title);
  const message = escapeHtml(notification.message);
  const tokenId = escapeHtml(notification.tokenId);

  await sendEmail({
    to: user.email,
    subject: `QTrack - ${notification.title}`,
    text: `${notification.title}\n\n${notification.message}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 550px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #2563EB;">QTrack Hospital</h2>
        <h3>${title}</h3>
        <p style="color: #4b5563; line-height: 1.6;">${message}</p>
        ${tokenId ? `<p><strong>Token ID:</strong> ${tokenId}</p>` : ''}
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="font-size: 12px; color: #9ca3af;">
          This is an automated notification from QTrack Hospital.
        </p>
      </div>
    `,
  });
};

// Create an in-app notification and attempt email delivery.
const notify = async (
  userId,
  {
    tokenId = '',
    title,
    message,
    type = 'booking',
    channel = 'in_app',
  }
) => {
  const notification = await Notification.create({
    userId,
    tokenId,
    title,
    message,
    type,
    channel,
  });

  try {
    await sendNotificationEmail(userId, notification);
  } catch (error) {
    console.error('QTrack notification email failed:', error.message);
  }

  return notification;
};

/**
 * Same as notify(), but prevents notification errors
 * from interrupting the main QTrack operation.
 */
const notifySafe = async (userId, payload) => {
  if (!userId) return null;

  try {
    return await notify(userId, payload);
  } catch (error) {
    console.error('QTrack notification failed:', error.message);
    return null;
  }
};

const listForUser = (userId, limit = 100) =>
  Notification.find({ userId }).sort({ createdAt: -1 }).limit(limit);

const unreadCount = (userId) =>
  Notification.countDocuments({ userId, isRead: false });

const markRead = async (id, userId) => {
  const notification = await Notification.findById(id);

  if (!notification) return null;
  if (String(notification.userId) !== String(userId)) return null;

  notification.isRead = true;
  await notification.save();

  return notification;
};

const markAllRead = (userId) =>
  Notification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true } }
  );

module.exports = {
  notify,
  notifySafe,
  listForUser,
  unreadCount,
  markRead,
  markAllRead,
};
