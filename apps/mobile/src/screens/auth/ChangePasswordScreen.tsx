import { zodResolver } from "@hookform/resolvers/zod";
import { ClientError } from "graphql-request";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { KeyboardAvoidingView, Platform, Text, View, useColorScheme } from "react-native";
import { z } from "zod";

import { Button, Card, FormField, Input, Screen } from "@/components";
import { useChangePasswordMutation } from "@/graphql/__generated__";
import { queryClient } from "@/lib/queryClient";
import { fontSize, getColors, spacing } from "@/lib/theme";
import { useAuthStore } from "@/stores/auth";

const schema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: "New password must differ from current password",
    path: ["newPassword"],
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

function extractError(err: unknown): string {
  if (err instanceof ClientError) {
    const msg = err.response?.errors?.[0]?.message;
    if (msg) return msg;
  }
  return "Unable to change password. Please try again.";
}

export default function ChangePasswordScreen() {
  const scheme = useColorScheme() ?? "light";
  const colors = getColors(scheme);
  const [serverError, setServerError] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const changePasswordMutation = useChangePasswordMutation();

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await changePasswordMutation.mutateAsync({
        input: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
      });
      // Backend bumps tokenVersion + revokes refresh tokens — current session is dead.
      useAuthStore.getState().clear();
      queryClient.clear();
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
            title="Change your password"
            description="Choose a strong password you don't use elsewhere."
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
              name="currentPassword"
              render={({ field, fieldState }) => (
                <FormField label="Current password" error={fieldState.error?.message}>
                  <Input
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    secureTextEntry
                    textContentType="password"
                    placeholder="••••••••"
                    error={Boolean(fieldState.error)}
                  />
                </FormField>
              )}
            />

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
              loading={formState.isSubmitting || changePasswordMutation.isPending}
              accessibilityLabel="Change password"
            >
              Change password
            </Button>
          </Card>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
