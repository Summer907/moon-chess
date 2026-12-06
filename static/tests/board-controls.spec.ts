import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

for (const tea of [false, true]) {
  test(
    "320px board controls " + (tea ? "English tea" : "Chinese orbit"),
    async ({ page }) => {
      if (tea)
        await page.addInitScript(() =>
          localStorage.setItem("moon-chess-locale-v1", "en-US"),
        );
      await page.goto(tea ? "./#/tea-party" : "./#/lunar-orbit");
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      if (tea) {
        await page
          .getByRole("button", { name: "Settings", exact: true })
          .click();
        await page.locator(".settings-actions button").first().click();
        await expect(page.locator("html")).toHaveAttribute(
          "data-theme",
          "light",
        );
        await page.keyboard.press("Escape");
      }
      await page
        .getByText(tea ? "Game settings" : "对弈配置", { exact: true })
        .tap();
      const seats = page.locator(".seat-options label");
      const first = (await seats.first().boundingBox())!;
      const second = (await seats.last().boundingBox())!;
      expect(first.width).toBeCloseTo(second.width, 0);
      expect(first.y).toBe(second.y);
      expect(first.height).toBeGreaterThanOrEqual(44);
      await seats.first().locator("input").focus();
      await page.keyboard.press("ArrowRight");
      await expect(seats.last().locator("input")).toBeChecked();
      if (tea) {
        await expect(page.locator(".game-cell.has-piece")).toHaveCount(1);
        const levels = page
          .getByRole("group", { name: "Difficulty", exact: true })
          .getByRole("radio");
        expect((await levels.first().boundingBox())!.y).toBeLessThan(
          (await levels.last().boundingBox())!.y,
        );
      } else {
        for (const move of [1, 4, 2, 5, 3])
          await page
            .locator(".game-cell")
            .nth(move - 1)
            .tap();
      }
      await seats.first().tap();
      await page
        .getByRole("button", { name: tea ? "Keep playing" : "保留棋局" })
        .tap();
      await expect(seats.last().locator("input")).toBeChecked();
      await page.locator("#history summary").tap();
      const actions = page.locator(".board-actions button");
      const rows = await actions.evaluateAll((els) =>
        els.map((el) => el.getBoundingClientRect().y),
      );
      expect(new Set(rows).size).toBe(1);
      await actions.last().focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("#history")).toHaveAttribute("open", "");
      await expect(page.locator("#history li").last()).toBeFocused();
      await expect(page.locator("#history li").last()).toBeInViewport({
        ratio: 1,
      });
      await page
        .getByRole("button", { name: tea ? "Restart" : "重新开始" })
        .tap();
      await page
        .getByRole("button", { name: tea ? "Keep playing" : "保留棋局" })
        .tap();
      await expect(page.locator("#history li")).toHaveCount(tea ? 1 : 5);
    },
  );
}
