
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.BREVO_SMTP_HOST,
  port: Number(process.env.BREVO_SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.BREVO_SMTP_LOGIN,
    pass: process.env.BREVO_SMTP_KEY,
  },
});

// Common email sending function
const sendEmail = async ({ to, subject, text, html }) => {
  return transporter.sendMail({
    from: {
      name: 'QTrack Support',
      address: process.env.BREVO_SENDER_EMAIL,
    },
    to,
    subject,
    text,
    html,
  });
};

// Password reset email
const sendPasswordResetEmail = async (email, resetUrl) => {
  await sendEmail({
    to: email,
    subject: 'QTrack - Reset Your Password',
    text: `You requested a password reset for your QTrack account.

Open this link to reset your password:
${resetUrl}

This link expires in 15 minutes.

If you did not request this, you can ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 24px;">
        <h2 style="color: #2563EB;">QTrack Password Reset</h2>
        <p>You requested a password reset for your QTrack account.</p>
        <p>Click below to create a new password:</p>
        <a href="${resetUrl}"
           style="display: inline-block; background: #2563EB; color: white;
           padding: 12px 22px; text-decoration: none; border-radius: 6px;">
          Reset Password
        </a>
        <p style="margin-top: 24px;">This link expires in 15 minutes.</p>
        <p>If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
};

module.exports = {
  sendEmail,
  sendPasswordResetEmail,
};
