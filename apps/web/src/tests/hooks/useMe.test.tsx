import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { server } from "../msw/server";

import { useMe } from "@/hooks/useMe";
import { useAuthStore } from "@/stores/auth";

const ENDPOINT = "http://localhost:4000/graphql";

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useMe", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, refreshToken: null, user: null }, false);
  });

  afterEach(() => {
    server.resetHandlers();
  });

  it("query is disabled when no access token", () => {
    const wrapper = createWrapper();
    const { result } = renderHook(() => useMe(), { wrapper });
    expect(result.current.isLoading).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("populates auth store with Me on success", async () => {
    useAuthStore.setState({ accessToken: "at1", refreshToken: "rt1", user: null }, false);

    server.use(
      http.post(ENDPOINT, () =>
        HttpResponse.json({
          data: {
            me: {
              id: "u-me",
              email: "me@example.com",
              firstName: "Me",
              lastName: "User",
              status: "ACTIVE",
              mustChangePassword: false,
              roles: ["ADMIN"],
              permissions: ["users:read"],
              createdAt: "2026-04-25T00:00:00.000Z",
              updatedAt: "2026-04-25T00:00:00.000Z",
            },
          },
        }),
      ),
    );

    const wrapper = createWrapper();
    renderHook(() => useMe(), { wrapper });

    await waitFor(() => expect(useAuthStore.getState().user?.email).toBe("me@example.com"));
    expect(useAuthStore.getState().user?.permissions).toEqual(["users:read"]);
  });
});
