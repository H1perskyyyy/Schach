// Opening trainer: learn (guided, with explanations) and practice (from memory, bot picks random variations).
import {
  Chess, $, esc, stats, saveStats, settings, sound, moveSound, show, onShow, modal, status, setControls, sanToGerman, board,
  setController, app, legalDests, resolveMove, renderBoard, renderCaptured, setPlayers, renderMoveList, boardScreen, sleep,
} from "./core.js";
import { OPENINGS, parseLine } from "./openings-data.js";
import { moveToGerman } from "./speech.js";
import { setReadout, announce, startListening } from "./voice.js";

const sideName = { w: "Weiß", b: "Schwarz" };

// ---------- list screen ----------
function progress(o) {
  const p = stats.openings[o.id] || {};
  return o.lines.filter((_, i) => (p[i] || 0) >= 1).length;
}
function renderList() {
  const box = $("#opening-list");
  const sec = (side) => `<h3 class="sec">Als ${sideName[side]}</h3>` + OPENINGS.filter((o) => o.side === side).map((o) => {
    const done = progress(o);
    return `<button class="card op" data-op="${o.id}">
      <span class="card-ic"><img src="pieces/${o.side}${o.side === "w" ? "N" : "N"}.svg" alt=""></span>
      <span class="card-tx"><b>${esc(o.name)}</b><small>${o.lines.length} Varianten · ${done ? `${done}/${o.lines.length} gemeistert` : "neu"}</small></span>
      <span class="ring" style="--p:${(done / o.lines.length) * 100}%"></span></button>`;
  }).join("");
  box.innerHTML = sec("w") + sec("b");
  box.querySelectorAll("[data-op]").forEach((b) => (b.onclick = () => openDetail(b.dataset.op)));
}
onShow("openings", renderList);

function openDetail(id) {
  const o = OPENINGS.find((x) => x.id === id);
  const p = stats.openings[o.id] || {};
  $("#op-title").textContent = o.name;
  $("#op-body").innerHTML = `
    <p class="op-desc">${esc(o.desc)}</p>
    <p class="op-meta">Du spielst <b>${sideName[o.side]}</b> · ECO ${o.eco}</p>
    <div class="op-actions">
      <button class="primary" id="op-practice">🎯 Üben – Bot wählt die Varianten</button>
    </div>
    <h3 class="sec">Varianten lernen</h3>
    ${o.lines.map((l, i) => {
      const moves = parseLine(l.moves);
      const st = p[i] || 0;
      return `<button class="card line" data-i="${i}">
        <span class="card-tx"><b>${esc(l.name)}</b><small>${moves.slice(0, 6).map((m, k) => (k % 2 === 0 ? `${k / 2 + 1}.` : "") + sanToGerman(m.san)).join(" ")} …</small></span>
        <span class="stars">${st >= 2 ? "★★" : st >= 1 ? "★☆" : "☆☆"}</span></button>`;
    }).join("")}
    <p class="fine">★ = einmal fehlerfrei geübt · ★★ = mehrfach fehlerfrei</p>`;
  show("opening-detail");
  $("#op-practice").onclick = () => startOpening(o, { mode: "practice" });
  $("#op-body").querySelectorAll(".line").forEach((b) => (b.onclick = () => {
    const i = +b.dataset.i;
    modal(`<h3>${esc(o.lines[i].name)}</h3><p>Wie möchtest du die Variante spielen?</p>
      <button class="primary" data-act="learn">📖 Lernen (mit Pfeilen und Erklärungen)</button>
      <button class="secondary" data-act="test">🧠 Abfragen (aus dem Gedächtnis)</button>`, {
      learn: () => startOpening(o, { mode: "learn", line: i }),
      test: () => startOpening(o, { mode: "test", line: i }),
    });
  }));
}

// ---------- tree of all lines of an opening ----------
function buildTree(o) {
  const root = { kids: new Map(), lines: new Set() };
  o.lines.forEach((l, li) => {
    let node = root;
    node.lines.add(li);
    for (const mv of parseLine(l.moves)) {
      if (!node.kids.has(mv.san)) node.kids.set(mv.san, { kids: new Map(), lines: new Set(), note: mv.note });
      node = node.kids.get(mv.san);
      if (!node.note && mv.note) node.note = mv.note;
      node.lines.add(li);
    }
  });
  return root;
}

// fallback explanation when a move has no note
function autoNote(m, chess) {
  if (m.flags.includes("k") || m.flags.includes("q")) return "Rochade: der König geht in Sicherheit, der Turm kommt ins Spiel.";
  if (m.captured) return `${m.color === "w" ? "Weiß" : "Schwarz"} schlägt zurück bzw. nimmt Material.`;
  if (chess.inCheck()) return "Schach!";
  if (m.piece === "n" || m.piece === "b") return "Entwicklung: eine Leichtfigur kommt ins Spiel.";
  if (m.piece === "p" && "de".includes(m.to[0])) return "Kampf um das Zentrum.";
  if (m.piece === "q") return "Die Dame wird aktiv.";
  if (m.piece === "r") return "Der Turm geht auf eine wichtige Linie.";
  return "";
}

// ---------- the trainer ----------
export function startOpening(o, { mode, line = null }) {
  const tree = buildTree(o);
  const me = o.side;
  const chess = new Chess();
  const history = [];
  let node = tree;
  let activeLine = line; // learn/test: fixed line; practice: decided by bot choices
  let mistakes = 0, busy = false, done = false, lastNote = "";
  const titles = { learn: "Lernen", test: "Abfragen", practice: "Üben" };

  boardScreen({ title: `${o.name} · ${titles[mode]}`, orientation: me });
  setPlayers(sideName[me === "w" ? "b" : "w"], `Du (${sideName[me]})`);
  setReadout(o.name, mode === "learn" ? "Spiele den grünen Pfeil – du kannst auch sprechen" : "Spiele die Buchzüge aus dem Gedächtnis");

  const lineMoves = line !== null ? parseLine(o.lines[line].moves) : null;
  const expectedSans = () => {
    if (lineMoves) { const m = lineMoves[history.length]; return m ? [m.san] : []; }
    return [...node.kids.keys()];
  };

  function refresh(animate = true) {
    renderBoard(chess, history[history.length - 1] || null, animate);
    renderCaptured(chess, me);
    renderMoveList(history, history.length);
    renderControls();
  }
  function showNote(m, note) {
    const who = m.color === me ? "Du" : sideName[m.color];
    lastNote = note || autoNote(m, chess);
    status(`<b>${who}: ${sanToGerman(m.san)}</b> <small>(${moveToGerman(m)})</small>${lastNote ? `<br>${esc(lastNote)}` : ""}`);
  }
  function showGuide() {
    if (done) return;
    board.clearMarks();
    const exp = expectedSans();
    if (!exp.length) return finish();
    if (chess.turn() !== me) return;
    if (mode === "learn") {
      const m = new Chess(chess.fen()).move(exp[0]);
      board.arrow(m.from, m.to);
      const child = node.kids.get(exp[0]);
      $("#status").insertAdjacentHTML("beforeend", `<div class="guide">👉 Spiele <b>${sanToGerman(m.san)}</b> – ${moveToGerman(m)}${child?.note ? `<br><small>${esc(child.note)}</small>` : ""}</div>`);
    } else if (!history.length) status(`<b>Du bist am Zug</b> – welcher Zug gehört zu ${esc(o.name)}?`);
  }
  async function botTurn() {
    if (done) return;
    const exp = expectedSans();
    if (!exp.length) return finish();
    busy = true;
    await sleep(history.length ? 650 : 300);
    if (app.S !== ctrl) return;
    // practice: choose a random continuation, weighted by number of lines behind it
    let san = exp[0];
    if (!lineMoves) {
      const opts = exp.map((s) => ({ s, w: node.kids.get(s).lines.size }));
      let x = Math.random() * opts.reduce((a, b) => a + b.w, 0);
      for (const op of opts) { x -= op.w; if (x <= 0) { san = op.s; break; } }
    }
    const m = chess.move(san);
    node = node.kids.get(san) || { kids: new Map(), lines: new Set() };
    history.push(m);
    moveSound(m, chess);
    refresh();
    showNote(m, node.note);
    if (app.S.voiceUsed) announce(m);
    busy = false;
    if (!expectedSans().length) return finish();
    showGuide();
  }
  async function wrong(m) {
    mistakes++;
    sound("bad");
    board.markSquare(m.to, "wrong");
    const exp = expectedSans();
    const tmp = new Chess(chess.fen()); tmp.undo();
    const right = exp.map((s) => sanToGerman(s)).join(" oder ");
    status(`<b>${sanToGerman(m.san)} ist hier nicht der Buchzug.</b> Versuch es nochmal!`, "err");
    busy = true;
    await sleep(900);
    if (app.S !== ctrl) return;
    chess.undo();
    refresh();
    busy = false;
    if (mistakes >= 2 || mode === "learn") {
      const g = new Chess(chess.fen()).move(exp[0]);
      board.arrow(g.from, g.to, "#d8c04a");
      status(`Richtig wäre <b>${right}</b> – ${moveToGerman(g)}${node.kids.get(exp[0])?.note ? `<br><small>${esc(node.kids.get(exp[0]).note)}</small>` : ""}`);
    }
  }
  function finish() {
    if (done) return;
    done = true;
    board.clearMarks();
    // which line did we complete?
    const completed = [...node.lines];
    const li = activeLine ?? completed[0];
    const p = (stats.openings[o.id] ||= {});
    const clean = mistakes === 0 && mode !== "learn";
    if (clean) p[li] = (p[li] || 0) + 1;
    else if (mode === "learn") p[li] = Math.max(p[li] || 0, 0);
    saveStats();
    sound("good");
    const lineName = o.lines[li]?.name || "";
    status(`<b>${clean ? "Perfekt! 🎉" : "Geschafft!"}</b> Variante „${esc(lineName)}“ ${mode === "learn" ? "gelernt" : mistakes ? `mit ${mistakes} Fehler${mistakes > 1 ? "n" : ""}` : "fehlerfrei"}.${lastNote ? `<br><small>${esc(lastNote)}</small>` : ""}`, "ok");
    renderControls();
  }

  function renderControls() {
    setControls(done ? [
      { icon: "↻", label: "Nochmal", fn: () => startOpening(o, { mode, line }) },
      ...(mode === "learn" ? [{ icon: "🧠", label: "Abfragen", fn: () => startOpening(o, { mode: "test", line }), accent: true }] : []),
      { icon: "🎯", label: "Üben", fn: () => startOpening(o, { mode: "practice" }), accent: mode !== "learn" },
      { icon: "📚", label: "Übersicht", fn: () => openDetail(o.id) },
    ] : [
      { icon: "💡", label: "Tipp", fn: tip, disabled: chess.turn() !== me },
      { icon: "📖", label: "Erklärung", fn: () => modal(`<h3>${esc(o.name)}</h3><p>${esc(o.desc)}</p>${lastNote ? `<p><b>Letzter Zug:</b> ${esc(lastNote)}</p>` : ""}<button class="primary" data-act="ok">Weiter</button>`) },
      { icon: "📚", label: "Übersicht", fn: () => openDetail(o.id) },
    ]);
  }
  function tip() {
    const exp = expectedSans();
    if (!exp.length) return;
    mistakes++;
    const m = new Chess(chess.fen()).move(exp[0]);
    board.clearMarks();
    board.arrow(m.from, m.to, "#d8c04a");
    status(`Tipp: <b>${sanToGerman(m.san)}</b> – ${moveToGerman(m)}`);
  }

  const myTurn = () => !done && !busy && chess.turn() === me;
  const ctrl = {
    canMove: (sq) => myTurn() && chess.get(sq)?.color === me,
    dests: (sq) => legalDests(chess, sq),
    voiceChess: () => (myTurn() ? chess : null),
    chess: () => chess,
    userMove: async (from, to, promotion) => {
      if (!myTurn()) return;
      const m = await resolveMove(chess, from, to, promotion);
      if (!m) { refresh(false); return; }
      renderBoard(chess, m);
      moveSound(m, chess);
      const exp = expectedSans();
      if (!exp.includes(m.san)) return wrong(m);
      node = node.kids.get(m.san) || { kids: new Map(), lines: new Set() };
      history.push(m);
      refresh();
      board.markSquare(m.to, "good");
      showNote(m, node.note);
      if (!expectedSans().length) return finish();
      botTurn();
    },
    leave: () => {},
  };
  setController(ctrl);
  refresh(false);
  status(mode === "learn" ? `<b>${esc(o.lines[line].name)}</b> – folge den Pfeilen.` : mode === "test" ? `<b>${esc(o.lines[line].name)}</b> – spiele die Züge aus dem Gedächtnis.` : `<b>${esc(o.name)}</b> – der Bot wählt zufällige Varianten.`);
  if (settings.voiceAuto) startListening(true);
  if (chess.turn() !== me) botTurn(); else setTimeout(showGuide, 50);
}
