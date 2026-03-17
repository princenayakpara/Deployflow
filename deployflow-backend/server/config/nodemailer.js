const nodemailer = require('nodemailer');

let transporter = null;

/**
 * Returns a singleton Nodemailer transporter.
 * Uses Ethereal (fake SMTP) in development if EMAIL_USER is not set.
 */
const getTransporter = async () => {
  if (transporter) return transporter;

  if (process.env.EMAIL_USER) {
    // ── Production: real SMTP ─────────────────────────────
    transporter = nodemailer.createTransport({
      host:   process.env.EMAIL_HOST || 'smtp.gmail.com',
      port:   parseInt(process.env.EMAIL_PORT) || 587,
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  } else {
    // ── Development: Ethereal test account ────────────────
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host:   'smtp.ethereal.email',
      port:   587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('📧 Ethereal test email configured:', testAccount.user);
  }

  // Verify connection
  transporter.verify((err) => {
    if (err) console.warn('⚠️  Email transporter warning:', err.message);
    else     console.log('✅ Email transporter ready');
  });

  return transporter;
};

module.exports = { getTransporter };
