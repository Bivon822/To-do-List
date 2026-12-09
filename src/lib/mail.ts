import "server-only";
import nodemailer from "nodemailer";

type Mail = { to: string; subject: string; text: string; html: string };

function getTransport() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass: pass.replace(/\s+/g, "") },
  });
}

/**
 * Sends an email through Gmail SMTP. When Gmail isn't configured (local development),
 * the email is printed to the server console instead so the flow can still be tested.
 */
export async function sendMail(mail: Mail) {
  const transport = getTransport();
  if (!transport) {
    console.info(
      `\n[mail] GMAIL_USER / GMAIL_APP_PASSWORD not set; printing email instead of sending.\n` +
        `To: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`,
    );
    return;
  }
  const fromName = process.env.MAIL_FROM_NAME || "Tick";
  await transport.sendMail({
    from: `"${fromName}" <${process.env.GMAIL_USER}>`,
    ...mail,
  });
}

export function appUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
}
