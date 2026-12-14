// Shared state and UI helpers used by all modes.
import { Chess } from "./lib/chess.js";
import { Board } from "./board.js";
import { Engine, winChance } from "./engine.js";

export { Chess };

// ---------- storage ----------
export const store = {
  get(k, d) { try { const v = localStorage.getItem("schach." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("schach." + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem("schach." + k); } catch {} },
};
export const settings = Object.assign({
  theme: "wood", sound: true, coords: true, dests: true, allCoords: false,
  color: "w", bot: "theo", hints: true, eval: false,
  speakMoves: true, voiceAuto: false,
}, store.get("settings", {}));
export const saveSettings = () => store.set("settings", settings);

const statDefaults = {
  wins: 0, draws: 0, losses: 0, puzzleRating: 1200, puzzlesSolved: 0, puzzlesTried: 0, streak: 0, bestStreak: 0, seen: [],
  elo: 800, eloGames: 0, botResults: {}, openings: {}, trainer: {},
};
export const stats = Object.assign(structuredClone(statDefaults), store.get("stats", {}));
export const saveStats = () => store.set("stats", stats);
export const resetStats = () => { Object.assign(stats, structuredClone(statDefaults)); saveStats(); };

export const $ = (s) => document.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- engine (lazy) ----------
let engine = null;
export const getEngine = () => (engine ||= new Engine());
export { winChance };

// ---------- sound ----------
let actx = null;
export function sound(kind) {
  if (!settings.sound) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime;
    const o = actx.createOscillator(), g = actx.createGain();
    const f = { move: 520, capture: 330, check: 760, good: 880, bad: 200, end: 440, tick: 1200 }[kind] || 500;
    o.type = kind === "good" ? "sine" : "triangle";
    o.frequency.setValueAtTime(f, t);
    if (kind === "good") o.frequency.setValueAtTime(f * 1.5, t + 0.08);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(kind === "tick" ? 0.08 : 0.25, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "good" ? 0.25 : 0.09));
    o.connect(g).connect(actx.destination);
    o.start(t); o.stop(t + 0.3);
  } catch {}
}
export function moveSound(m, chess) {
  if (chess.inCheck()) sound("check");
  else sound(m.captured ? "capture" : "move");
  if (navigator.vibrate && m.captured) try { navigator.vibrate(8); } catch {}
}

// ---------- screens ----------
const screenHooks = {};
export const onShow = (id, fn) => (screenHooks[id] = fn);
export function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
  screenHooks[id]?.();
  window.scrollTo(0, 0);
}

let toastT;
export function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2400);
}
export function modal(html, handlers = {}) {
  const m = $("#modal"), box = $("#modal-box");
  box.innerHTML = html;
  m.classList.remove("hidden");
  box.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
    m.classList.add("hidden");
    handlers[b.dataset.act]?.();
  }));
  m.onclick = (e) => { if (e.target === m) { m.classList.add("hidden"); handlers.onClose?.(); } };
}
export function status(html, cls = "") {
  const s = $("#status");
  s.className = "status " + cls;
  s.innerHTML = html;
}
export function setControls(list) {
  const c = $("#controls");
  c.innerHTML = "";
  for (const b of list) {
    const el = document.createElement("button");
    el.className = "ctl" + (b.accent ? " accent" : "");
    el.innerHTML = `<i>${b.icon}</i>${b.label}`;
    el.disabled = !!b.disabled;
    el.onclick = b.fn;
    c.appendChild(el);
  }
}
export function sanToGerman(san) {
  return san.replace(/[KQRBN]/g, (c) => ({ K: "K", Q: "D", R: "T", B: "L", N: "S" }[c]));
}

// ---------- board & controller ----------
const idle = { canMove: () => false, dests: () => [], userMove: () => {}, leave: () => {} };
export const app = { S: idle };
export const setController = (c) => { app.S.leave?.(); app.S = c; };
export const clearController = () => { app.S.leave?.(); app.S = idle; };

export const board = new Board($("#board"), {
  canMove: (sq) => app.S.canMove(sq),
  dests: (sq) => app.S.dests(sq),
  onMove: (from, to) => app.S.userMove(from, to),
  onSquare: (sq) => app.S.onSquare ? app.S.onSquare(sq) : boardHooks.onSquare?.(sq),
  onUserMarks: (has) => boardHooks.onUserMarks?.(has),
});
export const boardHooks = {};

export function applySettings() {
  document.body.dataset.theme = settings.theme;
  document.body.classList.toggle("nocoords", !settings.coords);
  document.body.classList.toggle("allcoords", settings.allCoords);
  board.showDests = settings.dests;
}

// ---------- chess helpers ----------
export function legalDests(chess, sq) {
  return chess.moves({ square: sq, verbose: true }).map((m) => ({ to: m.to, captured: m.captured || m.flags.includes("e"), promotion: m.promotion }));
}
export function kingSquare(chess) {
  if (!chess.inCheck()) return null;
  for (const row of chess.board()) for (const p of row) if (p && p.type === "k" && p.color === chess.turn()) return p.square;
  return null;
}
export function needsPromotion(chess, from, to) {
  return chess.moves({ square: from, verbose: true }).some((m) => m.to === to && m.promotion);
}
export function askPromotion(color) {
  return new Promise((res) => {
    const pcs = ["q", "n", "r", "b"];
    modal(`<h3>Umwandlung</h3><p>Welche Figur?</p><div class="promo">${pcs.map((p) => `<button data-act="${p}"><img src="pieces/${color}${p.toUpperCase()}.svg" alt=""></button>`).join("")}</div>`,
      { q: () => res("q"), n: () => res("n"), r: () => res("r"), b: () => res("b"), onClose: () => res(null) });
  });
}
/** Resolve a user move (from board or voice) into a chess.js move object, asking for promotion if needed. */
export async function resolveMove(chess, from, to, promotion) {
  if (!promotion && needsPromotion(chess, from, to)) {
    promotion = await askPromotion(chess.turn());
    if (!promotion) return null;
  }
  try { return chess.move({ from, to, promotion }); } catch { return null; }
}
export function renderBoard(chess, lastMove, animate = true) {
  board.setPosition(chess.board(), { lastMove, check: kingSquare(chess), animate });
}
const PIECE_VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export function renderCaptured(chess, bottomColor) {
  const counts = { w: {}, b: {} };
  for (const row of chess.board()) for (const p of row) if (p) counts[p.color][p.type] = (counts[p.color][p.type] || 0) + 1;
  const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const mat = { w: 0, b: 0 };
  const html = { w: "", b: "" };
  for (const c of ["w", "b"]) {
    const opp = c === "w" ? "b" : "w";
    for (const t of ["q", "r", "b", "n", "p"]) {
      const missing = Math.max(0, start[t] - (counts[opp][t] || 0));
      for (let i = 0; i < missing; i++) html[c] += `<img src="pieces/${opp}${t.toUpperCase()}.svg" alt="">`;
      mat[c] += (counts[c][t] || 0) * PIECE_VAL[t];
    }
  }
  const top = bottomColor === "w" ? "b" : "w";
  const diff = mat[bottomColor] - mat[top];
  $("#player-bottom .captured").innerHTML = html[bottomColor] + (diff > 0 ? `<em>+${diff}</em>` : "");
  $("#player-top .captured").innerHTML = html[top] + (diff < 0 ? `<em>+${-diff}</em>` : "");
}
export function setPlayers(topName, bottomName) {
  $("#player-top .pname").textContent = topName;
  $("#player-bottom .pname").textContent = bottomName;
}
export function renderMoveList(history, cur, quality = [], onClick) {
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
export function setEval(cp, mate, orientation) {
  const bar = $("#evalbar");
  bar.classList.toggle("flipped", orientation === "b");
  const wc = mate != null ? (mate > 0 ? 100 : 0) : winChance(cp);
  $("#evalfill").style.height = wc + "%";
  const t = $("#evaltext");
  t.textContent = mate != null ? "M" + Math.abs(mate) : (Math.abs(cp) / 100).toFixed(1);
  t.style.color = wc >= 50 ? "#333" : "#eee";
  const bottom = (wc >= 50) === (orientation === "w");
  t.style.bottom = bottom ? "3px" : "auto";
  t.style.top = bottom ? "auto" : "3px";
}
export const whitePov = (score, chess) => (chess.turn() === "w" ? score : -score);
export function replay(startFen, sans) {
  const c = new Chess(startFen);
  const hist = [];
  for (const s of sans) hist.push(c.move(s));
  return { chess: c, history: hist };
}
export function chessAt(startFen, history, ply) {
  const c = new Chess(startFen);
  for (let i = 0; i < ply; i++) c.move(history[i].san);
  return c;
}
export const uciOf = (m) => m.from + m.to + (m.promotion || "");
export const moveFromUci = (chess, u) => chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

/** Prepare the board screen for a mode. */
export function boardScreen({ title, orientation = "w", evalbar = false, tools = true }) {
  show("board-screen");
  $("#board-title").textContent = title;
  board.setOrientation(orientation);
  $("#evalbar").classList.toggle("hidden", !evalbar);
  $("#moves").innerHTML = "";
  $("#board-tools").classList.toggle("hidden", !tools);
  $("#trainer-head").classList.add("hidden");
  $("#board-screen").classList.remove("trainer");
  setPlayers("", "");
  $("#player-top .captured").innerHTML = "";
  $("#player-bottom .captured").innerHTML = "";
  status("");
}
