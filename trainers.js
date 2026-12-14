// Coordinate & notation trainers (tap and voice) + entry to the voice game.
import {
  Chess, $, esc, stats, saveStats, settings, sound, moveSound, show, onShow, modal, status, setControls, sanToGerman,
  board, setController, app, renderBoard, setPlayers, boardScreen, sleep, applySettings,
} from "./core.js";
import { parseSquare, matchAlternatives, moveToGerman, speechSupported, PIECE_NAME } from "./speech.js";
import { setReadout, startListening, stopListening } from "./voice.js";
import { OPENINGS, parseLine } from "./openings-data.js";
import { startGame } from "./game.js";
import { BOTS, botById } from "./bots.js";

const FILES = "abcdefgh";
const randSq = (not) => { let s; do s = FILES[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8)); while (s === not); return s; };
const best = (k) => stats.trainer[k];

function head(html) {
  const h = $("#trainer-head");
  h.classList.remove("hidden");
  h.innerHTML = html;
}
function hideCoords(on) {
  document.body.classList.toggle("nocoords", on || !settings.coords);
  document.body.classList.toggle("allcoords", !on && settings.allCoords);
}

// ---------- hub ----------
function renderHub() {
  const b = (k, unit) => (best(k) != null ? `Rekord: ${best(k)}${unit}` : "noch kein Rekord");
  $("#learn-list").innerHTML = `
    <button class="card" data-t="find"><span class="card-ic">🎯</span><span class="card-tx"><b>Felder finden</b><small>Tippe so schnell wie möglich auf das genannte Feld · 30 s · ${b("find", " Felder")}</small></span><span class="chev">›</span></button>
    <button class="card" data-t="name"><span class="card-ic">🗣️</span><span class="card-tx"><b>Felder ansagen</b><small>Ein Feld leuchtet auf – sag seinen Namen (oder tippe die Antwort) · ${b("name", " s")}</small></span><span class="chev">›</span></button>
    <button class="card" data-t="moves"><span class="card-ic">♞</span><span class="card-tx"><b>Züge ansagen</b><small>Ein Pfeil zeigt einen Zug – sag ihn, z. B. „Springer nimmt Läufer auf f3“ · ${b("moves", "/10")}</small></span><span class="chev">›</span></button>
    <button class="card" data-t="voicegame"><span class="card-ic">🎤</span><span class="card-tx"><b>Sprach-Partie</b><small>Spiele eine ganze Partie nur mit deiner Stimme gegen ${esc(botById(settings.bot).name)} (${botById(settings.bot).elo})</small></span><span class="chev">›</span></button>
    <div class="howto">
      <h3>So sagst du Züge</h3>
      <ul>
        <li><b>„e4“</b> – Bauer zieht nach e4</li>
        <li><b>„Springer auf f3“</b> oder <b>„Springer f3“</b></li>
        <li><b>„Springer nimmt Läufer auf f3“</b> oder <b>„Läufer nimmt e5“</b></li>
        <li><b>„e nimmt d5“</b> – Bauer von der e-Linie schlägt auf d5</li>
        <li><b>„kurze Rochade“</b> / <b>„lange Rochade“</b></li>
        <li><b>„e8 Dame“</b> – Umwandlung</li>
        <li>Zwei gleiche Figuren? <b>„Turm a1 auf d1“</b></li>
      </ul>
      <p class="fine">Figuren: König · Dame · Turm · Läufer · Springer · Bauer. Spracherkennung braucht Internet und Mikrofon-Erlaubnis.${speechSupported ? "" : " <b>Dieser Browser unterstützt keine Spracheingabe.</b>"}</p>
    </div>`;
  $("#learn-list").querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => ({ find: findSquares, name: nameSquares, moves: sayMoves, voicegame: voiceGameSetup })[b.dataset.t]()));
}
onShow("learn", renderHub);

function voiceGameSetup() {
  modal(`<h3>🎤 Sprach-Partie</h3><p>Gegner wählen:</p>
    <div class="bot-mini">${BOTS.slice(0, 8).map((b) => `<button class="${b.id === settings.bot ? "on" : ""}" data-act="bot-${b.id}">${b.av}<b>${b.elo}</b><small>${esc(b.name)}</small></button>`).join("")}</div>
    <p class="fine">Du spielst ${settings.color === "b" ? "Schwarz" : settings.color === "r" ? "eine zufällige Farbe" : "Weiß"} (änderbar unter „Gegen Bots“). Züge werden vorgelesen.</p>`,
    Object.fromEntries(BOTS.map((b) => [`bot-${b.id}`, () => { settings.bot = b.id; startGame(null, { voice: true }); }])));
}

// ---------- 1) find squares by tapping ----------
function findSquares() {
  const orient = Math.random() < 0.5 ? "w" : "b";
  boardScreen({ title: "Felder finden", orientation: orient, tools: false });
  $("#board-screen").classList.add("trainer");
  hideCoords(true);
  board.setPosition([], { animate: false });
  setPlayers(orient === "w" ? "Schwarz" : "Weiß", orient === "w" ? "Weiß (du)" : "Schwarz (du)");
  let target = null, score = 0, errors = 0, left = 30, running = false, timer = null;
  const draw = () => head(`<div class="t-target">${running ? target : "Bereit?"}</div><div class="t-info"><span>⏱ ${left}s</span><span>✔ ${score}</span><span>✖ ${errors}</span></div>`);
  const next = () => { target = randSq(target); draw(); };
  function start() {
    score = 0; errors = 0; left = 30; running = true;
    next();
    status("Tippe auf das angezeigte Feld!");
    renderControls();
    timer = setInterval(() => {
      left--;
      if (left <= 5 && left > 0) sound("tick");
      draw();
      if (left <= 0) end();
    }, 1000);
  }
  function end() {
    clearInterval(timer);
    running = false;
    const rec = best("find") == null || score > best("find");
    if (rec) { stats.trainer.find = score; saveStats(); }
    sound("good");
    draw();
    status(`<b>${score} Felder</b> richtig, ${errors} falsch.${rec ? " Neuer Rekord! 🎉" : ` Rekord: ${best("find")}`}`, "ok");
    renderControls();
  }
  function renderControls() {
    setControls(running ? [{ icon: "■", label: "Stopp", fn: end }]
      : [{ icon: "▶", label: "Start", fn: start, accent: true }, { icon: "⇅", label: "Seite wechseln", fn: () => { board.setOrientation(board.orientation === "w" ? "b" : "w"); } },
        { icon: "🔤", label: "Koordinaten", fn: () => document.body.classList.toggle("nocoords") }]);
  }
  setController({
    canMove: () => false, dests: () => [], userMove: () => {},
    onSquare: (sq) => {
      if (!running) return;
      if (sq === target) { score++; sound("move"); board.clearMarks(); board.markSquare(sq, "good"); next(); }
      else { errors++; sound("bad"); board.clearMarks(); board.markSquare(sq, "wrong"); board.markSquare(target, "good"); status(`Das war <b>${sq}</b> – gesucht war ${target}.`, "err"); draw(); }
    },
    leave: () => { clearInterval(timer); applySettings(); },
  });
  draw();
  status("Tippe auf <b>Start</b>. Du hast 30 Sekunden.");
  renderControls();
}

// ---------- 2) name squares (voice or buttons) ----------
function nameSquares() {
  const orient = Math.random() < 0.5 ? "w" : "b";
  boardScreen({ title: "Felder ansagen", orientation: orient });
  $("#board-screen").classList.add("trainer");
  hideCoords(true);
  board.setPosition([], { animate: false });
  const ROUNDS = 10;
  let target = null, n = 0, errors = 0, t0 = 0, running = false;
  const draw = () => head(`<div class="t-target">${running ? "Welches Feld?" : "Bereit?"}</div><div class="t-info"><span>${n}/${ROUNDS}</span><span>✖ ${errors}</span></div>`);
  function next() {
    target = randSq(target);
    board.clearMarks();
    board.markSquare(target, "good");
    draw();
    const opts = new Set([target]);
    // close distractors: same file or rank, or mirrored
    while (opts.size < 4) {
      const r = Math.random();
      const s = r < 0.33 ? target[0] + (1 + Math.floor(Math.random() * 8)) : r < 0.66 ? FILES[Math.floor(Math.random() * 8)] + target[1] : FILES[7 - FILES.indexOf(target[0])] + (9 - +target[1]);
      opts.add(s);
    }
    const list = [...opts].sort(() => Math.random() - 0.5);
    setControls(list.map((s) => ({ icon: s, label: "", fn: () => answer(s) })));
  }
  function answer(sq) {
    if (!running) return;
    if (sq === target) {
      n++;
      sound("move");
      if (n >= ROUNDS) return end();
      next();
    } else {
      errors++;
      sound("bad");
      setReadout(`Nicht ${sq}`, `Das markierte Feld ist ${target}`, "err");
      board.markSquare(target, "wrong");
      setTimeout(() => running && board.markSquare(target, "good"), 400);
    }
  }
  function start() {
    n = 0; errors = 0; running = true; t0 = Date.now();
    status(speechSupported ? "Sag den Namen des markierten Feldes – oder tippe die richtige Antwort." : "Tippe die richtige Antwort.");
    next();
    if (speechSupported) startListening(true);
  }
  function end() {
    running = false;
    stopListening();
    const secs = Math.round((Date.now() - t0) / 100) / 10 + errors * 3;
    const rec = best("name") == null || secs < best("name");
    if (rec) { stats.trainer.name = secs; saveStats(); }
    sound("good");
    board.clearMarks();
    draw();
    status(`<b>${secs} Sekunden</b> für ${ROUNDS} Felder (inkl. 3 s Strafe pro Fehler).${rec ? " Neuer Rekord! 🎉" : ` Rekord: ${best("name")} s`}`, "ok");
    setControls([{ icon: "▶", label: "Nochmal", fn: start, accent: true }, { icon: "⇅", label: "Seite wechseln", fn: () => board.setOrientation(board.orientation === "w" ? "b" : "w") }]);
  }
  setController({
    canMove: () => false, dests: () => [], userMove: () => {},
    voiceContinuous: true,
    voice: (alts) => {
      if (!running) return;
      const sq = alts.map(parseSquare).find(Boolean);
      if (!sq) { setReadout("Nicht verstanden", `„${alts[0]}“`, "err"); return; }
      setReadout(sq, `gehört: „${alts[0]}“`, sq === target ? "ok" : "err");
      answer(sq);
    },
    onSquare: () => {},
    leave: () => { stopListening(); applySettings(); },
  });
  draw();
  status("Tippe auf <b>Start</b>. 10 Felder – so schnell du kannst.");
  setControls([{ icon: "▶", label: "Start", fn: start, accent: true }, { icon: "⇅", label: "Seite wechseln", fn: () => board.setOrientation(board.orientation === "w" ? "b" : "w") }]);
  setReadout("Felder ansagen", speechSupported ? "Mikrofon startet mit „Start“" : "Antworten unten antippen");
}

// ---------- 3) say moves ----------
function randomPosition() {
  // a real position from the opening database, with its next move as the task
  const o = OPENINGS[Math.floor(Math.random() * OPENINGS.length)];
  const l = o.lines[Math.floor(Math.random() * o.lines.length)];
  const moves = parseLine(l.moves);
  const k = 2 + Math.floor(Math.random() * Math.max(1, moves.length - 2));
  const c = new Chess();
  for (let i = 0; i < Math.min(k, moves.length - 1); i++) c.move(moves[i].san);
  const target = c.move(moves[Math.min(k, moves.length - 1)].san);
  c.undo();
  return { chess: c, target };
}
function sayMoves() {
  boardScreen({ title: "Züge ansagen", orientation: "w" });
  $("#board-screen").classList.add("trainer");
  const ROUNDS = 10;
  let n = 0, correct = 0, cur = null, running = false, answered = false;
  const draw = () => head(`<div class="t-target small">${running ? "Wie heißt dieser Zug?" : "Bereit?"}</div><div class="t-info"><span>${n}/${ROUNDS}</span><span>✔ ${correct}</span></div>`);
  function next() {
    cur = randomPosition();
    answered = false;
    board.setOrientation(cur.chess.turn());
    renderBoard(cur.chess, null, false);
    board.clearMarks();
    board.arrow(cur.target.from, cur.target.to, "#4a90d9");
    setPlayers("", cur.chess.turn() === "w" ? "Weiß am Zug" : "Schwarz am Zug");
    draw();
    status("Sag den Zug, der mit dem Pfeil gezeigt wird.");
    setControls([{ icon: "👁", label: "Auflösen", fn: () => result(false) }, { icon: "⏭", label: "Weiter", fn: () => result(false) }]);
  }
  async function result(ok) {
    if (answered) return;
    answered = true;
    n++;
    if (ok) correct++;
    const m = cur.target;
    const c = cur.chess;
    c.move(m.san);
    renderBoard(c, m);
    moveSound(m, c);
    sound(ok ? "good" : "bad");
    status(`${ok ? "<b>Richtig!</b>" : "<b>Lösung:</b>"} ${moveToGerman(m)} <small>(Notation: ${sanToGerman(m.san)})</small>`, ok ? "ok" : "err");
    draw();
    await sleep(ok ? 1300 : 2600);
    if (app.S !== ctrl || !running) return;
    if (n >= ROUNDS) return end();
    next();
  }
  function start() { n = 0; correct = 0; running = true; next(); if (speechSupported) startListening(true); }
  function end() {
    running = false;
    stopListening();
    const rec = best("moves") == null || correct > best("moves");
    if (rec) { stats.trainer.moves = correct; saveStats(); }
    draw();
    status(`<b>${correct} von ${ROUNDS}</b> Zügen richtig angesagt.${rec ? " Neuer Rekord! 🎉" : ` Rekord: ${best("moves")}/10`}`, "ok");
    setControls([{ icon: "▶", label: "Nochmal", fn: start, accent: true }]);
  }
  const ctrl = {
    canMove: () => false, dests: () => [], userMove: () => {},
    voiceContinuous: true,
    chess: () => cur?.chess,
    voice: (alts) => {
      if (!running || answered) return;
      const r = matchAlternatives(alts, cur.chess);
      if (r.move) {
        const ok = r.move.from === cur.target.from && r.move.to === cur.target.to;
        setReadout(moveToGerman(r.move, { withCheck: false }), `gehört: „${r.heard}“`, ok ? "ok" : "err");
        if (ok) result(true);
        else { sound("bad"); status(`<b>${moveToGerman(r.move)}</b> ist ein anderer Zug – schau auf den Pfeil.`, "err"); }
      } else if (r.ambiguous) {
        const hit = r.ambiguous.find((m) => m.from === cur.target.from && m.to === cur.target.to);
        setReadout("Genauer bitte", `Welcher ${PIECE_NAME[r.ambiguous[0].piece]}? Sag z. B. „${PIECE_NAME[r.ambiguous[0].piece]} ${(hit || r.ambiguous[0]).from} auf ${r.ambiguous[0].to}“`, "err");
      } else setReadout("Nicht erkannt", r.error, "err");
    },
    leave: () => { stopListening(); },
  };
  setController(ctrl);
  draw();
  board.setPosition(new Chess().board(), { animate: false });
  status("10 Stellungen aus echten Eröffnungen. Ein Pfeil zeigt einen Zug – sag ihn laut.");
  setControls([{ icon: "▶", label: "Start", fn: start, accent: true }]);
  setReadout("Züge ansagen", speechSupported ? "Mikrofon startet mit „Start“" : "Dein Browser unterstützt keine Spracheingabe");
}
