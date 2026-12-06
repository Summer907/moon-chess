import { expect, test } from "@playwright/test";

for (const width of [320, 375]) {
  test(`Toy tail clearance at ${width}px`, async ({ page, context }) => {
    await page.setViewportSize({ width: 680, height: 660 });
    const host = "https://www.bilibili.com/toy/publish/tail-test";
    const game = "https://package.example/dist/";
    await page.route(game + "**", async (r) => {
      const path = new URL(r.request().url()).pathname;
      const response = await context.request.get(
        "http://127.0.0.1:4197" + path,
      );
      await r.fulfill({ response });
    });
    await page.route(host, (r) =>
      r.fulfill({
        contentType: "text/html",
        body: `
      <style>*{box-sizing:border-box} body{margin:0} iframe,footer{position:absolute;left:0;width:${width}px;border:0} iframe{top:0;height:calc(100% - 76px)} footer{bottom:0;height:76px;background:#222;color:white}</style>
      <iframe src="${game}"></iframe><footer>Toy · 互动栏</footer>`,
      }),
    );
    await page.goto(host);
    const app = page.frameLocator("iframe");
    const html = app.locator("html");
    const root = app.locator("#app");
    const measuredGap = async (selector: string) => {
      await root.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      const item = (await app.locator(selector).boundingBox())!;
      return (
        (await page.locator("footer").boundingBox())!.y - item.y - item.height
      );
    };
    const initialEdge = await html.evaluate(
      () =>
        new Promise((resolve) => {
          const edge = document.querySelector(".toy-preview-edge");
          if (!edge) return resolve("conservative fallback");
          const options = { trackVisibility: true, delay: 120 };
          const observer = new IntersectionObserver(([entry]) => {
            observer.disconnect();
            resolve({
              ratio: entry.intersectionRatio,
              visible: (
                entry as IntersectionObserverEntry & { isVisible: boolean }
              ).isVisible,
              rect: entry.intersectionRect.toJSON(),
              bounds: entry.boundingClientRect.toJSON(),
            });
          }, options);
          observer.observe(edge);
        }),
    );
    console.log("desktop bottom edge", initialEdge);
    await expect(html).toHaveAttribute("data-toy-clear-edge", "");
    await expect
      .poll(async () => Math.abs((await measuredGap(".mode-card--orbit")) - 20))
      .toBeLessThan(2);
    // Exercise the formerly blank strip while the desktop simulator uses touch emulation.
    const cdp = await context.newCDPSession(page);
    await root.evaluate((el) => {
      el.scrollTop = 0;
    });
    for (const [type, y] of [
      ["touchStart", 556],
      ["touchMove", 526],
      ["touchMove", 460],
      ["touchEnd", 0],
    ] as const)
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y ? [{ x: 150, y }] : [],
      });
    await expect
      .poll(() => root.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    await app.locator(".mode-card--orbit").click();
    await app.getByRole("button", { name: "关闭规则说明" }).click();
    await app.locator(".game-cell").first().click();
    expect(await html.evaluate(() => document.title)).toBe("月亮棋模拟器");
    await expect
      .poll(async () => Math.abs((await measuredGap("#history")) - 20))
      .toBeLessThan(2);
    await app.locator("#history li:last-child").click();
    // The same desktop embed now extends under an opaque host bar, with no SDK.
    await page.locator("iframe").evaluate((el) => {
      el.style.height = "100%";
    });
    await expect(html).not.toHaveAttribute("data-toy-clear-edge", "");
    await expect
      .poll(async () =>
        Math.abs((await measuredGap("#history")) - (96 + 20 - 76)),
      )
      .toBeLessThan(2);
  });
}
