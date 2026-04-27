import { registerRootComponent } from "expo";

import App from "./App";
import { getMessaging, isFcmAvailable } from "./src/lib/push";
import { initSentry } from "./src/lib/sentry";

initSentry();

// Background message handler runs only in EAS dev/prod builds where FCM is
// actually wired up. In Expo Go `isFcmAvailable()` returns false and we skip.
if (isFcmAvailable()) {
  const messaging = getMessaging();
  if (messaging) {
    messaging().setBackgroundMessageHandler(async (msg) => {
      const m = msg as { messageId?: string } | undefined;
      console.log("FCM background message", m?.messageId);
    });
  }
}

registerRootComponent(App);
