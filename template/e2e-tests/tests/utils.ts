import { expect, type Page } from "@playwright/test";
import { randomUUID } from "crypto";

export type User = {
  id?: number;
  email: string;
  password?: string;
};

const DEFAULT_PASSWORD = "password123";

export const logUserIn = async ({ page, user }: { page: Page; user: User }) => {
  await page.goto("/login", { waitUntil: "domcontentloaded" });

  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password"]', DEFAULT_PASSWORD);

  await Promise.all([
    page
      .waitForResponse((response) => {
        return response.url().includes("login") && response.status() === 200;
      })
      .catch((err) => console.error(err.message)),
    page.click('button:has-text("Log in")'),
  ]);

  await page.waitForURL("**/demo-app");
};

export const signUserUp = async ({
  page,
  user,
}: {
  page: Page;
  user: User;
}) => {
  await page.goto("/signup", { waitUntil: "domcontentloaded" });

  await page.evaluate(() => {
    try {
      const sessionId = localStorage.getItem("wasp:sessionId");
      if (sessionId) {
        localStorage.removeItem("wasp:sessionId");
      }
    } catch (e) {
      console.error("Failed to clear localStorage:", e);
    }
  });

  await page.fill('input[name="email"]', user.email);
  await page.fill('input[name="password"]', DEFAULT_PASSWORD);

  await Promise.all([
    page
      .waitForResponse((response) => {
        return response.url().includes("signup") && response.status() === 200;
      })
      .catch((err) => console.error(err.message)),
    page.click('button:has-text("Sign up")'),
  ]);
};

export const createRandomUser = () => {
  const email = `${randomUUID()}@test.com`;
  return { email, password: DEFAULT_PASSWORD } as User;
};

const getNextYearLastTwoDigits = () => {
  const nextYear = new Date().getFullYear() + 1;
  return nextYear.toString().slice(-2);
};

export const makeStripePayment = async ({
  test,
  page,
  planId,
}: {
  test: typeof import("@playwright/test").test;
  page: Page;
  planId: "hobby" | "pro" | "credits10";
}) => {
  test.slow(); // Stripe payments take a long time to confirm and can cause tests to fail so we use a longer timeout

  await page.goto("/pricing");
  await page.waitForURL("**/pricing");

  const buyBtn = page.locator(`button[aria-describedby="${planId}"]`);

  await expect(buyBtn).toBeVisible();
  await expect(buyBtn).toBeEnabled();
  await buyBtn.click();

  await page.waitForURL("https://checkout.stripe.com/**", {
    waitUntil: "domcontentloaded",
  });
  // Stripe renders the whole payment form in an iframe.
  const paymentForm = page.frameLocator(
    'iframe[title="Secure embedded form frame"]',
  );
  const cardNumberInput = paymentForm.getByLabel("Card number");
  // One-time payments offer several payment methods, so we pick the card first.
  const cardPaymentMethodBtn = paymentForm.getByRole("button", {
    name: "Card",
    exact: true,
  });
  // The payment form loads separately from the checkout page, which can be slow.
  await expect(cardNumberInput.or(cardPaymentMethodBtn)).toBeVisible({
    timeout: 30_000,
  });
  if (await cardPaymentMethodBtn.isVisible()) {
    await cardPaymentMethodBtn.click();
  }

  await cardNumberInput.fill("4242424242424242");
  await paymentForm
    .getByLabel("Expiration (MM/YY)")
    .fill(`12${getNextYearLastTwoDigits()}`);
  await paymentForm.getByLabel("Security code").fill("123");
  await paymentForm.getByLabel("Name on card").fill("Test User");
  await paymentForm
    .locator('select[autocomplete="billing country"]')
    .selectOption("Germany");

  const payBtn = paymentForm.getByTestId("payment-form-submit-button");
  await expect(payBtn).toBeVisible();
  await expect(payBtn).toBeEnabled();
  await payBtn.click();

  await page.waitForURL("**/checkout?status=success");
  await page.waitForURL("**/account");
  if (planId === "credits10") {
    await expect(page.getByText("13 credits")).toBeVisible();
  } else {
    await expect(page.getByText(planId)).toBeVisible();
  }
};

export const acceptAllCookies = async (page: Page) => {
  await page.waitForSelector('button:has-text("Accept all")');
  await page.click('button:has-text("Accept all")');
};
