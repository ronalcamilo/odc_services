import { zodResolver } from "@hookform/resolvers/zod";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ClientError } from "graphql-request";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { KeyboardAvoidingView, Platform, Text, View, useColorScheme } from "react-native";
import { z } from "zod";

import { Button, Card, FormField, Input, Screen } from "@/components";
import { useAcceptInvitationMutation } from "@/graphql/__generated__";
import { fontSize, getColors, spacing } from "@/lib/theme";
import type { AuthStackParamList } from "@/navigation/types";
import { useAuthStore } from "@/stores/auth";

const schema = z
  .object({
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

type Props = NativeStackScreenProps<AuthStackParamList, "AcceptInvitation">;

function extractError(err: unknown): string {
  if (err instanceof ClientError) {
    const msg = err.response?.errors?.[0]?.message;
    if (msg) return msg;
  }
  return "Unable to accept invitation. Please try again.";
}

export default function AcceptInvitationScreen({ navigation, route }: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = getColors(scheme);
  const token = route.params?.token;

  const [serverError, setServerError] = useState<string | null>(null);
  const setSession = useAuthStore((s) => s.setSession);

  const { control, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: "",
      lastName: "",
      password: "",
      confirmPassword: "",
    },
  });

  const acceptMutation = useAcceptInvitationMutation();

  if (!token) {
    return (
      <Screen scroll>
        <Card
          title="Invalid invitation link"
          description="This invitation link is missing or invalid. Please contact your administrator."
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
      const result = await acceptMutation.mutateAsync({
        input: {
          token,
          firstName: values.firstName,
          lastName: values.lastName,
          password: values.password,
        },
      });
      setSession({
        accessToken: result.acceptInvitation.tokens.accessToken,
        refreshToken: result.acceptInvitation.tokens.refreshToken,
        user: {
          id: result.acceptInvitation.user.id,
          email: result.acceptInvitation.user.email,
          firstName: result.acceptInvitation.user.firstName ?? null,
          lastName: result.acceptInvitation.user.lastName ?? null,
          status: result.acceptInvitation.user.status,
          mustChangePassword: result.acceptInvitation.user.mustChangePassword,
          roles: result.acceptInvitation.user.roles,
          permissions: result.acceptInvitation.user.permissions,
          createdAt: result.acceptInvitation.user.createdAt,
          updatedAt: result.acceptInvitation.user.updatedAt,
        },
      });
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
          <Card title="Accept invitation" description="Set up your account to get started.">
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
              name="firstName"
              render={({ field, fieldState }) => (
                <FormField label="First name" error={fieldState.error?.message}>
                  <Input
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    autoCapitalize="words"
                    textContentType="givenName"
                    placeholder="Jane"
                    error={Boolean(fieldState.error)}
                  />
                </FormField>
              )}
            />

            <Controller
              control={control}
              name="lastName"
              render={({ field, fieldState }) => (
                <FormField label="Last name" error={fieldState.error?.message}>
                  <Input
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    autoCapitalize="words"
                    textContentType="familyName"
                    placeholder="Doe"
                    error={Boolean(fieldState.error)}
                  />
                </FormField>
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field, fieldState }) => (
                <FormField label="Password" error={fieldState.error?.message}>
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
                <FormField label="Confirm password" error={fieldState.error?.message}>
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
              loading={formState.isSubmitting || acceptMutation.isPending}
              accessibilityLabel="Accept invitation"
            >
              Accept invitation
            </Button>
          </Card>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
