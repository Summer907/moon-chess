// Container-state contract introduced in Toy JS SDK 1.7.0 (Bilibili App 9.9+).
const edges = ["top", "right", "bottom", "left"] as const;
type Edge = (typeof edges)[number];
type ContainerState = { safeArea?: Partial<Record<Edge, number>> };
interface ToySdk {
  isSupport(name: string): Promise<boolean>;
  onContainerChange(listener: (state: ContainerState) => void): () => void;
}

function bilibiliHost(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "bilibili.com" ||
        url.hostname.endsWith(".bilibili.com"))
    );
  } catch {
    return false;
  }
}

export function isToyHost() {
  const hosted =
    bilibiliHost(location.href) && location.pathname.startsWith("/toy/");
  const embedded =
    window.parent !== window &&
    [document.referrer, ...Array.from(location.ancestorOrigins ?? [])].some(
      bilibiliHost,
    );
  return hosted || embedded;
}

export function installToyLayout() {
  if (!isToyHost()) return;
  const root = document.documentElement;
  root.dataset.toyLayout = "fallback";
  const sdkWindow = window as Window & { toy?: ToySdk };
  let active = true;
  let unsubscribe: (() => void) | undefined;
  let script: HTMLScriptElement | undefined;

  function apply(state: ContainerState) {
    const area = state?.safeArea;
    if (
      !active ||
      !area ||
      !edges.every((edge) => Number.isFinite(area[edge]) && area[edge]! >= 0)
    )
      return;
    if (
      area.left! + area.right! >= innerWidth ||
      area.top! + area.bottom! >= innerHeight
    )
      return;
    for (const edge of edges)
      root.style.setProperty("--toy-" + edge, area[edge] + "px");
    root.dataset.toyLayout = "sdk";
  }
  async function subscribe() {
    try {
      const sdk = sdkWindow.toy;
      if (
        sdk &&
        (await sdk.isSupport("onContainerChange")) === true &&
        active
      ) {
        unsubscribe = sdk.onContainerChange(apply);
      }
    } catch {
      // The browser preview and older app versions can reject or throw synchronously.
    }
  }
  if (sdkWindow.toy) void subscribe();
  else if (/bili(?:bili|app)/i.test(navigator.userAgent)) {
    script = document.createElement("script");
    script.src = "https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js";
    script.async = true;
    script.onload = subscribe;
    document.head.append(script);
  }
  return () => {
    active = false;
    unsubscribe?.();
    script?.remove();
    delete root.dataset.toyLayout;
    for (const edge of edges) root.style.removeProperty("--toy-" + edge);
  };
}
