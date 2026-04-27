import { useEffect } from "react";

import { useMeQuery, type MeQuery } from "@/graphql/__generated__";
import { useAuthStore, type AuthUser } from "@/stores/auth";

type MeUser = NonNullable<MeQuery["me"]>;

function toAuthUser(me: MeUser): AuthUser {
  return {
    id: me.id,
    email: me.email,
    firstName: me.firstName ?? null,
    lastName: me.lastName ?? null,
    status: me.status,
    mustChangePassword: me.mustChangePassword,
    roles: me.roles,
    permissions: me.permissions,
    createdAt: me.createdAt,
    updatedAt: me.updatedAt,
  };
}

export function useMe() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setUser = useAuthStore((s) => s.setUser);
  const clear = useAuthStore((s) => s.clear);

  const query = useMeQuery(undefined, { enabled: Boolean(accessToken) });

  useEffect(() => {
    if (query.data?.me) {
      setUser(toAuthUser(query.data.me));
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
