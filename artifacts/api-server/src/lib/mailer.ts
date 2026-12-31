import { and, eq } from "drizzle-orm";
import { db, portalRecordsTable } from "@workspace/db";
import nodemailer from "nodemailer";

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;

export const mailConfigured = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);

/**
 * True only in the development workspace while no mail account is set up.
 * Codes and reset links are then returned to the browser. Never true when published.
 */
export const previewMode =
  !mailConfigured && !process.env.REPLIT_DEPLOYMENT && process.env.NODE_ENV === "development";

const transport = mailConfigured
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT || 587),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
  : null;

async function send(to: string, subject: string, text: string, html: string): Promise<void> {
  if (!transport) {
    if (previewMode) return;
    throw new Error("Email is not set up.");
  }
  await transport.sendMail({
    from: EMAIL_FROM || `Labour Code Advisor <${SMTP_USER}>`,
    to,
    subject,
    text,
    html,
  });
}

const layout = (body: string) => `<div style="background:#f3f5f7;padding:28px;font-family:Arial,sans-serif;color:#0f2a45">
<div style="max-width:480px;margin:auto;background:#fff;border-radius:14px;padding:28px">
<p style="font-weight:bold;margin:0 0 20px">Labour Code <span style="color:#e8912d">Advisor</span></p>${body}</div>
<p style="text-align:center;font-size:12px;color:#5b6b7c">Labour Code Advisor · New Delhi · Noida · Gurugram · Bhopal<br>We never ask for your password by email or phone.</p></div>`;

export function sendCodeEmail(to: string, code: string): Promise<void> {
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  return send(
    to,
    `${spaced} is your Labour Code Advisor code`,
    `Your sign-in code is ${spaced}. It works once, for 10 minutes. Never share this code. If you did not try to sign in, do not use the code and change your password.`,
    layout(`<h2 style="margin:0 0 8px">Your sign-in code</h2><p>Enter this code on the sign-in page. It works once, for 10 minutes.</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px;text-align:center;background:#fdf1e2;border-radius:10px;padding:16px">${spaced}</p>
<p><b>Never share this code</b><br>Our team will not ask you for it by phone, WhatsApp or email.</p>
<p style="font-size:13px;color:#5b6b7c">If you did not try to sign in, do not use the code and change your password.</p>`),
  );
}

export function sendUserInvitation(to: string, inviteUrl: string): Promise<Mail> {
  return sendMessage(
    to,
    "You have been invited to Labour Code Advisor",
    `An administrator invited you to create your Labour Code Advisor account. Set a password using this one-time link: ${inviteUrl}\n\nThe link expires in 72 hours.`,
    `<h2 style="margin:0 0 8px">Complete your account setup</h2><p>An administrator invited you to Labour Code Advisor.</p>${button(inviteUrl, "Set up my account")}<p style="font-size:13px;color:#5b6b7c">This link expires in 72 hours. If you were not expecting this invitation, you can ignore this email.</p>`,
  );
}

export function sendResetEmail(to: string, link: string): Promise<void> {
  return send(
    to,
    "Choose a new Labour Code Advisor password",
    `Choose a new password: ${link}\nThe link works once, for 30 minutes. If you did not ask for it, ignore this email.`,
    layout(`<h2 style="margin:0 0 8px">Reset your password</h2><p>The link works once, for 30 minutes.</p>
<p><a href="${link}" style="display:inline-block;background:#0f2a45;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none">Choose a new password</a></p>
<p style="font-size:13px;color:#5b6b7c">If you did not ask for this, you can ignore this email.</p>`),
  );
}

export interface Mail { to: string; subject: string; html: string }
const button = (link: string, label: string) =>
  `<p><a href="${link}" style="display:inline-block;background:#e8912d;color:#0f2a45;font-weight:bold;padding:12px 22px;border-radius:10px;text-decoration:none">${label}</a></p>`;
export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Sends (when email is set up) and returns the message so Preview can show it. */
async function sendMessage(to: string, subject: string, text: string, body: string): Promise<Mail> {
  const html = layout(body);
  await send(to, subject, text, html);
  return { to, subject, html };
}

/** Wording the owner can change under Email templates. {client name}, {order} and {package} fill in by themselves. */
export const DEFAULT_TEMPLATES = {
  agreement: {
    name: "Agreement link",
    subject: "Approve your client agreement – order {order}",
    message: "Dear {client name},\n\nThank you for choosing Labour Code Advisor. Please read the client agreement for {package}. We can start work and open your client login as soon as it is approved.\n\nYou can approve it online, or print, sign and upload it on the same page.",
    button: "Review the agreement",
  },
  password: {
    name: "Password link",
    subject: "Set your password for the client portal",
    message: "Dear {client name},\n\nWe have received your approved agreement. Set your password now to open the client portal, where you can follow filings, raise tickets and share documents.",
    button: "Set my password",
  },
};
export type TemplateKey = keyof typeof DEFAULT_TEMPLATES;

async function fromTemplate(key: TemplateKey, to: string, values: Record<string, string>, link: string, footer: string) {
  const [saved] = await db.select().from(portalRecordsTable)
    .where(and(eq(portalRecordsTable.kind, "email_template"), eq(portalRecordsTable.title, key))).limit(1);
  const template = { ...DEFAULT_TEMPLATES[key], ...(saved?.data as Partial<(typeof DEFAULT_TEMPLATES)[TemplateKey]> | undefined) };
  const fill = (text: string) => text.replace(/\{(client name|order|package)\}/g, (_, name: string) => values[name] ?? "");
  const paragraphs = fill(template.message).split(/\n{2,}/).map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("");
  return sendMessage(to, fill(template.subject), `${fill(template.message)}\n\n${template.button}: ${link}`,
    `${paragraphs}${button(link, escapeHtml(template.button))}<p style="font-size:13px;color:#5b6b7c">${footer}</p>`);
}

export function sendAgreementEmail(to: string, name: string, service: string, orderNo: string, link: string) {
  return fromTemplate("agreement", to, { "client name": name, order: orderNo, package: service }, link,
    "This link is only for you and works for 7 days. If it expires, reply to this email and we will send a new one.");
}

export function sendSetPasswordEmail(to: string, name: string, link: string, agreementLink: string) {
  return fromTemplate("password", to, { "client name": name }, link,
    `Your login email: <b>${escapeHtml(to)}</b><br>This link works once, for 24 hours. <a href="${agreementLink}">Read your agreement</a>. If you did not expect this email, please tell us.`);
}

export function sendTransferEmail(to: string, name: string, orderNo: string, summary: string, total: string) {
  return sendMessage(
    to,
    `Proforma invoice – order ${orderNo}`,
    `Dear ${name}, your order ${orderNo} (${summary}) totals ${total}. Reply to this email for bank details. We send the agreement once your transfer arrives.`,
    `<h2 style="margin:0 0 8px">Proforma invoice</h2><p>Dear ${escapeHtml(name)},</p><p>Order <b>${orderNo}</b><br>${escapeHtml(summary)}<br>Total: <b>${total}</b></p>
<p>Reply to this email for our bank details. We send the agreement once your transfer arrives.</p>`,
  );
}
