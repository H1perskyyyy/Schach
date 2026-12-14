// Microphone button + square readout under the board.
import { $, app, board, boardHooks, toast, sound, settings } from "./core.js";
import { Listener, matchAlternatives, speechSupported, moveToGerman, PIECE_NAME, speak } from "./speech.js";

const listener = new Listener();
const mic = $("#mic");
const readout = $("#readout");

export function setReadout(main, sub = "", cls = "") {
  readout.className = "readout " + cls;
  readout.innerHTML = `<b>${main}</b>${sub ? `<small>${sub}</small>` : ""}`;
}

// show which square was touched – helps learning the coordinates
boardHooks.onSquare = (sq) => {
  const c = app.S.voiceChess?.() || app.S.chess?.();
  const p = c?.get(sq);
  setReadout(sq, p ? `${p.color === "w" ? "weißer" : "schwarzer"} ${PIECE_NAME[p.type]}` : "leeres Feld");
};
boardHooks.onUserMarks = (has) => $("#tool-clear").classList.toggle("hidden", !has);

function handleResult(alts) {
  if (app.S.voice) return app.S.voice(alts);
  const chess = app.S.voiceChess?.();
  if (!chess) { setReadout("…", `„${alts[0]}“ – du bist gerade nicht am Zug`, "err"); return; }
  const r = matchAlternatives(alts, chess);
  if (r.move) {
    setReadout(moveToGerman(r.move, { withCheck: false }), `gehört: „${r.heard}“`, "ok");
    app.S.voiceUsed = true;
    app.S.userMove(r.move.from, r.move.to, r.move.promotion || undefined);
  } else if (r.ambiguous) {
    const opts = r.ambiguous.map((m) => `${PIECE_NAME[m.piece]} ${m.from}`).join(" oder ");
    setReadout("Welche Figur?", `${opts} – sag z. B. „${PIECE_NAME[r.ambiguous[0].piece]} ${r.ambiguous[0].from} auf ${r.ambiguous[0].to}“`, "err");
    sound("bad");
  } else {
    setReadout("Nicht erkannt", `${r.error}${r.heard && !r.error.includes(r.heard) ? ` (gehört: „${r.heard}“)` : ""}`, "err");
    sound("bad");
  }
}

let wantContinuous = false;
export function startListening(continuous = false) {
  if (!speechSupported) {
    modal_noSpeech();
    return;
  }
  wantContinuous = continuous;
  listener.start({
    continuous,
    onState: (on) => mic.classList.toggle("on", on || wantContinuous && listener.keep),
    onPartial: (t) => setReadout("🎤 …", `„${t}“`),
    onResult: handleResult,
    onError: (msg) => { wantContinuous = false; mic.classList.remove("on"); toast(msg); setReadout("Mikrofon", msg, "err"); },
  });
  setReadout("🎤 Ich höre zu …", "Sag z. B. „e4“ oder „Springer nimmt Läufer auf f3“ – nochmal tippen zum Ausschalten");
}
export function stopListening() {
  wantContinuous = false;
  listener.stop();
  mic.classList.remove("on");
}
export const isListening = () => mic.classList.contains("on");

function modal_noSpeech() {
  toast("Dein Browser unterstützt keine Spracheingabe. Nutze Chrome (Android) oder Safari (iPhone).");
}

mic.addEventListener("click", () => {
  if (isListening()) { stopListening(); setReadout("Mikrofon aus"); return; }
  startListening(true);
});

/** Read a move aloud (for bot moves), pausing recognition so it doesn't hear itself. */
export async function announce(m, prefix = "") {
  if (!settings.speakMoves) return;
  const wasOn = isListening() && wantContinuous;
  if (wasOn) listener.pause();
  await speak(prefix + moveToGerman(m));
  if (wasOn && wantContinuous) startListening(true);
}
export { speak };
