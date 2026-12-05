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
            <div className="piece-columbina">
              <span className="piece-label"></span>
            </div>
            <div className="piece-traveler">
              <span className="piece-label"></span>
            </div>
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
            <svg
              viewBox="0 0 104 50"
              width="104"
              height="50"
              fill="none"
              aria-hidden="true"
            >
              <ellipse
                cx="51"
                cy="25"
                rx="44"
                ry="12"
                transform="rotate(-16 51 25)"
                stroke="currentColor"
                opacity=".35"
              />
              <path
                d="M22 24a8 8 0 1 0 8 10 8 8 0 0 1-8-10Z"
                fill="currentColor"
              />
              <circle cx="51" cy="25" r="7" stroke="currentColor" />
              <path d="M51 18a7 7 0 0 1 0 14Z" fill="currentColor" />
              <circle cx="82" cy="13" r="4.5" fill="currentColor" />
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
