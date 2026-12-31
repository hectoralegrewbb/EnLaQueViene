import { tuning } from '../data/tuning.js';
import { MeshBuilder, packColor } from './meshBuilder.js';
import { shopColors, mixRgb } from './cityPalette.js';
import { lampSpots } from './buildingMesh.js';

// Luces de la noche sobre el piso: el charco de luz de cada farol y lo que derraman las vidrieras.
// Se dibuja sumando luz, solo cuando oscurece.
export function buildGlow(data, track) {
  const mesh = new MeshBuilder(24000);
  const w = tuning.world;
  const place = (s, x) => {
    const p = track.pointAt(s);
    const d = x - w.width / 2;
    return [p.x + Math.cos(p.h) * d, p.y + Math.sin(p.h) * d];
  };
  lampSpots(data, track).forEach((l) => {
    const p = place(l.s, l.x - l.side * 18);
    mesh.at(l.s).glow(p[0], p[1], 66, 0xffd28a, 0.5);
    mesh.glow(p[0], p[1], 16, 0xfff0c8, 0.55, 8);
  });
  data.sh.forEach(([s, side, f, cat]) => {
    const rgb = mixRgb(shopColors[cat] || 0x4a86d8, 0xffe2b0, 0.5);
    const x = w.width / 2 + side * f;
    const far = Math.min(f - 6, 44);
    const [a, b, c, d] = [place(s - 24, x), place(s + 24, x), place(s + 34, x - side * far), place(s - 34, x - side * far)];
    const on = packColor(rgb, 0.62);
    const off = packColor(rgb, 0);
    mesh.at(s);
    const v = (p, col) => { mesh.color = col; mesh.kind = 0; mesh.vert(p[0], p[1]); };
    v(a, on); v(b, on); v(c, off);
    v(a, on); v(c, off); v(d, off);
  });
  return mesh.finish();
}
