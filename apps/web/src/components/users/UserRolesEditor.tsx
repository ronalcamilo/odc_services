import { useQueryClient } from "@tanstack/react-query";
import { ClientError } from "graphql-request";
import { X } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/sonner";
import {
  useAssignRoleToUserMutation,
  useMeQuery,
  useRevokeRoleFromUserMutation,
  useRolesQuery,
  useUserQuery,
  useUsersQuery,
} from "@/graphql/__generated__";
import { useHasPermission } from "@/lib/permissions";

interface Props {
  userId: string;
  roles: string[];
}

function extractMessage(err: unknown): string {
  if (err instanceof ClientError) {
    const message = err.response?.errors?.[0]?.message;
    if (message) return message;
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong.";
}

export function UserRolesEditor({ userId, roles }: Props) {
  const canManage = useHasPermission("roles:manage");
  const qc = useQueryClient();
  const rolesQuery = useRolesQuery(undefined, { enabled: canManage });
  const allRoles = rolesQuery.data?.roles ?? [];
  const [selected, setSelected] = useState<string>("");

  function invalidateAfterChange() {
    void qc.invalidateQueries({ queryKey: useUserQuery.getKey({ id: userId }) });
    void qc.invalidateQueries({ queryKey: useUsersQuery.getKey() });
    void qc.invalidateQueries({ queryKey: useMeQuery.getKey() });
  }

  const assign = useAssignRoleToUserMutation({
    onSuccess: () => {
      toast.success("Role assigned");
      invalidateAfterChange();
      setSelected("");
    },
    onError: (err) => toast.error(extractMessage(err)),
  });

  const revoke = useRevokeRoleFromUserMutation({
    onSuccess: () => {
      toast.success("Role revoked");
      invalidateAfterChange();
    },
    onError: (err) => toast.error(extractMessage(err)),
  });

  const isPending = assign.isPending || revoke.isPending;

  if (!canManage) {
    return (
      <div className="flex flex-wrap gap-2">
        {roles.length === 0 ? (
          <span className="text-sm text-muted-foreground">No roles</span>
        ) : (
          roles.map((r) => <Badge key={r}>{r}</Badge>)
        )}
      </div>
    );
  }

  function handleRevoke(roleName: string) {
    const role = allRoles.find((r) => r.name === roleName);
    if (!role) {
      toast.error("Role not found");
      return;
    }
    revoke.mutate({ userId, roleId: role.id });
  }

  function handleAssign(roleId: string) {
    setSelected(roleId);
    assign.mutate({ userId, roleId });
  }

  const available = allRoles.filter((r) => !roles.includes(r.name));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {roles.length === 0 && (
          <span className="text-sm text-muted-foreground">No roles assigned</span>
        )}
        {roles.map((r) => (
          <Badge key={r} className="gap-1 pr-1">
            <span>{r}</span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-4 w-4 rounded-sm p-0 text-primary-foreground hover:bg-primary-foreground/10"
              onClick={() => handleRevoke(r)}
              disabled={isPending}
              aria-label={`Revoke ${r}`}
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </Button>
          </Badge>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <div className="w-64">
          <Select
            value={selected}
            onValueChange={handleAssign}
            disabled={isPending || rolesQuery.isLoading || available.length === 0}
          >
            <SelectTrigger>
              <SelectValue placeholder={available.length === 0 ? "No more roles" : "Add role"} />
            </SelectTrigger>
            <SelectContent>
              {available.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

export default UserRolesEditor;
