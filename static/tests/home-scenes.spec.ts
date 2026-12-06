import { test, expect } from "@playwright/test";

for (const width of [320, 375])
  for (const locale of ["zh-CN", "en-US"])
    for (const theme of ["light", "dark"]) {
      test(`card scenes at ${width}, ${locale}, ${theme}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 740 });
        await page.addInitScript(
          ({ locale, theme }) => {
            localStorage.setItem("moon-chess-locale-v1", locale);
            localStorage.setItem("moon-chess-theme", theme);
            localStorage.setItem("moon-chess-guide-seen-v1", "true");
          },
          { locale, theme },
        );
        await page.goto("./#/");
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        for (const [mode, route] of [
          ["tea", "tea-party"],
          ["orbit", "lunar-orbit"],
        ]) {
          const card = page.locator(".mode-card--" + mode);
          const scene = card.locator(".mode-card__illustration");
          const art = (await scene.boundingBox())!;
          const title = (await card.locator("h2").boundingBox())!;
          const body = (await card
            .locator("p:not(.mode-card__kicker)")
            .boundingBox())!;
          expect(title.x + title.width).toBeLessThanOrEqual(art.x);
          expect(art.y + art.height).toBeLessThanOrEqual(body.y);
          await expect(scene).toHaveCSS("pointer-events", "none");
          await card.click({ position: { x: 240, y: 27 } });
          await expect(page).toHaveURL(new RegExp("#/" + route + "$"));
          await expect(page.locator(".board-grid")).toBeVisible();
          await page.locator(".return-home-link").click();
        }
      });
    }
