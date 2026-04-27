import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getMessaging, type Messaging } from "firebase-admin/messaging";

import { env } from "../config/env.js";

import { logger } from "./logger.js";

let app: App | null = null;

function decodeServiceAccount(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const candidate =
    trimmed.startsWith("{") || trimmed.startsWith("[")
      ? trimmed
      : Buffer.from(trimmed, "base64").toString("utf8");
  return JSON.parse(candidate) as Record<string, unknown>;
}

export function getFirebaseApp(): App | null {
  if (app) return app;
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) return null;
  if (getApps().length > 0) {
    app = getApps()[0] ?? null;
    return app;
  }
  try {
    const credentials = decodeServiceAccount(env.FIREBASE_SERVICE_ACCOUNT_JSON);
    app = initializeApp({
      credential: cert(credentials as Parameters<typeof cert>[0]),
      projectId: env.FIREBASE_PROJECT_ID,
    });
    logger.info({ projectId: env.FIREBASE_PROJECT_ID }, "Firebase Admin initialized");
    return app;
  } catch (err) {
    logger.error({ err }, "Firebase Admin initialization failed");
    return null;
  }
}

export function getFirebaseMessaging(): Messaging | null {
  const fbApp = getFirebaseApp();
  if (!fbApp) return null;
  return getMessaging(fbApp);
}
