import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ClientError } from "graphql-request";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useChangePasswordMutation,
  useMeQuery,
  useUpdateUserMutation,
  useUsersQuery,
} from "@/graphql/__generated__";
import { useAuthStore } from "@/stores/auth";

function extractMessage(err: unknown): string {
  if (err instanceof ClientError) {
    const message = err.response?.errors?.[0]?.message;
    if (message) return message;
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong.";
}

const accountSchema = z.object({
  firstName: z.string().max(100).optional().or(z.literal("")),
  lastName: z.string().max(100).optional().or(z.literal("")),
});

type AccountValues = z.infer<typeof accountSchema>;

function AccountTab() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [globalError, setGlobalError] = useState<string | null>(null);

  const form = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      firstName: user?.firstName ?? "",
      lastName: user?.lastName ?? "",
    },
  });

  const mutation = useUpdateUserMutation({
    onSuccess: (data) => {
      toast.success("Profile updated");
      const updated = data.updateUser;
      if (user) {
        useAuthStore.getState().setUser({
          ...user,
          firstName: updated.firstName ?? null,
          lastName: updated.lastName ?? null,
        });
      }
      void qc.invalidateQueries({ queryKey: useMeQuery.getKey() });
      void qc.invalidateQueries({ queryKey: useUsersQuery.getKey() });
    },
    onError: (err) => setGlobalError(extractMessage(err)),
  });

  if (!user) {
    return (
      <Alert>
        <AlertDescription>Loading account...</AlertDescription>
      </Alert>
    );
  }

  function onSubmit(values: AccountValues) {
    if (!user) return;
    setGlobalError(null);
    mutation.mutate({
      id: user.id,
      input: {
        firstName: values.firstName === "" ? null : values.firstName,
        lastName: values.lastName === "" ? null : values.lastName,
      },
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Account</CardTitle>
      </CardHeader>
      <CardContent>
        {globalError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{globalError}</AlertDescription>
          </Alert>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="max-w-xl space-y-4">
            <div>
              <FormLabel>Email</FormLabel>
              <Input value={user.email} readOnly disabled className="mt-2" />
            </div>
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
            <div className="flex justify-end">
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

const securitySchema = z
  .object({
    currentPassword: z.string().min(1, "Required."),
    newPassword: z.string().min(8, "At least 8 characters."),
    confirmPassword: z.string().min(1, "Required."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match.",
    path: ["confirmPassword"],
  });

type SecurityValues = z.infer<typeof securitySchema>;

function SecurityTab() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [globalError, setGlobalError] = useState<string | null>(null);

  const form = useForm<SecurityValues>({
    resolver: zodResolver(securitySchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const mutation = useChangePasswordMutation({
    onSuccess: () => {
      toast.success("Password changed. Please sign in again.");
      useAuthStore.getState().clear();
      qc.clear();
      navigate("/login", { replace: true });
    },
    onError: (err) => setGlobalError(extractMessage(err)),
  });

  function onSubmit(values: SecurityValues) {
    setGlobalError(null);
    mutation.mutate({
      input: {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Change password</CardTitle>
      </CardHeader>
      <CardContent>
        {globalError && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{globalError}</AlertDescription>
          </Alert>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="max-w-xl space-y-4">
            <FormField
              control={form.control}
              name="currentPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Current password</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="current-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm password</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end">
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Changing..." : "Change password"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export default function Profile() {
  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
      </div>
      <Tabs defaultValue="account">
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>
        <TabsContent value="account" className="mt-4">
          <AccountTab />
        </TabsContent>
        <TabsContent value="security" className="mt-4">
          <SecurityTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
