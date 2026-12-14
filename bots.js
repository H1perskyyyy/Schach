// Computer opponents with an approximate Elo rating.
// Below 1400 the engine's own strength limit doesn't go low enough, so weaker bots
// pick from several candidate moves and sometimes make a random move.
export const BOTS = [
  { id: "bruno", name: "Bruno", elo: 400, av: "🐣", desc: "Kennt die Regeln – meistens.", rnd: 0.35, depth: 2, temp: 320 },
  { id: "mila", name: "Mila", elo: 600, av: "🐢", desc: "Lässt gern mal Figuren stehen.", rnd: 0.22, depth: 3, temp: 220 },
  { id: "theo", name: "Theo", elo: 800, av: "🦊", desc: "Greift an, vergisst aber die Abwehr.", rnd: 0.13, depth: 4, temp: 140 },
  { id: "lea", name: "Lea", elo: 1000, av: "🐱", desc: "Solide, aber übersieht Taktiken.", rnd: 0.07, depth: 5, temp: 80 },
  { id: "finn", name: "Finn", elo: 1200, av: "🦉", desc: "Spielt Eröffnungen schon ordentlich.", rnd: 0.035, depth: 7, temp: 45 },
  { id: "nora", name: "Nora", elo: 1400, av: "🐺", desc: "Vereinsspielerin mit gutem Blick.", uci: 1400 },
  { id: "leon", name: "Leon", elo: 1600, av: "🦅", desc: "Bestraft grobe Fehler sofort.", uci: 1600 },
  { id: "clara", name: "Clara", elo: 1800, av: "🐯", desc: "Starke Taktikerin.", uci: 1800 },
  { id: "viktor", name: "Viktor", elo: 2000, av: "🦁", desc: "Positionell sehr sauber.", uci: 2000 },
  { id: "irina", name: "Irina", elo: 2200, av: "🐉", desc: "Meisterniveau.", uci: 2200 },
  { id: "orlov", name: "Orlov", elo: 2500, av: "👑", desc: "Großmeister-Stärke.", uci: 2500 },
  { id: "max", name: "Stockfish", elo: 3000, av: "🤖", desc: "Volle Stärke. Viel Glück!", full: true },
];
export const botById = (id) => BOTS.find((b) => b.id === id) || BOTS[2];

/** Returns a UCI move string for the bot, or null if the search was cancelled. */
export async function botMove(engine, chess, bot) {
  const fen = chess.fen();
  if (bot.full) return (await engine.search(fen, { movetime: 1500 }))?.bestmove ?? null;
  if (bot.uci) return (await engine.search(fen, { elo: bot.uci, movetime: 300 + (bot.elo - 1400) / 2 }))?.bestmove ?? null;
  const legal = chess.moves({ verbose: true });
  const uci = (m) => m.from + m.to + (m.promotion || "");
  if (Math.random() < bot.rnd) {
    const caps = legal.filter((m) => m.captured);
    const pool = caps.length && Math.random() < 0.5 ? caps : legal;
    await new Promise((r) => setTimeout(r, 200));
    return uci(pool[Math.floor(Math.random() * pool.length)]);
  }
  const r = await engine.search(fen, { depth: bot.depth, multipv: 6 });
  if (!r) return null;
  const lines = r.lines.filter((l) => l.pv?.length);
  if (!lines.length) return r.bestmove;
  const best = lines[0].score;
  const w = lines.map((l) => Math.exp(-(best - l.score) / bot.temp));
  let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lines.length; i++) { x -= w[i]; if (x <= 0) return lines[i].pv[0]; }
  return lines[0].pv[0];
}

/** Elo update for the player after a game against a bot. score: 1 win, 0.5 draw, 0 loss */
export function eloUpdate(player, games, botElo, score) {
  const exp = 1 / (1 + Math.pow(10, (botElo - player) / 400));
  const k = games < 10 ? 48 : games < 30 ? 32 : 20;
  return Math.round(k * (score - exp));
}
