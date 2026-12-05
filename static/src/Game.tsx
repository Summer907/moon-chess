import { useEffect, useReducer, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { record } from "../../frontend/src/engine/record";
import { toRoman } from "../../frontend/src/utils/roman";
import {
  cells,
  legal,
  line,
  replay,
  strategy,
  threats,
} from "../../frontend/src/engine/game";
import { best, type Result } from "../../frontend/src/engine/solver";
import {
  loadGamePreferences,
  saveGamePreferences,
} from "../../frontend/src/utils/useGamePreferences";
import { read, save } from "./i18n";
import { Panel } from "./Panel";
import { Dialog } from "./dialog";

type Action = { move: number } | { undo: number } | { reset: true };
function reducer(moves: number[], action: Action) {
  if ("reset" in action) return [];
  if ("undo" in action) return moves.slice(0, -action.undo);
  return legal(replay(moves)).includes(action.move)
    ? [...moves, action.move]
    : moves;
}
function restore(key: string): number[] {
  try {
    const moves = JSON.parse(read("sessionStorage", key) ?? "[]");
    replay(moves);
    return moves;
  } catch {
    return [];
  }
}
export function Game({ tea }: { tea: boolean }) {
  const { t } = useTranslation();
  const mode = tea ? "teaParty" : "lunarOrbit";
  const key = "moon-static-" + mode;
  const [moves, dispatch] = useReducer(reducer, key, restore);
  const [prefs, settings] = useState(loadGamePreferences);
  const pref = prefs[mode],
    display = pref.display,
    level = prefs.teaParty.aiLevel;
  const human = pref.travelerSide === "first" ? "X" : "O";
  const { state: s, board, history: events } = record(moves);
  const busy = tea && s.turn !== human && s.status === "playing";
  const [confirm, setConfirm] = useState<null | "reset" | "first" | "second">(
    null,
  );
  const [hint, setHint] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const historyPanel = useRef<HTMLDetailsElement>(null);
  function showHistory() {
    const panel = historyPanel.current;
    if (!panel) return;
    panel.open = true;
    const target =
      panel.querySelector<HTMLElement>("li:last-child") ??
      panel.querySelector("summary");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "center" });
  }
  const generation = useRef(0);
  const worker = useRef<Worker | null>(null);
  const label = (player: string) =>
    t(player === human ? "player.traveler" : "player.columbina");
  const wins = s.status === "playing" ? threats(s.own, s.opposing) : [];
  const blocks = s.status === "playing" ? threats(s.opposing, s.own) : [];
  useEffect(() => {
    saveGamePreferences(prefs);
  }, [prefs]);
  useEffect(() => {
    save("sessionStorage", key, JSON.stringify(moves));
    setHint(null);
  }, [key, moves]);
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    if (!busy || confirm) return;
    let active = true;
    const id = ++generation.current;
    setError(false);
    const timer = setTimeout(() => {
      const state = replay(moves);
      if (level !== "hard") {
        dispatch({ move: strategy(state, level) });
        return;
      }
      try {
        worker.current ??= new Worker(
          new URL("../../frontend/src/engine/worker.ts", import.meta.url),
          { type: "module" },
        );
        worker.current.onmessage = (
          e: MessageEvent<{ id: number; results: Result[] }>,
        ) => {
          if (active && e.data.id === id)
            dispatch({ move: best(e.data.results).move });
        };
        worker.current.onerror = () => {
          if (active) setError(true);
          worker.current?.terminate();
          worker.current = null;
        };
        worker.current.postMessage({ id, state });
      } catch {
        setError(true);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
      // A pending message belongs to this turn only.
      if (worker.current && busy) {
        worker.current.onmessage = null;
      }
    };
  }, [busy, confirm, level, moves, retry]);
  function reset(side = pref.travelerSide) {
    settings({ ...prefs, [mode]: { ...pref, travelerSide: side } });
    dispatch({ reset: true });
    setConfirm(null);
  }
  function request(value: "first" | "second" | "reset") {
    if (moves.length) setConfirm(value);
    else reset(value === "reset" ? pref.travelerSide : value);
  }
  const pieceName = (p: NonNullable<(typeof board)[number]>) =>
    label(p.player) + toRoman(p.order);
  const history = events.map((e) => {
    const event = t(
      e.removed_piece ? "game.moveEventAfter" : "game.moveEvent",
      {
        count: e.move_number,
        piece: pieceName(e.placed_piece),
        position: e.position,
        removed: e.removed_piece ? pieceName(e.removed_piece) : "",
      },
    );
    return (
      <li key={e.move_number} tabIndex={-1}>
        {e.winner
          ? t("game.moveEventWinner", { event, player: label(e.winner) })
          : event}
      </li>
    );
  });
  const victory = s.status === "won" ? line(s.own) : undefined;
  const x = (c: number) => 50 + 100 * ((c - 1) % 3);
  const y = (c: number) => 50 + 100 * Math.floor((c - 1) / 3);
  return (
    <>
      <header className="app-header">
        <Link to="/" className="return-home-link">
          {t("common.backHome")}
        </Link>
        <h1 className="app-title">{t(mode + ".title")}</h1>
        <p className="subtitle">{t(mode + ".subtitle")}</p>
      </header>
      <div className="game-main-layout">
        <div className="play-column">
          <div
            className="turn-banner"
            role={s.status === "playing" ? "status" : "region"}
            aria-label={s.status === "playing" ? undefined : t("game.result")}
            aria-live="polite"
            aria-atomic="true"
          >
            <strong>
              {busy
                ? t("teaParty.thinking")
                : t(
                    s.status === "playing"
                      ? "game.yourTurn"
                      : s.status === "draw"
                        ? "game.draw"
                        : "game.winner",
                    { player: label(s.turn) },
                  )}
            </strong>
            <span>{t("ux.progress", { count: s.ply })}</span>
          </div>
          <div className="game-board-slot">
            <div className="piece-legend">
              {(["X", "O"] as const).map((p) => (
                <span key={p}>
                  <i
                    className={
                      p === human ? "piece-traveler" : "piece-columbina"
                    }
                  />
                  {label(p)}
                </span>
              ))}
            </div>
            <section className="board-panel" aria-label={t("game.board")}>
              <div className="board-stage">
                <div className="board-aura" />
                <div className="board-ornaments" aria-hidden="true">
                  {["top", "right", "bottom", "left"].map((side) => (
                    <span
                      key={side}
                      className={"board-ornament board-ornament--" + side}
                    />
                  ))}
                </div>
                <div className="board-grid">
                  {victory && (
                    <svg
                      className="winning-line"
                      viewBox="0 0 300 300"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <defs>
                        <filter
                          id="winning-line-glow"
                          filterUnits="userSpaceOnUse"
                          x="-50"
                          y="-50"
                          width="400"
                          height="400"
                        >
                          <feGaussianBlur stdDeviation="4" result="blur" />
                          <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      </defs>
                      <line
                        x1={x(victory[0])}
                        y1={y(victory[0])}
                        x2={x(victory[2])}
                        y2={y(victory[2])}
                        pathLength="1"
                      />
                    </svg>
                  )}
                  {cells.map((c) => {
                    const own = s.own.includes(c),
                      occupied = own || s.opposing.includes(c);
                    const traveler = own ? human === s.turn : human !== s.turn;
                    const removing =
                      display.removal &&
                      s.status === "playing" &&
                      s.opposing.length === 3 &&
                      s.opposing[0] === c;
                    const flags = [
                      display.legal && !occupied && s.status === "playing"
                        ? "game.legal"
                        : "",
                      display.wins && wins.includes(c) ? "game.winning" : "",
                      display.threats && blocks.includes(c)
                        ? "game.threat"
                        : "",
                      removing ? "ux.removing" : "",
                    ].filter(Boolean);
                    const classes = [
                      "game-cell",
                      occupied
                        ? "has-piece piece-" +
                          (traveler ? "traveler" : "columbina")
                        : "",
                      moves.at(-1) === c ? "last-move" : "",
                      removing ? "pending-removal" : "",
                      flags.includes("game.legal") ? "legal-highlight" : "",
                      flags.includes("game.winning")
                        ? "direct-win-highlight"
                        : "",
                      flags.includes("game.threat")
                        ? "real-threat-highlight"
                        : "",
                      s.status === "won" && line(s.own)?.includes(c)
                        ? "winning"
                        : "",
                    ];
                    return (
                      <button
                        key={c}
                        className={classes.join(" ")}
                        aria-label={[
                          t("game.position", { position: c }),
                          ...(occupied
                            ? [
                                t(
                                  traveler
                                    ? "player.traveler"
                                    : "player.columbina",
                                ),
                              ]
                            : []),
                          ...flags.map((k) => t(k)),
                        ].join("; ")}
                        disabled={busy || !legal(s).includes(c)}
                        onClick={() => dispatch({ move: c })}
                      >
                        {display.numbers && (
                          <span className="cell-number">{c}</span>
                        )}
                        {occupied && (
                          <span className="piece-label">
                            {toRoman(board[c - 1]!.order)}
                          </span>
                        )}
                        <span className="cell-hints">
                          {flags.map((k) => (
                            <span className="cell-hint" key={k}>
                              {t(k)}
                            </span>
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
          <div className="board-tools">
            <div className="game-actions board-actions">
              <button
                disabled={
                  !moves.length || (tea && human === "O" && moves.length === 1)
                }
                onClick={() =>
                  dispatch({
                    undo:
                      tea &&
                      moves.length > 1 &&
                      (moves.length % 2 === 0) === (human === "X")
                        ? 2
                        : 1,
                  })
                }
              >
                {t("ux.undo")}
              </button>
              <button
                disabled={busy || s.status !== "playing"}
                onClick={() => setHint(strategy(s, "medium"))}
              >
                {t("ai.hint")}
              </button>
              <button aria-controls="history" onClick={showHistory}>
                {t("ux.viewHistory")}
              </button>
            </div>
            <output aria-live="polite">
              {hint && t("ai.recommended") + " · " + hint}
            </output>
            <button className="restart-action" onClick={() => request("reset")}>
              {t("ux.restart")}
            </button>
          </div>
          {error && busy && (
            <button onClick={() => setRetry(retry + 1)}>
              {t("recovery.ai")}
            </button>
          )}
        </div>
        <aside className="game-side-stack">
          <Panel title={t("game.status")} expanded={s.status !== "playing"}>
            <p>
              {t("game.legalMoves")} · {legal(s).join(", ") || t("common.none")}
            </p>
            <p>
              {t("game.retained")} · {s.own.join(", ") || t("common.none")}
            </p>
            <p>
              {t("game.upcoming")} ·{" "}
              {display.removal &&
              s.status === "playing" &&
              s.opposing.length === 3
                ? pieceName(board[s.opposing[0] - 1]!)
                : t("common.none")}
            </p>
          </Panel>
          <Panel title={t("settings.configuration")}>
            <fieldset className="choice-options seat-options">
              <legend>{t("settings.side")}</legend>
              {(["first", "second"] as const).map((side) => (
                <label key={side}>
                  <input
                    type="radio"
                    name="traveler-side"
                    checked={pref.travelerSide === side}
                    onChange={() => request(side)}
                  />
                  {t("settings." + side)}
                </label>
              ))}
            </fieldset>
            {tea && (
              <fieldset className="choice-options">
                <legend>{t("ai.difficulty")}</legend>
                {(["easy", "medium", "hard"] as const).map((choice) => (
                  <label key={choice}>
                    <input
                      type="radio"
                      name="ai-level"
                      checked={level === choice}
                      onChange={() =>
                        settings({
                          ...prefs,
                          teaParty: { ...prefs.teaParty, aiLevel: choice },
                        })
                      }
                    />
                    {t("difficulty." + choice)}
                  </label>
                ))}
              </fieldset>
            )}
          </Panel>
          <details className="display-options">
            <summary>{t("settings.display")}</summary>
            {(Object.keys(display) as (keyof typeof display)[]).map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  role="switch"
                  checked={display[k]}
                  onChange={() =>
                    settings({
                      ...prefs,
                      [mode]: {
                        ...pref,
                        display: { ...display, [k]: !display[k] },
                      },
                    })
                  }
                />
                {t("settings." + (k === "removal" ? "preview" : k))}
              </label>
            ))}
          </details>
          <Panel title={t("analysis.title")}>
            <p>
              {t("game.directWins")} · {wins.join(", ") || t("common.none")}
            </p>
            <p>
              {t("game.realThreats")} · {blocks.join(", ") || t("common.none")}
            </p>
          </Panel>
          <details open id="history" ref={historyPanel}>
            <summary>{t("history.title")}</summary>
            {moves.length ? <ol>{history}</ol> : t("history.empty")}
          </details>
        </aside>
      </div>
      {confirm && (
        <Dialog title={t("ux.confirmTitle")} close={() => setConfirm(null)}>
          <p>{t("ux.confirmBody")}</p>
          <button onClick={() => setConfirm(null)}>{t("ux.cancel")}</button>
          <button
            onClick={() =>
              reset(confirm === "reset" ? pref.travelerSide : confirm)
            }
          >
            {t("ux.confirm")}
          </button>
        </Dialog>
      )}
    </>
  );
}
