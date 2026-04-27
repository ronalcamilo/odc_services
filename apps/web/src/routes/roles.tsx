import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ClientError } from "graphql-request";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { PermissionGate } from "@/components/guards/PermissionGate";
import { RolePermissionsEditor } from "@/components/roles/RolePermissionsEditor";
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import {
  type RolesQuery,
  useCreateRoleMutation,
  useDeleteRoleMutation,
  useMeQuery,
  useRolesQuery,
  useUpdateRoleMutation,
} from "@/graphql/__generated__";

type RoleNode = RolesQuery["roles"][number];

const SYSTEM_ROLES = new Set(["ADMIN", "USER"]);

function extractMessage(err: unknown): string {
  if (err instanceof ClientError) {
    const message = err.response?.errors?.[0]?.message;
    if (message) return message;
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong.";
}

function useRoleInvalidation() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: useRolesQuery.getKey() });
    void qc.invalidateQueries({ queryKey: useMeQuery.getKey() });
  };
}

const createSchema = z.object({
  name: z
    .string()
    .min(2, "At least 2 characters.")
    .regex(/^[A-Z][A-Z0-9_]*$/, "Use UPPER_SNAKE_CASE."),
  description: z.string().max(255).optional().or(z.literal("")),
});

type CreateValues = z.infer<typeof createSchema>;

function CreateRoleDialog() {
  const [open, setOpen] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const invalidate = useRoleInvalidation();

  const form = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: "", description: "" },
  });

  const mutation = useCreateRoleMutation({
    onSuccess: (data) => {
      toast.success(`Role ${data.createRole.name} created`);
      invalidate();
      form.reset();
      setOpen(false);
    },
    onError: (err) => setGlobalError(extractMessage(err)),
  });

  function onSubmit(values: CreateValues) {
    setGlobalError(null);
    mutation.mutate({
      input: {
        name: values.name,
        description: values.description ? values.description : undefined,
      },
    });
  }

  function onOpenChange(next: boolean) {
    if (!next) {
      form.reset();
      setGlobalError(null);
    }
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>Create role</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create role</DialogTitle>
          <DialogDescription>
            Roles group permissions and can be assigned to users.
          </DialogDescription>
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
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="MANAGER" autoCapitalize="characters" {...field} />
                  </FormControl>
                  <FormDescription>Use UPPER_SNAKE_CASE (e.g. PROJECT_OWNER).</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input placeholder="Short description" {...field} />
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
                {mutation.isPending ? "Creating..." : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

const editSchema = z.object({
  description: z.string().max(255).optional().or(z.literal("")),
});

type EditValues = z.infer<typeof editSchema>;

function EditRoleDialog({ role }: { role: RoleNode }) {
  const [open, setOpen] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const invalidate = useRoleInvalidation();

  const form = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { description: role.description ?? "" },
  });

  const mutation = useUpdateRoleMutation({
    onSuccess: () => {
      toast.success("Role updated");
      invalidate();
      setOpen(false);
    },
    onError: (err) => setGlobalError(extractMessage(err)),
  });

  function onSubmit(values: EditValues) {
    setGlobalError(null);
    mutation.mutate({
      id: role.id,
      input: {
        description: values.description ? values.description : null,
      },
    });
  }

  function onOpenChange(next: boolean) {
    if (!next) {
      form.reset({ description: role.description ?? "" });
      setGlobalError(null);
    }
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit {role.name}</DialogTitle>
          <DialogDescription>Update role description.</DialogDescription>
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
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input {...field} />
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
                {mutation.isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteRoleDialog({ role }: { role: RoleNode }) {
  const [open, setOpen] = useState(false);
  const invalidate = useRoleInvalidation();
  const mutation = useDeleteRoleMutation({
    onSuccess: () => {
      toast.success(`Role ${role.name} deleted`);
      invalidate();
      setOpen(false);
    },
    onError: (err) => toast.error(extractMessage(err)),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="destructive">
          Delete
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete role</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete <strong>{role.name}</strong>? Users with this role will
            lose its permissions.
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
            onClick={() => mutation.mutate({ id: role.id })}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ManagePermissionsSheet({ role }: { role: RoleNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline">
          Manage permissions
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-4 sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{role.name} permissions</SheetTitle>
          <SheetDescription>
            Toggle permissions for this role. Changes apply immediately.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-auto">
          <RolePermissionsEditor role={role} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function Roles() {
  const rolesQuery = useRolesQuery();
  const roles = rolesQuery.data?.roles ?? [];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Roles</h1>
        <PermissionGate permission="roles:manage">
          <CreateRoleDialog />
        </PermissionGate>
      </div>

      {rolesQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-5 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : roles.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">No results</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {roles.map((role) => {
            const isSystem = SYSTEM_ROLES.has(role.name);
            return (
              <Card key={role.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base font-semibold">{role.name}</CardTitle>
                      {role.description && (
                        <p className="mt-1 text-sm text-muted-foreground">{role.description}</p>
                      )}
                      {isSystem && (
                        <Badge variant="outline" className="mt-2">
                          System
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                      Permissions ({role.permissions.length})
                    </p>
                    {role.permissions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No permissions</p>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {role.permissions.map((p) => (
                          <Badge key={p.id} variant="secondary" className="font-mono text-xs">
                            {p.code}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <PermissionGate permission="roles:manage">
                    <div className="flex flex-wrap items-center gap-2">
                      <EditRoleDialog role={role} />
                      <ManagePermissionsSheet role={role} />
                      {!isSystem && <DeleteRoleDialog role={role} />}
                    </div>
                  </PermissionGate>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
