import { beforeEach, describe, expect, it } from "vitest";

import { useUIStore } from "@/stores/ui";

beforeEach(() => {
  useUIStore.setState({ theme: "system" }, false);
});

describe("useUIStore", () => {
  it("default theme is system", () => {
    expect(useUIStore.getState().theme).toBe("system");
  });

  it("setTheme writes value", () => {
    useUIStore.getState().setTheme("dark");
    expect(useUIStore.getState().theme).toBe("dark");
    useUIStore.getState().setTheme("light");
    expect(useUIStore.getState().theme).toBe("light");
    useUIStore.getState().setTheme("system");
    expect(useUIStore.getState().theme).toBe("system");
  });
});
