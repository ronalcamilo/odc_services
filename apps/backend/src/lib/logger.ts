import pino, { type LoggerOptions } from "pino";

import { env } from "../config/env.js";

const redactPathSet = new Set<string>([
  "*.password",
  "*.passwordHash",
  "*.password_hash",
  "*.token",
  "*.accessToken",
  "*.refreshToken",
  "*.fcmToken",
  "*.authorization",
  "password",
  "passwordHash",
  "password_hash",
  "token",
  "req.headers.authorization",
  "req.headers.cookie",
  "*.variables.password",
  "*.variables.newPassword",
  "*.variables.currentPassword",
  "*.variables.token",
  "*.variables.refreshToken",
  "*.variables.input.password",
  "*.variables.input.newPassword",
  "*.variables.input.currentPassword",
  "*.variables.input.token",
]);

const redactPaths = Array.from(redactPathSet);

const baseOptions: LoggerOptions = {
  level: env.LOG_LEVEL,
  redact: { paths: redactPaths, censor: "[REDACTED]" },
};

const options: LoggerOptions =
  env.NODE_ENV !== "production"
    ? {
        ...baseOptions,
        transport: {
          target: "pino-pretty",
          options: { colorize: true, translateTime: "SYS:standard" },
        },
      }
    : baseOptions;

export const logger = pino(options);
