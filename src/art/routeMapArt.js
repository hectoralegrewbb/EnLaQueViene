import { makeTexture, shade, palette } from './pixelCanvas.js';

// Mapa del recorrido en pixel art, dibujado desde las coordenadas reales: río, General Paz,
// Panamericana y rutas como referencia, y encima el trazado de la línea con sus paradas.
// Todo a píxel entero, sin suavizado. Las referencias son trazos aproximados.

const land = 0x2a2638;
const landDot = 0x332f44;
const water = 0x1e3a5f;
const waterLight = 0x2f5585;
const road = 0x5a5470;
const roadLight = 0x726b8c;

// Costa del Río de la Plata y del Delta, de sur a norte (lat, lng). El agua queda al este.
const coast = [
  [-34.70, -58.30], [-34.64, -58.355], [-34.61, -58.360], [-34.59, -58.372], [-34.575, -58.392], [-34.56, -58.412],
  [-34.545, -58.440], [-34.53, -58.462], [-34.515, -58.478], [-34.503, -58.487], [-34.485, -58.496], [-34.465, -58.505],
  [-34.445, -58.535], [-34.425, -58.565], [-34.405, -58.600], [-34.375, -58.640], [-34.345, -58.700], [-34.315, -58.760],
  [-34.28, -58.820], [-34.24, -58.880]
];

const references = [
  // General Paz, de Puente La Noria al río
  { width: 2, pts: [[-34.705, -58.460], [-34.665, -58.505], [-34.635, -58.528], [-34.600, -58.530], [-34.572, -58.508], [-34.552, -58.490], [-34.540, -58.477], [-34.535, -58.458]] },
  // Panamericana y sus ramales
  { width: 2, pts: [[-34.534, -58.485], [-34.509, -58.524], [-34.493, -58.552], [-34.476, -58.620], [-34.466, -58.648], [-34.455, -58.668]] },
  { width: 2, pts: [[-34.455, -58.668], [-34.440, -58.700], [-34.432, -58.747], [-34.440, -58.800], [-34.450, -58.890], [-34.452, -58.940]] },
  { width: 2, pts: [[-34.455, -58.668], [-34.425, -58.690], [-34.380, -58.735], [-34.350, -58.790]] },
  // Ruta 197, Ruta 8 y Ruta 24
  { width: 1, pts: [[-34.447, -58.560], [-34.466, -58.648], [-34.500, -58.696], [-34.515, -58.768]] },
  { width: 1, pts: [[-34.585, -58.535], [-34.548, -58.600], [-34.530, -58.680], [-34.518, -58.760], [-34.490, -58.840], [-34.458, -58.912]] },
  { width: 1, pts: [[-34.515, -58.768], [-34.547, -58.792], [-34.600, -58.820]] }
];

// Proyección de un recorrido sobre una textura de w x h: devuelve la función y el recuadro.
export function routeProjection(route, w, h, pad = 7) {
  const pts = route.linePoints || route.stops;
  const lats = pts.map((p) => p.lat);
  const lngs = pts.map((p) => p.lng);
  const k = Math.cos((lats[0] * Math.PI) / 180);
  const minX = Math.min(...lngs) * k;
  const maxX = Math.max(...lngs) * k;
  const minY = -Math.max(...lats);
  const maxY = -Math.min(...lats);
  // un tamaño mínimo para que un recorrido corto no quede enorme
  const spanX = Math.max(maxX - minX, 0.02);
  const spanY = Math.max(maxY - minY, 0.02);
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
  const ox = (minX + maxX) / 2 - w / 2 / scale;
  const oy = (minY + maxY) / 2 - h / 2 / scale;
  return (lat, lng) => ({ x: Math.round((lng * k - ox) * scale), y: Math.round((-lat - oy) * scale) });
}

export function makeRouteMapTexture(scene, key, route, w, h, livery) {
  const project = routeProjection(route, w, h);
  makeTexture(scene, key, w, h, (p) => {
    p.rect(land, 0, 0, w, h);
    for (let y = 2; y < h; y += 4) for (let x = (y % 8 === 2 ? 1 : 3); x < w; x += 4) p.dot(landDot, x, y);
    drawWater(p, project, w, h);
    references.forEach((r) => drawPolyline(p, r.pts.map(([lat, lng]) => project(lat, lng)), r.width, r.width > 1 ? road : shade(road, -10), r.width > 1 ? roadLight : null));
    const line = (route.linePoints || route.stops).map((s) => project(s.lat, s.lng));
    drawPolyline(p, line, 4, palette.ink, null);
    drawPolyline(p, line, 2, livery.stripe, null);
    route.stops.forEach((s, i) => {
      const { x, y } = project(s.lat, s.lng);
      const terminal = i === 0 || i === route.stops.length - 1;
      const r = terminal ? 2 : 1;
      p.rect(palette.ink, x - r - 1, y - r - 1, r * 2 + 3, r * 2 + 3);
      p.rect(terminal ? livery.body : 0xf4f1e8, x - r, y - r, r * 2 + 1, r * 2 + 1);
    });
  });
  return project;
}

// Agua: escaneo por filas del polígono que forma la costa con el borde este de la textura.
function drawWater(p, project, w, h) {
  const poly = coast.map(([lat, lng]) => project(lat, lng));
  poly.push({ x: w + 400, y: poly[poly.length - 1].y - 400 }, { x: w + 400, y: poly[0].y + 400 });
  for (let y = 0; y < h; y++) {
    const xs = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const x0 = Math.max(0, Math.round(xs[i]));
      const x1 = Math.min(w, Math.round(xs[i + 1]));
      if (x1 > x0) p.rect(water, x0, y, x1 - x0, 1);
      if (x1 > x0 && y % 6 === 3) p.rect(waterLight, x0 + 3 + ((y * 7) % 9), y, 2, 1);
    }
  }
}

// Línea gruesa a píxel entero (Bresenham con un cuadrado de pincel).
function drawPolyline(p, pts, width, color, highlight) {
  for (let i = 0; i + 1 < pts.length; i++) {
    let { x: x0, y: y0 } = pts[i];
    const { x: x1, y: y1 } = pts[i + 1];
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    const off = Math.floor(width / 2);
    for (;;) {
      p.rect(color, x0 - off, y0 - off, width, width);
      if (highlight) p.dot(highlight, x0 - off, y0 - off);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
}
