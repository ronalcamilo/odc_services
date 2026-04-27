import { expect, test } from "@playwright/test";

import { cleanupUser, getLatestInvitationToken } from "./_helpers";

const NEW_USER = {
  email: `e2e-invitee-${Date.now()}@example.com`,
  firstName: "E2E",
  lastName: "Invitee",
  password: "InitialPassw0rd!",
  newPassword: "ChangedPassw0rd!",
};

test.describe("invitation -> accept -> login -> change password", () => {
  test.beforeAll(async () => {
    await cleanupUser(NEW_USER.email);
  });

  test.afterAll(async () => {
    await cleanupUser(NEW_USER.email);
  });

  test("admin invites a new user, who accepts and changes their password", async ({ page }) => {
    // Step 1: admin login.
    await page.goto("/login");
    await page.getByLabel(/^email$/i).fill("admin@ingenio.local");
    await page.getByLabel(/^password$/i).fill("ChangeMe123!");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    // Wait for the dashboard heading to confirm we're inside AppShell.
    await expect(page.getByRole("heading", { name: /^dashboard$/i })).toBeVisible({
      timeout: 15_000,
    });

    // Step 2: navigate to /users via the sidebar (avoid full reload).
    await page
      .getByRole("link", { name: /^users$/i })
      .first()
      .click();
    await expect(page.getByRole("heading", { name: /^users$/i })).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole("button", { name: /invite user/i }).click();

    // Email field inside the dialog.
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(/email/i).fill(NEW_USER.email);

    // Role select trigger -> open and pick USER.
    await dialog.getByRole("combobox").click();
    await page.getByRole("option", { name: /^USER$/ }).click();

    await dialog.getByRole("button", { name: /send invitation/i }).click();

    // Wait for dialog to close (success).
    await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 10_000 });

    // Step 3: read invitation token from DB.
    let token: string | null = null;
    for (let i = 0; i < 10 && !token; i++) {
      token = await getLatestInvitationToken(NEW_USER.email);
      if (!token) await page.waitForTimeout(300);
    }
    expect(token).toBeTruthy();

    // Step 4: open accept-invitation URL in a fresh logged-out context.
    const browser = page.context().browser();
    if (!browser) throw new Error("browser unavailable");
    const inviteeContext = await browser.newContext();
    const acceptPage = await inviteeContext.newPage();

    await acceptPage.goto(`/accept-invitation?token=${token}`);
    await acceptPage.getByLabel(/first name/i).fill(NEW_USER.firstName);
    await acceptPage.getByLabel(/last name/i).fill(NEW_USER.lastName);
    // Two password fields exist; the first is "Password", the second is "Confirm password".
    await acceptPage.getByLabel("Password", { exact: true }).fill(NEW_USER.password);
    await acceptPage.getByLabel(/confirm password/i).fill(NEW_USER.password);
    await acceptPage.getByRole("button", { name: /create account/i }).click();
    await expect(acceptPage.getByRole("heading", { name: /^dashboard$/i })).toBeVisible({
      timeout: 15_000,
    });

    // Step 5: change password from /profile -> Security tab.
    await acceptPage
      .getByRole("link", { name: /^profile$/i })
      .first()
      .click();
    await expect(acceptPage.getByRole("heading", { name: /^profile$/i })).toBeVisible({
      timeout: 10_000,
    });
    await acceptPage.getByRole("tab", { name: /security/i }).click();
    await acceptPage.getByLabel(/current password/i).fill(NEW_USER.password);
    await acceptPage.getByLabel(/new password/i).fill(NEW_USER.newPassword);
    await acceptPage.getByLabel(/confirm password/i).fill(NEW_USER.newPassword);
    await acceptPage.getByRole("button", { name: /^change password$/i }).click();
    // Backend invalidates session -> should land on /login.
    await expect(acceptPage).toHaveURL(/\/login$/, { timeout: 15_000 });

    // Step 6: login with the new password.
    await acceptPage.getByLabel(/^email$/i).fill(NEW_USER.email);
    await acceptPage.getByLabel(/^password$/i).fill(NEW_USER.newPassword);
    await acceptPage.getByRole("button", { name: /^sign in$/i }).click();
    // Login may bounce to the route the user came from (e.g. /profile) rather
    // than /. Just confirm we're inside the authed shell by checking for the
    // sidebar's Home link.
    await expect(acceptPage).not.toHaveURL(/\/login/, { timeout: 15_000 });
    await expect(acceptPage.getByRole("link", { name: /^home$/i })).toBeVisible({
      timeout: 10_000,
    });

    await inviteeContext.close();
  });
});
