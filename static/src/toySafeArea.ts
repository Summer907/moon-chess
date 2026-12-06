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

// Visibility tracking checks occlusion by browser-painted elements in ancestor
// frames. It cannot see native app chrome, so only use it in desktop embeds.
function observeDesktopPreview(root: HTMLElement) {
  if (
    window.parent === window ||
    navigator.maxTouchPoints > 0 ||
    !matchMedia("(hover: hover) and (pointer: fine)").matches ||
    typeof IntersectionObserverEntry === "undefined" ||
    !("isVisible" in IntersectionObserverEntry.prototype)
  )
    return;

  const edge = document.createElement("span");
  edge.className = "toy-preview-edge";
  edge.setAttribute("aria-hidden", "true");
  // Keep this hit-testable sample inside the game scrollport. Some compositors
  // cannot certify visibility for targets omitted from hit testing.
  document.getElementById("app")!.append(edge);
  const options = { threshold: 1, trackVisibility: true, delay: 120 };
  const observer = new IntersectionObserver(([entry]) => {
    const visible = (
      entry as IntersectionObserverEntry & { isVisible?: boolean }
    ).isVisible;
    root.toggleAttribute(
      "data-toy-clear-edge",
      visible === true && entry.intersectionRatio === 1,
    );
  }, options);
  // Cross-process frames can conservatively report isVisible=false even with a
  // fully exposed edge. A real pointer reaching that edge is positive evidence.
  const reset = () => root.removeAttribute("data-toy-clear-edge");
  const pointerAtEdge = (event: PointerEvent) => {
    if (
      event.isTrusted &&
      event.pointerType === "mouse" &&
      event.clientY >= innerHeight - 3 &&
      event.clientX > 24 &&
      event.clientX < innerWidth - 24
    )
      root.setAttribute("data-toy-clear-edge", "");
  };
  window.addEventListener("pointermove", pointerAtEdge, { passive: true });
  window.addEventListener("resize", reset);
  observer.observe(edge);
  return () => {
    window.removeEventListener("resize", reset);
    window.removeEventListener("pointermove", pointerAtEdge);
    observer.disconnect();
    edge.remove();
    root.removeAttribute("data-toy-clear-edge");
  };
}

export function installToyLayout() {
  if (!isToyHost()) return;
  const root = document.documentElement;
  root.dataset.toyLayout = "fallback";
  const sdkWindow = window as Window & { toy?: ToySdk };
  const stopPreview = !sdkWindow.toy && observeDesktopPreview(root);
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
    if (stopPreview) stopPreview();
    unsubscribe?.();
    script?.remove();
    delete root.dataset.toyLayout;
    for (const edge of edges) root.style.removeProperty("--toy-" + edge);
  };
}
