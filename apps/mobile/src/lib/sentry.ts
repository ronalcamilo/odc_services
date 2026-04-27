import * as Sentry from "@sentry/react-native";

let initialized = false;

export function initSentry(): void {
  if (initialized) return;
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn) {
    initialized = true;
    return;
  }
  Sentry.init({
    dsn,
    environment: process.env.EXPO_PUBLIC_SENTRY_ENVIRONMENT ?? "development",
    tracesSampleRate: Number(process.env.EXPO_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
    enableAutoSessionTracking: true,
    sessionTrackingIntervalMillis: 30000,
    beforeSend(event, hint) {
      const err = hint?.originalException as { extensions?: { code?: string } } | undefined;
      const code = err?.extensions?.code;
      if (
        code &&
        [
          "UNAUTHENTICATED",
          "FORBIDDEN",
          "BAD_USER_INPUT",
          "NOT_FOUND",
          "MUST_CHANGE_PASSWORD",
          "TOO_MANY_REQUESTS",
        ].includes(code)
      ) {
        return null;
      }
      return event;
    },
  });
  initialized = true;
}

export { Sentry };
