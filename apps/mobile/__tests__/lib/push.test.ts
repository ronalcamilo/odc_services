import { describe, expect, it, vi } from "vitest";

// `getMessaging` lazily `require()`s `@react-native-firebase/messaging` and
// caches the result. We force the require to throw using vi.doMock and then
// import the module fresh via `vi.resetModules` + dynamic import — this way
// we exercise the catch branch that returns null in environments without the
// native module (Expo Go / vitest under node).
describe("push lazy module", () => {
  it("returns null when @react-native-firebase/messaging is unavailable", async () => {
    vi.resetModules();
    vi.doMock("@react-native-firebase/messaging", () => {
      throw new Error("native module not available in node");
    });

    const mod = await import("@/lib/push");
    expect(mod.getMessaging()).toBeNull();
    expect(mod.isFcmAvailable()).toBe(false);

    vi.doUnmock("@react-native-firebase/messaging");
  });
});
