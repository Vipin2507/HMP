import { expect, test } from "@playwright/test";

const ownerPin = process.env.SEED_OWNER_PIN ?? "246810";
const employeePin = process.env.SEED_EMPLOYEE_ONE_PIN ?? "1234";

async function loginAs(
  page: import("@playwright/test").Page,
  name: string,
  pin: string,
) {
  await page.goto("/login");
  const changeUser = page.getByRole("button", { name: "दूसरा नाम चुनें" });
  if (await changeUser.isVisible().catch(() => false)) {
    await changeUser.click();
  }
  await page.getByRole("button", { name: new RegExp(name) }).click();
  for (const digit of pin) {
    await page.getByRole("button", { name: `अंक ${digit}` }).click();
  }
}

test("unauthenticated owner page redirects to login", async ({ page }) => {
  await page.goto("/owner");
  await expect(page).toHaveURL(/\/login/);
});

test("employee cannot open owner screens or export totals", async ({ page }) => {
  await loginAs(page, "राजू", employeePin);
  await expect(page).toHaveURL(/\/entry/);
  await expect(page.getByText("हिसाब से बनना चाहिए")).toHaveCount(0);

  await page.goto("/owner");
  await expect(page.getByText("आपको यह देखने की अनुमति नहीं है।")).toBeVisible();

  const exportResponse = await page.request.get("/api/export?from=2026-12-25&to=2026-12-25");
  expect(exportResponse.status()).toBe(403);
});

test("owner lands on reconciliation and can open export", async ({ page }) => {
  await loginAs(page, "मालिक", ownerPin);
  await expect(page).toHaveURL(/\/owner/);
  await expect(page.getByRole("heading", { name: "दिन का मिलान" })).toBeVisible();
  await expect(page.getByRole("link", { name: "CSV निकालें" })).toBeVisible();

  const exportResponse = await page.request.get("/api/export");
  expect(exportResponse.ok()).toBeTruthy();
  expect(exportResponse.headers()["content-type"]).toContain("text/csv");
  const body = await exportResponse.body();
  expect(body[0]).toBe(0xef);
  expect(body[1]).toBe(0xbb);
  expect(body[2]).toBe(0xbf);
});
