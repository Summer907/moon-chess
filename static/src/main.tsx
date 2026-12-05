import { installToyLayout } from "./toySafeArea";
import "./i18n";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Home } from "./Home";
import { Game } from "./Game";
import { Dialog } from "./dialog";
import { read, save } from "./i18n";
import "../../frontend/src/styles/global.css";
import "../../frontend/src/styles/moon-theme.css";
import "./static.css";
import home from "../../assets/couple.ico";
import tea from "../../assets/columbina.ico";
import orbit from "../../assets/sandrone.ico";

function App() {
  const { t, i18n } = useTranslation();
  const path = useLocation().pathname;
  useEffect(installToyLayout, []);
  useEffect(() => {
    document.getElementById("app")?.scrollTo(0, 0);
  }, [path]);
  const [theme, setTheme] = useState(
    read("localStorage", "moon-chess-theme") ?? "dark",
  );
  const [guide, setGuide] = useState(false);
  const [tab, setTab] = useState(0);
  const tabs = ["quick", "rules", "modes", "markers"];
  const sections = [
    ["oneLineText", "step1", "step2", "step3", "step4"],
    ["boardText", "moveText", "removalText", "resultText"],
    ["teaText", "orbitText"],
    ["numberText", "legalText", "winText", "threatText", "previewText"],
  ];
  function close() {
    setGuide(false);
    save("localStorage", "moon-chess-guide-seen-v1", "true");
  }
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    save("localStorage", "moon-chess-theme", theme);
  }, [theme]);
  useEffect(() => {
    if (path !== "/" && !read("localStorage", "moon-chess-guide-seen-v1"))
      setGuide(true);
  }, [path]);
  useEffect(() => {
    const index = path === "/tea-party" ? 1 : path === "/lunar-orbit" ? 2 : 0;
    document.title = t(
      ["meta.moonHall", "meta.teaParty", "meta.lunarOrbit"][index],
    );
    document.documentElement.lang = i18n.language;
    const link =
      document.querySelector<HTMLLinkElement>("link[rel=icon]") ??
      document.createElement("link");
    link.rel = "icon";
    link.href = [home, tea, orbit][index];
    document.head.append(link);
  }, [path, t, i18n.language]);
  const chinese = i18n.language === "zh-CN";
  return (
    <main className="app-shell">
      <nav className="app-nav">
        <div className="app-nav-actions">
          <button
            className="nav-icon-button"
            aria-label={t("nav.guide")}
            onClick={() => setGuide(true)}
          >
            ?
          </button>
          <button
            className="nav-icon-button"
            aria-label={t(theme === "dark" ? "nav.light" : "nav.dark")}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            ☼
          </button>
          <button
            className="nav-icon-button"
            aria-label={t(
              chinese ? "common.switchToEnglish" : "common.switchToChinese",
            )}
            onClick={() => {
              const lng = chinese ? "en-US" : "zh-CN";
              save("localStorage", "moon-chess-locale-v1", lng);
              void i18n.changeLanguage(lng);
            }}
          >
            {chinese ? "EN" : "中"}
          </button>
        </div>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/tea-party" element={<Game key="tea" tea />} />
        <Route path="/lunar-orbit" element={<Game key="orbit" tea={false} />} />
      </Routes>
      <footer>
        <a href="https://github.com/Summer907/moon-chess">{t("nav.github")}</a>{" "}
        · <a href="https://space.bilibili.com/11712386">{t("nav.bilibili")}</a>
        <p>{t("footer.disclaimer")}</p>
      </footer>
      {guide && (
        <Dialog title={t("guide.title")} close={close}>
          <div role="tablist">
            {tabs.map((name, i) => (
              <button
                key={name}
                role="tab"
                aria-selected={i === tab}
                tabIndex={i === tab ? 0 : -1}
                onClick={() => setTab(i)}
                onKeyDown={(e) => {
                  const next = (
                    {
                      ArrowRight: (i + 1) % 4,
                      ArrowLeft: (i + 3) % 4,
                      Home: 0,
                      End: 3,
                    } as Record<string, number>
                  )[e.key];
                  if (next !== undefined) {
                    e.preventDefault();
                    setTab(next);
                    (
                      e.currentTarget.parentElement!.children[
                        next
                      ] as HTMLElement
                    ).focus();
                  }
                }}
              >
                {t("guide." + name)}
              </button>
            ))}
          </div>
          <div role="tabpanel">
            {sections[tab].map((k) => (
              <p key={k}>{t("guide." + k)}</p>
            ))}
          </div>
          <button aria-label={t("guide.closeAria")} onClick={close}>
            {t("guide.close")}
          </button>
        </Dialog>
      )}
    </main>
  );
}
createRoot(document.getElementById("app")!).render(
  <HashRouter>
    <App />
  </HashRouter>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
