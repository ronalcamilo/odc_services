import * as Sentry from "@sentry/react";
import type { ErrorEvent, EventHint } from "@sentry/types";

let initialized = false;

const FILTERED_GRAPHQL_CODES = new Set([
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "BAD_USER_INPUT",
  "NOT_FOUND",
  "MUST_CHANGE_PASSWORD",
  "TOO_MANY_REQUESTS",
]);

export function initSentry(): void {
  if (initialized) return;
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) {
    initialized = true;
    return;
  }
  Sentry.init({
    dsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT ?? "development",
    tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
    integrations: [Sentry.browserTracingIntegration()],
    // Replay disabled by default; enable opt-in by editing this file.
    beforeSend(event: ErrorEvent, hint: EventHint): ErrorEvent | null {
      const error = hint.originalException as { extensions?: { code?: string } } | undefined;
      const code = error?.extensions?.code;
      if (code && FILTERED_GRAPHQL_CODES.has(code)) {
        return null;
      }
      return event;
    },
  });
  initialized = true;
}

export { Sentry };
