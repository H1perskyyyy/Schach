import {
  $, esc, store, settings, saveSettings, stats, resetStats, show, onShow, modal, toast, board, app, clearController,
  applySettings, setPlayers,
} from "./core.js";
import { BOTS, botById } from "./bots.js";
import { startGame } from "./game.js";
import { startAnalysis } from "./analysis.js";
import { startPuzzle } from "./puzzle.js";
import "./openings.js";
import "./trainers.js";
import { setReadout, stopListening } from "./voice.js";

// ---------- home ----------
onShow("home", () => {
  const g = store.get("game", null);
  $("#resume-hint").textContent = g ? `Partie gegen ${botById(g.bot).name} läuft noch – fortsetzen` : "12 Gegner von 400 bis 3000 Elo";
  $("#puzzle-rating-home").textContent = `Rätsel-Rating: ${stats.puzzleRating} · ${stats.puzzlesSolved} gelöst`;
  $("#home-elo").innerHTML = stats.eloGames ? `Deine Elo: <b>${stats.elo}</b>${stats.eloGames < 5 ? " (vorläufig)" : ""}` : "Üben, spielen, besser werden.";
  const opDone = Object.values(stats.openings).reduce((a, o) => a + Object.values(o).filter((v) => v >= 1).length, 0);
  $("#stats").innerHTML = `
    <div class="stat"><b>${stats.wins}</b><span>Siege</span></div>
    <div class="stat"><b>${opDone}</b><span>Varianten gemeistert</span></div>
    <div class="stat"><b>${stats.bestStreak}</b><span>Rätsel-Serie</span></div>`;
});

// ---------- play setup ----------
onShow("play-setup", () => {
  const res = (b) => {
    const r = stats.botResults[b.id];
    return r ? `<span class="rec">${r.w}S ${r.d}R ${r.l}N</span>` : "";
  };
  $("#bots").innerHTML = BOTS.map((b) => `<button class="bot${b.id === settings.bot ? " on" : ""}" data-b="${b.id}">
    <span class="av">${b.av}</span><span class="bn">${esc(b.name)}</span><span class="be">${b.elo}</span>${res(b)}</button>`).join("");
  $("#bots").insertAdjacentHTML("beforeend", `<p class="bot-desc" id="bot-desc"></p>`);
  const desc = () => { const b = botById(settings.bot); $("#bot-desc").innerHTML = `<b>${b.av} ${esc(b.name)} · ${b.elo} Elo</b> – ${esc(b.desc)}`; };
  desc();
  $("#bots").querySelectorAll("[data-b]").forEach((el) => (el.onclick = () => {
    settings.bot = el.dataset.b; saveSettings();
    $("#bots").querySelectorAll(".bot").forEach((x) => x.classList.toggle("on", x === el));
    desc();
  }));
  document.querySelectorAll("#color-seg button").forEach((b) => b.classList.toggle("on", b.dataset.v === settings.color));
  $("#opt-hints").checked = settings.hints;
  $("#opt-eval").checked = settings.eval;
  $("#resume-game").classList.toggle("hidden", !store.get("game", null));
});
document.querySelectorAll("#color-seg button").forEach((b) => (b.onclick = () => {
  settings.color = b.dataset.v; saveSettings();
  document.querySelectorAll("#color-seg button").forEach((x) => x.classList.toggle("on", x === b));
}));
$("#opt-hints").onchange = (e) => { settings.hints = e.target.checked; saveSettings(); };
$("#opt-eval").onchange = (e) => { settings.eval = e.target.checked; saveSettings(); };
$("#start-game").onclick = () => { store.del("game"); startGame(); };
$("#resume-game").onclick = () => startGame(store.get("game", null));

// ---------- settings ----------
const toggles = { "#opt-sound": "sound", "#opt-coords": "coords", "#opt-allcoords": "allCoords", "#opt-dests": "dests", "#opt-speak": "speakMoves", "#opt-voiceauto": "voiceAuto" };
onShow("settings", () => {
  document.querySelectorAll("#theme-seg button").forEach((b) => b.classList.toggle("on", b.dataset.v === settings.theme));
  for (const [sel, k] of Object.entries(toggles)) $(sel).checked = settings[k];
});
for (const [sel, k] of Object.entries(toggles)) $(sel).onchange = (e) => { settings[k] = e.target.checked; saveSettings(); applySettings(); };
document.querySelectorAll("#theme-seg button").forEach((b) => (b.onclick = () => {
  settings.theme = b.dataset.v; saveSettings(); applySettings();
  document.querySelectorAll("#theme-seg button").forEach((x) => x.classList.toggle("on", x === b));
}));
$("#reset-stats").onclick = () => modal(`<h3>Statistik zurücksetzen?</h3><p>Elo, Siege, Rätsel-Rating, Eröffnungs-Fortschritt und Rekorde werden gelöscht.</p>
  <button class="primary" data-act="yes">Zurücksetzen</button><button class="secondary" data-act="no">Abbrechen</button>`, {
  yes: () => { resetStats(); toast("Statistik zurückgesetzt"); },
});

// ---------- navigation ----------
document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
  const to = b.dataset.go;
  if (to === "puzzle") return startPuzzle();
  if (to === "analysis") return startAnalysis();
  show(to);
}));
function leaveBoard() {
  stopListening();
  setDraw(false);
  clearController();
  applySettings();
  show(app.backTo || "home");
}
$("#board-back").onclick = () => {
  const t = $("#board-title").textContent;
  app.backTo = /Lernen|Abfragen|Üben/.test(t) ? "opening-detail" : /Felder|Züge ansagen|Sprach/.test(t) ? "learn" : "home";
  leaveBoard();
  app.backTo = null;
};
$("#flip").onclick = () => {
  board.setOrientation(board.orientation === "w" ? "b" : "w");
  const t = $("#player-top .pname").textContent;
  setPlayers($("#player-bottom .pname").textContent, t);
  const tc = $("#player-top .captured").innerHTML;
  $("#player-top .captured").innerHTML = $("#player-bottom .captured").innerHTML;
  $("#player-bottom .captured").innerHTML = tc;
};

// ---------- drawing arrows (button for touch, right mouse button on PC) ----------
function setDraw(on) {
  board.drawMode = on;
  $("#tool-draw").classList.toggle("on", on);
  $("#board").classList.toggle("drawing", on);
  if (on) setReadout("✏️ Pfeil-Modus", "Ziehe von Feld zu Feld für einen Pfeil, tippe für einen Kreis");
}
$("#tool-draw").onclick = () => setDraw(!board.drawMode);
$("#tool-clear").onclick = () => board.clearUser();

// Android back button: leave the current screen instead of the app
try {
  history.replaceState({ s: "root" }, "");
  history.pushState({ s: "app" }, "");
  window.addEventListener("popstate", () => {
    const active = document.querySelector(".screen.active")?.id;
    if (active !== "home") {
      if (active === "board-screen") $("#board-back").click();
      else document.querySelector(".screen.active .back")?.click();
      history.pushState({ s: "app" }, "");
    }
  });
} catch {}

applySettings();
show("home");

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
