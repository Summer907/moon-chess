import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
export function Home() {
  const { t } = useTranslation();
  return (
    <section className="moon-hall" aria-labelledby="moon-hall-title">
      <div className="moon-hall__aura" aria-hidden="true"></div>
      <header className="moon-hall__hero">
        <p className="moon-hall__eyebrow">Moon Chess</p>
        <h1 id="moon-hall-title">{t("home.title")}</h1>
        <p>{t("home.subtitle")}</p>
      </header>

      <div className="mode-card-grid" aria-label={t("home.modes")}>
        <Link
          className="mode-card mode-card--tea"
          to="/tea-party"
          aria-label={t("home.teaAria")}
        >
          <div
            className="mode-card__illustration mode-card__illustration--tea"
            aria-hidden="true"
          >
            <svg viewBox="0 0 104 50" aria-hidden="true">
              <circle cx="34" cy="21" r="14" className="tea-circle" />
              <rect
                x="48"
                y="15"
                width="27"
                height="27"
                rx="6"
                transform="rotate(-10 61.5 28.5)"
                className="tea-square"
              />
            </svg>
          </div>
          <p className="mode-card__kicker">{t("home.ai")}</p>
          <h2>{t("home.teaTitle")}</h2>
          <p>{t("home.teaText")}</p>
          <ul aria-label={t("home.teaFeatures")}>
            <li>{t("home.levels")}</li>
            <li>{t("home.autoReply")}</li>
            <li>{t("home.history")}</li>
          </ul>
          <span className="mode-card__enter">
            {t("home.enterTea")} <span aria-hidden="true">→</span>
          </span>
        </Link>

        <Link
          className="mode-card mode-card--orbit"
          to="/lunar-orbit"
          aria-label={t("home.orbitAria")}
        >
          <div
            className="mode-card__illustration mode-card__illustration--orbit"
            aria-hidden="true"
          >
            <svg viewBox="0 0 104 50" aria-hidden="true">
              <ellipse
                cx="52"
                cy="25"
                rx="38"
                ry="11"
                transform="rotate(-16 52 25)"
                opacity=".44"
              />
              <path d="M28 24a7 7 0 1 0 8 9 8 8 0 0 1-8-9Z" />
              <circle cx="53" cy="25" r="6" />
              <path
                d="M53 19a6 6 0 0 1 0 12Z"
                fill="currentColor"
                opacity=".55"
              />
              <circle cx="76" cy="14" r="4" fill="currentColor" />
            </svg>
          </div>
          <p className="mode-card__kicker">{t("home.free")}</p>
          <h2>{t("home.orbitTitle")}</h2>
          <p>{t("home.orbitText")}</p>
          <ul aria-label={t("home.orbitFeatures")}>
            <li>{t("home.backend")}</li>
            <li>{t("home.threats")}</li>
            <li>{t("home.undo")}</li>
          </ul>
          <span className="mode-card__enter">
            {t("home.enterOrbit")} <span aria-hidden="true">→</span>
          </span>
        </Link>
      </div>
    </section>
  );
}
