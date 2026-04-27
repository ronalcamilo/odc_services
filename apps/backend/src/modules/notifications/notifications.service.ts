import { withTransaction } from "../../db/transaction.js";
import { getFirebaseMessaging } from "../../lib/firebase.js";
import { getIO } from "../../lib/io.js";
import { logger } from "../../lib/logger.js";

import * as repo from "./notifications.repository.js";
import type {
  DevicePlatform,
  NotificationPayload,
  SendResult,
} from "./notifications.types.js";

const FCM_INVALID_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
  "messaging/invalid-argument",
  "messaging/mismatched-credential",
]);

function emitToSocket(userId: string, payload: NotificationPayload): boolean {
  const io = getIO();
  if (!io) return false;
  io.to(`user:${userId}`).emit("notification:new", {
    title: payload.title,
    body: payload.body,
    data: payload.data ?? {},
    sentAt: new Date().toISOString(),
  });
  return true;
}

async function sendPush(
  tokens: string[],
  payload: NotificationPayload,
): Promise<{ sent: number; failed: number; invalid: string[] }> {
  if (tokens.length === 0) {
    return { sent: 0, failed: 0, invalid: [] };
  }
  const messaging = getFirebaseMessaging();
  if (!messaging) {
    logger.debug({ count: tokens.length }, "FCM disabled — skipping push");
    return { sent: 0, failed: 0, invalid: [] };
  }

  try {
    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: { title: payload.title, body: payload.body },
      data: payload.data,
    });
    const invalid: string[] = [];
    response.responses.forEach((r, i) => {
      if (!r.success) {
        const code = r.error?.code;
        const token = tokens[i];
        if (token && code && FCM_INVALID_CODES.has(code)) {
          invalid.push(token);
        }
      }
    });
    return {
      sent: response.successCount,
      failed: response.failureCount,
      invalid,
    };
  } catch (err) {
    logger.error({ err }, "FCM multicast failed");
    return { sent: 0, failed: tokens.length, invalid: [] };
  }
}

async function deliver(userIds: string[], payload: NotificationPayload): Promise<SendResult> {
  let socketDelivered = false;
  for (const userId of userIds) {
    if (emitToSocket(userId, payload)) socketDelivered = true;
  }

  const tokenRows = await repo.getTokensByUserIds(userIds);
  const tokens = tokenRows.map((r) => r.token);
  const pushResult = await sendPush(tokens, payload);

  let invalidRemoved = 0;
  if (pushResult.invalid.length > 0) {
    invalidRemoved = await repo.deleteTokensByValues(pushResult.invalid);
    logger.info(
      { count: invalidRemoved, userIds },
      "removed invalid FCM tokens",
    );
  }

  return {
    socketDelivered,
    pushSent: pushResult.sent,
    pushFailed: pushResult.failed,
    invalidTokensRemoved: invalidRemoved,
  };
}

export const notificationsService = {
  async registerDeviceToken(args: {
    userId: string;
    token: string;
    platform: DevicePlatform;
  }): Promise<boolean> {
    await withTransaction(async (client) => {
      await repo.upsertDeviceToken(client, args);
    });
    return true;
  },

  async unregisterDeviceToken(args: { userId: string; token: string }): Promise<boolean> {
    await withTransaction(async (client) => {
      await repo.deleteDeviceTokenForUser(client, args.userId, args.token);
    });
    return true;
  },

  async sendToUser(userId: string, payload: NotificationPayload): Promise<SendResult> {
    return deliver([userId], payload);
  },

  async sendToRole(roleName: string, payload: NotificationPayload): Promise<SendResult> {
    const userIds = await repo.getUserIdsByRoleName(roleName);
    return deliver(userIds, payload);
  },
};
