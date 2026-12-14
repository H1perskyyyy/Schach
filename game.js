// Game against a bot.
import {
  Chess, $, store, settings, stats, saveStats, getEngine, sound, moveSound, show, modal, status, setControls,
  sanToGerman, board, setController, legalDests, resolveMove, renderBoard, renderCaptured, setPlayers, renderMoveList,
  setEval, whitePov, replay, chessAt, moveFromUci, boardScreen, sleep, app,
} from "./core.js";
import { botById, botMove, eloUpdate } from "./bots.js";
import { announce, startListening, stopListening, setReadout } from "./voice.js";
import { moveToGerman } from "./speech.js";
import { startAnalysis } from "./analysis.js";

export function startGame(saved, opts = {}) {
  const g = saved || {
    startFen: new Chess().fen(),
    sans: [],
    color: settings.color === "r" ? (Math.random() < 0.5 ? "w" : "b") : settings.color,
    bot: settings.bot,
    hints: settings.hints,
    eval: settings.eval,
    voice: !!opts.voice,
    hintsUsed: 0,
    takebacks: 0,
  };
  const bot = botById(g.bot);
  const { chess, history } = replay(g.startFen, g.sans);
  let view = history.length;
  let thinking = false;
  let over = false;
  const eng = getEngine();
  const storeKey = g.voice ? "voicegame" : "game";

  boardScreen({ title: g.voice ? "🎤 Sprach-Partie" : `${bot.name} · ${bot.elo}`, orientation: g.color, evalbar: g.eval });
  setPlayers(`${bot.av} ${bot.name} (${bot.elo})`, `Du (${stats.elo}${stats.eloGames < 5 ? "?" : ""})`);
  if (g.voice) setReadout("🎤 Sprach-Partie", "Tippe aufs Mikrofon und sag deinen Zug");

  const save = () => { g.sans = history.map((m) => m.san); if (!over) store.set(storeKey, g); };
  const atEnd = () => view === history.length;

  function refresh(animate = true) {
    const c = atEnd() ? chess : chessAt(g.startFen, history, view);
    renderBoard(c, view ? history[view - 1] : null, animate);
    renderCaptured(c, g.color);
    renderMoveList(history, view, [], (i) => { view = i; refresh(false); });
    renderControls();
    if (!over) {
      if (!atEnd()) status(`Ansicht von Zug ${Math.ceil(view / 2)} – <b>▶</b> zur aktuellen Stellung`);
      else if (thinking) status(`${bot.name} denkt nach …`);
      else if (chess.turn() === g.color) status(chess.inCheck() ? "<b>Schach!</b> Du bist am Zug." : "<b>Du bist am Zug</b>" + (g.voice ? " – sag deinen Zug" : ""));
    }
    if (g.eval && atEnd()) updateEval();
  }
  let evalGen = 0;
  async function updateEval() {
    const my = ++evalGen;
    const fen = chess.fen();
    if (chess.isGameOver()) return;
    const r = await eng.search(fen, { depth: 10 });
    const c = new Chess(fen);
    if (r && my === evalGen && r.lines[0]) setEval(whitePov(r.lines[0].score, c), r.lines[0].mate != null ? whitePov(r.lines[0].mate, c) : null, g.color);
  }

  function renderControls() {
    const canUndo = g.hints && !thinking && !over && history.length >= (g.color === "w" ? 1 : 2);
    setControls([
      { icon: "⚑", label: over ? "Neu" : "Aufgeben", fn: over ? () => show("play-setup") : resign },
      { icon: "💡", label: "Tipp", fn: hint, disabled: !g.hints || thinking || over || chess.turn() !== g.color || !atEnd() },
      { icon: "↶", label: "Zurück", fn: takeback, disabled: !canUndo },
      { icon: "◀", label: "", fn: () => { if (view > 0) { view--; refresh(false); } }, disabled: view === 0 },
      { icon: "▶", label: "", fn: () => { if (view < history.length) { view++; refresh(); } }, disabled: atEnd() },
      ...(over ? [{ icon: "🔍", label: "Analyse", fn: analyse, accent: true }] : []),
    ]);
  }
  const analyse = () => startAnalysis({ startFen: g.startFen, sans: history.map((m) => m.san), review: true, color: g.color, botName: bot.name });

  function checkEnd() {
    if (!chess.isGameOver()) return false;
    let title, icon, res;
    if (chess.isCheckmate()) {
      const youWon = chess.turn() !== g.color;
      res = youWon ? "win" : "loss";
      title = youWon ? "Du hast gewonnen!" : "Verloren";
      icon = youWon ? "🏆" : "😔";
    } else { res = "draw"; icon = "🤝"; title = "Remis"; }
    const why = chess.isCheckmate() ? "durch Schachmatt" : chess.isStalemate() ? "durch Patt" : chess.isThreefoldRepetition() ? "durch dreifache Wiederholung" : chess.isInsufficientMaterial() ? "wegen zu wenig Material" : "durch die 50-Züge-Regel";
    finish(res, icon, title, why);
    return true;
  }
  function finish(res, icon, title, why) {
    over = true;
    store.del(storeKey);
    stopListening();
    stats[{ win: "wins", loss: "losses", draw: "draws" }[res]]++;
    const score = { win: 1, draw: 0.5, loss: 0 }[res];
    const rated = g.hintsUsed === 0 && g.takebacks === 0 && history.length >= 6;
    let eloLine = "";
    if (rated) {
      const d = eloUpdate(stats.elo, stats.eloGames, bot.elo, score);
      stats.elo = Math.max(100, stats.elo + d);
      stats.eloGames++;
      eloLine = `<p>Deine Elo: <b>${stats.elo}</b> <span class="rating-delta ${d >= 0 ? "up" : "down"}">(${d >= 0 ? "+" : ""}${d})</span></p>`;
    } else eloLine = `<p class="fine">Nicht gewertet (Tipps/Zurücknehmen benutzt oder zu kurz).</p>`;
    const br = (stats.botResults[bot.id] ||= { w: 0, d: 0, l: 0 });
    br[res[0]]++;
    saveStats();
    sound("end");
    status(`<b>${title}</b> ${why}`, res === "win" ? "ok" : res === "loss" ? "err" : "");
    renderControls();
    setTimeout(() => modal(`<div class="big-result">${icon}</div><h3>${title}</h3><p>${why} gegen ${bot.name} (${bot.elo})</p>${eloLine}
      <button class="primary" data-act="analyse">Partie analysieren</button>
      <button class="secondary" data-act="again">Neue Partie</button>
      <button class="secondary" data-act="home">Zum Menü</button>`, {
      analyse, again: () => show(g.voice ? "learn" : "play-setup"), home: () => show("home"),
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
    const uci = await botMove(eng, chess, bot);
    if (!uci || chess.fen() !== fen || app.S !== ctrl) return;
    const wait = 500 - (Date.now() - t0);
    if (wait > 0) await sleep(wait);
    if (chess.fen() !== fen || app.S !== ctrl) return;
    thinking = false;
    const m = moveFromUci(chess, uci);
    history.push(m);
    view = history.length;
    moveSound(m, chess);
    save();
    refresh();
    if (g.voice || settings.speakMoves && app.S.voiceUsed) {
      setReadout(moveToGerman(m), `${bot.name} hat gezogen`);
      announce(m, `${bot.name}: `);
    }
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
    const m = new Chess(fen).move({ from: r.bestmove.slice(0, 2), to: r.bestmove.slice(2, 4), promotion: r.bestmove[4] });
    status(`Tipp: <b>${sanToGerman(m.san)}</b> – ${moveToGerman(m)}`);
  }
  function takeback() {
    eng.stop();
    thinking = false;
    evalGen++;
    do { chess.undo(); history.pop(); } while (history.length && chess.turn() !== g.color);
    g.takebacks++;
    view = history.length;
    save();
    refresh();
    if (chess.turn() !== g.color) computerMove();
  }

  const myTurn = () => !over && !thinking && atEnd() && chess.turn() === g.color;
  const ctrl = {
    canMove: (sq) => !g.voice && myTurn() && chess.get(sq)?.color === g.color,
    dests: (sq) => legalDests(chess, sq),
    voiceChess: () => (myTurn() ? chess : null),
    chess: () => chess,
    voiceContinuous: g.voice,
    voiceUsed: false,
    userMove: async (from, to, promotion) => {
      if (!myTurn()) return;
      const m = await resolveMove(chess, from, to, promotion);
      if (!m) { refresh(false); return; }
      history.push(m);
      view = history.length;
      moveSound(m, chess);
      save();
      refresh();
      if (!checkEnd()) computerMove();
    },
    leave: () => { eng.stop(); stopListening(); save(); },
  };
  setController(ctrl);
  refresh(false);
  if (g.voice || settings.voiceAuto) startListening(true);
  if (chess.turn() !== g.color && !chess.isGameOver()) computerMove();
}
