import { useEffect } from "react";

import { useMeQuery } from "@/graphql/__generated__";
import { useAuthStore, type AuthUser } from "@/stores/auth";

export function useMe() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setUser = useAuthStore((s) => s.setUser);
  const clear = useAuthStore((s) => s.clear);

  const query = useMeQuery(undefined, { enabled: Boolean(accessToken) });

  useEffect(() => {
    if (query.data?.me) {
      const m = query.data.me;
      const user: AuthUser = {
        id: m.id,
        email: m.email,
        firstName: m.firstName ?? null,
        lastName: m.lastName ?? null,
        status: m.status,
        mustChangePassword: m.mustChangePassword,
        roles: m.roles,
        permissions: m.permissions,
        createdAt: m.createdAt,
        updatedAt: m.updatedAt,
      };
      setUser(user);
    }
  }, [query.data, setUser]);

  useEffect(() => {
    if (query.isError) clear();
  }, [query.isError, clear]);

  return {
    isLoading: query.isLoading,
    isError: query.isError,
    user: query.data?.me ?? null,
  };
}
