import nodemailer, { type Transporter } from "nodemailer";

import { env } from "../config/env.js";

import { logger } from "./logger.js";

let transport: Transporter | null = null;

export function getTransport(): Transporter {
  if (transport) return transport;
  transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER && env.SMTP_PASS ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return transport;
}

export interface SendMailInput {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}

export async function sendMail(input: SendMailInput): Promise<void> {
  if (env.NODE_ENV === "test") {
    logger.info({ mail: { to: input.to, subject: input.subject } }, "test mailer noop");
    return;
  }

  const t = getTransport();
  await t.sendMail({
    from: env.SMTP_FROM,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });
}
