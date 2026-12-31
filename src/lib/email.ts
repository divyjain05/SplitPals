import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

// flow.md step 10: email a person when they're added to a group, via Gmail SMTP
// (Nodemailer + a Google App Password). Existing account -> "view it"; no account
// yet -> "create one" with the invite token link. Never throws: email is
// best-effort and must not fail the surrounding action.
//
// ponytail: no provider idempotency key — Gmail has none, and the natural flow
// emails each (group, contact) once (group_members UNIQUE blocks re-adds). Add a
// sent-email ledger only if real double-sends ever show up.

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export type GroupAddEmail = {
  to: string;
  name: string;
  groupName: string;
  groupId: string;
  linked: boolean; // true = recipient already has an account
  signupToken: string;
};

let transporter: Transporter | null = null;

function getTransport(): Transporter | null {
  const user = process.env.GMAIL_USER;
  // Google displays app passwords with spaces for readability; strip them.
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user || !pass) return null;
  transporter ??= nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  return transporter;
}

export async function sendGroupAddEmail(opts: GroupAddEmail): Promise<void> {
  const tx = getTransport();
  if (!tx) {
    console.warn(
      `[email] skipped (set GMAIL_USER + GMAIL_APP_PASSWORD): would email ${opts.to} re "${opts.groupName}"`,
    );
    return;
  }

  // NEXT_PUBLIC_APP_URL wins (set it to a custom domain). On Vercel, fall back
  // to the auto-provided production domain so email links are never localhost
  // even when the var is unset — avoids the deploy-copy-url-redeploy dance.
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL || (vercelUrl ? `https://${vercelUrl}` : "");
  const from = process.env.EMAIL_FROM || `SplitPals <${process.env.GMAIL_USER}>`;
  const name = esc(opts.name);
  const groupName = esc(opts.groupName);

  const { subject, html } = opts.linked
    ? {
        subject: `You were added to ${groupName}`,
        html: `<p>Hi ${name},</p>
<p>You've been added to the group <strong>${groupName}</strong> on SplitPals.</p>
<p><a href="${appUrl}/group/${opts.groupId}">View the group</a></p>`,
      }
    : {
        subject: `Join ${groupName} on SplitPals`,
        html: `<p>Hi ${name},</p>
<p>You've been added to <strong>${groupName}</strong> on SplitPals. Create an account to see it and settle up.</p>
<p><a href="${appUrl}/signup?token=${opts.signupToken}">Create your account</a></p>`,
      };

  try {
    await tx.sendMail({ from, to: opts.to, subject, html });
  } catch (err) {
    console.error("[email] Gmail send failed", err);
  }
}
