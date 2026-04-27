import { useQueryClient } from "@tanstack/react-query";
import { ClientError } from "graphql-request";
import { useMemo } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import {
  useAssignPermissionToRoleMutation,
  useMeQuery,
  usePermissionsQuery,
  useRevokePermissionFromRoleMutation,
  useRolesQuery,
} from "@/graphql/__generated__";

interface RoleLike {
  id: string;
  name: string;
  permissions: Array<{ id: string; code: string; description?: string | null }>;
}

interface Props {
  role: RoleLike;
}

function extractMessage(err: unknown): string {
  if (err instanceof ClientError) {
    const message = err.response?.errors?.[0]?.message;
    if (message) return message;
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong.";
}

export function RolePermissionsEditor({ role }: Props) {
  const qc = useQueryClient();
  const permsQuery = usePermissionsQuery();
  const all = permsQuery.data?.permissions ?? [];
  const assignedSet = useMemo(() => new Set(role.permissions.map((p) => p.id)), [role.permissions]);

  function invalidate() {
    void qc.invalidateQueries({ queryKey: useRolesQuery.getKey() });
    void qc.invalidateQueries({ queryKey: useMeQuery.getKey() });
  }

  const assign = useAssignPermissionToRoleMutation({
    onSuccess: () => {
      toast.success("Permission granted");
      invalidate();
    },
    onError: (err) => toast.error(extractMessage(err)),
  });

  const revoke = useRevokePermissionFromRoleMutation({
    onSuccess: () => {
      toast.success("Permission revoked");
      invalidate();
    },
    onError: (err) => toast.error(extractMessage(err)),
  });

  const isPending = assign.isPending || revoke.isPending;

  function toggle(permissionId: string, isAssigned: boolean) {
    if (isAssigned) {
      revoke.mutate({ roleId: role.id, permissionId });
    } else {
      assign.mutate({ roleId: role.id, permissionId });
    }
  }

  if (permsQuery.isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
      </div>
    );
  }

  if (all.length === 0) {
    return <p className="text-sm text-muted-foreground">No permissions defined.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {all.map((p) => {
        const isAssigned = assignedSet.has(p.id);
        const id = `perm-${role.id}-${p.id}`;
        return (
          <label
            key={p.id}
            htmlFor={id}
            className="flex cursor-pointer items-start gap-2 rounded-md border p-3 hover:bg-accent"
          >
            <Checkbox
              id={id}
              checked={isAssigned}
              disabled={isPending}
              onCheckedChange={() => toggle(p.id, isAssigned)}
            />
            <span className="flex min-w-0 flex-col">
              <span className="font-mono text-xs font-medium">{p.code}</span>
              {p.description && (
                <span className="text-xs text-muted-foreground">{p.description}</span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export default RolePermissionsEditor;
