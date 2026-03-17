const { getTransporter } = require('../config/nodemailer');
const nodemailer = require('nodemailer');

// ── Shared HTML shell ──────────────────────────────────────
const htmlShell = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>DeployFlow</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0f;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#111118;border:1px solid #2a2a3a;border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background:#16161f;padding:24px 32px;border-bottom:1px solid #2a2a3a;">
              <span style="display:inline-flex;align-items:center;gap:10px;">
                <span style="display:inline-block;width:32px;height:32px;background:#5b4fd4;border-radius:8px;text-align:center;line-height:32px;font-size:16px;font-weight:800;color:#fff;">DF</span>
                <span style="font-size:18px;font-weight:700;color:#e8e8f0;letter-spacing:-0.3px;">DeployFlow</span>
              </span>
            </td>
          </tr>
          <!-- Content -->
          <tr><td style="padding:32px;">${content}</td></tr>
          <!-- Footer -->
          <tr>
            <td style="background:#0a0a0f;padding:20px 32px;border-top:1px solid #2a2a3a;text-align:center;">
              <p style="margin:0;font-size:12px;color:#606078;">
                © ${new Date().getFullYear()} DeployFlow · 
                <a href="${process.env.CLIENT_URL}" style="color:#7c6af7;text-decoration:none;">Visit dashboard</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

const btnStyle = (color = '#5b4fd4') =>
  `display:inline-block;background:${color};color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-top:20px;`;

// ── 1. Welcome email ───────────────────────────────────────
const sendWelcomeEmail = async (user) => {
  const transporter = await getTransporter();

  const content = `
    <h1 style="margin:0 0 8px;font-size:22px;font-weight:700;color:#e8e8f0;letter-spacing:-0.5px;">
      Welcome to DeployFlow 🚀
    </h1>
    <p style="color:#9898b0;font-size:14px;line-height:1.6;margin:0 0 20px;">
      Hey ${user.name?.split(' ')[0] || 'there'}, your account is ready. Deploy your first project in under 60 seconds.
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;border:1px solid #2a2a3a;border-radius:10px;margin-bottom:24px;">
      <tr>
        <td style="padding:16px 20px;border-bottom:1px solid #2a2a3a;">
          <span style="color:#9898b0;font-size:12px;">ACCOUNT</span>
          <span style="float:right;color:#e8e8f0;font-size:13px;font-weight:600;">${user.email}</span>
        </td>
        <tr><td style="padding:16px 20px;">
          <span style="color:#9898b0;font-size:12px;">PLAN</span>
          <span style="float:right;color:#7c6af7;font-size:13px;font-weight:600;">Free tier</span>
        </td></tr>
      </tr>
    </table>
    <p style="color:#9898b0;font-size:13px;line-height:1.6;margin:0 0 4px;">Get started by:</p>
    <ul style="color:#9898b0;font-size:13px;line-height:1.8;padding-left:18px;margin:0 0 24px;">
      <li>Connecting your GitHub repository</li>
      <li>Choosing your framework preset</li>
      <li>Clicking Deploy — that's it</li>
    </ul>
    <a href="${process.env.CLIENT_URL}/projects" style="${btnStyle()}">
      Create your first project →
    </a>`;

  const info = await transporter.sendMail({
    from:    process.env.EMAIL_FROM || '"DeployFlow" <noreply@deployflow.app>',
    to:      user.email,
    subject: 'Welcome to DeployFlow 🚀',
    html:    htmlShell(content),
  });

  console.log(`📧 Welcome email sent to ${user.email}`, nodemailer.getTestMessageUrl(info) || '');
  return info;
};

// ── 2. Deployment success email ───────────────────────────
const sendDeploySuccessEmail = async (user, deployment, project) => {
  const transporter = await getTransporter();
  const duration    = deployment.durationMs
    ? `${Math.round(deployment.durationMs / 1000)}s`
    : '—';

  const content = `
    <div style="display:inline-block;background:rgba(34,197,94,.12);border:1px solid rgba(34,197,94,.3);border-radius:6px;padding:4px 12px;font-size:12px;font-weight:600;color:#4ade80;margin-bottom:16px;">
      ✓ Deployment Ready
    </div>
    <h1 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#e8e8f0;letter-spacing:-0.5px;">
      ${project.name} deployed successfully
    </h1>
    <p style="color:#9898b0;font-size:14px;line-height:1.6;margin:0 0 20px;">
      Your deployment is live and serving traffic on the edge.
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;border:1px solid #2a2a3a;border-radius:10px;margin-bottom:24px;">
      ${[
        ['Project',   project.name],
        ['Branch',    deployment.branch],
        ['Commit',    deployment.commitHash?.slice(0,7) || '—'],
        ['Duration',  duration],
        ['URL',       `<a href="https://${deployment.deployedUrl}" style="color:#7c6af7;">${deployment.deployedUrl}</a>`],
      ].map(([k,v], i, arr) =>
        `<tr><td style="padding:12px 20px;${i < arr.length-1 ? 'border-bottom:1px solid #2a2a3a;' : ''}">
          <span style="color:#9898b0;font-size:12px;">${k.toUpperCase()}</span>
          <span style="float:right;color:#e8e8f0;font-size:13px;font-weight:600;">${v}</span>
        </td></tr>`
      ).join('')}
    </table>
    <a href="https://${deployment.deployedUrl}" style="${btnStyle('#22c55e')}">
      Visit live site →
    </a>`;

  const info = await transporter.sendMail({
    from:    process.env.EMAIL_FROM || '"DeployFlow" <noreply@deployflow.app>',
    to:      user.email,
    subject: `✓ ${project.name} deployed successfully`,
    html:    htmlShell(content),
  });

  console.log(`📧 Deploy success email sent to ${user.email}`);
  return info;
};

// ── 3. Deployment failure email ───────────────────────────
const sendDeployFailureEmail = async (user, deployment, project) => {
  const transporter = await getTransporter();

  const content = `
    <div style="display:inline-block;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);border-radius:6px;padding:4px 12px;font-size:12px;font-weight:600;color:#f87171;margin-bottom:16px;">
      ✕ Deployment Failed
    </div>
    <h1 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#e8e8f0;letter-spacing:-0.5px;">
      ${project.name} deployment failed
    </h1>
    <p style="color:#9898b0;font-size:14px;line-height:1.6;margin:0 0 20px;">
      ${deployment.errorMessage || 'The build encountered an error. Check the logs for details.'}
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;border:1px solid #2a2a3a;border-radius:10px;margin-bottom:24px;">
      ${[
        ['Project', project.name],
        ['Branch',  deployment.branch],
        ['Commit',  deployment.commitHash?.slice(0,7) || '—'],
      ].map(([k,v]) =>
        `<tr><td style="padding:12px 20px;border-bottom:1px solid #2a2a3a;">
          <span style="color:#9898b0;font-size:12px;">${k.toUpperCase()}</span>
          <span style="float:right;color:#e8e8f0;font-size:13px;font-weight:600;">${v}</span>
        </td></tr>`
      ).join('')}
    </table>
    <a href="${process.env.CLIENT_URL}/deployments/${deployment._id}" style="${btnStyle('#ef4444')}">
      View build logs →
    </a>`;

  const info = await transporter.sendMail({
    from:    process.env.EMAIL_FROM || '"DeployFlow" <noreply@deployflow.app>',
    to:      user.email,
    subject: `✕ ${project.name} deployment failed`,
    html:    htmlShell(content),
  });

  console.log(`📧 Deploy failure email sent to ${user.email}`);
  return info;
};

module.exports = {
  sendWelcomeEmail,
  sendDeploySuccessEmail,
  sendDeployFailureEmail,
};
