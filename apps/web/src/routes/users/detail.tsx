import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ClientError } from "graphql-request";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "react-router-dom";
import { z } from "zod";

import { PermissionGate } from "@/components/guards/PermissionGate";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { UserRolesEditor } from "@/components/users/UserRolesEditor";
import {
  useDeactivateUserMutation,
  useMeQuery,
  useUpdateUserMutation,
  useUserQuery,
  useUsersQuery,
} from "@/graphql/__generated__";
import { useHasPermission } from "@/lib/permissions";
import { useAuthStore } from "@/stores/auth";

const editSchema = z.object({
  firstName: z.string().max(100).optional().or(z.literal("")),
  lastName: z.string().max(100).optional().or(z.literal("")),
});

type EditValues = z.infer<typeof editSchema>;

function extractMessage(err: unknown): string {
  if (err instanceof ClientError) {
    const message = err.response?.errors?.[0]?.message;
    if (message) return message;
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong.";
}

function formatDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

interface EditDialogProps {
  userId: string;
  defaultValues: EditValues;
}

function EditProfileDialog({ userId, defaultValues }: EditDialogProps) {
  const [open, setOpen] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const qc = useQueryClient();

  const form = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues,
  });

  const mutation = useUpdateUserMutation({
    onSuccess: () => {
      toast.success("Profile updated");
      void qc.invalidateQueries({ queryKey: useUserQuery.getKey({ id: userId }) });
      void qc.invalidateQueries({ queryKey: useUsersQuery.getKey() });
      void qc.invalidateQueries({ queryKey: useMeQuery.getKey() });
      setOpen(false);
    },
    onError: (err) => setGlobalError(extractMessage(err)),
  });

  function onSubmit(values: EditValues) {
    setGlobalError(null);
    mutation.mutate({
      id: userId,
      input: {
        firstName: values.firstName === "" ? null : values.firstName,
        lastName: values.lastName === "" ? null : values.lastName,
      },
    });
  }

  function onOpenChange(next: boolean) {
    if (!next) {
      form.reset(defaultValues);
      setGlobalError(null);
    }
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">Edit profile</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>Update name details.</DialogDescription>
        </DialogHeader>
        {globalError && (
          <Alert variant="destructive">
            <AlertDescription>{globalError}</AlertDescription>
          </Alert>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First name</FormLabel>
                  <FormControl>
                    <Input autoComplete="given-name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Last name</FormLabel>
                  <FormControl>
                    <Input autoComplete="family-name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Saving..." : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

interface DeactivateDialogProps {
  userId: string;
  email: string;
}

function DeactivateDialog({ userId, email }: DeactivateDialogProps) {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const mutation = useDeactivateUserMutation({
    onSuccess: () => {
      toast.success("User deactivated");
      void qc.invalidateQueries({ queryKey: useUserQuery.getKey({ id: userId }) });
      void qc.invalidateQueries({ queryKey: useUsersQuery.getKey() });
      setOpen(false);
    },
    onError: (err) => toast.error(extractMessage(err)),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive">Deactivate</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deactivate user</DialogTitle>
          <DialogDescription>
            Are you sure you want to deactivate <strong>{email}</strong>? They will lose access
            immediately.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setOpen(false)}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => mutation.mutate({ id: userId })}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Deactivating..." : "Deactivate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function UserDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id ?? "";
  const currentUser = useAuthStore((s) => s.user);
  const canUpdate = useHasPermission("users:update");

  const userQuery = useUserQuery({ id }, { enabled: Boolean(id) });
  const user = userQuery.data?.user;

  if (userQuery.isLoading) {
    return (
      <div>
        <div className="mb-6 flex items-center justify-between gap-4">
          <Skeleton className="h-8 w-48" />
        </div>
        <Card>
          <CardContent className="p-6">
            <Skeleton className="mb-3 h-5 w-1/2" />
            <Skeleton className="mb-3 h-5 w-1/3" />
            <Skeleton className="h-5 w-2/3" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">User</h1>
        </div>
        <Alert>
          <AlertDescription>User not found.</AlertDescription>
        </Alert>
        <Button variant="outline" className="mt-4" asChild>
          <Link to="/users">Back to users</Link>
        </Button>
      </div>
    );
  }

  const isSelf = currentUser?.id === user.id;
  const allowEdit = isSelf || canUpdate;
  const displayName = [user.firstName, user.lastName].filter(Boolean).join(" ") || "—";

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/users" className="text-xs text-muted-foreground hover:underline">
            ← Back to users
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {displayName === "—" ? user.email : displayName}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {allowEdit && (
            <EditProfileDialog
              userId={user.id}
              defaultValues={{
                firstName: user.firstName ?? "",
                lastName: user.lastName ?? "",
              }}
            />
          )}
          {!isSelf && (
            <PermissionGate permission="users:delete">
              <DeactivateDialog userId={user.id} email={user.email} />
            </PermissionGate>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium">{user.email}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">{displayName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Status</span>
              <Badge variant={user.status === "ACTIVE" ? "default" : "secondary"}>
                {user.status}
              </Badge>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Created</span>
              <span>{formatDate(user.createdAt)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Updated</span>
              <span>{formatDate(user.updatedAt)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Roles</CardTitle>
          </CardHeader>
          <CardContent>
            <UserRolesEditor userId={user.id} roles={user.roles} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Permissions</CardTitle>
          </CardHeader>
          <CardContent>
            {user.permissions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No permissions</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {user.permissions.map((p) => (
                  <Badge key={p} variant="outline" className="font-mono text-xs">
                    {p}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
