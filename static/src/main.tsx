import { installToyLayout, isToyHost } from "./toySafeArea";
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toyHost] = useState(isToyHost);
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
    if (!toyHost)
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
  }, [path, t, i18n.language, toyHost]);
  const chinese = i18n.language === "zh-CN";
  return (
    <main className="app-shell">
      <nav className="app-nav" aria-label={t("nav.navigation")}>
        <div className="app-nav-actions">
          <button
            aria-haspopup="dialog"
            aria-label={t("nav.guide")}
            title={t("nav.guide")}
            onClick={() => setGuide(true)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 18.5A2.5 2.5 0 0 1 7.5 16H19M5 18.5v-13A2.5 2.5 0 0 1 7.5 3H19v18H7.5A2.5 2.5 0 0 1 5 18.5ZM8 7h8M8 11h6" />
            </svg>
          </button>
          <button
            aria-haspopup="dialog"
            aria-label={t("nav.settings")}
            title={t("nav.settings")}
            onClick={() => setSettingsOpen(true)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h6m5 0h5M4 17h10m5 0h1" />
              <circle cx="12.5" cy="7" r="2.5" />
              <circle cx="16.5" cy="17" r="2.5" />
            </svg>
          </button>
        </div>
      </nav>
      {settingsOpen && (
        <Dialog title={t("nav.settings")} close={() => setSettingsOpen(false)}>
          <div className="settings-actions">
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                data-icon={theme === "dark" ? "sun" : "moon"}
              >
                {theme === "dark" ? (
                  <>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4" />
                  </>
                ) : (
                  <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />
                )}
              </svg>
              {t(theme === "dark" ? "nav.light" : "nav.dark")}
            </button>
            <button
              onClick={() => {
                const lng = chinese ? "en-US" : "zh-CN";
                save("localStorage", "moon-chess-locale-v1", lng);
                void i18n.changeLanguage(lng);
              }}
            >
              {t(chinese ? "common.switchToEnglish" : "common.switchToChinese")}
            </button>
            <button onClick={() => setSettingsOpen(false)}>
              {t("guide.close")}
            </button>
          </div>
        </Dialog>
      )}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/tea-party" element={<Game key="tea" tea />} />
        <Route path="/lunar-orbit" element={<Game key="orbit" tea={false} />} />
      </Routes>
      {!toyHost && (
        <footer>
          <a href="https://github.com/Summer907/moon-chess">
            {t("nav.github")}
          </a>{" "}
          ·{" "}
          <a href="https://space.bilibili.com/11712386">{t("nav.bilibili")}</a>
          <p>{t("footer.disclaimer")}</p>
        </footer>
      )}
      {guide && (
        <Dialog title={t("guide.title")} close={close}>
          <div role="tablist" aria-label={t("guide.content")}>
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
