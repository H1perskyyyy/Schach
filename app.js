import { Chess } from "./lib/chess.js";
import { Board } from "./board.js";
import { Engine, winChance } from "./engine.js";

// ---------- storage ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem("schach." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { localStorage.setItem("schach." + k, JSON.stringify(v)); },
  del(k) { localStorage.removeItem("schach." + k); },
};
const settings = Object.assign({ theme: "wood", sound: true, coords: true, dests: true, color: "w", level: 2, hints: true, eval: false }, store.get("settings", {}));
const saveSettings = () => store.set("settings", settings);
const stats = Object.assign({ wins: 0, draws: 0, losses: 0, puzzleRating: 1200, puzzlesSolved: 0, puzzlesTried: 0, streak: 0, bestStreak: 0, seen: [] }, store.get("stats", {}));
const saveStats = () => store.set("stats", stats);

const $ = (s) => document.querySelector(s);
const PIECE_VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const LEVELS = [
  null,
  { name: "Anfänger", skill: 0, depth: 1, random: 0.3 },
  { name: "Einsteiger", skill: 2, depth: 2, random: 0.1 },
  { name: "Gelegenheitsspieler", skill: 5, depth: 4 },
  { name: "Vereinsspieler", skill: 8, depth: 6 },
  { name: "Fortgeschritten", skill: 11, depth: 8 },
  { name: "Experte", skill: 14, movetime: 500 },
  { name: "Meister", skill: 17, movetime: 1000 },
  { name: "Großmeister", skill: 20, movetime: 1500 },
];

// ---------- engine (lazy) ----------
let engine = null;
const getEngine = () => (engine ||= new Engine());

// ---------- sound ----------
let actx = null;
function sound(kind) {
  if (!settings.sound) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime;
    const o = actx.createOscillator(), g = actx.createGain();
    const f = { move: 520, capture: 330, check: 760, good: 880, bad: 200, end: 440 }[kind] || 500;
    o.type = kind === "good" ? "sine" : "triangle";
    o.frequency.setValueAtTime(f, t);
    if (kind === "good") o.frequency.setValueAtTime(f * 1.5, t + 0.08);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "good" ? 0.25 : 0.09));
    o.connect(g).connect(actx.destination);
    o.start(t); o.stop(t + 0.3);
  } catch {}
}
function moveSound(m, chess) {
  if (chess.inCheck()) sound("check");
  else sound(m.captured ? "capture" : "move");
  if (navigator.vibrate && m.captured) navigator.vibrate(8);
}

// ---------- UI helpers ----------
function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
  if (id === "home") renderHome();
  if (id === "play-setup") renderSetup();
}
let toastT;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2200);
}
function modal(html, handlers = {}) {
  const m = $("#modal"), box = $("#modal-box");
  box.innerHTML = html;
  m.classList.remove("hidden");
  box.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
    m.classList.add("hidden");
    handlers[b.dataset.act]?.();
  }));
  m.onclick = (e) => { if (e.target === m && handlers.dismiss !== false) { m.classList.add("hidden"); handlers.onClose?.(); } };
}
function status(html, cls = "") {
  const s = $("#status");
  s.className = "status " + cls;
  s.innerHTML = html;
}
function setControls(list) {
  const c = $("#controls");
  c.innerHTML = "";
  for (const b of list) {
    const el = document.createElement("button");
    el.className = "ctl" + (b.accent ? " accent" : "");
    el.innerHTML = `<i>${b.icon}</i>${b.label}`;
    el.disabled = !!b.disabled;
    el.onclick = b.fn;
    if (b.id) el.id = b.id;
    c.appendChild(el);
  }
}
function applySettings() {
  document.body.dataset.theme = settings.theme;
  document.body.classList.toggle("nocoords", !settings.coords);
  board.showDests = settings.dests;
}

function sanToGerman(san) {
  return san.replace(/[KQRBN]/g, (c) => ({ K: "K", Q: "D", R: "T", B: "L", N: "S" }[c]));
}

// ---------- board & state ----------
const board = new Board($("#board"), {
  canMove: (sq) => S.canMove(sq),
  dests: (sq) => S.dests(sq),
  onMove: (from, to) => S.userMove(from, to),
});

// S = current controller (game, puzzle, analysis)
let S = { canMove: () => false, dests: () => [], userMove: () => {}, leave: () => {} };

function legalDests(chess, sq) {
  return chess.moves({ square: sq, verbose: true }).map((m) => ({ to: m.to, captured: m.captured || m.flags.includes("e"), promotion: m.promotion }));
}
function kingSquare(chess) {
  if (!chess.inCheck()) return null;
  for (const row of chess.board()) for (const p of row) if (p && p.type === "k" && p.color === chess.turn()) return p.square;
  return null;
}
function needsPromotion(chess, from, to) {
  return chess.moves({ square: from, verbose: true }).some((m) => m.to === to && m.promotion);
}
function askPromotion(color) {
  return new Promise((res) => {
    const pcs = ["q", "n", "r", "b"];
    modal(`<h3>Umwandlung</h3><p>Welche Figur?</p><div class="promo">${pcs.map((p) => `<button data-act="${p}"><img src="pieces/${color}${p.toUpperCase()}.svg"></button>`).join("")}</div>`,
      { q: () => res("q"), n: () => res("n"), r: () => res("r"), b: () => res("b"), onClose: () => res(null) });
  });
}
function renderBoard(chess, lastMove, animate = true) {
  board.setPosition(chess.board(), { lastMove, check: kingSquare(chess), animate });
}
function renderCaptured(chess, bottomColor) {
  const counts = { w: {}, b: {} }; // pieces still on board
  for (const row of chess.board()) for (const p of row) if (p) counts[p.color][p.type] = (counts[p.color][p.type] || 0) + 1;
  const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const mat = { w: 0, b: 0 };
  const html = { w: "", b: "" }; // pieces captured BY color
  for (const c of ["w", "b"]) {
    const opp = c === "w" ? "b" : "w";
    for (const t of ["q", "r", "b", "n", "p"]) {
      const missing = Math.max(0, start[t] - (counts[opp][t] || 0));
      for (let i = 0; i < missing; i++) html[c] += `<img src="pieces/${opp}${t.toUpperCase()}.svg">`;
      mat[c] += (counts[c][t] || 0) * PIECE_VAL[t];
    }
  }
  const top = bottomColor === "w" ? "b" : "w";
  const diff = mat[bottomColor] - mat[top];
  $("#player-bottom .captured").innerHTML = html[bottomColor] + (diff > 0 ? `<em>+${diff}</em>` : "");
  $("#player-top .captured").innerHTML = html[top] + (diff < 0 ? `<em>+${-diff}</em>` : "");
}
function setPlayers(topName, bottomName) {
  $("#player-top .pname").textContent = topName;
  $("#player-bottom .pname").textContent = bottomName;
}
function renderMoveList(history, cur, quality = [], onClick) {
  const el = $("#moves");
  let h = "";
  history.forEach((m, i) => {
    if (i % 2 === 0) h += `<span class="mv no">${i / 2 + 1}.</span>`;
    const q = quality[i] ? ` q-${quality[i]}` : "";
    const mark = { blunder: "??", mistake: "?", inacc: "?!" }[quality[i]] || "";
    h += `<button class="mv${i === cur - 1 ? " cur" : ""}${q}" data-i="${i + 1}">${sanToGerman(m.san)}${mark}</button>`;
  });
  el.innerHTML = h;
  el.querySelectorAll(".mv[data-i]").forEach((b) => (b.onclick = () => onClick?.(+b.dataset.i)));
  const curEl = el.querySelector(".mv.cur");
  if (curEl) curEl.scrollIntoView({ inline: "center", block: "nearest" });
  else el.scrollLeft = cur === 0 ? 0 : el.scrollWidth;
}
function setEval(cp, mate, orientation) {
  const bar = $("#evalbar");
  bar.classList.toggle("flipped", orientation === "b");
  const wc = mate != null ? (mate > 0 ? 100 : 0) : winChance(cp);
  $("#evalfill").style.height = wc + "%";
  $("#evaltext").textContent = mate != null ? "M" + Math.abs(mate) : (Math.abs(cp) / 100).toFixed(1);
  $("#evaltext").style.color = wc >= 50 ? "#333" : "#eee";
  $("#evaltext").style.bottom = (wc >= 50) === (orientation === "w") ? "3px" : "auto";
  $("#evaltext").style.top = (wc >= 50) === (orientation === "w") ? "auto" : "3px";
}
// score from side-to-move → white perspective
const whitePov = (score, chess) => (chess.turn() === "w" ? score : -score);

function replay(startFen, sans) {
  const c = new Chess(startFen);
  const hist = [];
  for (const s of sans) hist.push(c.move(s));
  return { chess: c, history: hist };
}
function chessAt(startFen, history, ply) {
  const c = new Chess(startFen);
  for (let i = 0; i < ply; i++) c.move(history[i].san);
  return c;
}

// =====================================================================
// GAME vs COMPUTER
// =====================================================================
function startGame(saved) {
  const g = saved || {
    startFen: new Chess().fen(),
    sans: [],
    color: settings.color === "r" ? (Math.random() < 0.5 ? "w" : "b") : settings.color,
    level: settings.level,
    hints: settings.hints,
    eval: settings.eval,
    hintsUsed: 0,
    takebacks: 0,
  };
  const { chess, history } = replay(g.startFen, g.sans);
  let view = history.length; // ply currently shown
  let thinking = false;
  let over = false;
  const eng = getEngine();
  const lvl = LEVELS[g.level];

  show("board-screen");
  $("#board-title").textContent = `Stufe ${g.level} · ${lvl.name}`;
  board.setOrientation(g.color);
  $("#evalbar").classList.toggle("hidden", !g.eval);
  setPlayers(`🤖 Computer (Stufe ${g.level})`, "Du");

  const save = () => { g.sans = history.map((m) => m.san); if (!over) store.set("game", g); };
  const atEnd = () => view === history.length;

  function refresh(animate = true) {
    const c = atEnd() ? chess : chessAt(g.startFen, history, view);
    renderBoard(c, view ? history[view - 1] : null, animate);
    renderCaptured(c, g.color);
    renderMoveList(history, view, [], (i) => { view = i; refresh(false); });
    renderControls();
    if (!over) {
      if (!atEnd()) status(`Ansicht von Zug ${Math.ceil(view / 2)} – <b>▶▶</b> für die aktuelle Stellung`);
      else if (thinking) status("Computer denkt nach …");
      else if (chess.turn() === g.color) status(chess.inCheck() ? "<b>Schach!</b> Du bist am Zug." : "<b>Du bist am Zug</b>");
    }
    if (g.eval && atEnd()) updateEval();
  }
  let evalGen = 0;
  async function updateEval() {
    const my = ++evalGen;
    const fen = chess.fen();
    if (chess.isGameOver()) return;
    const r = await eng.search(fen, { depth: 10 });
    if (r && my === evalGen && r.lines[0]) setEval(whitePov(r.lines[0].score, new Chess(fen)), r.lines[0].mate != null ? (new Chess(fen).turn() === "w" ? r.lines[0].mate : -r.lines[0].mate) : null, g.color);
  }

  function renderControls() {
    const canUndo = g.hints && !thinking && !over && history.length >= (g.color === "w" ? 1 : 2);
    setControls([
      { icon: "⚑", label: over ? "Neu" : "Aufgeben", fn: over ? () => show("play-setup") : resign },
      { icon: "💡", label: "Tipp", fn: hint, disabled: !g.hints || thinking || over || chess.turn() !== g.color || !atEnd() },
      { icon: "↶", label: "Zurück", fn: takeback, disabled: !canUndo },
      { icon: "◀", label: "", fn: () => { if (view > 0) { view--; refresh(false); } }, disabled: view === 0 },
      { icon: "▶", label: "", fn: () => { if (view < history.length) { view++; refresh(); } }, disabled: atEnd() },
      ...(over ? [{ icon: "🔍", label: "Analyse", fn: () => startAnalysis({ startFen: g.startFen, sans: history.map((m) => m.san), review: true, color: g.color }), accent: true }] : []),
    ]);
  }

  function checkEnd() {
    if (!chess.isGameOver()) return false;
    over = true;
    store.del("game");
    let title, icon, res;
    if (chess.isCheckmate()) {
      const youWon = chess.turn() !== g.color;
      res = youWon ? "win" : "loss";
      title = youWon ? "Du hast gewonnen!" : "Verloren";
      icon = youWon ? "🏆" : "😔";
    } else {
      res = "draw";
      icon = "🤝";
      title = "Remis";
    }
    const why = chess.isCheckmate() ? "durch Schachmatt" : chess.isStalemate() ? "durch Patt" : chess.isThreefoldRepetition() ? "durch dreifache Wiederholung" : chess.isInsufficientMaterial() ? "wegen ungenügenden Materials" : "durch die 50-Züge-Regel";
    finish(res, icon, title, why);
    return true;
  }
  function finish(res, icon, title, why) {
    over = true;
    store.del("game");
    stats[{ win: "wins", loss: "losses", draw: "draws" }[res]]++;
    saveStats();
    sound("end");
    status(`<b>${title}</b> ${why}`, res === "win" ? "ok" : res === "loss" ? "err" : "");
    renderControls();
    setTimeout(() => modal(`<div class="big-result">${icon}</div><h3>${title}</h3><p>${why}</p>
      <button class="primary" data-act="analyse">Partie analysieren</button>
      <button class="secondary" data-act="again">Neue Partie</button>
      <button class="secondary" data-act="home">Zum Menü</button>`, {
      analyse: () => startAnalysis({ startFen: g.startFen, sans: history.map((m) => m.san), review: true, color: g.color }),
      again: () => show("play-setup"),
      home: () => show("home"),
    }), 600);
  }
  function resign() {
    modal(`<h3>Aufgeben?</h3><p>Die Partie wird als Niederlage gezählt.</p>
      <button class="primary" data-act="yes">Ja, aufgeben</button><button class="secondary" data-act="no">Weiterspielen</button>`, {
      yes: () => { eng.stop(); thinking = false; finish("loss", "🏳️", "Aufgegeben", "Nächstes Mal klappt's!"); },
    });
  }

  async function computerMove() {
    if (over || chess.turn() === g.color) return;
    thinking = true;
    refresh();
    const fen = chess.fen();
    const t0 = Date.now();
    let uci;
    const moves = chess.moves({ verbose: true });
    if (lvl.random && Math.random() < lvl.random) {
      const caps = moves.filter((m) => m.captured);
      const pool = caps.length && Math.random() < 0.5 ? caps : moves;
      const m = pool[Math.floor(Math.random() * pool.length)];
      uci = m.from + m.to + (m.promotion || "");
    } else {
      const r = await eng.search(fen, { skill: lvl.skill, depth: lvl.depth, movetime: lvl.movetime });
      if (!r || chess.fen() !== fen || S !== ctrl) return; // cancelled
      uci = r.bestmove;
    }
    const wait = 450 - (Date.now() - t0);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    if (chess.fen() !== fen || S !== ctrl) return;
    thinking = false;
    const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    history.push(m);
    view = history.length;
    moveSound(m, chess);
    save();
    refresh();
    checkEnd();
  }

  async function hint() {
    status("Suche besten Zug …");
    const fen = chess.fen();
    const r = await eng.search(fen, { depth: 14 });
    if (!r || chess.fen() !== fen) return;
    g.hintsUsed++;
    save();
    board.clearMarks();
    board.arrow(r.bestmove.slice(0, 2), r.bestmove.slice(2, 4));
    const san = new Chess(fen).move({ from: r.bestmove.slice(0, 2), to: r.bestmove.slice(2, 4), promotion: r.bestmove[4] }).san;
    status(`Tipp: <b>${sanToGerman(san)}</b>`);
  }
  function takeback() {
    eng.stop();
    thinking = false;
    evalGen++;
    // undo to the last position where it's your turn
    do { chess.undo(); history.pop(); } while (history.length && chess.turn() !== g.color);
    if (chess.turn() !== g.color) { /* black at start */ }
    g.takebacks++;
    view = history.length;
    save();
    refresh();
    if (chess.turn() !== g.color) computerMove();
  }

  const ctrl = {
    canMove: (sq) => !over && !thinking && atEnd() && chess.turn() === g.color && chess.get(sq)?.color === g.color,
    dests: (sq) => legalDests(chess, sq),
    userMove: async (from, to) => {
      let promotion;
      if (needsPromotion(chess, from, to)) {
        promotion = await askPromotion(g.color);
        if (!promotion) { refresh(false); return; }
      }
      const m = chess.move({ from, to, promotion });
      history.push(m);
      view = history.length;
      moveSound(m, chess);
      save();
      refresh();
      if (!checkEnd()) computerMove();
    },
    leave: () => { eng.stop(); save(); },
  };
  S = ctrl;
  refresh(false);
  if (chess.turn() !== g.color && !chess.isGameOver()) computerMove();
}

// =====================================================================
// ANALYSIS / FREE BOARD / GAME REVIEW
// =====================================================================
function startAnalysis({ startFen = new Chess().fen(), sans = [], review = false, color = "w" } = {}) {
  const { history } = replay(startFen, sans);
  let view = review ? 0 : history.length;
  let engineOn = true;
  const eng = getEngine();
  eng.stop();
  // review data: evals[ply] (white pov), best[ply] (uci in position at ply)
  const evals = [], mates = [], best = [], quality = [];
  let reviewDone = !review;
  show("board-screen");
  $("#board-title").textContent = review ? "Partie-Analyse" : "Freies Brett";
  board.setOrientation(color);
  $("#evalbar").classList.remove("hidden");
  setPlayers(review ? (color === "w" ? "🤖 Computer" : "🤖 Computer") : "", review ? "Du" : "");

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
      if (!r || S !== ctrl) return;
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
    userMove: async (from, to) => {
      const c = cur();
      let promotion;
      if (needsPromotion(c, from, to)) {
        promotion = await askPromotion(c.turn());
        if (!promotion) { refresh(false); return; }
      }
      const m = c.move({ from, to, promotion });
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
  S = ctrl;
  if (review) { refresh(false); runReview(); }
  else refresh(false);
}

// =====================================================================
// PUZZLES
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
async function startPuzzle(forcedId) {
  show("board-screen");
  $("#board-title").textContent = "Taktik-Training";
  $("#evalbar").classList.add("hidden");
  status("Lade Rätsel …");
  $("#moves").innerHTML = "";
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
    userMove: async (from, to) => {
      let promotion;
      if (needsPromotion(chess, from, to)) {
        promotion = await askPromotion(me);
        if (!promotion) { renderBoard(chess, pre, false); return; }
      }
      const expected = P.line[step];
      const m = chess.move({ from, to, promotion });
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
          if (S !== ctrl) return;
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
        if (S !== ctrl) return;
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
  S = ctrl;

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
      if (S !== ctrl) return;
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
    if (S !== ctrl) return;
    renderBoard(chess, pre);
    renderCaptured(chess, me);
    moveSound(pre, chess);
    busy = false;
    renderControls();
  }, 700);
}

// =====================================================================
// HOME / SETUP / SETTINGS
// =====================================================================
function renderHome() {
  const g = store.get("game", null);
  $("#resume-hint").textContent = g ? "Eine Partie läuft noch – fortsetzen" : "8 Stärkestufen, mit Tipps";
  $("#puzzle-rating-home").textContent = `Dein Rating: ${stats.puzzleRating} · ${stats.puzzlesSolved} gelöst`;
  $("#stats").innerHTML = `
    <div class="stat"><b>${stats.wins}</b><span>Siege</span></div>
    <div class="stat"><b>${stats.draws}</b><span>Remis</span></div>
    <div class="stat"><b>${stats.bestStreak}</b><span>Beste Rätsel-Serie</span></div>`;
}
function renderSetup() {
  document.querySelectorAll("#color-seg button").forEach((b) => b.classList.toggle("on", b.dataset.v === settings.color));
  $("#level").value = settings.level;
  $("#level-name").textContent = `${settings.level} – ${LEVELS[settings.level].name}`;
  $("#opt-hints").checked = settings.hints;
  $("#opt-eval").checked = settings.eval;
  $("#resume-game").classList.toggle("hidden", !store.get("game", null));
}
function renderSettings() {
  document.querySelectorAll("#theme-seg button").forEach((b) => b.classList.toggle("on", b.dataset.v === settings.theme));
  $("#opt-sound").checked = settings.sound;
  $("#opt-coords").checked = settings.coords;
  $("#opt-dests").checked = settings.dests;
}

document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
  const to = b.dataset.go;
  if (to === "puzzle") return startPuzzle();
  if (to === "analysis") return startAnalysis();
  if (to === "settings") renderSettings();
  show(to);
}));
$("#board-back").onclick = () => { S.leave(); S = { canMove: () => false, dests: () => [], userMove: () => {}, leave: () => {} }; show("home"); };
$("#flip").onclick = () => { board.setOrientation(board.orientation === "w" ? "b" : "w"); const t = $("#player-top .pname").textContent; setPlayers($("#player-bottom .pname").textContent, t); };
document.querySelectorAll("#color-seg button").forEach((b) => (b.onclick = () => { settings.color = b.dataset.v; saveSettings(); renderSetup(); }));
$("#level").oninput = (e) => { settings.level = +e.target.value; saveSettings(); renderSetup(); };
$("#opt-hints").onchange = (e) => { settings.hints = e.target.checked; saveSettings(); };
$("#opt-eval").onchange = (e) => { settings.eval = e.target.checked; saveSettings(); };
$("#start-game").onclick = () => { store.del("game"); startGame(); };
$("#resume-game").onclick = () => startGame(store.get("game", null));
document.querySelectorAll("#theme-seg button").forEach((b) => (b.onclick = () => { settings.theme = b.dataset.v; saveSettings(); applySettings(); renderSettings(); }));
$("#opt-sound").onchange = (e) => { settings.sound = e.target.checked; saveSettings(); };
$("#opt-coords").onchange = (e) => { settings.coords = e.target.checked; saveSettings(); applySettings(); };
$("#opt-dests").onchange = (e) => { settings.dests = e.target.checked; saveSettings(); applySettings(); };
$("#reset-stats").onclick = () => modal(`<h3>Statistik zurücksetzen?</h3><p>Siege, Rätsel-Rating und Serien werden gelöscht.</p>
  <button class="primary" data-act="yes">Zurücksetzen</button><button class="secondary" data-act="no">Abbrechen</button>`, {
  yes: () => { Object.assign(stats, { wins: 0, draws: 0, losses: 0, puzzleRating: 1200, puzzlesSolved: 0, puzzlesTried: 0, streak: 0, bestStreak: 0, seen: [] }); saveStats(); toast("Statistik zurückgesetzt"); },
});

// Android back button / swipe: go home from sub screens
try {
  history.replaceState({ s: "home" }, "");
  window.addEventListener("popstate", () => { if (!$("#home").classList.contains("active")) { $("#board-back").click(); history.pushState({}, ""); } });
  history.pushState({}, "");
} catch {}

applySettings();
renderHome();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
