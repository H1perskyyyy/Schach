// German voice input for chess moves: speech recognition, move parser, speech output.

const NUM = { eins: 1, ein: 1, one: 1, zwei: 2, zwo: 2, two: 2, to: 2, drei: 3, three: 3, vier: 4, four: 4, for: 4, fünf: 5, fuenf: 5, five: 5,
  sechs: 6, six: 6, sex: 6, sieben: 7, seven: 7, acht: 8, eight: 8 };
const LET = { a: "a", ah: "a", aa: "a", b: "b", be: "b", bee: "b", beh: "b", c: "c", ce: "c", cee: "c", ceh: "c", zeh: "c", ze: "c", tse: "c", see: "c",
  d: "d", de: "d", dee: "d", deh: "d", e: "e", eh: "e", ee: "e", ehe: "e", f: "f", ef: "f", eff: "f", g: "g", ge: "g", gee: "g", geh: "g", h: "h", ha: "h", hah: "h", haa: "h" };
const PIECE = {
  könig: "k", koenig: "k", king: "k", könige: "k",
  dame: "q", damen: "q", königin: "q", queen: "q", lady: "q",
  turm: "r", türme: "r", turms: "r", rook: "r", tower: "r",
  läufer: "b", laeufer: "b", läufers: "b", leufer: "b", läuferin: "b", bishop: "b",
  springer: "n", springers: "n", pferd: "n", pferdchen: "n", rössel: "n", rössl: "n", knight: "n", horse: "n", spring: "n",
  bauer: "p", bauern: "p", bauers: "p", pawn: "p",
};
const CAPTURE = new Set(["nimmt", "schlägt", "schlaegt", "schlägst", "nehme", "schlage", "nimm", "schlag", "takes", "take", "x", "mal", "kills", "frisst"]);
export const PIECE_NAME = { k: "König", q: "Dame", r: "Turm", b: "Läufer", n: "Springer", p: "Bauer" };
const PIECE_ACC = { k: "König", q: "Dame", r: "Turm", b: "Läufer", n: "Springer", p: "Bauern" };

function tokenize(text) {
  let t = text.toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/(\d)/g, " $1 ")
    .replace(/[.,;:!?'"()\-–—=+#/]/g, " ");
  // split glued letter+digit like "e4" (already spaced) and "ef3"
  const raw = t.split(/\s+/).filter(Boolean);
  const out = [];
  for (let w of raw) {
    w = w.replace(/ss/g, "ß");
    if (NUM[w] !== undefined) { out.push({ k: "num", v: NUM[w] }); continue; }
    if (/^[1-8]$/.test(w)) { out.push({ k: "num", v: +w }); continue; }
    if (PIECE[w]) { out.push({ k: "piece", v: PIECE[w] }); continue; }
    if (CAPTURE.has(w)) { out.push({ k: "cap" }); continue; }
    if (/^rochade|^rochiere|^castle/.test(w)) { out.push({ k: "castle" }); continue; }
    if (/^(kurz|kleine?|königsseite|kingside|short)/.test(w)) { out.push({ k: "short" }); continue; }
    if (/^(lang|grosse?|große?|damenseite|queenside|long)/.test(w)) { out.push({ k: "long" }); continue; }
    if (/^(umwandl|wandle|wird|promot)/.test(w)) { out.push({ k: "promo" }); continue; }
    if (LET[w]) { out.push({ k: "let", v: LET[w] }); continue; }
    // German short notation heard as a word: "sf" (Springer f), "lb", "dh", "tc", "kg"
    const SH = { s: "n", l: "b", d: "q", t: "r", k: "k" };
    if (/^[sldtk][a-h]$/.test(w)) { out.push({ k: "piece", v: SH[w[0]] }, { k: "let", v: w[1] }); continue; }
    // "e4"-like token that survived (e.g. "ef" + digit handled by spacing)
    out.push({ k: "word", v: w });
  }
  return out;
}

/** Parse a spoken sentence into structured parts. */
export function parseSpeech(text) {
  const tk = tokenize(text);
  const r = { piece: null, squares: [], capture: false, captured: null, promo: null, castle: null, fileHint: null };
  let seenCap = false;
  for (let i = 0; i < tk.length; i++) {
    const t = tk[i];
    if (t.k === "let" && tk[i + 1]?.k === "num") {
      r.squares.push(t.v + tk[i + 1].v);
      i++;
      continue;
    }
    if (t.k === "let") { if (!r.squares.length) r.fileHint = t.v; continue; }
    if (t.k === "cap") { r.capture = true; seenCap = true; continue; }
    if (t.k === "castle") { r.castle = r.castle || "any"; continue; }
    if (t.k === "short") { if (r.castle || tk.some((x) => x.k === "castle")) r.castle = "short"; continue; }
    if (t.k === "long") { if (r.castle || tk.some((x) => x.k === "castle")) r.castle = "long"; continue; }
    if (t.k === "promo") { r.promoNext = true; continue; }
    if (t.k === "piece") {
      if (r.promoNext || r.squares.length) r.promo = t.v;
      else if (seenCap) r.captured = t.v;
      else if (!r.piece) r.piece = t.v;
      else r.captured = t.v;
    }
  }
  delete r.promoNext;
  return r;
}

/**
 * Find the legal move meant by a spoken sentence.
 * returns { move } | { error } | { ambiguous: [moves] }
 */
export function matchMove(text, chess) {
  const p = parseSpeech(text);
  const legal = chess.moves({ verbose: true });
  if (p.castle) {
    let c = legal.filter((m) => m.flags.includes("k") || m.flags.includes("q"));
    if (p.castle === "short") c = c.filter((m) => m.flags.includes("k"));
    if (p.castle === "long") c = c.filter((m) => m.flags.includes("q"));
    if (c.length === 1) return { move: c[0], parsed: p };
    if (!c.length) return { error: "Rochade ist gerade nicht möglich." };
    return { error: "Kurze oder lange Rochade?" };
  }
  if (!p.squares.length && !p.piece) return { error: `Nicht verstanden: „${text}“` };
  let c = legal;
  const to = p.squares[p.squares.length - 1];
  const from = p.squares.length >= 2 ? p.squares[0] : null;
  if (to) c = c.filter((m) => m.to === to);
  if (from) c = c.filter((m) => m.from === from);
  if (p.fileHint && !from) c = c.filter((m) => m.from[0] === p.fileHint);
  if (p.piece) {
    const withPiece = c.filter((m) => m.piece === p.piece);
    // "Springer F3" could also be heard with a wrong piece – keep strict
    c = withPiece;
  }
  if (p.captured) c = c.filter((m) => m.captured === p.captured);
  else if (p.capture) c = c.filter((m) => m.captured);
  if (p.promo) c = c.filter((m) => m.promotion === p.promo);
  else if (c.some((m) => m.promotion)) c = c.filter((m) => !m.promotion || m.promotion === "q");
  // like written notation: "e4" without a piece means a pawn move if there is one
  if (!p.piece && c.length > 1) {
    const pawns = c.filter((m) => m.piece === "p");
    if (pawns.length) c = pawns;
  }
  if (c.length === 1) return { move: c[0], parsed: p };
  if (c.length > 1) return { ambiguous: c, parsed: p };
  // explain why it failed
  const what = p.piece ? `${PIECE_NAME[p.piece]} ` : "";
  if (to) return { error: `${what}${p.capture ? "nimmt auf " : "auf "}${to} ist kein erlaubter Zug.` };
  return { error: `Nicht verstanden: „${text}“` };
}

/** Try several recognizer alternatives, return the first that gives a unique move. */
export function matchAlternatives(alts, chess) {
  let firstErr = null, amb = null;
  for (const a of alts) {
    const r = matchMove(a, chess);
    if (r.move) return { ...r, heard: a };
    if (r.ambiguous && !amb) amb = { ...r, heard: a };
    if (!firstErr) firstErr = { ...r, heard: a };
  }
  return amb || firstErr || { error: "Nichts verstanden." };
}

/** Find a square in spoken text ("e vier", "E4", "ha acht"). */
export function parseSquare(text) {
  const p = parseSpeech(text);
  return p.squares[0] || null;
}

/** German description of a chess.js verbose move, e.g. "Springer nimmt Läufer auf f3". */
export function moveToGerman(m, { withCheck = true } = {}) {
  let s;
  if (m.flags.includes("k")) s = "Kurze Rochade";
  else if (m.flags.includes("q")) s = "Lange Rochade";
  else {
    const who = m.piece === "p" ? (m.captured ? `${m.from[0]}-Bauer` : "Bauer") : PIECE_NAME[m.piece];
    s = m.captured ? `${who} nimmt ${m.flags.includes("e") ? "Bauern" : PIECE_ACC[m.captured]} auf ${m.to}` : `${who} auf ${m.to}`;
    if (m.promotion) s += `, Umwandlung in ${PIECE_NAME[m.promotion]}`;
  }
  if (withCheck) {
    if (m.san.includes("#")) s += ", Schachmatt";
    else if (m.san.includes("+")) s += ", Schach";
  }
  return s;
}

// ---------- recognizer ----------
const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export const speechSupported = !!SR;

export class Listener {
  constructor() { this.rec = null; this.active = false; this.keep = false; }
  /**
   * opts: { continuous, onPartial(text), onResult(alternatives[]), onState(listening:boolean), onError(msg) }
   */
  start(opts) {
    if (!SR) { opts.onError?.("Spracheingabe wird von diesem Browser nicht unterstützt."); return; }
    this.stop();
    this.opts = opts;
    this.keep = !!opts.continuous;
    this._run();
  }
  _run() {
    const rec = new SR();
    this.rec = rec;
    rec.lang = "de-DE";
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.continuous = false;
    rec.onstart = () => { this.active = true; this.opts.onState?.(true); };
    rec.onresult = (e) => {
      const res = e.results[e.results.length - 1];
      if (!res.isFinal) { this.opts.onPartial?.(res[0].transcript); return; }
      const alts = [];
      for (let i = 0; i < res.length; i++) alts.push(res[i].transcript.trim());
      this.opts.onResult?.(alts);
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      this.keep = false;
      const msg = {
        "not-allowed": "Mikrofon-Zugriff wurde verweigert. Bitte in den Browser-Einstellungen erlauben.",
        "service-not-allowed": "Spracheingabe ist hier nicht erlaubt. Auf dem iPhone: App in Safari öffnen.",
        network: "Spracheingabe braucht eine Internetverbindung.",
        "audio-capture": "Kein Mikrofon gefunden.",
      }[e.error] || "Spracheingabe-Fehler: " + e.error;
      this.opts.onError?.(msg);
    };
    rec.onend = () => {
      this.active = false;
      if (this.keep && this.rec === rec) { setTimeout(() => this.keep && this.rec === rec && this._run(), 150); return; }
      this.opts.onState?.(false);
    };
    try { rec.start(); } catch (err) { this.opts.onError?.("Spracheingabe konnte nicht starten."); }
  }
  stop() {
    this.keep = false;
    if (this.rec) { const r = this.rec; this.rec = null; try { r.abort(); } catch {} }
    if (this.active) { this.active = false; this.opts?.onState?.(false); }
  }
  pause() { this.keep = false; if (this.rec) try { this.rec.abort(); } catch {} }
}

// ---------- speech output ----------
let deVoice = null;
function pickVoice() {
  const vs = globalThis.speechSynthesis?.getVoices() || [];
  deVoice = vs.find((v) => v.lang === "de-DE" && /google|anna|helena|katja/i.test(v.name)) || vs.find((v) => v.lang?.startsWith("de")) || null;
}
if (globalThis.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

export function speak(text) {
  return new Promise((res) => {
    if (!globalThis.speechSynthesis) return res();
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/\b([a-h])([1-8])\b/g, "$1 $2"));
      u.lang = "de-DE";
      if (deVoice) u.voice = deVoice;
      u.rate = 1.05;
      u.onend = u.onerror = () => res();
      speechSynthesis.speak(u);
      setTimeout(res, 6000);
    } catch { res(); }
  });
}
