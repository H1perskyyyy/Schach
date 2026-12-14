// Touch-friendly chess board: tap-to-move and drag-and-drop, animated pieces.
const FILES = "abcdefgh";

export class Board {
  constructor(el, opts) {
    this.el = el;
    this.opts = opts; // { canMove(sq):bool, dests(sq):[{to,captured}], onMove(from,to) }
    this.orientation = "w";
    this.pieces = new Map(); // sq -> {el, code}
    this.selected = null;
    this.showDests = true;
    this.squares = {};
    this._build();
    this._bindInput();
  }

  _build() {
    this.el.innerHTML = "";
    this.squares = {};
    for (let i = 0; i < 64; i++) {
      const d = document.createElement("div");
      this.el.appendChild(d);
    }
    this.arrowSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this.arrowSvg.setAttribute("class", "arrows");
    this.arrowSvg.setAttribute("viewBox", "0 0 8 8");
    this.el.appendChild(this.arrowSvg);
    this.userSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this.userSvg.setAttribute("class", "arrows user");
    this.userSvg.setAttribute("viewBox", "0 0 8 8");
    this.el.appendChild(this.userSvg);
    this.userArrows = new Set();
    this.userCircles = new Set();
    this.drawMode = false;
    this._layoutSquares();
  }

  _layoutSquares() {
    const cells = [...this.el.children].filter((c) => c.tagName === "DIV" && !c.classList.contains("pc") && !c.classList.contains("badge"));
    this.squares = {};
    cells.forEach((d, i) => {
      const r = Math.floor(i / 8), c = i % 8;
      const file = this.orientation === "w" ? c : 7 - c;
      const rank = this.orientation === "w" ? 7 - r : r;
      const sq = FILES[file] + (rank + 1);
      d.className = "sq " + ((file + rank) % 2 ? "l" : "d");
      d.dataset.sq = sq;
      d.innerHTML = "";
      d.insertAdjacentHTML("beforeend", `<span class="nm">${sq}</span>`);
      if (c === 0) d.insertAdjacentHTML("beforeend", `<span class="coord r">${rank + 1}</span>`);
      if (r === 7) d.insertAdjacentHTML("beforeend", `<span class="coord f">${FILES[file]}</span>`);
      this.squares[sq] = d;
    });
  }

  _xy(sq) {
    const f = FILES.indexOf(sq[0]), r = +sq[1] - 1;
    return this.orientation === "w" ? [f, 7 - r] : [7 - f, r];
  }

  _place(el, sq) {
    const [x, y] = this._xy(sq);
    el.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
  }

  setOrientation(o) {
    if (o === this.orientation) return;
    this.orientation = o;
    this._layoutSquares();
    for (const [sq, p] of this.pieces) { p.el.style.transition = "none"; this._place(p.el, sq); }
    requestAnimationFrame(() => this.pieces.forEach((p) => (p.el.style.transition = "")));
    this._restyle();
    this._drawUser();
  }

  // position: chess.js board() array
  setPosition(boardArr, { lastMove = null, check = null, animate = true } = {}) {
    const next = new Map();
    for (const row of boardArr) for (const p of row) if (p) next.set(p.square, p.color + p.type.toUpperCase());
    const old = this.pieces;
    const result = new Map();
    const unusedOld = new Map(old);
    // keep unchanged
    for (const [sq, code] of next) {
      const o = old.get(sq);
      if (o && o.code === code) { this._place(o.el, sq); result.set(sq, o); unusedOld.delete(sq); }
    }
    // move pieces
    for (const [sq, code] of next) {
      if (result.has(sq)) continue;
      let best = null, bestD = 99;
      for (const [osq, o] of unusedOld) {
        if (o.code !== code) continue;
        const d = Math.abs(osq.charCodeAt(0) - sq.charCodeAt(0)) + Math.abs(+osq[1] - +sq[1]);
        if (d < bestD) { bestD = d; best = osq; }
      }
      if (best) {
        const o = unusedOld.get(best);
        unusedOld.delete(best);
        if (!animate) o.el.style.transition = "none";
        this._place(o.el, sq);
        if (!animate) requestAnimationFrame(() => (o.el.style.transition = ""));
        result.set(sq, o);
      } else {
        const el = document.createElement("div");
        el.className = "pc";
        el.style.backgroundImage = `url(pieces/${code}.svg)`;
        el.style.transition = "none";
        this._place(el, sq);
        this.el.appendChild(el);
        requestAnimationFrame(() => (el.style.transition = ""));
        result.set(sq, { el, code });
      }
    }
    for (const [, o] of unusedOld) {
      o.el.classList.add("fade");
      setTimeout(() => o.el.remove(), 160);
    }
    this.pieces = result;
    this.lastMove = lastMove;
    this.check = check;
    this.selected = null;
    this.clearMarks();
    this.clearUser();
    this._restyle();
  }

  // ----- user drawings (arrows & circles for thinking) -----
  clearUser() { this.userArrows.clear(); this.userCircles.clear(); this._drawUser(); }
  get hasUserMarks() { return this.userArrows.size + this.userCircles.size > 0; }
  _drawUser(preview) {
    const svg = this.userSvg;
    svg.innerHTML = "";
    const col = "#f0a020";
    for (const sq of this.userCircles) {
      const [x, y] = this._xy(sq);
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", x + .5); c.setAttribute("cy", y + .5); c.setAttribute("r", .44);
      c.setAttribute("fill", "none"); c.setAttribute("stroke", col); c.setAttribute("stroke-width", ".08"); c.setAttribute("opacity", ".9");
      svg.appendChild(c);
    }
    const list = [...this.userArrows].map((a) => a.split("-"));
    if (preview && preview[0] !== preview[1]) list.push(preview);
    for (const [f, t] of list) this._arrowInto(svg, f, t, col);
    this.opts.onUserMarks?.(this.hasUserMarks);
  }

  _restyle() {
    for (const [sq, d] of Object.entries(this.squares)) {
      d.classList.remove("last", "sel", "dest", "cap", "check", "over");
      if (this.lastMove && (this.lastMove.from === sq || this.lastMove.to === sq)) d.classList.add("last");
      if (this.check === sq) d.classList.add("check");
    }
    if (this.selected) {
      this.squares[this.selected].classList.add("sel");
      if (this.showDests) for (const m of this.opts.dests(this.selected)) {
        const d = this.squares[m.to];
        d.classList.add("dest");
        if (m.captured) d.classList.add("cap");
      }
    }
  }

  select(sq) { this.selected = sq; this._restyle(); }

  // ----- marks: arrows, colored squares, badges -----
  clearMarks() {
    this.arrowSvg.innerHTML = "";
    this.el.querySelectorAll(".badge").forEach((b) => b.remove());
    Object.values(this.squares).forEach((d) => d.classList.remove("good", "wrong"));
  }
  arrow(from, to, color = "#7fb04a") { this._arrowInto(this.arrowSvg, from, to, color); }
  _arrowInto(svgEl, from, to, color) {
    const [x1, y1] = this._xy(from), [x2, y2] = this._xy(to);
    const ax = x1 + .5, ay = y1 + .5, bx = x2 + .5, by = y2 + .5;
    const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
    const ex = bx - ux * .32, ey = by - uy * .32;
    const ns = "http://www.w3.org/2000/svg";
    const id = "ah" + color.replace(/\W/g, "");
    if (!svgEl.querySelector("#" + id)) {
      const defs = document.createElementNS(ns, "defs");
      defs.innerHTML = `<marker id="${id}" orient="auto" markerWidth="4" markerHeight="4" refX="2.05" refY="2"><path d="M0,0 V4 L3,2 Z" fill="${color}"/></marker>`;
      svgEl.appendChild(defs);
    }
    const l = document.createElementNS(ns, "line");
    l.setAttribute("x1", ax); l.setAttribute("y1", ay); l.setAttribute("x2", ex); l.setAttribute("y2", ey);
    l.setAttribute("stroke", color); l.setAttribute("stroke-width", ".16"); l.setAttribute("stroke-linecap", "round");
    l.setAttribute("opacity", ".85"); l.setAttribute("marker-end", `url(#${id})`);
    svgEl.appendChild(l);
  }
  markSquare(sq, cls) { this.squares[sq]?.classList.add(cls); }
  badge(sq, text, color) {
    const [x, y] = this._xy(sq);
    const b = document.createElement("div");
    b.className = "badge";
    b.textContent = text;
    b.style.background = color;
    b.style.left = `${(x + 1) * 12.5 - 2}%`;
    b.style.top = `${y * 12.5 - 2}%`;
    this.el.appendChild(b);
  }

  // ----- input -----
  _sqFromPoint(x, y) {
    const r = this.el.getBoundingClientRect();
    const cx = Math.floor(((x - r.left) / r.width) * 8), cy = Math.floor(((y - r.top) / r.height) * 8);
    if (cx < 0 || cx > 7 || cy < 0 || cy > 7) return null;
    const file = this.orientation === "w" ? cx : 7 - cx, rank = this.orientation === "w" ? 7 - cy : cy;
    return FILES[file] + (rank + 1);
  }

  _bindInput() {
    let drag = null, draw = null;
    this.el.addEventListener("contextmenu", (e) => e.preventDefault());
    this.el.addEventListener("pointerdown", (e) => {
      const sq = this._sqFromPoint(e.clientX, e.clientY);
      if (!sq) return;
      e.preventDefault();
      this.opts.onSquare?.(sq);
      if (this.drawMode || e.button === 2) {
        draw = { from: sq, to: sq };
        this.el.setPointerCapture(e.pointerId);
        return;
      }
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (this.hasUserMarks && e.pointerType === "mouse") this.clearUser();
      // tap-to-move target
      if (this.selected && this.selected !== sq && this.opts.dests(this.selected).some((m) => m.to === sq)) {
        const from = this.selected;
        this.selected = null; this._restyle();
        this.opts.onMove(from, sq);
        return;
      }
      if (this.pieces.has(sq) && this.opts.canMove(sq)) {
        const wasSelected = this.selected === sq;
        this.select(sq);
        const p = this.pieces.get(sq);
        const r = this.el.getBoundingClientRect();
        drag = { from: sq, el: p.el, sx: e.clientX, sy: e.clientY, moved: false, wasSelected, r, pid: e.pointerId };
        this.el.setPointerCapture(e.pointerId);
      } else {
        this.selected = null; this._restyle();
      }
    });
    this.el.addEventListener("pointermove", (e) => {
      if (draw) {
        const sq = this._sqFromPoint(e.clientX, e.clientY);
        if (sq && sq !== draw.to) { draw.to = sq; this._drawUser([draw.from, draw.to]); this.opts.onSquare?.(sq); }
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      const size = drag.r.width / 8;
      const x = (e.clientX - drag.r.left) / size - 0.5, y = (e.clientY - drag.r.top) / size - 0.5 - (e.pointerType === "touch" ? 0.35 : 0);
      drag.el.classList.add("drag");
      drag.el.style.transform = `translate(${x * 100}%, ${y * 100}%) scale(${e.pointerType === "touch" ? 1.25 : 1.05})`;
      const over = this._sqFromPoint(e.clientX, e.clientY - (e.pointerType === "touch" ? size * .35 : 0));
      Object.values(this.squares).forEach((d) => d.classList.remove("over"));
      if (over) this.squares[over].classList.add("over");
    });
    const end = (e) => {
      if (draw) {
        const d = draw; draw = null;
        if (e.type !== "pointercancel") {
          if (d.from === d.to) { this.userCircles.has(d.from) ? this.userCircles.delete(d.from) : this.userCircles.add(d.from); }
          else { const k = d.from + "-" + d.to; this.userArrows.has(k) ? this.userArrows.delete(k) : this.userArrows.add(k); }
        }
        this._drawUser();
        return;
      }
      if (!drag) return;
      const d = drag; drag = null;
      Object.values(this.squares).forEach((s) => s.classList.remove("over"));
      d.el.classList.remove("drag");
      if (!d.moved) {
        if (d.wasSelected) { this.selected = null; this._restyle(); }
        return;
      }
      const size = d.r.width / 8;
      const to = e.type === "pointercancel" ? null : this._sqFromPoint(e.clientX, e.clientY - (e.pointerType === "touch" ? size * .35 : 0));
      if (to && to !== d.from && this.opts.dests(d.from).some((m) => m.to === to)) {
        d.el.style.transition = "none";
        this._place(d.el, to);
        requestAnimationFrame(() => (d.el.style.transition = ""));
        this.selected = null; this._restyle();
        this.opts.onMove(d.from, to);
      } else {
        this._place(d.el, d.from);
      }
    };
    this.el.addEventListener("pointerup", end);
    this.el.addEventListener("pointercancel", end);
  }
}
