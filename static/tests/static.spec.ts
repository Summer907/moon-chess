import { test, expect } from "@playwright/test";
for (const width of [390, 1366])
  test("subdirectory and offline game " + width, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 844 });
    const api: string[] = [];
    await context.route("**/api/**", (r) => {
      api.push(r.request().url());
      return r.abort();
    });
    await page.goto("./#/lunar-orbit");
    await page.getByRole("button", { name: "关闭规则说明" }).click();
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller)
        await new Promise((r) =>
          navigator.serviceWorker.addEventListener("controllerchange", r, {
            once: true,
          }),
        );
    });
    await context.setOffline(true);
    await page.reload();
    for (const c of [1, 2, 3, 4, 5, 7, 1, 9, 8, 2, 3, 4, 1, 5])
      await page
        .locator(".game-cell")
        .nth(c - 1)
        .click();
    await expect(page.getByRole("region", { name: "对局结果" })).toContainText(
      "平局",
    );
    await page.getByRole("button", { name: "悔棋", exact: true }).click();
    await expect(page.getByText("已落 13 / 14 手")).toBeVisible();
    await page.getByRole("link", { name: "← 返回银月之庭" }).click();
    await page.getByRole("link", { name: "进入银月茶会 AI 对战" }).click();
    if (width === 390)
      await page.getByText("对弈配置", { exact: true }).click();
    await page.getByRole("radio", { name: "霜月 · 困难" }).check();
    await page.getByRole("radio", { name: "旅行者后手" }).check();
    await expect(page.getByText("已落 1 / 14 手")).toBeVisible();
    await expect(page.locator(".game-cell").first()).toHaveClass(/has-piece/);
    await page.locator(".game-cell:enabled").first().click();
    await expect(page.getByText("已落 3 / 14 手")).toBeVisible();
    await page.getByRole("button", { name: "设置", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "切换到浅色模式" }).locator("svg"),
    ).toHaveAttribute("data-icon", "sun");
    await page.getByRole("button", { name: "切换到浅色模式" }).click();
    await expect(
      page.getByRole("button", { name: "切换到深色模式" }).locator("svg"),
    ).toHaveAttribute("data-icon", "moon");
    await page.getByRole("button", { name: "切换到英语" }).click();
    expect(await page.locator("html").getAttribute("lang")).toBe("en-US");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(api).toEqual([]);
  });
test("worker cold and warm round trips", async ({ page }) => {
  await page.goto("./");
  const result = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const cache = await caches.open(
      (await caches.keys()).find((k) => k.startsWith("moon-static:"))!,
    );
    const url = (await cache.keys()).find((k) =>
      k.url.includes("/worker-"),
    )!.url;
    const start = performance.now();
    const w = new Worker(url, { type: "module" });
    const state = {
      turn: "X",
      ply: 0,
      own: [],
      opposing: [],
      status: "playing",
    };
    const run = (id: number) =>
      new Promise<void>((resolve) => {
        w.onmessage = () => resolve();
        w.postMessage({ id, state });
      });
    await run(1);
    const cold = performance.now() - start;
    const warm = performance.now();
    await run(2);
    w.terminate();
    return { coldMs: cold, warmMs: performance.now() - warm };
  });
  console.log(result);
});
test("keyboard guide, confirmed reset, win, session and undo", async ({
  page,
}) => {
  await page.goto("./#/lunar-orbit");
  await page.getByRole("tab", { name: "快速上手" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "完整规则" })).toBeFocused();
  await page.keyboard.press("Escape");
  for (const c of [1, 4, 2, 5, 3])
    await page
      .locator(".game-cell")
      .nth(c - 1)
      .click();
  await expect(page.getByRole("region", { name: "对局结果" })).toContainText(
    "旅行者 胜利",
  );
  await page.reload();
  await expect(page.locator(".winning-line")).toBeVisible();
  await page.getByRole("radio", { name: "旅行者后手" }).click();
  await page.getByRole("button", { name: "保留棋局" }).click();
  await expect(page.getByRole("radio", { name: "旅行者先手" })).toBeChecked();
  await page.getByRole("radio", { name: "旅行者后手" }).click();
  await page.getByRole("button", { name: "开始新局" }).click();
  await expect(page.getByText("已落 0 / 14 手")).toBeVisible();
  await page.getByRole("button", { name: "查看推荐" }).click();
  await expect(page.locator("output")).toContainText("5");
});
test("Android touch viewport in an embedded frame without service workers", async ({
  browser,
}) => {
  const context = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    locale: "zh-CN",
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  await page.route("**/host.html", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<meta name="viewport" content="width=device-width"><iframe title="Toy" style="position:fixed;inset:0;width:100%;height:100%;border:0" src="/dist/#/tea-party"></iframe>',
    }),
  );
  await page.goto("http://127.0.0.1:4197/host.html");
  const frame = page.frameLocator("iframe");
  await frame.getByRole("button", { name: "关闭规则说明" }).tap();
  await frame.getByText("对弈配置", { exact: true }).tap();
  await frame.getByRole("radio", { name: "霜月 · 困难" }).check();
  await frame.locator(".game-cell").nth(4).tap();
  await expect(frame.getByText("已落 2 / 14 手")).toBeVisible();
  await context.close();
});
test("optional compressed table benchmark", async ({ page }) => {
  test.skip(
    !process.env.MOON_BENCH_TABLE,
    "Generate the comparison table with scripts/benchmark_table.mjs.",
  );
  await page.route("**/bench-table.gz", (r) =>
    r.fulfill({
      path: process.env.MOON_BENCH_TABLE!,
      contentType: "application/octet-stream",
    }),
  );
  await page.goto("./");
  const result = await page.evaluate(async () => {
    const start = performance.now();
    const stream = (await fetch("./bench-table.gz")).body!.pipeThrough(
      new DecompressionStream("gzip"),
    );
    const map = new Map<string, { move: number }>(
      await new Response(stream).json(),
    );
    const first = map.get("0:/")!.move;
    const coldMs = performance.now() - start;
    const warm = performance.now();
    let checksum = 0;
    for (let i = 0; i < 10000; i++) checksum += map.get("1:/" + first)!.move;
    return {
      coldMs,
      warmMeanMs: (performance.now() - warm) / 10000,
      checksum,
      states: map.size,
      first,
    };
  });
  expect(result.states).toBe(126730);
  console.log(result);
});

for (const width of [390, 1366]) {
  test(
    "winning stroke resolves the board glow at width " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("./#/lunar-orbit");
      await page.getByRole("button", { name: "关闭规则说明" }).click();
      for (const cell of [1, 4, 2, 5, 3]) {
        await page
          .locator(".game-cell")
          .nth(cell - 1)
          .click();
      }
      await expect(
        page.getByRole("region", { name: "对局结果" }),
      ).toContainText("旅行者 胜利");
      const svg = page.locator(".winning-line");
      const filter = svg.locator("filter");
      await expect(page.locator('[id="winning-line-glow"]')).toHaveCount(1);
      await expect(filter).toHaveAttribute("filterUnits", "userSpaceOnUse");
      expect(
        await filter.evaluate((el) =>
          ["x", "y", "width", "height"].map((k) => el.getAttribute(k)),
        ),
      ).toEqual(["-50", "-50", "400", "400"]);
      await expect(filter.locator("feGaussianBlur")).toHaveAttribute(
        "stdDeviation",
        "4",
      );
      await expect(filter.locator("feGaussianBlur")).toHaveAttribute(
        "result",
        "blur",
      );
      expect(
        await filter
          .locator("feMerge > feMergeNode")
          .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("in"))),
      ).toEqual(["blur", "SourceGraphic"]);
      expect(
        await svg.locator("line").evaluate((el) => {
          const match = /^url\(["']?#([^"')]+)["']?\)$/.exec(
            getComputedStyle(el).filter,
          );
          return (
            !!match &&
            document.getElementById(match[1]) ===
              el.closest("svg")?.querySelector("filter")
          );
        }),
      ).toBe(true);
    },
  );
}
