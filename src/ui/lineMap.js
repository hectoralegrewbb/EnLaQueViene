import { cssColor } from './dom.js';

// Costa del Río de la Plata y del Delta, de sur a norte (lat, lng). El agua queda al este.
const coast = [
  [-34.78, -58.20], [-34.70, -58.30], [-34.64, -58.355], [-34.61, -58.360], [-34.59, -58.372], [-34.575, -58.392], [-34.56, -58.412],
  [-34.545, -58.440], [-34.53, -58.462], [-34.515, -58.478], [-34.503, -58.487], [-34.485, -58.496], [-34.465, -58.505],
  [-34.445, -58.535], [-34.425, -58.565], [-34.405, -58.600], [-34.375, -58.640], [-34.345, -58.700], [-34.315, -58.760], [-34.28, -58.820], [-34.24, -58.880]
];

// General Paz, para ubicarse.
const generalPaz = [[-34.705, -58.460], [-34.665, -58.505], [-34.635, -58.528], [-34.600, -58.530], [-34.572, -58.508], [-34.552, -58.490], [-34.540, -58.477], [-34.535, -58.458]];

// Mapa chico del recorrido con su trazado verdadero: tramos hechos, el que toca y los que faltan.
export function drawLineMap(canvas, info, line, stateOf) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);
  const project = projector(info.points, w, h, 26);
  const trace = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); };
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const shore = coast.map(([lat, lng]) => project({ lat, lng }));
  trace([...shore, { x: w + 900, y: shore[shore.length - 1].y - 900 }, { x: w + 900, y: shore[0].y + 900 }]);
  g.fillStyle = '#3f6fa8';
  g.fill();
  trace(generalPaz.map(([lat, lng]) => project({ lat, lng })));
  g.strokeStyle = '#4f577a';
  g.lineWidth = 4;
  g.stroke();
  const pts = info.points.map(project);
  trace(pts);
  g.strokeStyle = '#1d2030';
  g.lineWidth = 8;
  g.stroke();
  const along = kilometres(info.points);
  const colors = { done: '#ffb84d', now: '#46b872', todo: '#dfe3f2' };
  info.tramos.forEach((t) => {
    const from = nearest(info.points, along, info.stops[t.a]);
    const to = nearest(info.points, along, info.stops[t.b]);
    trace(pts.slice(Math.min(from, to), Math.max(from, to) + 1));
    g.strokeStyle = colors[stateOf(t.n)];
    g.lineWidth = stateOf(t.n) === 'now' ? 5.5 : 3.6;
    g.stroke();
  });
  info.tramos.forEach((t) => dot(g, project(info.stops[t.a]), 3.4, '#1d2030', '#fbf8f1'));
  const ends = [info.stops[0], info.stops[info.stops.length - 1]];
  ends.forEach((s) => dot(g, project(s), 6.5, '#fbf8f1', cssColor(line.livery.stripe)));
  g.font = '700 11.5px Rubik';
  g.textBaseline = 'middle';
  ends.forEach((s) => label(g, s.name, project(s), w, h));
}

function projector(points, w, h, pad) {
  const k = Math.cos((points[0].lat * Math.PI) / 180);
  const xs = points.map((p) => p.lng * k);
  const ys = points.map((p) => -p.lat);
  const box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((w - pad * 2) / Math.max(0.01, box[1] - box[0]), (h - pad * 2) / Math.max(0.01, box[3] - box[2]));
  const cx = (box[0] + box[1]) / 2;
  const cy = (box[2] + box[3]) / 2;
  return (p) => ({ x: w / 2 + (p.lng * k - cx) * scale, y: h / 2 + (-p.lat - cy) * scale });
}

function kilometres(points) {
  const out = [0];
  for (let i = 1; i < points.length; i++) out.push(out[i - 1] + Math.hypot(points[i].lat - points[i - 1].lat, (points[i].lng - points[i - 1].lng) * 0.82) * 111.2);
  return out;
}

// Punto del trazado más cercano a una parada; el kilometraje evita confundirse donde el recorrido pasa dos veces.
function nearest(points, along, stop) {
  let best = 0;
  let bd = Infinity;
  points.forEach((p, i) => {
    const d = Math.hypot(p.lat - stop.lat, (p.lng - stop.lng) * 0.82) * 111.2 + Math.max(0, Math.abs(along[i] - stop.km) - 1) * 0.5;
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}

function dot(g, p, r, edge, fill) {
  g.beginPath();
  g.arc(p.x, p.y, r, 0, Math.PI * 2);
  g.fillStyle = edge;
  g.fill();
  g.beginPath();
  g.arc(p.x, p.y, r * 0.62, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}

function label(g, text, p, w, h) {
  const tw = g.measureText(text).width + 12;
  const left = p.x > w / 2;
  const x = Math.max(4, Math.min(w - tw - 4, left ? p.x - tw - 11 : p.x + 11));
  const y = Math.max(13, Math.min(h - 13, p.y));
  g.fillStyle = 'rgba(29,32,48,.9)';
  g.beginPath();
  g.roundRect ? g.roundRect(x, y - 10, tw, 20, 7) : g.rect(x, y - 10, tw, 20);
  g.fill();
  g.fillStyle = '#fbf8f1';
  g.fillText(text, x + 6, y + 0.5);
}
