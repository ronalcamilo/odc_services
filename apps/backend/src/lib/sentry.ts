import * as Sentry from "@sentry/node";

import { env } from "../config/env.js";

import { logger } from "./logger.js";

let initialized = false;

export function initSentry(): void {
  if (initialized) return;
  if (!env.SENTRY_DSN) {
    logger.debug("Sentry DSN not set — SDK is a no-op");
    initialized = true;
    return;
  }
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT,
    tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE,
    integrations: [],
  });
  logger.info({ environment: env.SENTRY_ENVIRONMENT }, "Sentry initialized");
  initialized = true;
}

const SKIP_CODES = new Set([
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "BAD_USER_INPUT",
  "NOT_FOUND",
  "MUST_CHANGE_PASSWORD",
  "TOO_MANY_REQUESTS",
]);

export function shouldReportToSentry(err: unknown): boolean {
  if (!env.SENTRY_DSN) return false;
  if (typeof err === "object" && err !== null && "extensions" in err) {
    const ext = (err as { extensions?: { code?: unknown } }).extensions;
    if (ext?.code && typeof ext.code === "string" && SKIP_CODES.has(ext.code)) {
      return false;
    }
  }
  return true;
}

export { Sentry };
