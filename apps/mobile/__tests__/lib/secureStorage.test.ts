import * as SecureStore from "expo-secure-store";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { secureStorage } from "@/lib/secureStorage";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("secureStorage", () => {
  it("getItem reads via SecureStore.getItemAsync", async () => {
    (SecureStore.getItemAsync as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      "hello",
    );
    expect(await secureStorage.getItem("key")).toBe("hello");
    expect(SecureStore.getItemAsync).toHaveBeenCalledWith("key");
  });

  it("getItem returns null when SecureStore returns null", async () => {
    (SecureStore.getItemAsync as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    expect(await secureStorage.getItem("missing")).toBeNull();
  });

  it("setItem writes via SecureStore.setItemAsync", async () => {
    await secureStorage.setItem("key", "val");
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith("key", "val");
  });

  it("removeItem deletes via SecureStore.deleteItemAsync", async () => {
    await secureStorage.removeItem("key");
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith("key");
  });
});
