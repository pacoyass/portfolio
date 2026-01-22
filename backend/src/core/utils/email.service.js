import nodemailer from "nodemailer";
import { config } from "../config/index.js";

export class EmailService {
  static transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.port === 465,
    auth: {
      user: config.email.user,
      pass: config.email.pass,
    },
  });

  static BRAND_COLOR = "#6366f1";
  static BG_COLOR = "#0a0a0b";
  static CARD_BG = "#141416";
  static TEXT_COLOR = "#d1d1d6";

  static getBaseTemplate(content, previewText) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${previewText}</title>
        <style>
          body { margin: 0; padding: 0; background-color: ${EmailService.BG_COLOR}; color: ${EmailService.TEXT_COLOR}; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
          .container { max-width: 600px; margin: 40px auto; padding: 0 20px; }
          .card { background-color: ${EmailService.CARD_BG}; border-radius: 16px; border: 1px solid rgba(255,255,255,0.08); padding: 48px; box-shadow: 0 20px 40px -5px rgba(0,0,0,0.4); text-align: center; }
          .logo { color: #fff; font-size: 24px; font-weight: 800; margin-bottom: 40px; text-decoration: none; display: inline-block; letter-spacing: -0.5px; }
          .logo span { color: ${EmailService.BRAND_COLOR}; }
          .heading { color: #ffffff; font-size: 26px; font-weight: 700; margin: 0 0 16px; letter-spacing: -0.5px; }
          .text { color: ${EmailService.TEXT_COLOR}; font-size: 16px; line-height: 1.6; margin: 0 0 24px; }
          .button { display: inline-block; padding: 14px 32px; background-color: ${EmailService.BRAND_COLOR}; color: #ffffff !important; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 16px; transition: all 0.2s; margin: 8px 0 32px; box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3); }
          .button:hover { background-color: #5558e6; transform: translateY(-1px); box-shadow: 0 6px 16px rgba(99, 102, 241, 0.4); }
          .footer { margin-top: 40px; text-align: center; color: #52525b; font-size: 13px; line-height: 1.5; }
          .footer a { color: #71717a; text-decoration: underline; }
          .divider { height: 1px; background-color: rgba(255,255,255,0.08); margin: 32px 0; }
          .code-block { background-color: rgba(0,0,0,0.3); border-radius: 12px; padding: 20px; font-family: 'SF Mono', SFMono-Regular, Consolas, 'Liberation Mono', Menlo, monospace; font-size: 24px; color: ${EmailService.BRAND_COLOR}; letter-spacing: 6px; border: 1px solid rgba(255,255,255,0.05); margin: 24px 0; font-weight: 700; }
          .meta-item { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.05); font-size: 14px; }
          .meta-label { color: #71717a; }
          .meta-value { color: #fff; font-weight: 500; }
          @media (max-width: 600px) {
            .container { margin: 20px auto; }
            .card { padding: 32px 20px; }
            .heading { font-size: 22px; }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="card">
            <a href="#" class="logo">ANTI<span>GRAVITY</span></a>
            ${content}
            <div class="divider"></div>
            <div class="footer">
              <p>Sent by Antigravity OS Security System</p>
              <p>If you have any questions, visit our <a href="#">Help Center</a>.</p>
              <p style="margin-top: 20px; font-size: 11px; opacity: 0.6;">
                This email was intended for you. If you were not expecting this, please secure your account.
              </p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  static async sendEmail(to, subject, html) {
    try {
      const info = await EmailService.transporter.sendMail({
        from: config.email.from,
        to,
        subject,
        html,
      });
      console.log(`[EmailService] Email sent to ${to}: ${info.messageId}`);
      return true;
    } catch (error) {
      console.error("[EmailService] Send failed:", error);
      return false;
    }
  }

  static async sendVerificationEmail(to, verifyLink) {
    const content = `
      <h1 class="heading">Verify your identity</h1>
      <p class="text">Welcome to Antigravity. To maintain the security of your account, please verify your email address to proceed.</p>
      <a href="${verifyLink}" class="button">Verify Account</a>
      <p class="text" style="font-size: 14px; color: #71717a;">This link is valid for 24 hours. If you didn't create an account, you can safely ignore this email.</p>
    `;
    return EmailService.sendEmail(
      to,
      "Verify Your Email Address",
      EmailService.getBaseTemplate(content, "Verify your email address"),
    );
  }

  static async sendPasswordResetEmail(to, resetLink) {
    const content = `
      <h1 class="heading">Reset password</h1>
      <p class="text">We received a request to reset your password. Click the button below to create a new strong password.</p>
      <a href="${resetLink}" class="button">Reset Password</a>
      <p class="text" style="font-size: 14px; color: #71717a;">This link expires in 1 hour. If you didn't request a password reset, please secure your account immediately.</p>
    `;
    return EmailService.sendEmail(
      to,
      "Reset Your Password",
      EmailService.getBaseTemplate(content, "Reset your password"),
    );
  }

  static async sendMfaAlert(to, enabled) {
    const content = `
      <h1 class="heading">Security Update</h1>
      <p class="text">
        Multi-Factor Authentication (MFA) has been <strong>${enabled ? "enabled" : "disabled"}</strong> for your account.
      </p>
      <div style="background: rgba(99, 102, 241, 0.1); border-radius: 8px; padding: 16px; margin: 24px 0;">
        <p style="margin: 0; color: ${enabled ? "#818cf8" : "#f87171"}; font-weight: 500;">
          ${enabled ? "Your account is now more secure." : "Warning: Your account security is reduced."}
        </p>
      </div>
      <p class="text">If you did not authorize this change, please contact support immediately.</p>
    `;
    return EmailService.sendEmail(
      to,
      `Security Alert: MFA ${enabled ? "Enabled" : "Disabled"}`,
      EmailService.getBaseTemplate(content, `MFA was ${enabled ? "enabled" : "disabled"}`),
    );
  }

  static async sendNewLoginAlert(
    to,
    deviceInfo,
  ) {
    const content = `
      <h1 class="heading">New Login Detected</h1>
      <p class="text">We noticed a new sign-in to your account from an unrecognized device.</p>
      
      <div style="text-align: left; background: rgba(255,255,255,0.03); border-radius: 12px; padding: 24px; margin: 24px 0; border: 1px solid rgba(255,255,255,0.05);">
        <div class="meta-item">
          <span class="meta-label">Device</span>
          <span class="meta-value">${deviceInfo.os || "Unknown OS"} - ${deviceInfo.browser || "Unknown Browser"}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Location</span>
          <span class="meta-value">${deviceInfo.location || "Unknown Location"}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">IP Address</span>
          <span class="meta-value">${deviceInfo.ip || "Unknown IP"}</span>
        </div>
        <div class="meta-item" style="border-bottom: none;">
          <span class="meta-label">Time</span>
          <span class="meta-value">${new Date().toUTCString()}</span>
        </div>
      </div>

      <p class="text">If this was you, you can ignore this email. If not, verify your account activity immediately.</p>
      <a href="${config.appUrl || "#"}/dashboard/security" class="button" style="background-color: #ef4444; margin-top: 10px;">Secure My Account</a>
    `;
    return EmailService.sendEmail(
      to,
      "New Login Detected",
      EmailService.getBaseTemplate(content, "New login detected on your account"),
    );
  }
}
