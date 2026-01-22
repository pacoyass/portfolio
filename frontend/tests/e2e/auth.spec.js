import { test, expect } from "@playwright/test";

test.describe("Authentication Basics", () => {
    test("should load the login page", async ({ page }) => {
        await page.goto("/login");
        await expect(page).toHaveTitle(/Login/i);
        await expect(page.locator("h1")).toContainText(/Welcome back/i);
    });

    test("should load the registration page", async ({ page }) => {
        await page.goto("/register");
        await expect(page).toHaveTitle(/Register/i);
        await expect(page.locator("h1")).toContainText(/Create an account/i);
    });

    test("should show error on invalid login attempt", async ({ page }) => {
        await page.goto("/login");
        await page.fill('input[name="email"]', "invalid@example.com");
        await page.fill('input[name="password"]', "wrongpassword");
        await page.click('button[type="submit"]');

        // Expect some error message to appear
        await expect(page.locator(".text-destructive")).toBeVisible();
    });
});
