import nodemailer, { Transporter } from "nodemailer";
import prisma from "@/lib/prisma";

export interface DocumentExpiryEmailPayload {
  documentId: string;
  documentTitle: string;
  documentType: string;
  documentNumber?: string | null;
  staffName?: string | null;
  staffEmail?: string | null;
  branchName?: string | null;
  expiryDate: Date;
  daysRemaining: number;
  recipientEmails: string[];
  notes?: string | null;
}

let transporterInstance: Transporter | null = null;

function getEmailTransporter(): Transporter | null {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  if (!transporterInstance) {
    const port = parseInt(process.env.SMTP_PORT || "587", 10);
    const secure = process.env.SMTP_SECURE === "true" || port === 465;

    transporterInstance = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user,
        pass,
      },
      tls: {
        rejectUnauthorized: false, // Prevents self-signed cert issues in varied server environments
      },
    });
  }

  return transporterInstance;
}

/**
 * Generate a responsive HTML email for document expiration alerts
 */
function buildExpiryEmailHtml(payload: DocumentExpiryEmailPayload): string {
  const {
    documentTitle,
    documentType,
    documentNumber,
    staffName,
    branchName,
    expiryDate,
    daysRemaining,
    notes,
  } = payload;

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
  }).format(expiryDate);

  const isExpired = daysRemaining <= 0;
  const isCritical = daysRemaining <= 10 && !isExpired;

  const statusBg = isExpired ? "#ef4444" : isCritical ? "#f97316" : "#eab308";
  const statusLabel = isExpired
    ? "EXPIRED DOCUMENT"
    : isCritical
    ? `CRITICAL: EXPIRES IN ${daysRemaining} DAY${daysRemaining === 1 ? "" : "S"}`
    : `UPCOMING EXPIRATION: ${daysRemaining} DAYS REMAINING`;

  const urgencyMessage = isExpired
    ? `This document expired on <strong>${formattedDate}</strong> (${Math.abs(daysRemaining)} days ago). Urgent action is required to avoid compliance, legal, or operational interruptions.`
    : isCritical
    ? `This document will expire in <strong>${daysRemaining} day${daysRemaining === 1 ? "" : "s"}</strong> on <strong>${formattedDate}</strong>. Since less than 10 days remain and no renewal has been recorded, daily reminder notices will be triggered.`
    : `This document is scheduled to expire next month on <strong>${formattedDate}</strong> (${daysRemaining} days remaining). Alternate day reminders have commenced.`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Document Expiration Alert</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #09090b; color: #f4f4f5; margin: 0; padding: 24px; }
    .container { max-width: 620px; margin: 0 auto; background-color: #18181b; border: 1px solid #27272a; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
    .header { padding: 32px 32px 24px; background: linear-gradient(135deg, #18181b 0%, #27272a 100%); border-bottom: 1px solid #27272a; text-align: left; }
    .brand-badge { display: inline-block; font-size: 11px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; color: #f59e0b; margin-bottom: 8px; }
    .title { font-size: 22px; font-weight: 800; color: #ffffff; margin: 0; letter-spacing: -0.5px; }
    .status-banner { display: inline-block; margin-top: 16px; padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 800; letter-spacing: 0.5px; color: #ffffff; background-color: ${statusBg}; }
    .body-content { padding: 32px; }
    .notice-box { background-color: #27272a50; border-left: 4px solid ${statusBg}; padding: 14px 18px; border-radius: 8px; margin-bottom: 24px; font-size: 14px; line-height: 1.6; color: #d4d4d8; }
    .details-table { width: 100%; border-collapse: collapse; margin-bottom: 28px; }
    .details-table td { padding: 12px 14px; border-bottom: 1px solid #27272a; font-size: 13px; }
    .details-table tr:last-child td { border-bottom: none; }
    .label { color: #a1a1aa; font-weight: 600; width: 38%; }
    .value { color: #ffffff; font-weight: 700; }
    .action-button { display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #000000; font-weight: 800; font-size: 14px; padding: 14px 28px; text-decoration: none; border-radius: 10px; text-align: center; margin-top: 8px; }
    .footer { padding: 24px 32px; background-color: #121215; border-top: 1px solid #27272a; font-size: 12px; color: #71717a; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="brand-badge">AARNA INDIAN FOOD &bull; COMPLIANCE SYSTEM</div>
      <h1 class="title">Document Expiration Notice</h1>
      <div class="status-banner">${statusLabel}</div>
    </div>

    <div class="body-content">
      <div class="notice-box">
        ${urgencyMessage}
      </div>

      <table class="details-table">
        <tr>
          <td class="label">Document Name</td>
          <td class="value">${documentTitle}</td>
        </tr>
        <tr>
          <td class="label">Document Category / Type</td>
          <td class="value">${documentType.replace(/_/g, " ")}</td>
        </tr>
        ${
          documentNumber
            ? `<tr>
                 <td class="label">Reference / Doc #</td>
                 <td class="value">${documentNumber}</td>
               </tr>`
            : ""
        }
        ${
          staffName
            ? `<tr>
                 <td class="label">Staff Member</td>
                 <td class="value">${staffName} ${payload.staffEmail ? `(${payload.staffEmail})` : ""}</td>
               </tr>`
            : ""
        }
        <tr>
          <td class="label">Assigned Branch</td>
          <td class="value">${branchName || "All Branches / General"}</td>
        </tr>
        <tr>
          <td class="label">Expiration Date</td>
          <td class="value" style="color: ${statusBg}; font-size: 14px;">${formattedDate}</td>
        </tr>
        ${
          notes
            ? `<tr>
                 <td class="label">Notes / Instructions</td>
                 <td class="value" style="color: #a1a1aa; font-weight: 400;">${notes}</td>
               </tr>`
            : ""
        }
      </table>

      <div style="text-align: center; margin: 32px 0 16px;">
        <p style="font-size: 13px; color: #a1a1aa; margin-bottom: 12px;">
          Log into the management dashboard to record renewal or update document status:
        </p>
        <a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/management/settings?tab=document-alerts" class="action-button">
          Open Document Management
        </a>
      </div>
    </div>

    <div class="footer">
      <p style="margin: 0 0 6px;">
        This automated notification was generated by the Aarna Indian Food Automated Expiration Monitor.
      </p>
      <p style="margin: 0;">
        Reminders will recur based on compliance urgency until action is taken in the system.
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Dispatch notification email to all recipients
 */
export async function sendDocumentExpiryEmail(
  payload: DocumentExpiryEmailPayload
): Promise<{ success: boolean; sentCount: number; errors: string[] }> {
  const recipients = Array.from(
    new Set(
      payload.recipientEmails
        .map((e) => e.trim().toLowerCase())
        .filter((e) => e.includes("@"))
    )
  );

  if (recipients.length === 0) {
    return { success: false, sentCount: 0, errors: ["No valid recipient email addresses specified."] };
  }

  const transporter = getEmailTransporter();
  const errors: string[] = [];
  let sentCount = 0;

  const isExpired = payload.daysRemaining <= 0;
  const isCritical = payload.daysRemaining <= 10 && !isExpired;
  const urgencyPrefix = isExpired ? "[EXPIRED] " : isCritical ? "[CRITICAL ALERT] " : "[UPCOMING EXPIRY] ";
  const subject = `${urgencyPrefix}${payload.documentTitle} (${payload.documentType.replace(/_/g, " ")}) - Expiration Notice`;

  const html = buildExpiryEmailHtml(payload);
  const from = process.env.SMTP_FROM || '"Aarna Indian Food Compliance" <no-reply@aarna-food.com>';

  // If no SMTP configured yet, record simulation in log so system stays operable and admins see it
  if (!transporter) {
    console.warn(
      `[EmailService] SMTP credentials not set in environment. Simulating dispatch for doc: "${payload.documentTitle}" to recipients: ${recipients.join(", ")}`
    );

    for (const email of recipients) {
      await prisma.emailNotificationLog.create({
        data: {
          documentId: payload.documentId,
          recipientEmail: email,
          subject,
          status: "FAILED",
          errorMessage: "SMTP credentials not configured in .env (SMTP_HOST, SMTP_USER, SMTP_PASS)",
        },
      });
    }

    return {
      success: false,
      sentCount: 0,
      errors: [
        "SMTP not configured. Please define SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in .env file to enable live email delivery.",
      ],
    };
  }

  for (const recipient of recipients) {
    try {
      await transporter.sendMail({
        from,
        to: recipient,
        subject,
        html,
      });

      await prisma.emailNotificationLog.create({
        data: {
          documentId: payload.documentId,
          recipientEmail: recipient,
          subject,
          status: "SENT",
        },
      });

      sentCount++;
    } catch (err: unknown) {
      console.error(`[EmailService] Failed to send email to ${recipient}:`, err);
      const errMsg = err instanceof Error ? err.message : "Unknown error";
      errors.push(`${recipient}: ${errMsg}`);

      await prisma.emailNotificationLog.create({
        data: {
          documentId: payload.documentId,
          recipientEmail: recipient,
          subject,
          status: "FAILED",
          errorMessage: errMsg,
        },
      });
    }
  }

  return {
    success: sentCount > 0,
    sentCount,
    errors,
  };
}

export interface PasswordChangeOtpEmailPayload {
  toEmail: string;
  userName: string;
  otpCode: string;
  expiresMinutes: number;
}

/**
 * Send a 6-digit email OTP verification code for password changes
 */
export async function sendPasswordChangeOtpEmail(
  payload: PasswordChangeOtpEmailPayload
): Promise<{ success: boolean; error?: string }> {
  const transporter = getEmailTransporter();
  if (!transporter) {
    return {
      success: false,
      error:
        "Email service (SMTP) is not configured. Please ask an administrator to configure SMTP_HOST, SMTP_USER, and SMTP_PASS in .env.",
    };
  }

  const from =
    process.env.SMTP_FROM || '"Aarna Indian Food Security" <no-reply@aarna-food.com>';
  const subject = `Password Change Verification Code: ${payload.otpCode}`;

  const safeName = payload.userName.replace(/[<>&"]/g, "");
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body style="margin:0;padding:24px;background-color:#09090b;font-family:Arial,Helvetica,sans-serif;color:#f4f4f5;">
        <div style="max-width:520px;margin:0 auto;background-color:#18181b;border:1px solid #27272a;border-radius:16px;overflow:hidden;">
          <div style="padding:20px 24px;border-bottom:1px solid #27272a;background-color:#111113;">
            <p style="margin:0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#f59e0b;font-weight:700;">
              Aarna Indian Food &bull; Account Security
            </p>
            <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;color:#ffffff;">
              Password Change Verification
            </h1>
          </div>
          <div style="padding:24px;">
            <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#d4d4d8;">
              Hello <strong>${safeName || "Team Member"}</strong>,
            </p>
            <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#a1a1aa;">
              Use the verification code below to confirm your password change request on your profile:
            </p>
            <div style="margin:0 0 20px;padding:18px;background-color:#09090b;border:1px solid #3f3f46;border-radius:12px;text-align:center;">
              <span style="font-family:'Courier New',monospace;font-size:32px;font-weight:800;letter-spacing:8px;color:#f59e0b;">
                ${payload.otpCode}
              </span>
            </div>
            <p style="margin:0 0 8px;font-size:12px;color:#a1a1aa;">
              This code expires in <strong>${payload.expiresMinutes} minutes</strong> and can only be used once.
            </p>
            <p style="margin:0;font-size:12px;color:#71717a;">
              If you did not request a password change, you can safely ignore this email and keep your current password.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;

  try {
    await transporter.sendMail({
      from,
      to: payload.toEmail.trim(),
      subject,
      html,
    });
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to send verification email.";
    console.error("[EmailService] Failed to send password OTP:", message);
    return {
      success: false,
      error: `Failed to send OTP email: ${message}`,
    };
  }
}

export interface ContactInquiryEmailPayload {
  toEmail: string;
  companyName: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
}

/**
 * Forward public contact form inquiries to the company email via SMTP
 */
export async function sendContactInquiryEmail(
  payload: ContactInquiryEmailPayload
): Promise<{ success: boolean; error?: string }> {
  const transporter = getEmailTransporter();
  if (!transporter) {
    return {
      success: false,
      error:
        "Online email delivery is currently unavailable. Please call or email our team directly using the contact details listed on this page.",
    };
  }

  const from =
    process.env.SMTP_FROM || `"${payload.companyName} Website" <no-reply@aarna-food.com>`;
  const cleanName = payload.senderName.replace(/[<>&"]/g, "");
  const cleanSubject = (payload.subject || "Website Inquiry").replace(/[\r\n]/g, " ");
  const cleanMessage = payload.message
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br />");

  try {
    await transporter.sendMail({
      from,
      to: payload.toEmail.trim(),
      replyTo: payload.senderEmail.trim(),
      subject: `[Website Contact] ${cleanSubject} — from ${cleanName}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#18181b;color:#f4f4f5;border-radius:12px;">
          <h2 style="margin:0 0 12px;color:#f59e0b;">New Contact Inquiry</h2>
          <p style="margin:0 0 6px;font-size:13px;"><strong>From:</strong> ${cleanName} (${payload.senderEmail})</p>
          <p style="margin:0 0 14px;font-size:13px;"><strong>Subject:</strong> ${cleanSubject}</p>
          <div style="padding:14px;background:#09090b;border:1px solid #27272a;border-radius:8px;font-size:13px;line-height:1.6;">
            ${cleanMessage}
          </div>
        </div>
      `,
    });
    return { success: true };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : "Failed to send message.";
    return { success: false, error: errMsg };
  }
}

