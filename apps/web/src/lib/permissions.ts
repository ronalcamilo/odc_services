import { useAuthStore } from "@/stores/auth";

export function hasPermission(code: string): boolean {
  const user = useAuthStore.getState().user;
  return Boolean(user?.permissions.includes(code));
}

export function useHasPermission(code: string): boolean {
  return useAuthStore((s) => Boolean(s.user?.permissions.includes(code)));
}
