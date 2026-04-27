import { zodResolver } from "@hookform/resolvers/zod";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ClientError } from "graphql-request";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { z } from "zod";

import { Button, Card, FormField, Input, Screen } from "@/components";
import { useLoginMutation } from "@/graphql/__generated__";
import { fontSize, getColors, spacing } from "@/lib/theme";
import type { AuthStackParamList } from "@/navigation/types";
import { useAuthStore } from "@/stores/auth";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type FormValues = z.infer<typeof schema>;

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

function extractError(err: unknown): string {
  if (err instanceof ClientError) {
    const msg = err.response?.errors?.[0]?.message;
    if (msg) return msg;
  }
  return "Unable to sign in. Please try again.";
}

export default function LoginScreen({ navigation }: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = getColors(scheme);
  const setSession = useAuthStore((s) => s.setSession);
  const [serverError, setServerError] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const loginMutation = useLoginMutation();

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const result = await loginMutation.mutateAsync({ input: values });
      setSession({
        accessToken: result.login.tokens.accessToken,
        refreshToken: result.login.tokens.refreshToken,
        user: {
          id: result.login.user.id,
          email: result.login.user.email,
          firstName: result.login.user.firstName ?? null,
          lastName: result.login.user.lastName ?? null,
          status: result.login.user.status,
          mustChangePassword: result.login.user.mustChangePassword,
          roles: result.login.user.roles,
          permissions: result.login.user.permissions,
          createdAt: result.login.user.createdAt,
          updatedAt: result.login.user.updatedAt,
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
          <Card title="Sign in" description="Enter your credentials to continue.">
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
              name="email"
              render={({ field, fieldState }) => (
                <FormField label="Email" error={fieldState.error?.message}>
                  <Input
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    placeholder="you@example.com"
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
                    textContentType="password"
                    placeholder="••••••••"
                    error={Boolean(fieldState.error)}
                  />
                </FormField>
              )}
            />

            <Button
              onPress={onSubmit}
              loading={formState.isSubmitting || loginMutation.isPending}
              accessibilityLabel="Sign in"
            >
              Sign in
            </Button>

            <Pressable
              onPress={() => navigation.navigate("ForgotPassword")}
              accessibilityRole="link"
              accessibilityLabel="Forgot password"
              style={{ alignItems: "center", paddingVertical: spacing.sm }}
            >
              <Text style={{ color: colors.mutedForeground, fontSize: fontSize.sm }}>
                Forgot password?
              </Text>
            </Pressable>
          </Card>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
