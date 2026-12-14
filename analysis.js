// Free board, engine analysis and post-game review.
import {
  Chess, $, getEngine, winChance, modal, status, setControls, toast, sanToGerman, board, setController, app,
  legalDests, resolveMove, renderBoard, renderCaptured, setPlayers, renderMoveList, setEval, whitePov, replay, chessAt,
  moveSound, boardScreen,
} from "./core.js";

export function startAnalysis({ startFen = new Chess().fen(), sans = [], review = false, color = "w", botName = "Computer" } = {}) {
  const { history } = replay(startFen, sans);
  let view = review ? 0 : history.length;
  let engineOn = true;
  const eng = getEngine();
  eng.stop();
  // review data: evals[ply] (white pov), best[ply] (uci in position at ply)
  const evals = [], mates = [], best = [], quality = [];
  let reviewDone = !review;
  boardScreen({ title: review ? "Partie-Analyse" : "Freies Brett", orientation: color, evalbar: true });
  setPlayers(review ? botName : "", review ? "Du" : "");

  const cur = () => chessAt(startFen, history, view);
  let gen = 0;

  async function liveEval() {
    const my = ++gen;
    const c = cur();
    if (!engineOn || c.isGameOver()) {
      if (c.isCheckmate()) setEval(c.turn() === "w" ? -10000 : 10000, null, board.orientation);
      return;
    }
    const fen = c.fen();
    eng.stop();
    await eng.search(fen, {
      depth: 18,
      onInfo: (lines) => {
        if (my !== gen || !lines[0] || lines[0].depth < 6) return;
        const l = lines[0];
        setEval(whitePov(l.score, c), l.mate != null ? (c.turn() === "w" ? l.mate : -l.mate) : null, board.orientation);
        const uci = l.pv[0];
        board.clearMarks();
        drawReviewMarks();
        board.arrow(uci.slice(0, 2), uci.slice(2, 4), "#4a90d9");
        const san = pvToSan(fen, l.pv.slice(0, 5));
        const wm = l.mate != null ? whitePov(l.mate, c) : null, wcp = whitePov(l.score, c) / 100;
        const sc = wm != null ? `${wm > 0 ? "Weiß" : "Schwarz"} setzt matt in ${Math.abs(wm)}` : (wcp > 0 ? "+" : "") + wcp.toFixed(1);
        if (!review || reviewDone) status(`${statusPrefix()}<b>${sc}</b> · ${san} <small>(Tiefe ${l.depth})</small>`);
      },
    });
  }
  function pvToSan(fen, pv) {
    const c = new Chess(fen);
    const out = [];
    for (const u of pv) {
      try { const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); out.push(sanToGerman(m.san)); } catch { break; }
    }
    return out.join(" ");
  }
  function statusPrefix() {
    if (!review || !reviewDone || view === 0) return "";
    const q = quality[view - 1];
    const m = history[view - 1];
    if (!q) return "";
    const names = { blunder: "ein Patzer", mistake: "ein Fehler", inacc: "ungenau" };
    const b = best[view - 1];
    const bSan = b ? pvToSan(chessAt(startFen, history, view - 1).fen(), [b]) : "";
    return `${sanToGerman(m.san)} war <b>${names[q]}</b>. Besser: <b>${bSan}</b><br>`;
  }
  function drawReviewMarks() {
    if (!review || !reviewDone || view === 0) return;
    const q = quality[view - 1];
    const m = history[view - 1];
    const col = { blunder: "#d64a3a", mistake: "#e08a2c", inacc: "#d8c04a" }[q];
    if (q) {
      board.badge(m.to, { blunder: "??", mistake: "?", inacc: "?!" }[q], col);
      const b = best[view - 1];
      if (b) board.arrow(b.slice(0, 2), b.slice(2, 4), "#7fb04a");
    }
  }
  function refresh(animate = true) {
    const c = cur();
    renderBoard(c, view ? history[view - 1] : null, animate);
    renderCaptured(c, board.orientation);
    renderMoveList(history, view, quality, (i) => { view = i; refresh(false); });
    drawReviewMarks();
    if (!engineOn) status(c.isCheckmate() ? "<b>Schachmatt</b>" : c.turn() === "w" ? "Weiß am Zug" : "Schwarz am Zug");
    else if (review && reviewDone && view > 0 && quality[view - 1]) status(statusPrefix());
    if (reviewDone) liveEval();
    renderControls();
  }
  function renderControls() {
    setControls([
      { icon: "⟲", label: "Anfang", fn: () => { view = 0; refresh(false); }, disabled: view === 0 },
      { icon: "◀", label: "", fn: () => { if (view > 0) { view--; refresh(false); } }, disabled: view === 0 },
      { icon: "▶", label: "", fn: () => { if (view < history.length) { view++; refresh(); } }, disabled: view === history.length },
      review && reviewDone ? { icon: "⚠", label: "Nächster Fehler", fn: nextMistake, accent: true }
        : { icon: "↶", label: "Löschen", fn: () => { if (view > 0) { history.length = view - 1; view--; refresh(false); } }, disabled: view === 0 || review },
      { icon: engineOn ? "🧠" : "💤", label: engineOn ? "Engine an" : "Engine aus", fn: () => { engineOn = !engineOn; if (!engineOn) { gen++; eng.stop(); board.clearMarks(); } refresh(false); } },
    ]);
  }
  function nextMistake() {
    const mine = color === "w" ? 0 : 1;
    for (let i = view; i < history.length; i++) if (quality[i] && i % 2 === mine) { view = i + 1; refresh(false); return; }
    for (let i = 0; i < view - 1; i++) if (quality[i] && i % 2 === mine) { view = i + 1; refresh(false); return; }
    toast("Keine Fehler von dir gefunden 👏");
  }

  async function runReview() {
    status(`Analysiere Partie … <div class="progress"><div id="rv-prog"></div></div>`);
    renderControls();
    for (let p = 0; p <= history.length; p++) {
      const c = chessAt(startFen, history, p);
      if (c.isGameOver()) {
        evals[p] = c.isCheckmate() ? (c.turn() === "w" ? -10000 : 10000) : 0;
        continue;
      }
      const r = await eng.search(c.fen(), { depth: 11 });
      if (!r || app.S !== ctrl) return;
      evals[p] = whitePov(r.lines[0]?.score ?? 0, c);
      best[p] = r.bestmove;
      const pr = $("#rv-prog");
      if (pr) pr.style.width = ((p / history.length) * 100).toFixed(0) + "%";
    }
    const count = { blunder: 0, mistake: 0, inacc: 0 };
    for (let i = 0; i < history.length; i++) {
      const turnW = chessAt(startFen, history, i).turn() === "w";
      const before = winChance(turnW ? evals[i] : -evals[i]);
      const after = winChance(turnW ? evals[i + 1] : -evals[i + 1]);
      const loss = before - after;
      if (history[i].san === pvToSanRaw(i)) continue;
      quality[i] = loss >= 30 ? "blunder" : loss >= 20 ? "mistake" : loss >= 10 ? "inacc" : undefined;
      const mineIdx = (turnW ? "w" : "b") === color;
      if (quality[i] && mineIdx) count[quality[i]]++;
    }
    reviewDone = true;
    renderControls();
    modal(`<div class="big-result">📊</div><h3>Deine Partie</h3>
      <p>🔴 Patzer: <b>${count.blunder}</b> &nbsp; 🟠 Fehler: <b>${count.mistake}</b> &nbsp; 🟡 Ungenau: <b>${count.inacc}</b></p>
      <button class="primary" data-act="go">${count.blunder + count.mistake + count.inacc ? "Fehler ansehen" : "Partie ansehen"}</button>`,
      { go: () => (count.blunder + count.mistake + count.inacc ? nextMistake() : refresh(false)), onClose: () => refresh(false) });
    refresh(false);
  }
  function pvToSanRaw(i) {
    const b = best[i];
    if (!b) return null;
    try { return chessAt(startFen, history, i).move({ from: b.slice(0, 2), to: b.slice(2, 4), promotion: b[4] }).san; } catch { return null; }
  }

  const ctrl = {
    canMove: (sq) => !review && !!cur().get(sq) && cur().get(sq).color === cur().turn(),
    dests: (sq) => legalDests(cur(), sq),
    voiceChess: () => (review ? null : cur()),
    chess: () => cur(),
    userMove: async (from, to, promotion) => {
      const c = cur();
      const m = await resolveMove(c, from, to, promotion);
      if (!m) { refresh(false); return; }
      // if moving from earlier position: replace future
      if (history[view] && history[view].san === m.san) { view++; refresh(); return; }
      history.length = view;
      history.push(m);
      view++;
      moveSound(m, c);
      refresh();
    },
    leave: () => { gen++; eng.stop(); },
  };
  setController(ctrl);
  if (review) { refresh(false); runReview(); }
  else refresh(false);
}

