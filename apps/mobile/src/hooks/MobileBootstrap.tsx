import { usePushNotifications } from "./usePushNotifications";
import { useSocketBootstrap } from "./useSocketBootstrap";

export function MobileBootstrap() {
  useSocketBootstrap();
  usePushNotifications();
  return null;
}
