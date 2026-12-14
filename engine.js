// Small promise wrapper around the Stockfish web worker (UCI protocol).
export class Engine {
  constructor(url = "engine/stockfish-19-lite-single.js") {
    this.worker = new Worker(url);
    this.queue = Promise.resolve();
    this.onLine = null;
    this.gen = 0;
    this.worker.onmessage = (e) => this.onLine && this.onLine(String(e.data));
    this.ready = this._cmdWait("uci", "uciok").then(() => this._cmdWait("isready", "readyok"));
  }
  _send(c) { this.worker.postMessage(c); }
  _cmdWait(cmd, token) {
    return new Promise((res) => {
      this.onLine = (l) => { if (l.startsWith(token)) { this.onLine = null; res(); } };
      this._send(cmd);
    });
  }
  // Cancel everything pending / running.
  stop() {
    this.gen++;
    this._send("stop");
  }
  /**
   * Search a position.
   * opts: { depth, movetime, multipv, skill, onInfo }
   * resolves { bestmove, lines:[{score, mate, pv}] } (score from side to move, cp) or null if cancelled
   */
  search(fen, opts = {}) {
    const myGen = this.gen;
    const job = async () => {
      await this.ready;
      if (myGen !== this.gen) return null;
      await this._cmdWait("isready", "readyok");
      this._send(`setoption name Skill Level value ${opts.skill ?? 20}`);
      this._send(`setoption name UCI_LimitStrength value ${opts.elo ? "true" : "false"}`);
      if (opts.elo) this._send(`setoption name UCI_Elo value ${opts.elo}`);
      this._send(`setoption name MultiPV value ${opts.multipv ?? 1}`);
      this._send(`position fen ${fen}`);
      return new Promise((res) => {
        const lines = [];
        this.onLine = (l) => {
          if (l.startsWith("info") && l.includes(" pv ")) {
            const m = l.match(/ score (cp|mate) (-?\d+)/);
            if (!m) return;
            const mp = +(l.match(/ multipv (\d+)/) || [0, 1])[1];
            const mate = m[1] === "mate" ? +m[2] : null;
            const score = mate !== null ? (mate > 0 ? 10000 - mate : -10000 - mate) : +m[2];
            const depth = +(l.match(/ depth (\d+)/) || [0, 0])[1];
            lines[mp - 1] = { score, mate, depth, pv: l.split(" pv ")[1].trim().split(" ") };
            if (opts.onInfo && myGen === this.gen) opts.onInfo(lines);
          } else if (l.startsWith("bestmove")) {
            this.onLine = null;
            const bm = l.split(" ")[1];
            res(myGen === this.gen ? { bestmove: bm, lines: lines.filter(Boolean) } : null);
          }
        };
        let go = "go";
        if (opts.depth) go += ` depth ${opts.depth}`;
        if (opts.movetime) go += ` movetime ${opts.movetime}`;
        if (!opts.depth && !opts.movetime) go += " depth 12";
        this._send(go);
      });
    };
    const p = this.queue.then(job, job);
    this.queue = p.catch(() => {});
    return p;
  }
}

// Convert centipawns to winning chance 0..100 (from lichess' formula)
export function winChance(cp) {
  const c = Math.max(-1500, Math.min(1500, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
}
