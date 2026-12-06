import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 680, height: 821 },
  hasTouch: true,
  serviceWorkers: "block",
});

for (const mode of ["short iframe", "overlay with SDK", "late SDK"] as const) {
  test("Toy simulator scroll surface: " + mode, async ({ page, context }) => {
    const host = "https://www.bilibili.com/toy/publish/scroll-test";
    const screen = "https://screen.example/phone";
    const short = mode !== "overlay with SDK";
    await context.addInitScript((mode) => {
      if (location.hostname !== "package.example" || mode === "short iframe")
        return;
      Object.assign(window, {
        toy: {
          isSupport: async () => true,
          onContainerChange(callback: (state: unknown) => void) {
            const update = () =>
              callback({
                safeArea: {
                  top: 88,
                  right: 0,
                  bottom: mode === "late SDK" ? 0 : 76,
                  left: 0,
                },
              });
            if (mode === "late SDK")
              window.addEventListener("test-container-ready", update);
            else update();
            return () =>
              window.removeEventListener("test-container-ready", update);
          },
        },
      });
    }, mode);
    await page.route("https://package.example/dist/**", async (route) => {
      const asset = await context.request.get(
        "http://127.0.0.1:4197" + new URL(route.request().url()).pathname,
      );
      await route.fulfill({ response: asset });
    });
    await page.route(host, (route) =>
      route.fulfill({
        contentType: "text/html",
        body:
          '<style>body{margin:0;background:#eee}iframe{position:absolute;left:28px;top:0;width:374px;height:100%;border:0}</style><iframe src="' +
          screen +
          '"></iframe>',
      }),
    );
    await page.route(screen, (route) =>
      route.fulfill({
        contentType: "text/html",
        body:
          "<style>*{box-sizing:border-box}body{margin:0}iframe,header,footer{position:absolute;left:0;width:100%;border:0}iframe{height:" +
          (short ? "calc(100% - 76px)" : "100%") +
          ';top:0}header,footer{background:#222;color:white;text-align:center}header{height:80px;top:0}footer{height:76px;bottom:0}</style><iframe src="https://package.example/dist/#/"></iframe><header>Toy</header><footer>Toy · 互动栏</footer>',
      }),
    );
    await page.goto(host);
    const phone = page.frameLocator("iframe");
    const app = phone.frameLocator("iframe");
    const root = app.locator("#app");
    const scroll = () => root.evaluate((el) => el.scrollTop);
    const gap = async () => {
      const bar = (await phone.locator("footer").boundingBox())!;
      const panel = (await root.boundingBox())!;
      return bar.y - Math.min(bar.y, panel.y + panel.height);
    };
    await expect(app.locator("html")).toHaveAttribute(
      "data-toy-layout",
      mode === "overlay with SDK" ? "sdk" : "fallback",
    );
    console.log(mode, "uncovered gap (CSS px)", await gap());
    if (process.env.TOY_SCROLL_SCREENSHOT && mode === "short iframe")
      await page.screenshot({ path: process.env.TOY_SCROLL_SCREENSHOT });
    expect(await gap()).toBe(0);
    if (mode === "late SDK") {
      await root.evaluate(() =>
        window.dispatchEvent(new Event("test-container-ready")),
      );
      await expect(app.locator("html")).toHaveAttribute(
        "data-toy-layout",
        "sdk",
      );
    }
    const cdp = await context.newCDPSession(page);
    for (const y of [710, 525]) {
      for (const input of ["wheel", "touch"]) {
        await root.evaluate((el) => {
          el.scrollTop = 0;
        });
        if (input === "wheel") {
          await page.mouse.move(180, y);
          await page.mouse.wheel(0, 180);
        } else {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ x: 180, y }],
          });
          for (const dy of [15, 40, 75, 120])
            await cdp.send("Input.dispatchTouchEvent", {
              type: "touchMove",
              touchPoints: [{ x: 180, y: y - dy }],
            });
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
        }
        await expect.poll(scroll).toBeGreaterThan(0);
      }
    }
    await page.setViewportSize({ width: 680, height: 751 });
    expect(await gap()).toBe(0);
    await root.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    const last = app.locator(".mode-card--orbit");
    if (mode !== "short iframe") {
      const card = (await last.boundingBox())!;
      const bar = (await phone.locator("footer").boundingBox())!;
      expect(bar.y - card.y - card.height).toBeGreaterThanOrEqual(16);
      expect(bar.y - card.y - card.height).toBeLessThanOrEqual(24);
    }
    const lastButton = last.locator(".mode-card__enter");
    const box = (await lastButton.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(
      (await phone.locator("footer").boundingBox())!.y,
    );
    await lastButton.tap();
    await app.getByRole("button", { name: "关闭规则说明" }).tap();
    await app.locator(".game-cell").first().tap();
    await app.locator("#history summary").tap();
    await app.getByRole("button", { name: "查看棋谱" }).tap();
    const latest = app.locator("#history li").last();
    await expect(latest).toBeFocused();
    const entry = (await latest.boundingBox())!;
    expect(entry.y + entry.height).toBeLessThanOrEqual(
      (await phone.locator("footer").boundingBox())!.y,
    );
    await app.getByRole("button", { name: "重新开始" }).click();
    await app.getByRole("button", { name: "开始新局", exact: true }).click();
    await expect(app.locator(".game-cell.has-piece")).toHaveCount(0);
  });
}
