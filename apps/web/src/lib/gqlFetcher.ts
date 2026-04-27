import { GraphQLClient, ClientError } from "graphql-request";

import { queryClient } from "@/lib/queryClient";
import { useAuthStore } from "@/stores/auth";

const endpoint = import.meta.env.VITE_GRAPHQL_URL ?? "http://localhost:4000/graphql";

const REFRESH_MUTATION = /* GraphQL */ `
  mutation Gqlfetcher_RefreshToken($refreshToken: String!) {
    refreshToken(refreshToken: $refreshToken) {
      accessToken
      refreshToken
    }
  }
`;

interface RefreshResult {
  refreshToken: { accessToken: string; refreshToken: string };
}

let refreshPromise: Promise<string | null> | null = null;

function isUnauthenticated(err: unknown): boolean {
  if (err instanceof ClientError) {
    const code = err.response?.errors?.[0]?.extensions?.code;
    if (code === "UNAUTHENTICATED") return true;
    if (err.response?.status === 401) return true;
  }
  return false;
}

async function performRefresh(): Promise<string | null> {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) return null;
  const refreshClient = new GraphQLClient(endpoint);
  try {
    const data = await refreshClient.request<RefreshResult>(REFRESH_MUTATION, {
      refreshToken,
    });
    useAuthStore.getState().setTokens({
      accessToken: data.refreshToken.accessToken,
      refreshToken: data.refreshToken.refreshToken,
    });
    return data.refreshToken.accessToken;
  } catch {
    return null;
  }
}

function ensureRefresh(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

function authHeaders(): Record<string, string> {
  const token = useAuthStore.getState().accessToken;
  return token ? { authorization: `Bearer ${token}` } : {};
}

// Codegen passes either a raw string or a TypedDocumentString instance whose
// toString() yields the operation source. Coerce here so graphql-request always
// receives a string.
function coerceQuery(query: unknown): string {
  return typeof query === "string" ? query : String(query);
}

async function rawRequest<TData, TVariables>(
  query: unknown,
  variables: TVariables | undefined,
  extraHeaders?: HeadersInit,
): Promise<TData> {
  const client = new GraphQLClient(endpoint, {
    headers: { ...authHeaders(), ...((extraHeaders as Record<string, string> | undefined) ?? {}) },
  });
  return client.request<TData>(
    coerceQuery(query),
    variables as Record<string, unknown> | undefined,
  );
}

export function gqlFetcher<TData, TVariables>(
  query: unknown,
  variables?: TVariables,
  extraHeaders?: HeadersInit,
): () => Promise<TData> {
  return async () => {
    try {
      return await rawRequest<TData, TVariables>(query, variables, extraHeaders);
    } catch (err) {
      if (!isUnauthenticated(err)) throw err;
      const newToken = await ensureRefresh();
      if (!newToken) {
        useAuthStore.getState().clear();
        queryClient.clear();
        throw err;
      }
      return rawRequest<TData, TVariables>(query, variables, extraHeaders);
    }
  };
}
