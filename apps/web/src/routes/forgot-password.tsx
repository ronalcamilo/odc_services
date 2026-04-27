import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";

import { AuthCard } from "@/components/auth/AuthCard";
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
import { toast } from "@/components/ui/sonner";
import { useRequestPasswordResetMutation } from "@/graphql/__generated__";

const schema = z.object({
  email: z.string().email("Enter a valid email."),
});

type Values = z.infer<typeof schema>;

const NEUTRAL_MESSAGE = "If an account exists with that email, you'll receive a reset link.";

export default function ForgotPassword() {
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const mutation = useRequestPasswordResetMutation({
    onSettled: () => {
      setSubmitted(true);
      toast.success(NEUTRAL_MESSAGE);
    },
  });

  const onSubmit = (values: Values) => {
    mutation.mutate({ email: values.email });
  };

  return (
    <AuthCard
      title="Forgot your password?"
      description="Enter your email and we'll send you a link to reset it."
      footer={
        <Link to="/login" className="font-medium text-foreground hover:underline">
          Back to login
        </Link>
      }
    >
      {submitted && (
        <Alert>
          <AlertDescription>{NEUTRAL_MESSAGE}</AlertDescription>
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
                    placeholder="you@example.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? "Sending..." : "Send reset link"}
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
