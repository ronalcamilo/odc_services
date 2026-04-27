import type { ReactNode } from "react";

import { useAuthStore } from "@/stores/auth";

interface Props {
  permission?: string;
  permissions?: string[];
  fallback?: ReactNode;
  children: ReactNode;
}

export function PermissionGate({ permission, permissions, fallback = null, children }: Props) {
  const userPerms = useAuthStore((s) => s.user?.permissions ?? []);
  const required = permissions ?? (permission ? [permission] : []);
  const ok = required.every((code) => userPerms.includes(code));
  return <>{ok ? children : fallback}</>;
}
