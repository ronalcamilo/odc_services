import { zodResolver } from "@hookform/resolvers/zod";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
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
import { useRequestPasswordResetMutation } from "@/graphql/__generated__";
import { fontSize, getColors, spacing } from "@/lib/theme";
import type { AuthStackParamList } from "@/navigation/types";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
});

type FormValues = z.infer<typeof schema>;

type Props = NativeStackScreenProps<AuthStackParamList, "ForgotPassword">;

const NEUTRAL_MESSAGE =
  "If an account exists for that email, you'll receive password reset instructions shortly.";

export default function ForgotPasswordScreen({ navigation }: Props) {
  const scheme = useColorScheme() ?? "light";
  const colors = getColors(scheme);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const requestMutation = useRequestPasswordResetMutation();

  const onSubmit = handleSubmit(async (values) => {
    try {
      await requestMutation.mutateAsync({ email: values.email });
    } catch {
      // swallow — never leak whether email exists
    }
    setSubmittedMessage(NEUTRAL_MESSAGE);
  });

  return (
    <Screen scroll>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View style={{ gap: spacing.lg }}>
          <Card
            title="Reset your password"
            description="Enter the email associated with your account."
          >
            {submittedMessage ? (
              <View
                style={{
                  backgroundColor: colors.muted,
                  padding: spacing.md,
                  borderRadius: 6,
                }}
              >
                <Text style={{ color: colors.foreground, fontSize: fontSize.sm }}>
                  {submittedMessage}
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

            <Button
              onPress={onSubmit}
              loading={formState.isSubmitting || requestMutation.isPending}
              accessibilityLabel="Send reset instructions"
            >
              Send reset instructions
            </Button>

            <Pressable
              onPress={() => navigation.navigate("Login")}
              accessibilityRole="link"
              accessibilityLabel="Back to login"
              style={{ alignItems: "center", paddingVertical: spacing.sm }}
            >
              <Text style={{ color: colors.mutedForeground, fontSize: fontSize.sm }}>
                Back to login
              </Text>
            </Pressable>
          </Card>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
