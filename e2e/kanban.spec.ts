import { expect, test } from "@playwright/test";

test.describe("Kanban Board with Supabase Auth E2E", () => {
  test("redirects unauthenticated visitors to /login with Day/Night toggle and zero console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);

    await expect(page.getByText("Sign in to your board")).toBeVisible();
    await expect(page.getByTestId("auth-email-input")).toBeVisible();
    await expect(page.getByTestId("auth-password-input")).toBeVisible();
    await expect(page.getByTestId("auth-submit-btn")).toBeVisible();

    const root = page.getByTestId("auth-root");
    const toggle = page.getByTestId("theme-toggle");
    await expect(root).toHaveAttribute("data-theme", "day");
    await expect(root).toHaveCSS("background-color", "rgb(244, 247, 251)");

    await toggle.click();
    await expect(root).toHaveAttribute("data-theme", "night");
    await expect(root).toHaveCSS("background-color", "rgb(8, 13, 26)");

    await toggle.click();
    await expect(root).toHaveAttribute("data-theme", "day");

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("validates auth inputs and toggles between Sign In and Create Account", async ({
    page,
  }) => {
    await page.goto("/login");

    await page.getByTestId("auth-submit-btn").click();
    await expect(page.getByTestId("auth-error")).toHaveText(
      "Please enter your email address."
    );

    await page.getByTestId("auth-email-input").fill("tester@example.com");
    await page.getByTestId("auth-password-input").fill("123");
    await page.getByTestId("auth-submit-btn").click();
    await expect(page.getByTestId("auth-error")).toHaveText(
      "Password must be at least 6 characters."
    );

    await page.getByTestId("auth-tab-signup").click();
    await expect(page.getByText("Create your account")).toBeVisible();
    await expect(page.getByTestId("auth-submit-btn")).toHaveText("Create Account");

    await page.getByTestId("auth-tab-signin").click();
    await expect(page.getByText("Sign in to your board")).toBeVisible();
  });
});
