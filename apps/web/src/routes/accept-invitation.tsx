import { zodResolver } from "@hookform/resolvers/zod";
import { ClientError } from "graphql-request";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";

import { AuthCard } from "@/components/auth/AuthCard";
import { PasswordField } from "@/components/auth/PasswordField";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useAcceptInvitationMutation } from "@/graphql/__generated__";
import { useAuthStore } from "@/stores/auth";

const schema = z
  .object({
    firstName: z.string().min(1, "First name is required."),
    lastName: z.string().min(1, "Last name is required."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type Values = z.infer<typeof schema>;

function extractMessage(err: unknown): string {
  if (err instanceof ClientError) {
    const message = err.response?.errors?.[0]?.message;
    if (message) return message;
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}

export default function AcceptInvitation() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");
  const setSession = useAuthStore((s) => s.setSession);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: "",
      lastName: "",
      password: "",
      confirmPassword: "",
    },
  });

  const mutation = useAcceptInvitationMutation({
    onSuccess: (data) => {
      const { tokens, user } = data.acceptInvitation;
      setSession({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName ?? null,
          lastName: user.lastName ?? null,
          status: user.status,
          mustChangePassword: user.mustChangePassword,
          roles: user.roles,
          permissions: user.permissions,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      });
      navigate("/", { replace: true });
    },
    onError: (err) => {
      setGlobalError(extractMessage(err));
    },
  });

  if (!token) {
    return (
      <AuthCard
        title="Accept invitation"
        description="Set up your account to get started."
        footer={
          <Link to="/login" className="font-medium text-foreground hover:underline">
            Back to login
          </Link>
        }
      >
        <Alert variant="destructive">
          <AlertDescription>Invitation link is invalid.</AlertDescription>
        </Alert>
      </AuthCard>
    );
  }

  const onSubmit = (values: Values) => {
    setGlobalError(null);
    mutation.mutate({
      input: {
        token,
        firstName: values.firstName,
        lastName: values.lastName,
        password: values.password,
      },
    });
  };

  return (
    <AuthCard
      title="Accept invitation"
      description="Set up your account to get started."
      footer={
        <Link to="/login" className="font-medium text-foreground hover:underline">
          Already have an account? Sign in
        </Link>
      }
    >
      {globalError && (
        <Alert variant="destructive">
          <AlertDescription>{globalError}</AlertDescription>
        </Alert>
      )}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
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
          </div>
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <PasswordField autoComplete="new-password" {...field} />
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
                  <PasswordField autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? "Creating account..." : "Create account"}
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
