import { ClientError } from "graphql-request";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock GraphQLClient before importing the module under test.
const requestMock = vi.fn();
vi.mock("graphql-request", async () => {
  const actual = await vi.importActual<typeof import("graphql-request")>("graphql-request");
  return {
    ...actual,
    GraphQLClient: vi.fn().mockImplementation(() => ({
      request: requestMock,
    })),
  };
});

import { gqlFetcher } from "@/lib/gqlFetcher";
import { queryClient } from "@/lib/queryClient";
import { useAuthStore } from "@/stores/auth";

function makeUnauthError(): ClientError {
  return new ClientError(
    {
      errors: [{ message: "unauth", extensions: { code: "UNAUTHENTICATED" } }],
      status: 200,
      headers: new Headers(),
    } as unknown as ConstructorParameters<typeof ClientError>[0],
    { query: "query Q { me { id } }" } as unknown as ConstructorParameters<typeof ClientError>[1],
  );
}

beforeEach(() => {
  requestMock.mockReset();
  useAuthStore.setState(
    {
      accessToken: "AT",
      refreshToken: "RT",
      fcmToken: null,
      user: null,
      hasHydrated: true,
    },
    false,
  );
  queryClient.clear();
});

describe("gqlFetcher", () => {
  it("happy path returns data without refresh", async () => {
    requestMock.mockResolvedValueOnce({ ok: true });
    const fetch = gqlFetcher<{ ok: boolean }, undefined>("query Q { ok }");
    const data = await fetch();
    expect(data).toEqual({ ok: true });
    expect(requestMock).toHaveBeenCalledTimes(1);
    // Tokens unchanged
    expect(useAuthStore.getState().accessToken).toBe("AT");
  });

  it("refreshes on UNAUTHENTICATED, retries, updates tokens", async () => {
    requestMock
      // first request fails unauth
      .mockRejectedValueOnce(makeUnauthError())
      // refresh mutation succeeds
      .mockResolvedValueOnce({
        refreshToken: { accessToken: "AT2", refreshToken: "RT2" },
      })
      // retry succeeds
      .mockResolvedValueOnce({ ok: true });

    const data = await gqlFetcher<{ ok: boolean }, undefined>("query Q { ok }")();
    expect(data).toEqual({ ok: true });
    expect(requestMock).toHaveBeenCalledTimes(3);
    const auth = useAuthStore.getState();
    expect(auth.accessToken).toBe("AT2");
    expect(auth.refreshToken).toBe("RT2");
  });

  it("five concurrent UNAUTHENTICATED failures only fire ONE refresh", async () => {
    let refreshCalls = 0;

    requestMock.mockImplementation(async (q: unknown, _vars?: Record<string, unknown>) => {
      const query = String(q);
      if (query.includes("Gqlfetcher_RefreshToken")) {
        refreshCalls += 1;
        // Simulate a tick of latency so concurrent callers all hit
        // the in-flight refreshPromise.
        await new Promise((r) => setTimeout(r, 5));
        return {
          refreshToken: { accessToken: "AT-NEW", refreshToken: "RT-NEW" },
        };
      }
      // First attempts fail; once tokens rotate, retries succeed.
      const auth = useAuthStore.getState();
      if (auth.accessToken === "AT-NEW") {
        return { ok: true };
      }
      throw makeUnauthError();
    });

    const fetch = gqlFetcher<{ ok: boolean }, undefined>("query Q { ok }");
    const results = await Promise.all([fetch(), fetch(), fetch(), fetch(), fetch()]);
    expect(results).toHaveLength(5);
    for (const r of results) expect(r).toEqual({ ok: true });
    expect(refreshCalls).toBe(1);
    expect(useAuthStore.getState().accessToken).toBe("AT-NEW");
  });

  it("clears auth + queryClient when refresh fails", async () => {
    const clearSpy = vi.spyOn(queryClient, "clear");
    requestMock
      // first request fails unauth
      .mockRejectedValueOnce(makeUnauthError())
      // refresh mutation throws
      .mockRejectedValueOnce(new Error("refresh boom"));

    await expect(gqlFetcher<{ ok: boolean }, undefined>("query Q { ok }")()).rejects.toBeInstanceOf(
      ClientError,
    );

    const auth = useAuthStore.getState();
    expect(auth.accessToken).toBeNull();
    expect(auth.refreshToken).toBeNull();
    expect(clearSpy).toHaveBeenCalled();
  });

  it("non-UNAUTHENTICATED errors propagate without refresh", async () => {
    const boom = new Error("network");
    requestMock.mockRejectedValueOnce(boom);
    await expect(gqlFetcher<{ ok: boolean }, undefined>("query Q { ok }")()).rejects.toBe(boom);
    expect(requestMock).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().accessToken).toBe("AT");
  });
});
