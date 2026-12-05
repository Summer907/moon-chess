import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { zhCN } from "../../frontend/src/i18n/locales/zh-CN";
import { enUS } from "../../frontend/src/i18n/locales/en-US";
export function read(store: "localStorage" | "sessionStorage", key: string) {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}
export function save(
  store: "localStorage" | "sessionStorage",
  key: string,
  value: string,
) {
  try {
    window[store].setItem(key, value);
  } catch {}
}
function localRules(pack: typeof zhCN, label: string, settings: string) {
  return {
    ...pack,
    nav: { ...pack.nav, settings },
    home: { ...pack.home, backend: label },
    analysis: { ...pack.analysis, backend: label },
  };
}
const lang =
  read("localStorage", "moon-chess-locale-v1") ??
  (navigator.language.startsWith("zh") ? "zh-CN" : "en-US");
void i18n.use(initReactI18next).init({
  lng: lang,
  fallbackLng: "zh-CN",
  resources: {
    "zh-CN": { translation: localRules(zhCN, "本地规则分析", "设置") },
    "en-US": {
      translation: localRules(enUS, "Local rule analysis", "Settings"),
    },
  },
  interpolation: { prefix: "{", suffix: "}", escapeValue: false },
});
