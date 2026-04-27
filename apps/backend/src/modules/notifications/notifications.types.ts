export type DevicePlatform = "ios" | "android" | "web";

export interface DeviceTokenRow {
  id: string;
  userId: string;
  token: string;
  platform: DevicePlatform;
  createdAt: Date;
}

export interface NotificationPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface SendResult {
  socketDelivered: boolean;
  pushSent: number;
  pushFailed: number;
  invalidTokensRemoved: number;
}
