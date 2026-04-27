import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { server } from "../msw/server";

import { gqlFetcher } from "@/lib/gqlFetcher";
import { queryClient } from "@/lib/queryClient";
import { useAuthStore } from "@/stores/auth";

const ENDPOINT = "http://localhost:4000/graphql";

const ME_QUERY = /* GraphQL */ `
  query Me {
    me {
      id
      email
    }
  }
`;

interface GqlBody {
  query: string;
  variables?: Record<string, unknown>;
  operationName?: string;
}

function unauthenticated() {
  return HttpResponse.json({
    data: null,
    errors: [
      {
        message: "Unauthenticated",
        extensions: { code: "UNAUTHENTICATED" },
      },
    ],
  });
}

function meSuccess(email = "user@example.com") {
  return HttpResponse.json({
    data: { me: { id: "u1", email } },
  });
}

function refreshSuccess(accessToken = "new-access", refreshToken = "new-refresh") {
  return HttpResponse.json({
    data: { refreshToken: { accessToken, refreshToken } },
  });
}

function isRefreshOp(body: GqlBody): boolean {
  return (
    body.query.includes("Gqlfetcher_RefreshToken") ||
    body.query.includes("refreshToken(refreshToken")
  );
}

describe("gqlFetcher", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, refreshToken: null, user: null }, false);
    queryClient.clear();
  });

  afterEach(() => {
    useAuthStore.setState({ accessToken: null, refreshToken: null, user: null }, false);
    queryClient.clear();
  });

  it("returns data on a successful query (happy path)", async () => {
    useAuthStore.setState({ accessToken: "at1", refreshToken: "rt1" });

    server.use(
      http.post(ENDPOINT, async ({ request }) => {
        const body = (await request.json()) as GqlBody;
        if (isRefreshOp(body)) return refreshSuccess();
        return meSuccess("happy@example.com");
      }),
    );

    const data = await gqlFetcher<{ me: { id: string; email: string } }, undefined>(ME_QUERY)();
    expect(data.me.email).toBe("happy@example.com");
  });

  it("retries with a fresh token after UNAUTHENTICATED and updates the auth store", async () => {
    useAuthStore.setState({ accessToken: "old", refreshToken: "rt-old" });

    let queryCalls = 0;
    let refreshCalls = 0;

    server.use(
      http.post(ENDPOINT, async ({ request }) => {
        const body = (await request.json()) as GqlBody;
        if (isRefreshOp(body)) {
          refreshCalls += 1;
          return refreshSuccess("at-new", "rt-new");
        }
        queryCalls += 1;
        if (queryCalls === 1) return unauthenticated();
        return meSuccess("retry@example.com");
      }),
    );

    const data = await gqlFetcher<{ me: { id: string; email: string } }, undefined>(ME_QUERY)();

    expect(data.me.email).toBe("retry@example.com");
    expect(refreshCalls).toBe(1);
    expect(queryCalls).toBe(2);

    const auth = useAuthStore.getState();
    expect(auth.accessToken).toBe("at-new");
    expect(auth.refreshToken).toBe("rt-new");
  });

  it("serializes concurrent UNAUTHENTICATED failures into a single refresh", async () => {
    useAuthStore.setState({ accessToken: "old", refreshToken: "rt-old" });

    const PARALLEL = 5;
    let queryCalls = 0;
    let refreshCalls = 0;

    server.use(
      http.post(ENDPOINT, async ({ request }) => {
        const body = (await request.json()) as GqlBody;
        if (isRefreshOp(body)) {
          refreshCalls += 1;
          return refreshSuccess("at-shared", "rt-shared");
        }
        queryCalls += 1;
        // First N (one per parallel caller) fail; remaining succeed.
        if (queryCalls <= PARALLEL) return unauthenticated();
        return meSuccess(`ok-${queryCalls}`);
      }),
    );

    const fetcher = gqlFetcher<{ me: { id: string; email: string } }, undefined>(ME_QUERY);
    const results = await Promise.all(Array.from({ length: PARALLEL }, () => fetcher()));

    expect(results).toHaveLength(PARALLEL);
    for (const r of results) {
      expect(r.me.email).toMatch(/^ok-/);
    }
    expect(refreshCalls).toBe(1);
    // PARALLEL initial failures + PARALLEL retries.
    expect(queryCalls).toBe(PARALLEL * 2);

    expect(useAuthStore.getState().accessToken).toBe("at-shared");
  });

  it("clears auth and queryClient when refresh itself returns UNAUTHENTICATED", async () => {
    useAuthStore.setState({
      accessToken: "old",
      refreshToken: "rt-broken",
      user: {
        id: "u1",
        email: "u@example.com",
        firstName: null,
        lastName: null,
        status: "ACTIVE",
        mustChangePassword: false,
        roles: [],
        permissions: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    });
    queryClient.setQueryData(["sentinel"], { kept: true });

    server.use(
      http.post(ENDPOINT, async ({ request }) => {
        const body = (await request.json()) as GqlBody;
        if (isRefreshOp(body)) return unauthenticated();
        return unauthenticated();
      }),
    );

    await expect(
      gqlFetcher<{ me: { id: string; email: string } }, undefined>(ME_QUERY)(),
    ).rejects.toBeDefined();

    const auth = useAuthStore.getState();
    expect(auth.accessToken).toBeNull();
    expect(auth.refreshToken).toBeNull();
    expect(auth.user).toBeNull();
    expect(queryClient.getQueryData(["sentinel"])).toBeUndefined();
  });
});
