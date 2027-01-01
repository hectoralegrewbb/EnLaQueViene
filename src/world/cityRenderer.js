import { vertexShader, fragmentShader } from './cityShaders.js';
import { vertexFloats } from './meshBuilder.js';
import { buildGround } from './groundMesh.js';
import { buildStructures } from './buildingMesh.js';
import { buildGlow } from './glowMesh.js';

const uniforms = ['uEye', 'uRot', 'uShift', 'uRes', 'uSun', 'uMode', 'uTime', 'uZoom', 'uNight', 'uWet', 'uLit', 'uGlow', 'uVeil', 'uShadow', 'uXray', 'uLens'];

// Dibuja la ciudad con WebGL propio en dos pasadas: el suelo debajo de los autos y la gente,
// y lo que tiene altura por encima. Solo manda a la placa lo que está cerca del colectivo.
export class CityRenderer {
  constructor(scene, data, track, stopS) {
    this.scene = scene;
    this.renderer = scene.sys.game.renderer;
    this.gl = this.renderer.gl;
    this.maxAttribs = this.gl.getParameter(this.gl.MAX_VERTEX_ATTRIBS);
    this.time = 0;
    this.center = { x: 0, y: 0 };
    this.range = { from: 0, to: 1000 };
    // rayos X al pasar por abajo de un puente: cuánto (0 a 1) y dónde está el colectivo
    this.xray = 0;
    this.lens = { x: 0, y: 0, r: 58 };
    // aspecto del momento: lo ajusta el clima
    this.look = { night: 0, wet: 0, lit: 0.55, glow: 0, veil: [0.04, 0.06, 0.19, 0], sun: [0.2, 0.36], shadow: 0.24 };
    this.groundLayers = buildGround(data, track, stopS);
    this.structures = buildStructures(data, track);
    this.glow = buildGlow(data, track);
    this.vertexCount = this.groundLayers.reduce((n, l) => n + l.count, 0) + this.structures.count + this.glow.count;
    this.build();
    this.onRestore = () => this.build();
    this.renderer.on('restorewebgl', this.onRestore);
    this.below = this.addPass(-5, (m) => this.drawGround(m));
    this.above = this.addPass(8, (m) => this.drawStructures(m));
  }

  addPass(depth, draw) {
    const pass = this.scene.add.extern().setDepth(depth);
    pass.__fixed = true;
    pass.render = (renderer, camera, matrix) => draw(matrix);
    return pass;
  }

  build() {
    const gl = this.gl;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vertexShader));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fragmentShader));
    ['aPos', 'aCol', 'aTex'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    this.program = p;
    this.loc = Object.fromEntries(uniforms.map((n) => [n, gl.getUniformLocation(p, n)]));
    [...this.groundLayers, this.structures, this.glow].forEach((mesh) => {
      mesh.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }

  begin(m) {
    const gl = this.gl;
    const u = this.loc;
    const { x, y } = this.center;
    const k = this.look;
    gl.useProgram(this.program);
    gl.uniform2f(u.uEye, x, y);
    gl.uniform4f(u.uRot, m.a, m.b, m.c, m.d);
    gl.uniform2f(u.uShift, m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f);
    gl.uniform2f(u.uRes, this.renderer.width, this.renderer.height);
    gl.uniform2f(u.uSun, k.sun[0], k.sun[1]);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uZoom, Math.hypot(m.a, m.b));
    gl.uniform1f(u.uNight, k.night);
    gl.uniform1f(u.uWet, k.wet);
    gl.uniform1f(u.uLit, k.lit);
    gl.uniform1f(u.uGlow, k.glow);
    gl.uniform1f(u.uXray, this.xray);
    gl.uniform3f(u.uLens, this.lens.x, this.lens.y, this.lens.r);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
    // Phaser deja prendidos otros atributos apuntando a su buffer chico (24576 vértices).
    // En placas sin "robust access" (muchos celulares) eso anula el dibujo entero lejos del
    // comienzo del recorrido: se veían solo los autos y la gente. Phaser los vuelve a prender al terminar.
    for (let i = 3; i < this.maxAttribs; i++) gl.disableVertexAttribArray(i);
  }

  bind(mesh) {
    const gl = this.gl;
    const stride = vertexFloats * 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, stride, 12);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 16);
  }

  drawRange(mesh, extra = 0) {
    if (!mesh.count) return;
    const lo = lowerBound(mesh.s, this.range.from - extra);
    const hi = lowerBound(mesh.s, this.range.to + extra) - 1;
    if (hi < lo) return;
    const start = lo ? mesh.end[lo - 1] : 0;
    this.bind(mesh);
    this.gl.drawArrays(this.gl.TRIANGLES, start, mesh.end[hi] - start);
  }

  // Suelo por capas y encima la sombra de todo lo alto, proyectada según el sol.
  drawGround(m) {
    const gl = this.gl;
    const u = this.loc;
    this.begin(m);
    gl.disable(gl.DEPTH_TEST);
    gl.uniform1f(u.uMode, 0);
    gl.uniform4f(u.uVeil, 0, 0, 0, 0);
    this.groundLayers.forEach((l) => this.drawRange(l, l.name === 'land' || l.name === 'water' ? 700 : 120));
    if (this.look.shadow > 0.01) {
      gl.uniform1f(u.uMode, 1);
      gl.uniform4f(u.uShadow, 0.06, 0.07, 0.14, this.look.shadow);
      // cada píxel se oscurece una sola vez aunque se superpongan varias sombras
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LESS);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      this.drawRange(this.structures, 160);
    }
    this.finish();
  }

  drawStructures(m) {
    const gl = this.gl;
    const u = this.loc;
    this.begin(m);
    const v = this.look.veil;
    gl.uniform1f(u.uMode, 0);
    gl.uniform4f(u.uVeil, v[0], v[1], v[2], v[3]);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    this.drawRange(this.structures);
    if (this.look.glow > 0.01) {
      gl.uniform1f(u.uMode, 2);
      gl.depthMask(false);
      gl.blendFunc(gl.ONE, gl.ONE);
      this.drawRange(this.glow);
      gl.depthMask(true);
    }
    this.finish();
  }

  finish() {
    const gl = this.gl;
    gl.disable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    for (let i = 0; i < 3; i++) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }

  // center: punto del mapa en el medio de la pantalla. s: por dónde va el colectivo.
  update(dt, center, s, bus = null, behind = 620, ahead = 1000) {
    this.time = (this.time + dt) % 1000;
    this.updateXray(dt, s, bus);
    this.center.x = center.x;
    this.center.y = center.y;
    this.range.from = s - behind;
    this.range.to = s + ahead;
  }

  // Se prende al acercarse a un puente y se apaga al salir de abajo.
  updateXray(dt, s, bus) {
    const decks = this.structures.decks || [];
    const i = lowerBound(decks, s - 70);
    const under = !!bus && i < decks.length && decks[i] < s + 110;
    this.xray += ((under ? 1 : 0) - this.xray) * Math.min(1, dt * 5);
    if (this.xray < 0.005) this.xray = 0;
    if (bus) { this.lens.x = bus.x; this.lens.y = bus.y; }
  }

  destroy() {
    this.renderer.off('restorewebgl', this.onRestore);
    [...this.groundLayers, this.structures, this.glow].forEach((mesh) => this.gl.deleteBuffer(mesh.buffer));
    this.gl.deleteProgram(this.program);
    this.below.destroy();
    this.above.destroy();
  }
}

function lowerBound(list, v) {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] < v) lo = mid + 1; else hi = mid;
  }
  return lo;
}
