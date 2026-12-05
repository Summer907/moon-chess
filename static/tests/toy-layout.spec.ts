import { test, expect, type Locator, type Page } from "@playwright/test";

async function reachable(page: Page, control: Locator) {
  await control.scrollIntoViewIfNeeded();
  await control.click({ trial: true });
  const box = (await control.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  // Hit test in the host too. A child-frame DOM test alone misses the Toy bars.
  expect(
    await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.tagName,
      [x, y],
    ),
  ).toBe("IFRAME");
}

for (const supported of [false, true]) {
  test(
    "mobile Toy overlays with " + (supported ? "container updates" : "no SDK"),
    async ({ page, context }) => {
      await page.setViewportSize({ width: 320, height: 480 });
      await context.addInitScript((supported) => {
        if (supported && parent !== window)
          Object.assign(window, {
            toy: {
              isSupport: async (name: string) => name === "onContainerChange",
              onContainerChange(callback: (s: unknown) => void) {
                const notify = () =>
                  callback({
                    safeArea: { top: 90, right: 12, bottom: 98, left: 8 },
                  });
                notify();
                const resize = () =>
                  callback({
                    safeArea: { top: 100, right: 16, bottom: 104, left: 10 },
                  });
                window.addEventListener("resize", resize);
                return () => window.removeEventListener("resize", resize);
              },
            },
          });
      }, supported);
      const host = "https://www.bilibili.com/toy/publish/local-layout-test";
      await page.route("https://package.example/dist/**", async (route) => {
        const path = new URL(route.request().url()).pathname;
        const asset = await context.request.get("http://127.0.0.1:4197" + path);
        await route.fulfill({ response: asset });
      });
      await page.route(host, (r) =>
        r.fulfill({
          contentType: "text/html",
          body: `
      <style>*{box-sizing:border-box}body{margin:0}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}
      header,footer{position:fixed;left:0;right:0;background:#222}header{top:0;height:86px}footer{bottom:0;height:92px}</style>
      <iframe src="https://package.example/dist/#/"></iframe><header></header><footer></footer>`,
        }),
      );
      await page.goto(host);
      const app = page.frameLocator("iframe");
      await expect(app.locator("html")).toHaveAttribute(
        "data-toy-layout",
        supported ? "sdk" : "fallback",
      );
      if (supported) {
        await page.setViewportSize({ width: 330, height: 460 });
        await expect(app.locator("#app")).toHaveCSS("top", "100px");
        await expect(app.locator("#app")).toHaveCSS("left", "10px");
      }
      const footerLink = app.locator("footer a").last();
      for (const route of ["/", "/tea-party", "/lunar-orbit"]) {
        if (route !== "/") {
          await app.locator('a[href="#' + route + '"]').click();
          const close = app.getByRole("button", { name: "关闭规则说明" });
          if (
            await close.waitFor({ state: "visible", timeout: 700 }).then(
              () => true,
              () => false,
            )
          )
            await close.click();
        }
        for (const button of await app.locator("nav button").all())
          await reachable(page, button);
        await app.getByRole("button", { name: "查看规则说明" }).click();
        const close = app.getByRole("button", { name: "关闭规则说明" });
        await reachable(page, close);
        await close.click();
        if (route !== "/") {
          await app.getByText("对弈配置", { exact: true }).click();
          await reachable(page, app.getByRole("radio", { name: "旅行者后手" }));
          await reachable(page, app.getByRole("button", { name: "重新开始" }));
        }
        await reachable(page, footerLink);
        expect(
          await app.locator("#app").evaluate((el) => el.scrollTop),
        ).toBeGreaterThan(0);
        if (route !== "/")
          await app.getByRole("link", { name: "← 返回银月之庭" }).click();
      }
    },
  );
}

test("standalone small screen keeps the original viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  const external: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("hdslb.com")) external.push(r.url());
  });
  await page.goto("./#/");
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-toy-layout",
    /.+/,
  );
  await expect(page.locator("#app")).toHaveCSS("position", "static");
  expect(external).toEqual([]);
});
