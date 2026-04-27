import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ClientError } from "graphql-request";
import { type ReactNode, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/sonner";
import {
  useInviteUserMutation,
  usePendingInvitationsQuery,
  useRolesQuery,
  useUsersQuery,
} from "@/graphql/__generated__";

const inviteSchema = z.object({
  email: z.string().email("Enter a valid email."),
  roleId: z.string().min(1, "Select a role."),
});

type InviteValues = z.infer<typeof inviteSchema>;

function extractMessage(err: unknown): string {
  if (err instanceof ClientError) {
    const message = err.response?.errors?.[0]?.message;
    if (message) return message;
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong.";
}

interface Props {
  trigger?: ReactNode;
}

export function InviteUserDialog({ trigger }: Props) {
  const [open, setOpen] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const qc = useQueryClient();

  const rolesQuery = useRolesQuery();
  const roles = rolesQuery.data?.roles ?? [];

  const form = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", roleId: "" },
  });

  const mutation = useInviteUserMutation({
    onSuccess: (data) => {
      toast.success(`Invitation sent to ${data.inviteUser.email}`);
      void qc.invalidateQueries({ queryKey: useUsersQuery.getKey() });
      void qc.invalidateQueries({
        queryKey: usePendingInvitationsQuery.getKey(),
      });
      form.reset();
      setOpen(false);
    },
    onError: (err) => {
      setGlobalError(extractMessage(err));
    },
  });

  const onSubmit = (values: InviteValues) => {
    setGlobalError(null);
    mutation.mutate({ input: values });
  };

  function handleOpenChange(next: boolean) {
    if (!next) {
      form.reset();
      setGlobalError(null);
    }
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger ?? <Button>Invite user</Button>}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite user</DialogTitle>
          <DialogDescription>Send an invitation email with the selected role.</DialogDescription>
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
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="email"
                      placeholder="user@example.com"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="roleId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <FormControl>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={rolesQuery.isLoading || roles.length === 0}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((role) => (
                          <SelectItem key={role.id} value={role.id}>
                            {role.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleOpenChange(false)}
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Sending..." : "Send invitation"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default InviteUserDialog;
