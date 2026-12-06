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
            <svg viewBox="0 0 166 98" preserveAspectRatio="xMaxYMin slice">
              <defs>
                <linearGradient id="tea-board-wash" x1="0" x2="1" y1="1" y2="0">
                  <stop stopColor="#55647f" stopOpacity="0" />
                  <stop offset="1" stopColor="#b1a7da" stopOpacity=".22" />
                </linearGradient>
              </defs>
              <g transform="matrix(.91,-.35,.66,.59,10,49)">
                <rect
                  x="0"
                  y="0"
                  width="148"
                  height="80"
                  rx="4"
                  fill="url(#tea-board-wash)"
                  stroke="#b1a7da"
                  strokeOpacity=".23"
                />
                <path
                  d="M0 26h148M0 53h148M32 0v80M64 0v80M96 0v80M128 0v80"
                  stroke="var(--grid-stroke, #a6b8d7)"
                  opacity=".32"
                />
                <circle
                  cx="48"
                  cy="36"
                  r="13"
                  fill="#876e8a"
                  stroke="#e4b8cf"
                  strokeWidth="1.6"
                />
                <rect
                  x="69"
                  y="8"
                  width="22"
                  height="22"
                  rx="5"
                  fill="#736b8e"
                  stroke="#c7b7dc"
                  strokeWidth="1.6"
                />
              </g>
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
            <svg viewBox="0 0 166 98">
              <defs>
                <radialGradient
                  id="orbit-trace"
                  gradientUnits="userSpaceOnUse"
                  cx="124"
                  cy="33"
                  r="108"
                >
                  <stop
                    stopColor="var(--orbit-stroke, #97b9d8)"
                    stopOpacity=".72"
                  />
                  <stop
                    offset="1"
                    stopColor="var(--orbit-stroke, #97b9d8)"
                    stopOpacity="0"
                  />
                </radialGradient>
              </defs>
              <g stroke="url(#orbit-trace)" strokeLinecap="round">
                <path
                  d="M8 91 Q54 38 113 36 M137 33 Q158 27 178 9"
                  strokeWidth="1.3"
                />
                <path d="M35 95 Q78 60 134 51 Q160 46 181 30" opacity=".55" />
              </g>
              <path
                d="M125 14a14 14 0 1 0 12 19 15 15 0 0 1-12-19Z"
                fill="var(--moon-fill, #91afc8)"
                fillOpacity=".34"
                stroke="var(--orbit-stroke, #b0c6dc)"
                strokeOpacity=".8"
                strokeWidth="1.2"
              />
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
