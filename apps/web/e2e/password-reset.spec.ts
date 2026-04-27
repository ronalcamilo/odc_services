import { expect, test } from "@playwright/test";

import {
  bootstrapUserViaApi,
  cleanupUser,
  getLatestPasswordResetToken,
  getUserIdByEmail,
} from "./_helpers";

const TARGET = {
  email: `e2e-reset-${Date.now()}@example.com`,
  firstName: "Reset",
  lastName: "Tester",
  initialPassword: "InitialPassw0rd!",
  newPassword: "NewerPassw0rd!",
};

test.describe("forgot password -> reset -> login", () => {
  test.beforeAll(async () => {
    await cleanupUser(TARGET.email);
    // Bootstrap a user with a known password via GraphQL — faster and isolated
    // from UI changes.
    await bootstrapUserViaApi({
      email: TARGET.email,
      password: TARGET.initialPassword,
      firstName: TARGET.firstName,
      lastName: TARGET.lastName,
      roleName: "USER",
    });
  });

  test.afterAll(async () => {
    await cleanupUser(TARGET.email);
  });

  test("user requests a reset, follows the email link, sets a new password, and logs in", async ({
    page,
  }) => {
    // Step 1: go to /forgot-password and submit the email.
    await page.goto("/forgot-password");
    await page.getByLabel(/email/i).fill(TARGET.email);
    await page.getByRole("button", { name: /send reset link/i }).click();
    // The form shows a neutral success banner. Scope to the alert role so we
    // don't collide with the Sonner toast that has the same text.
    await expect(page.getByRole("alert").filter({ hasText: /if an account exists/i })).toBeVisible({
      timeout: 10_000,
    });

    // Step 2: read the reset token from DB.
    const userId = await getUserIdByEmail(TARGET.email);
    expect(userId).toBeTruthy();
    let token: string | null = null;
    for (let i = 0; i < 10 && !token; i++) {
      token = await getLatestPasswordResetToken(userId!);
      if (!token) await page.waitForTimeout(300);
    }
    expect(token).toBeTruthy();

    // Step 3: open /reset-password?token=... and submit a new password.
    await page.goto(`/reset-password?token=${token}`);
    await page.getByLabel("New password", { exact: true }).fill(TARGET.newPassword);
    await page.getByLabel(/confirm new password/i).fill(TARGET.newPassword);
    await page.getByRole("button", { name: /^reset password$/i }).click();

    // Step 4: should redirect to /login.
    await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 });

    // Step 5: log in with the new password.
    await page.getByLabel(/^email$/i).fill(TARGET.email);
    await page.getByLabel(/^password$/i).fill(TARGET.newPassword);
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page.getByRole("heading", { name: /^dashboard$/i })).toBeVisible({
      timeout: 15_000,
    });
  });
});
