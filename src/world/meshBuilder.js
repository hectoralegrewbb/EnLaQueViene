// Armador de mallas: junta triángulos con altura, color y coordenadas de fachada en un solo buffer.
// Cada pieza guarda a qué distancia del recorrido está, así después se dibuja solo lo que está cerca.
export const vertexFloats = 7;

export const kinds = { plain: 0, wall: 1, tile: 2, sheet: 3, asphalt: 4, water: 5, grass: 6, paving: 7, leaf: 8, shopWall: 9, deck: 10 };

export class MeshBuilder {
  constructor(initial = 4096) {
    this.f = new Float32Array(initial * vertexFloats);
    this.u = new Uint32Array(this.f.buffer);
    this.n = 0;
    this.items = [];
    this.kind = 0;
    this.color = 0xffffffff;
  }

  // Empieza una pieza ubicada a la distancia s del recorrido.
  at(s) {
    this.close();
    this.current = { s, start: this.n };
    return this;
  }

  close() {
    if (this.current && this.n > this.current.start) {
      this.current.count = this.n - this.current.start;
      this.items.push(this.current);
    }
    this.current = null;
  }

  paint(rgb, alpha = 1, kind = 0) {
    this.color = packColor(rgb, alpha);
    this.kind = kind;
    return this;
  }

  vert(x, y, h = 0, u = 0, v = 0) {
    const o = this.n * vertexFloats;
    if (o + vertexFloats > this.f.length) this.grow();
    this.f[o] = x;
    this.f[o + 1] = y;
    this.f[o + 2] = h;
    this.u[o + 3] = this.color;
    this.f[o + 4] = u;
    this.f[o + 5] = v;
    this.f[o + 6] = this.kind;
    this.n++;
  }

  grow() {
    const f = new Float32Array(this.f.length * 2);
    f.set(this.f);
    this.f = f;
    this.u = new Uint32Array(f.buffer);
  }

  tri(ax, ay, bx, by, cx, cy, h = 0) {
    this.vert(ax, ay, h, ax, ay);
    this.vert(bx, by, h, bx, by);
    this.vert(cx, cy, h, cx, cy);
  }

  quad(ax, ay, bx, by, cx, cy, dx, dy, h = 0) {
    this.tri(ax, ay, bx, by, cx, cy, h);
    this.tri(ax, ay, cx, cy, dx, dy, h);
  }

  disc(x, y, r, h = 0, sides = 10, turn = 0) {
    for (let i = 0; i < sides; i++) {
      const a = turn + (i / sides) * Math.PI * 2;
      const b = turn + ((i + 1) / sides) * Math.PI * 2;
      this.tri(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r, y + Math.sin(b) * r, h);
    }
  }

  // Disco que se apaga hacia el borde (faroles).
  glow(x, y, r, rgb, alpha, sides = 12) {
    const inner = packColor(rgb, alpha);
    const outer = packColor(rgb, 0);
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const b = ((i + 1) / sides) * Math.PI * 2;
      this.color = inner;
      this.vert(x, y);
      this.color = outer;
      this.vert(x + Math.cos(a) * r, y + Math.sin(a) * r);
      this.vert(x + Math.cos(b) * r, y + Math.sin(b) * r);
    }
  }

  // Polígono plano a una altura (pts: [x0, y0, x1, y1...]).
  polygon(pts, h = 0) {
    const idx = Phaser.Geom.Polygon.Earcut(pts, null, 2);
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 2;
      const b = idx[i + 1] * 2;
      const c = idx[i + 2] * 2;
      this.tri(pts[a], pts[a + 1], pts[b], pts[b + 1], pts[c], pts[c + 1], h);
    }
  }

  // Trazo de ancho fijo con uniones redondas.
  stroke(pts, half, h = 0, caps = true) {
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const dx = pts[i + 2] - pts[i];
      const dy = pts[i + 3] - pts[i + 1];
      const l = Math.hypot(dx, dy) || 1;
      const nx = (-dy / l) * half;
      const ny = (dx / l) * half;
      this.quad(pts[i] + nx, pts[i + 1] + ny, pts[i + 2] + nx, pts[i + 3] + ny, pts[i + 2] - nx, pts[i + 3] - ny, pts[i] - nx, pts[i + 1] - ny, h);
      if (i > 0 || caps) this.disc(pts[i], pts[i + 1], half, h, half > 20 ? 14 : 8);
    }
    if (caps) this.disc(pts[pts.length - 2], pts[pts.length - 1], half, h, half > 20 ? 14 : 8);
  }

  // Devuelve los vértices ordenados por distancia y la tabla para recortar.
  finish() {
    this.close();
    this.items.sort((a, b) => a.s - b.s);
    const out = new Float32Array(this.n * vertexFloats);
    const outU = new Uint32Array(out.buffer);
    const s = new Float32Array(this.items.length);
    const end = new Uint32Array(this.items.length);
    let at = 0;
    this.items.forEach((it, i) => {
      const from = it.start * vertexFloats;
      outU.set(this.u.subarray(from, from + it.count * vertexFloats), at * vertexFloats);
      at += it.count;
      s[i] = it.s;
      end[i] = at;
    });
    this.f = null;
    this.u = null;
    return { vertices: out, count: at, s, end };
  }
}

export function packColor(rgb, alpha = 1) {
  const a = Math.max(0, Math.min(255, Math.round(alpha * 255)));
  return ((a << 24) | ((rgb & 255) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 255)) >>> 0;
}

export function decodePoints(list, from = 0) {
  const out = [list[from], list[from + 1]];
  for (let i = from + 2; i + 1 < list.length; i += 2) {
    out.push(out[out.length - 2] + list[i], out[out.length - 1] + list[i + 1]);
  }
  return out;
}
