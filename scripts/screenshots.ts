import { chromium } from "playwright";

const BASE_URL = `http://localhost:${process.env.PORT || "3002"}`;
const OUT_DIR = "public/screenshots";
const EMAIL = process.env.SCREENSHOT_EMAIL || "";
const PASSWORD = process.env.SCREENSHOT_PASSWORD || "";

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  // Landing page (logged out)
  await page.goto(`${BASE_URL}/`);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${OUT_DIR}/landing.png` });

  // Login page
  await page.goto(`${BASE_URL}/login`);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${OUT_DIR}/login.png` });

  // Signup page
  await page.goto(`${BASE_URL}/signup`);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${OUT_DIR}/signup.png` });

  // Log in
  await page.goto(`${BASE_URL}/login`);
  await page.waitForTimeout(1000);
  await page.fill("#email", EMAIL);
  await page.fill("#password", PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(5000);

  // Dashboard
  await page.goto(`${BASE_URL}/dashboard`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${OUT_DIR}/dashboard.png` });

  // Transactions
  await page.goto(`${BASE_URL}/transactions`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${OUT_DIR}/transactions.png` });

  // Import
  await page.goto(`${BASE_URL}/import`);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${OUT_DIR}/import.png` });

  // Budgets
  await page.goto(`${BASE_URL}/budgets`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${OUT_DIR}/budgets.png` });

  // Analytics
  await page.goto(`${BASE_URL}/analytics`);
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT_DIR}/analytics.png` });

  // Settings
  await page.goto(`${BASE_URL}/settings`);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${OUT_DIR}/settings.png` });

  await browser.close();
  console.log("Screenshots saved to public/screenshots/");
}

main().catch(console.error);
