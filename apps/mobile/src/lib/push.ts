// FCM is only available in EAS dev/prod builds. Expo Go has no native modules
// for it. To re-enable push:
//   1. pnpm --filter @app/mobile add @react-native-firebase/app @react-native-firebase/messaging
//   2. Add GoogleService-Info.plist (iOS) and google-services.json (Android).
//   3. Add the firebase plugins back to apps/mobile/app.json.
//   4. Build with `eas build --profile development` (Expo Go won't suffice).
//   5. Replace the body of `getMessaging()` below with a lazy `require()` of
//      `@react-native-firebase/messaging`.

// Minimal shape of the messaging factory we depend on. Defined locally so
// removing the firebase dependency does not break callers' type checking.
interface MessagingFactory {
  (): {
    requestPermission: () => Promise<number>;
    getToken: () => Promise<string>;
    deleteToken: () => Promise<void>;
    onMessage: (cb: (msg: unknown) => void | Promise<void>) => () => void;
    onTokenRefresh: (cb: (token: string) => void | Promise<void>) => () => void;
    setBackgroundMessageHandler: (cb: (msg: unknown) => Promise<void>) => void;
  };
}

let cachedMessaging: MessagingFactory | null = null;
let triedLoad = false;

export function getMessaging(): MessagingFactory | null {
  if (triedLoad) return cachedMessaging;
  triedLoad = true;
  cachedMessaging = null;
  return cachedMessaging;
}

export function isFcmAvailable(): boolean {
  return getMessaging() !== null;
}
