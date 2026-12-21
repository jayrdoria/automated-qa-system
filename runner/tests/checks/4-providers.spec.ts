import { test, expect } from "@playwright/test";
import { BRAND_IDS, activeBrands, getBrand } from "../../lib/brands";
import { gotoChecked } from "../../lib/preflight";

// Exactly ONE domain runs per invocation: activeBrands() resolves CHECK_REGION
// (+ CHECK_SITE) to its column (FR/IT -> stakes3, DE/ES -> stakes,
// BD -> stakescasino, DE + x7 -> x7casino2.com, FR/IT + x7com -> x7casino.com,
// FI + x7io -> x7casino.io) and the rest skip. The describe-block title stays equal to the brand id, which is
// what the reporter files results under.
for (const id of BRAND_IDS) {
  const enabled = () => activeBrands().includes(id);
  test.describe(id, () => {
    test.skip(() => !enabled(), "not the domain for this CHECK_REGION");
    test("providers", async ({ page }) => {
      const brand = getBrand(id);
      await gotoChecked(page, `${brand.baseUrl}${brand.casinoPath}`);

      // The list lives behind a "Providers" toggle — it does not exist in the
      // DOM until opened, so this is a click-then-assert, not a static check.
      await brand.openProviders(page);

      // Count, not visibility: the checkboxes are custom-styled, so the real
      // <input> elements are never "visible" to Playwright even with the panel
      // open. Polling on count also covers "populated, not merely present" —
      // an empty panel renders fine and would otherwise pass while broken.
      const tiles = brand.providerTiles(page);
      await expect
        .poll(() => tiles.count(), {
          message: `${brand.label}: provider panel opened but stayed empty`,
          timeout: 20_000,
        })
        .toBeGreaterThan(5);
    });
  });
}
