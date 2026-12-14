// Tactics puzzles with rating.
import {
  Chess, $, stats, saveStats, sound, moveSound, status, setControls, board, setController, app,
  legalDests, resolveMove, renderBoard, renderCaptured, setPlayers, boardScreen,
} from "./core.js";
import { startAnalysis } from "./analysis.js";
import { moveToGerman } from "./speech.js";

// =====================================================================
let PUZZLES = null;
async function loadPuzzles() {
  if (!PUZZLES) PUZZLES = await (await fetch("puzzles.json")).json();
  return PUZZLES;
}
function pickPuzzle(list) {
  const seen = new Set(stats.seen);
  let pool = [];
  for (let w = 150; pool.length < 3 && w < 3000; w += 150) pool = list.filter((p) => !seen.has(p.id) && Math.abs(p.r - stats.puzzleRating) <= w);
  if (!pool.length) { stats.seen = []; pool = list; }
  return pool[Math.floor(Math.random() * pool.length)];
}
export async function startPuzzle(forcedId) {
  boardScreen({ title: "Taktik-Training", orientation: "w" });
  status("Lade Rätsel …");
  const list = await loadPuzzles();
  const P = (forcedId && list.find((x) => x.id === forcedId)) || pickPuzzle(list);
  const chess = new Chess(P.fen);
  const pre = chess.move({ from: P.pre.slice(0, 2), to: P.pre.slice(2, 4), promotion: P.pre[4] });
  const me = chess.turn();
  // show position before the opponent's move, then play it
  const start = new Chess(P.fen);
  board.setOrientation(me);
  renderBoard(start, null, false);
  setPlayers(`Rätsel #${P.id} · ★ ${P.r}`, `Dein Rating: ${stats.puzzleRating}`);
  renderCaptured(start, me);
  let step = 0; // index into P.line
  let failed = false, helped = false, done = false, hintLevel = 0, busy = true;

  const ctrl = {
    canMove: (sq) => !done && !busy && chess.get(sq)?.color === me,
    dests: (sq) => legalDests(chess, sq),
    voiceChess: () => (!done && !busy ? chess : null),
    chess: () => chess,
    userMove: async (from, to, promotion) => {
      if (done || busy) return;
      const expected = P.line[step];
      const m = await resolveMove(chess, from, to, promotion);
      if (!m) { renderBoard(chess, pre, false); return; }
      const uci = m.from + m.to + (m.promotion || "");
      const correct = uci === expected || chess.isCheckmate();
      renderBoard(chess, m);
      renderCaptured(chess, me);
      moveSound(m, chess);
      if (!correct) {
        failed = true;
        busy = true;
        sound("bad");
        board.markSquare(m.to, "wrong");
        status("<b>Nicht ganz.</b> Versuch es nochmal!", "err");
        if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
        setTimeout(() => {
          if (app.S !== ctrl) return;
          chess.undo();
          renderBoard(chess, step ? null : pre, true);
          renderCaptured(chess, me);
          busy = false;
          renderControls();
        }, 900);
        return;
      }
      step++;
      board.markSquare(m.to, "good");
      if (step >= P.line.length || chess.isCheckmate()) return solved();
      status("<b>Richtig!</b> Weiter so …", "ok");
      busy = true;
      setTimeout(() => {
        if (app.S !== ctrl) return;
        const u = P.line[step];
        const r = chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
        step++;
        renderBoard(chess, r);
        renderCaptured(chess, me);
        moveSound(r, chess);
        busy = false;
        hintLevel = 0;
        status("<b>Und jetzt?</b> Finde den nächsten Zug.");
      }, 500);
    },
    leave: () => {},
  };
  setController(ctrl);

  function rate(success) {
    const exp = 1 / (1 + Math.pow(10, (P.r - stats.puzzleRating) / 400));
    const k = stats.puzzlesTried < 20 ? 40 : 24;
    const delta = Math.round(k * ((success ? 1 : 0) - exp));
    stats.puzzleRating = Math.max(400, stats.puzzleRating + delta);
    stats.puzzlesTried++;
    if (success) { stats.puzzlesSolved++; stats.streak++; stats.bestStreak = Math.max(stats.bestStreak, stats.streak); }
    else stats.streak = 0;
    stats.seen.push(P.id);
    if (stats.seen.length > 2000) stats.seen.shift();
    saveStats();
    return delta;
  }
  function solved() {
    done = true;
    busy = false;
    sound("good");
    const success = !failed && !helped;
    if (forcedId) {
      status(success ? "<b>Gelöst! 🎉</b> (Wiederholung, ohne Wertung)" : "<b>Gelöst</b> (Wiederholung)", success ? "ok" : "");
      return renderControls();
    }
    const delta = rate(success);
    const d = `<span class="rating-delta ${delta >= 0 ? "up" : "down"}">${delta >= 0 ? "+" : ""}${delta}</span>`;
    status(success ? `<b>Gelöst! 🎉</b> Rating ${stats.puzzleRating} (${d})${stats.streak > 1 ? ` · Serie: ${stats.streak} 🔥` : ""}`
      : `<b>Gelöst</b> – mit Hilfe/Fehlversuch. Rating ${stats.puzzleRating} (${d})`, success ? "ok" : "");
    setPlayers(`Rätsel #${P.id} · ★ ${P.r}`, `Dein Rating: ${stats.puzzleRating}`);
    renderControls();
  }
  async function showSolution() {
    if (done) return;
    helped = true;
    busy = true;
    while (step < P.line.length) {
      const u = P.line[step];
      const m = chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      step++;
      renderBoard(chess, m);
      renderCaptured(chess, me);
      moveSound(m, chess);
      if (step % 2 === 1) board.arrow(m.from, m.to);
      await new Promise((r) => setTimeout(r, 750));
      if (app.S !== ctrl) return;
    }
    solved();
  }
  function hint() {
    if (done || busy) return;
    const u = P.line[step];
    hintLevel++;
    if (hintLevel === 1) {
      board.clearMarks();
      board.markSquare(u.slice(0, 2), "good");
      const p = chess.get(u.slice(0, 2));
      const names = { p: "einem Bauern", n: "dem Springer", b: "dem Läufer", r: "dem Turm", q: "der Dame", k: "dem König" };
      status(`Tipp: Zieh mit <b>${names[p.type]}</b>.`);
    } else {
      helped = true;
      board.arrow(u.slice(0, 2), u.slice(2, 4));
      status("Tipp: Spiele den markierten Zug.");
    }
  }
  function renderControls() {
    setControls(done ? [
      { icon: "🔍", label: "Analysieren", fn: () => startAnalysis({ startFen: chess.fen(), color: me }) },
      { icon: "↻", label: "Nochmal", fn: () => { stats.seen = stats.seen.filter((x) => x !== P.id); startPuzzle(P.id); } },
      { icon: "➜", label: "Nächstes", fn: () => startPuzzle(), accent: true },
    ] : [
      { icon: "💡", label: "Tipp", fn: hint, disabled: busy },
      { icon: "👁", label: "Lösung", fn: showSolution, disabled: busy },
      { icon: "⏭", label: "Überspringen", fn: () => { if (!failed) { stats.seen.push(P.id); saveStats(); } else if (!forcedId) rate(false); startPuzzle(); } },
    ]);
  }
  renderControls();
  status(`${me === "w" ? "Weiß" : "Schwarz"} am Zug – finde den besten Zug!${P.mate ? ` <b>(Matt in ${Math.ceil(P.line.length / 2)})</b>` : ""}`);
  setTimeout(() => {
    if (app.S !== ctrl) return;
    renderBoard(chess, pre);
    renderCaptured(chess, me);
    moveSound(pre, chess);
    busy = false;
    renderControls();
  }, 700);
}

// =====================================================================
