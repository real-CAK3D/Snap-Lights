/* Snap Lights house map: draws the floor plan, the camera, where you sit and every device.
   Used by the Remote (to edit it) and the Room screen (to watch it live). Units are metres. */
"use strict";
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const ICON = {light: "💡", media_player: "📺", switch: "🔌", fan: "🌀", input_boolean: "⭘", scene: "✨"};
  const snap = v => Math.round(v * 4) / 4;
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  };
  const kindOf = it => (it.entity || "light.x").split(".")[0];

  window.SnapMap = function (svg, opts = {}) {
    const self = {map: null, items: [], lamps: {}, fov: 70, edit: false, sel: null, live: {hands: 0, what: ""}};
    let drag = null;

    function toMap(e) {
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      return {x: p.x, y: p.y};
    }
    const clampX = v => Math.max(0, Math.min(self.map.w, v)), clampY = v => Math.max(0, Math.min(self.map.h, v));

    function grab(e, kind, obj, mode) {
      if (!self.edit) return;
      e.preventDefault(); e.stopPropagation();
      const p = toMap(e);
      drag = {kind, obj, mode, ox: p.x, oy: p.y, start: JSON.parse(JSON.stringify(obj)), moved: false};
      svg.setPointerCapture(e.pointerId);
      self.select(kind, obj);
    }
    svg.addEventListener("pointermove", e => {
      if (!drag) return;
      const p = toMap(e), dx = p.x - drag.ox, dy = p.y - drag.oy, o = drag.obj, s = drag.start;
      if (Math.abs(dx) + Math.abs(dy) > .05) drag.moved = true;
      if (drag.mode === "resize") { o.w = Math.max(.5, snap(s.w + dx)); o.h = Math.max(.5, snap(s.h + dy)); }
      else if (drag.mode === "turn") { o.dir = Math.round(Math.atan2(p.x - o.x, -(p.y - o.y)) * 180 / Math.PI / 5) * 5; }
      else if (drag.kind === "item") { o.mx = clampX(snap(s.mx + dx)); o.my = clampY(snap(s.my + dy)); }
      else { o.x = clampX(snap(s.x + dx)); o.y = clampY(snap(s.y + dy)); }
      self.draw();
    });
    const drop = () => { if (drag) { const moved = drag.moved; drag = null; if (moved) opts.onChange?.(); } };
    svg.addEventListener("pointerup", drop);
    svg.addEventListener("pointercancel", drop);
    svg.addEventListener("pointerdown", e => { if (self.edit && e.target === svg) self.select(null, null); });

    self.select = (kind, obj) => { self.sel = obj ? {kind, obj} : null; self.draw(); opts.onSelect?.(self.sel); };

    self.set = (map, items, lamps, fov) => {
      if (drag) return;                          // don't jump while you're moving something
      self.map = map; self.items = items || []; self.lamps = lamps || {}; if (fov) self.fov = fov;
      if (self.sel) {                            // keep the same thing selected after a reload
        const k = self.sel.kind, o = self.sel.obj;
        self.sel = k === "room" ? (self.map.rooms.find(r => r.id === o.id) && {kind: k, obj: self.map.rooms.find(r => r.id === o.id)})
          : k === "item" ? (self.items.find(i => i.id === o.id) && {kind: k, obj: self.items.find(i => i.id === o.id)})
          : k === "camera" ? (self.map.camera && {kind: k, obj: self.map.camera}) : k === "seat" ? (self.map.seat && {kind: k, obj: self.map.seat}) : null;
      }
      self.draw();
    };

    self.draw = () => {
      const m = self.map; if (!m) return;
      svg.textContent = "";
      svg.setAttribute("viewBox", `-0.3 -0.3 ${m.w + .6} ${m.h + .6}`);
      svg.style.touchAction = self.edit ? "none" : "pan-y";
      const isSel = o => self.sel && self.sel.obj === o;
      // floor and grid
      el("rect", {x: 0, y: 0, width: m.w, height: m.h, fill: "#120e0b", stroke: "#3a3028", "stroke-width": .04, rx: .1}, svg);
      const grid = el("g", {stroke: "#2a221b", "stroke-width": .02}, svg);
      for (let x = 1; x < m.w; x++) el("line", {x1: x, y1: 0, x2: x, y2: m.h}, grid);
      for (let y = 1; y < m.h; y++) el("line", {x1: 0, y1: y, x2: m.w, y2: y}, grid);
      // rooms
      for (const r of m.rooms) {
        const g = el("g", {class: "room"}, svg);
        const rect = el("rect", {x: r.x, y: r.y, width: r.w, height: r.h, rx: .08, fill: isSel(r) ? "#3a2e22" : "#261e17",
          stroke: isSel(r) ? "#ffc76b" : "#7a6650", "stroke-width": isSel(r) ? .09 : .06}, g);
        const t = el("text", {x: r.x + .18, y: r.y + .45, fill: "#d8c9b4", "font-size": .34, "font-weight": 600}, g);
        t.textContent = r.name;
        rect.addEventListener("pointerdown", e => grab(e, "room", r, "move"));
        t.addEventListener("pointerdown", e => grab(e, "room", r, "move"));
        if (self.edit && isSel(r)) {
          const h = el("circle", {cx: r.x + r.w, cy: r.y + r.h, r: .26, fill: "#ffc76b", stroke: "#241a0d", "stroke-width": .05, cursor: "nwse-resize"}, g);
          h.addEventListener("pointerdown", e => grab(e, "room", r, "resize"));
        }
      }
      // camera and what it can see
      const c = m.camera;
      if (c) {
        const g = el("g", {transform: `translate(${c.x} ${c.y}) rotate(${c.dir})`}, svg);
        const half = self.fov / 2 * Math.PI / 180, L = Math.max(m.w, m.h);
        el("path", {d: `M0 0 L${-Math.sin(half) * L} ${-Math.cos(half) * L} A${L} ${L} 0 0 1 ${Math.sin(half) * L} ${-Math.cos(half) * L} Z`,
          fill: "rgba(255,199,107,.10)", stroke: "rgba(255,199,107,.35)", "stroke-width": .03, "pointer-events": "none"}, g);
        const body = el("rect", {x: -.32, y: -.22, width: .64, height: .44, rx: .08, fill: isSel(c) ? "#ffc76b" : "#d8c9b4", stroke: "#241a0d", "stroke-width": .05}, g);
        el("circle", {cx: 0, cy: -.02, r: .12, fill: "#241a0d", "pointer-events": "none"}, g);
        body.addEventListener("pointerdown", e => grab(e, "camera", c, "move"));
        if (self.edit && isSel(c)) {
          el("line", {x1: 0, y1: 0, x2: 0, y2: -1.3, stroke: "#ffc76b", "stroke-width": .05, "pointer-events": "none"}, g);
          const h = el("circle", {cx: 0, cy: -1.3, r: .24, fill: "#ffc76b", stroke: "#241a0d", "stroke-width": .05, cursor: "grab"}, g);
          h.addEventListener("pointerdown", e => grab(e, "camera", c, "turn"));
        }
        const t = el("text", {x: c.x, y: c.y + .62, fill: "#bcae9c", "font-size": .26, "text-anchor": "middle", "pointer-events": "none"}, svg);
        t.textContent = "Camera";
      }
      // where you sit
      const st = m.seat;
      if (st) {
        const g = el("g", {}, svg);
        if (!self.edit && self.live.hands) el("circle", {cx: st.x, cy: st.y, r: .75, fill: "rgba(143,220,154,.18)", stroke: "rgba(143,220,154,.6)", "stroke-width": .04, "pointer-events": "none"}, g);
        const body = el("rect", {x: st.x - .6, y: st.y - .3, width: 1.2, height: .6, rx: .18, fill: isSel(st) ? "#ffc76b" : "#8a3b2e", stroke: "#241a0d", "stroke-width": .05}, g);
        el("circle", {cx: st.x, cy: st.y, r: .17, fill: self.live.hands ? "#8fdc9a" : "#f6efe4", "pointer-events": "none"}, g);
        body.addEventListener("pointerdown", e => grab(e, "seat", st, "move"));
        const t = el("text", {x: st.x, y: st.y + .62, fill: "#f6efe4", "font-size": .28, "text-anchor": "middle", "font-weight": 600, "pointer-events": "none"}, g);
        t.textContent = !self.edit && self.live.what ? `You · ${self.live.what}` : "You sit here";
      }
      // devices
      for (const it of self.items) {
        if (it.mx == null) continue;
        const st = self.lamps[it.id], on = st && st[0], rgb = st && st[1];
        const fill = on ? (rgb ? `rgb(${rgb.join(",")})` : "#ffc76b") : "#4a4038";
        const g = el("g", {opacity: it.enabled === false ? .45 : 1}, svg);
        if (on) el("circle", {cx: it.mx, cy: it.my, r: .7, fill, opacity: .22, "pointer-events": "none"}, g);
        const dot = el("circle", {cx: it.mx, cy: it.my, r: .32, fill, stroke: isSel(it) ? "#fff" : "#241a0d", "stroke-width": isSel(it) ? .08 : .05, cursor: self.edit ? "grab" : "default"}, g);
        const ic = el("text", {x: it.mx, y: it.my + .12, "font-size": .32, "text-anchor": "middle", "pointer-events": "none"}, g);
        ic.textContent = ICON[kindOf(it)] || "•";
        const t = el("text", {x: it.mx, y: it.my + .66, fill: "#f6efe4", "font-size": .26, "text-anchor": "middle", "pointer-events": "none",
          stroke: "#120e0b", "stroke-width": .08, "paint-order": "stroke"}, g);
        t.textContent = it.name;
        dot.addEventListener("pointerdown", e => grab(e, "item", it, "move"));
      }
    };
    return self;
  };
})();
