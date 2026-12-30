// Reparte la pantalla según orientación: calle, interior del colectivo, cobro y controles.
export function computeLayout(width, height, touch) {
  const portrait = height >= width;
  const unit = Math.max(11, Math.min(width, height) / 30);
  const topH = Math.round(unit * 4.6);
  if (portrait) {
    const controlsH = touch ? Math.round(height * 0.2) : Math.round(unit * 2.4);
    const interiorH = Math.round(height * 0.22);
    const roadH = height - topH - interiorH - controlsH;
    return {
      portrait, unit, width, height, touch,
      top: { x: 0, y: 0, w: width, h: topH },
      road: { x: 0, y: topH, w: width, h: roadH },
      interior: { x: 0, y: topH + roadH, w: width, h: interiorH },
      controls: { x: 0, y: height - controlsH, w: width, h: controlsH },
      fare: { x: 0, y: topH + roadH - Math.round(unit * 3.2), w: width, h: interiorH + Math.round(unit * 3.2) }
    };
  }
  const roadW = Math.round(Math.min(width * 0.52, height * 1.05));
  const sideW = width - roadW;
  const controlsH = touch ? Math.round(height * 0.3) : Math.round(unit * 2.6);
  const sideH = height - topH - controlsH;
  const infoH = Math.round(sideH * 0.46);
  return {
    portrait, unit, width, height, touch,
    top: { x: 0, y: 0, w: width, h: topH },
    road: { x: 0, y: topH, w: roadW, h: height - topH },
    interior: { x: roadW, y: topH + infoH, w: sideW, h: sideH - infoH },
    controls: { x: roadW, y: height - controlsH, w: sideW, h: controlsH },
    steer: touch ? { x: 0, y: height - controlsH, w: roadW * 0.42, h: controlsH } : null,
    fare: { x: roadW, y: topH, w: sideW, h: infoH },
    info: { x: roadW, y: topH, w: sideW, h: infoH }
  };
}
