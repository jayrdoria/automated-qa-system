import { test, expect } from "@playwright/test";
import { BRAND_IDS, activeBrands, getBrand } from "../../lib/brands";
import { login, loginAndVerify } from "../../lib/login";

// Exactly ONE domain runs per invocation: activeBrands() resolves CHECK_REGION
// (+ CHECK_SITE) to its column (FR/IT -> stakes3, DE/ES -> stakes,
// BD -> stakescasino, DE + x7 -> x7casino2.com, FR/IT + x7com -> x7casino.com,
// FI + x7io -> x7casino.io) and the rest skip. The describe-block title stays equal to the brand id, which is
// what the reporter files results under.
for (const id of BRAND_IDS) {
  const enabled = () => activeBrands().includes(id);
  test.describe(id, () => {
    test.skip(() => !enabled(), "not the domain for this CHECK_REGION");
    test("login", async ({ page }) => {
      await loginAndVerify(page, getBrand(id));
    });

    // Guards against the site "succeeding" on anything — a broken auth layer
    // that accepts garbage is worse than one that rejects valid users.
    test("login-rejects-bad-creds", async ({ page }) => {
      const brand = getBrand(id);
      await login(page, brand, {
        username: brand.username,
        password: "definitely-not-the-password-9F3k2",
      });

      await expect(
        brand.loggedInMarker(page),
        `${brand.label}: bad credentials produced a logged-in session`,
      ).toBeHidden({ timeout: 15_000 });
    });
  });
}
