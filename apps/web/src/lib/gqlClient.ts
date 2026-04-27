import { GraphQLClient } from "graphql-request";

import { useAuthStore } from "@/stores/auth";

const endpoint = import.meta.env.VITE_GRAPHQL_URL ?? "http://localhost:4000/graphql";

export function getAuthHeader(): Record<string, string> {
  const token = useAuthStore.getState().accessToken;
  return token ? { authorization: `Bearer ${token}` } : {};
}

export const gqlClient = new GraphQLClient(endpoint, {
  requestMiddleware: (request) => ({
    ...request,
    headers: { ...request.headers, ...getAuthHeader() },
  }),
});
