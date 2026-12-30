import { makeTexture, shade } from './pixelCanvas.js';

// Mapa del recorrido en flat, dibujado desde las coordenadas reales: río, General Paz,
// Panamericana y rutas como referencia, y encima el trazado de la línea con sus paradas.
// Trazos redondeados y colores planos. Las referencias son trazos aproximados.

const land = 0x323750;
const water = 0x3f6fa8;
const waterLight = 0x5a88c0;
const road = 0x5a6182;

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
  return (lat, lng) => ({ x: (lng * k - ox) * scale, y: (-lat - oy) * scale });
}

export function makeRouteMapTexture(scene, key, route, w, h, livery) {
  const project = routeProjection(route, w, h);
  makeTexture(scene, key, w, h, (p) => {
    p.rect(land, 0, 0, w, h);
    drawWater(p, project, w, h);
    references.forEach((r) => drawPolyline(p, r.pts.map(([lat, lng]) => project(lat, lng)), r.width * 1.1, r.width > 1 ? road : shade(road, -8)));
    const line = (route.linePoints || route.stops).map((s) => project(s.lat, s.lng));
    drawPolyline(p, line, 4, 0xfbf8f1);
    // la línea del color de la franja, salvo que sea muy clara: ahí va el color de la carrocería
    const lum = (c) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
    const ink = lum(livery.stripe) > 190 ? livery.body : livery.stripe;
    drawPolyline(p, line, 2.4, ink);
    route.stops.forEach((s, i) => {
      const { x, y } = project(s.lat, s.lng);
      const terminal = i === 0 || i === route.stops.length - 1;
      if (terminal) {
        p.circle(0xfbf8f1, x, y, 3.4);
        p.circle(livery.body, x, y, 2.4);
      } else {
        p.circle(ink, x, y, 2);
        p.circle(0xfbf8f1, x, y, 1.2);
      }
    });
  });
  return project;
}

// Agua: el polígono que forma la costa con el borde este de la textura, con algunas olas.
function drawWater(p, project, w, h) {
  const poly = coast.map(([lat, lng]) => project(lat, lng));
  poly.push({ x: w + 400, y: poly[poly.length - 1].y - 400 }, { x: w + 400, y: poly[0].y + 400 });
  p.poly(water, poly.flatMap((q) => [q.x, q.y]));
  const ctx = p.ctx;
  ctx.save();
  ctx.beginPath();
  poly.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.closePath();
  ctx.clip();
  for (let y = 4; y < h; y += 7) {
    for (let x = (y * 5) % 11; x < w; x += 16) p.round(waterLight, x, y, 5, 1, 0.5);
  }
  ctx.restore();
}

// Línea redondeada que une los puntos.
function drawPolyline(p, pts, width, color) {
  if (pts.length < 2) return;
  const ctx = p.ctx;
  ctx.strokeStyle = '#' + color.toString(16).padStart(6, '0');
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.stroke();
}
