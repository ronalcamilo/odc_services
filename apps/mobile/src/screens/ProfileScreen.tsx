import { zodResolver } from "@hookform/resolvers/zod";
import { ClientError } from "graphql-request";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { KeyboardAvoidingView, Platform, Text, View, useColorScheme } from "react-native";
import { z } from "zod";

import { Button, Card, FormField, Input, Screen } from "@/components";
import {
  useChangePasswordMutation,
  useLogoutMutation,
  useUnregisterDeviceTokenMutation,
  useUpdateUserMutation,
} from "@/graphql/__generated__";
import { getMessaging, isFcmAvailable } from "@/lib/push";
import { queryClient } from "@/lib/queryClient";
import { fontSize, getColors, spacing } from "@/lib/theme";
import { useAuthStore } from "@/stores/auth";

/**
 * NOTE: We deliberately use an INLINE password-change form here instead of
 * navigating to the top-level Root "ChangePassword" screen. The alternative
 * (`navigation.getParent()?.navigate("ChangePassword")`) is fragile from a
 * tab and we don't need a full-screen flow when the user is already
 * authenticated and on Profile. The Root "ChangePassword" screen still
 * exists for the must-change-password gate.
 */

const accountSchema = z.object({
  firstName: z
    .string()
    .max(64, "First name is too long")
    .transform((v) => v.trim()),
  lastName: z
    .string()
    .max(64, "Last name is too long")
    .transform((v) => v.trim()),
});

type AccountValues = z.infer<typeof accountSchema>;

const passwordSchema = z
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

type PasswordValues = z.infer<typeof passwordSchema>;

function extractError(err: unknown, fallback: string): string {
  if (err instanceof ClientError) {
    const msg = err.response?.errors?.[0]?.message;
    if (msg) return msg;
  }
  return fallback;
}

export default function ProfileScreen() {
  const scheme = useColorScheme() ?? "light";
  const colors = getColors(scheme);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  if (!user) {
    return (
      <Screen padded>
        <Text
          style={{
            color: colors.mutedForeground,
            fontSize: fontSize.base,
          }}
        >
          Loading profile...
        </Text>
      </Screen>
    );
  }

  return (
    <Screen scroll padded>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View style={{ gap: spacing.lg }}>
          <Text
            style={{
              color: colors.foreground,
              fontSize: fontSize.xl,
              fontWeight: "700",
              marginBottom: spacing.md,
            }}
            accessibilityRole="header"
          >
            Profile
          </Text>

          <AccountCard
            email={user.email}
            firstName={user.firstName}
            lastName={user.lastName}
            onUpdated={(firstName, lastName) => setUser({ ...user, firstName, lastName })}
          />

          <SecurityCard />

          <LogoutCard />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

interface AccountCardProps {
  email: string;
  firstName: string | null;
  lastName: string | null;
  onUpdated: (firstName: string | null, lastName: string | null) => void;
}

function AccountCard({ email, firstName, lastName, onUpdated }: AccountCardProps) {
  const scheme = useColorScheme() ?? "light";
  const colors = getColors(scheme);
  const user = useAuthStore((s) => s.user);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const { control, handleSubmit, formState, reset } = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      firstName: firstName ?? "",
      lastName: lastName ?? "",
    },
  });

  const updateUser = useUpdateUserMutation();

  const onSubmit = handleSubmit(async (values) => {
    if (!user) return;
    setServerError(null);
    setSuccessMsg(null);
    try {
      const result = await updateUser.mutateAsync({
        id: user.id,
        input: {
          firstName: values.firstName === "" ? null : values.firstName,
          lastName: values.lastName === "" ? null : values.lastName,
        },
      });
      const nextFirst = result.updateUser.firstName ?? null;
      const nextLast = result.updateUser.lastName ?? null;
      onUpdated(nextFirst, nextLast);
      reset({ firstName: nextFirst ?? "", lastName: nextLast ?? "" });
      setSuccessMsg("Profile updated");
    } catch (err) {
      setServerError(extractError(err, "Unable to update profile."));
    }
  });

  return (
    <Card title="Account" description="Update your personal details.">
      <FormField label="Email" helper="Email cannot be changed.">
        <Input value={email} editable={false} selectTextOnFocus={false} />
      </FormField>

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

      {successMsg ? (
        <View
          style={{
            backgroundColor: colors.muted,
            padding: spacing.md,
            borderRadius: 6,
          }}
        >
          <Text style={{ color: colors.foreground, fontSize: fontSize.sm }}>{successMsg}</Text>
        </View>
      ) : null}

      <Controller
        control={control}
        name="firstName"
        render={({ field, fieldState }) => (
          <FormField label="First name" error={fieldState.error?.message}>
            <Input
              value={field.value ?? ""}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoCapitalize="words"
              placeholder="First name"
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
              value={field.value ?? ""}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoCapitalize="words"
              placeholder="Last name"
              error={Boolean(fieldState.error)}
            />
          </FormField>
        )}
      />

      <Button
        onPress={onSubmit}
        loading={formState.isSubmitting || updateUser.isPending}
        disabled={!formState.isDirty}
        accessibilityLabel="Save profile"
      >
        Save changes
      </Button>
    </Card>
  );
}

function SecurityCard() {
  const scheme = useColorScheme() ?? "light";
  const colors = getColors(scheme);
  const [serverError, setServerError] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const changePassword = useChangePasswordMutation();

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await changePassword.mutateAsync({
        input: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
      });
      // Backend bumps tokenVersion + revokes refresh tokens — current session
      // is dead. Clearing auth + cache forces RootNavigator back to Login.
      useAuthStore.getState().clear();
      queryClient.clear();
    } catch (err) {
      setServerError(extractError(err, "Unable to change password."));
    }
  });

  return (
    <Card title="Security" description="Change your password.">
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
        loading={formState.isSubmitting || changePassword.isPending}
        accessibilityLabel="Change password"
      >
        Change password
      </Button>
    </Card>
  );
}

function LogoutCard() {
  const logoutMutation = useLogoutMutation();
  const unregisterDevice = useUnregisterDeviceTokenMutation();

  const onLogout = async () => {
    const fcmToken = useAuthStore.getState().fcmToken;
    const refreshToken = useAuthStore.getState().refreshToken;

    // Best-effort: deregister this device's FCM token so the backend stops
    // pushing to it. Must run BEFORE we clear auth (the mutation needs the
    // current access token).
    if (fcmToken) {
      try {
        await unregisterDevice.mutateAsync({ token: fcmToken });
      } catch {
        // ignore — local logout proceeds regardless
      }
      if (isFcmAvailable()) {
        try {
          await getMessaging()?.().deleteToken();
        } catch {
          // ignore
        }
      }
    }

    if (refreshToken) {
      try {
        await logoutMutation.mutateAsync({ refreshToken });
      } catch {
        // Best-effort: ignore network/server errors so the user can always
        // sign out locally.
      }
    }
    useAuthStore.getState().clear();
    queryClient.clear();
  };

  return (
    <Card title="Sign out" description="End your session on this device.">
      <Button
        variant="destructive"
        onPress={onLogout}
        loading={logoutMutation.isPending}
        accessibilityLabel="Sign out"
      >
        Sign out
      </Button>
    </Card>
  );
}
