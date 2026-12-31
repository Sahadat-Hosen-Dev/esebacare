import nodemailer from "nodemailer";
import SMTPTransport from "nodemailer/lib/smtp-transport";

export const sendEmail = async ({ credential, subject, message }: { credential: string; subject: string; message: string }) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    service: process.env.SMTP_SERVICE,
    port: Number(process.env.SMTP_PORT) || undefined,
    auth: { user: process.env.SMTP_MAIL, pass: process.env.SMTP_PASSWORD },
  } as SMTPTransport.Options);

  await transporter.sendMail({ from: process.env.SMTP_MAIL, to: credential, subject, html: message });
};
