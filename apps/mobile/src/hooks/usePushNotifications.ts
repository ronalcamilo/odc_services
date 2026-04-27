import { useEffect } from "react";
import { Platform } from "react-native";

import { DevicePlatform, useRegisterDeviceTokenMutation } from "@/graphql/__generated__";
import { getMessaging, isFcmAvailable } from "@/lib/push";
import { useAuthStore } from "@/stores/auth";
import { useNotificationsStore } from "@/stores/notifications";

function devicePlatform(): DevicePlatform {
  if (Platform.OS === "ios") return DevicePlatform.Ios;
  if (Platform.OS === "android") return DevicePlatform.Android;
  return DevicePlatform.Web;
}

/**
 * Lazy-loaded FCM bootstrap.
 *
 * NOTE: explicit unregister-on-logout is NOT performed here. By the time we
 * observe `accessToken === null`, the auth header has already gone, so the
 * mutation would fail. The intended path is for the logout handler in
 * ProfileScreen to call `useUnregisterDeviceTokenMutation` BEFORE clearing
 * the auth store. If that hook is not yet wired, the device token will simply
 * be re-registered on next sign-in, and stale tokens get pruned server-side.
 */
export function usePushNotifications() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const setFcmToken = useAuthStore((s) => s.setFcmToken);
  const addNotification = useNotificationsStore((s) => s.add);
  const registerMutation = useRegisterDeviceTokenMutation();

  useEffect(() => {
    if (!accessToken || !user) return;
    if (!isFcmAvailable()) return;

    let cleanup: (() => void) | undefined;
    let cancelled = false;

    void (async () => {
      const messaging = getMessaging();
      if (!messaging) return;

      try {
        const status = await messaging().requestPermission();
        // 1 = AUTHORIZED, 2 = PROVISIONAL on iOS; on Android always granted.
        const authorized = status === 1 || status === 2;
        if (!authorized) return;

        const token = await messaging().getToken();
        if (cancelled || !token) return;

        setFcmToken(token);
        try {
          await registerMutation.mutateAsync({
            token,
            platform: devicePlatform(),
          });
        } catch {
          // best-effort; backend will see same token on next register attempt
        }

        // `any` allowed at the FCM boundary only — payload typing is loose.
        const offMessage = messaging().onMessage(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          async (msg: any) => {
            const title: string = msg?.notification?.title ?? "Notification";
            const body: string | undefined = msg?.notification?.body;
            const data: Record<string, unknown> | undefined = msg?.data;
            addNotification({ title, body, data });
          },
        );

        const offTokenRefresh = messaging().onTokenRefresh(async (newToken: string) => {
          setFcmToken(newToken);
          try {
            await registerMutation.mutateAsync({
              token: newToken,
              platform: devicePlatform(),
            });
          } catch {
            // best-effort
          }
        });

        cleanup = () => {
          offMessage();
          offTokenRefresh();
        };
      } catch {
        // Expo Go or permission denied — silent.
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [accessToken, user, addNotification, registerMutation, setFcmToken]);
}
