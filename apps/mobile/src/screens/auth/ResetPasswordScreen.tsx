import { zodResolver } from "@hookform/resolvers/zod";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ClientError } from "graphql-request";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { KeyboardAvoidingView, Platform, Text, View, useColorScheme } from "react-native";
import { z } from "zod";

import { Button, Card, FormField, Input, Screen } from "@/components";
import { useResetPasswordMutation } from "@/graphql/__generated__";
import { queryClient } from "@/lib/queryClient";
import { fontSize, getColors, spacing } from "@/lib/theme";
import type { AuthStackParamList } from "@/navigation/types";
import { useAuthStore } from "@/stores/auth";

const schema = z
  .object({
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

type Props = NativeStackScreenProps<AuthStackParamList, "ResetPassword">;

function extractError(err: unknown): string {
  if (err instanceof ClientError) {
    const msg = err.response?.errors?.[0]?.message;
    if (msg) return msg;
  }
  return "Unable to reset password. Please try again.";
}

export default function ResetPasswordScreen({ navigation, route }: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = getColors(scheme);
  const token = route.params?.token;

  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const { control, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const resetMutation = useResetPasswordMutation();

  if (!token) {
    return (
      <Screen scroll>
        <Card
          title="Invalid reset link"
          description="The password reset link is missing or invalid. Please request a new one."
        >
          <Button onPress={() => navigation.replace("Login")} accessibilityLabel="Back to login">
            Back to login
          </Button>
        </Card>
      </Screen>
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await resetMutation.mutateAsync({
        token,
        newPassword: values.newPassword,
      });
      useAuthStore.getState().clear();
      queryClient.clear();
      setSuccess(true);
      navigation.replace("Login");
    } catch (err) {
      setServerError(extractError(err));
    }
  });

  return (
    <Screen scroll>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View style={{ gap: spacing.lg }}>
          <Card
            title="Choose a new password"
            description="Your new password must be at least 8 characters."
          >
            {serverError ? (
              <View
                style={{
                  backgroundColor: colors.destructive,
                  padding: spacing.md,
                  borderRadius: 6,
                }}
              >
                <Text style={{ color: colors.destructiveForeground, fontSize: fontSize.sm }}>
                  {serverError}
                </Text>
              </View>
            ) : null}

            <Controller
              control={control}
              name="newPassword"
              render={({ field, fieldState }) => (
                <FormField label="New password" error={fieldState.error?.message}>
                  <Input
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    secureTextEntry
                    textContentType="newPassword"
                    placeholder="••••••••"
                    error={Boolean(fieldState.error)}
                  />
                </FormField>
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field, fieldState }) => (
                <FormField label="Confirm new password" error={fieldState.error?.message}>
                  <Input
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    secureTextEntry
                    textContentType="newPassword"
                    placeholder="••••••••"
                    error={Boolean(fieldState.error)}
                  />
                </FormField>
              )}
            />

            <Button
              onPress={onSubmit}
              loading={formState.isSubmitting || resetMutation.isPending}
              disabled={success}
              accessibilityLabel="Reset password"
            >
              Reset password
            </Button>
          </Card>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
