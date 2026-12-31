// Íconos propios en SVG, 24x24, del color del texto que los rodea.
const line = (d, w = 2.2) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d) => `<path d="${d}" fill="currentColor"/>`;
const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
const ring = (x, y, r, w = 2.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="${w}"/>`;

const shapes = {
  horn: fill('M3 9.5h4l7-4.8v14.6l-7-4.8H3z') + line('M17 9.2a4 4 0 0 1 0 5.6M19.4 6.8a7.4 7.4 0 0 1 0 10.4'),
  mate: line('M13 12.5 19 3h2.4') + fill('M4 12.5h14c0 5-2.6 8.5-7 8.5s-7-3.5-7-8.5z') + line('M4.5 10.5h13', 2),
  radio: line('M7 8 17 3.2') + fill('M4 8h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8zm4 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm6 .6v1.8h5v-1.8zm0 3.4v1.8h5V15z'),
  auto: ring(12, 12, 8.5) + dot(12, 12, 2.4) + line('M3.8 11.5h6M14.2 11.5h6M12 14.5v5.7'),
  seats: fill('M6 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v8h3.5a2.5 2.5 0 0 1 2.5 2.5V17H6z') + line('M8 17v4M17 17v4'),
  pause: fill('M6.5 5h3.8v14H6.5zM13.7 5h3.8v14h-3.8z'),
  play: fill('M7 4.5 19.5 12 7 19.5z'),
  left: line('M14.5 5 7.5 12l7 7', 3.2),
  right: line('M9.5 5l7 7-7 7', 3.2),
  up: line('M5 14.5l7-7 7 7', 3),
  gas: line('M5.5 12 12 5.5l6.5 6.5M5.5 18.5 12 12l6.5 6.5', 2.8),
  brake: ring(12, 12, 8.6, 2.6) + line('M12 7.5v5.2', 2.8) + dot(12, 16.3, 1.5),
  reverse: line('M12 4v15M5.5 13 12 19.5 18.5 13', 2.8),
  doors: fill('M4 3h7v18H4zm2 3v7h3V6z') + fill('M13 3h7v18h-7zm2 3v7h3V6z'),
  coin: ring(12, 12, 8.5) + line('M14.8 9.2c-.6-1-1.6-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2.1 0 3 5.8 1.3 5.8 4.3 0 1.3-1.3 2.1-3 2.1-1.3 0-2.5-.5-3-1.5M12 6v1.8M12 16.3V18', 1.8),
  star: fill('M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z'),
  clock: ring(12, 12, 8.5) + line('M12 7.2V12l3.3 2.2'),
  person: dot(12, 7, 3.8) + fill('M4.5 20.5c0-4.5 3.2-7.5 7.5-7.5s7.5 3 7.5 7.5z'),
  down: line('M12 4v14M6 12.5l6 6 6-6', 2.6),
  cake: fill('M4 12.5h16V21H4z') + line('M12 12V7.5M12 4.5v.2', 2.4) + line('M4 15.5c2.7 2 5.3-2 8 0s5.3-2 8 0', 1.6),
  egg: fill('M12 2.5c4 0 7 6 7 10.5a7 7 0 0 1-14 0C5 8.5 8 2.5 12 2.5z'),
  baby: ring(12, 12, 8.5) + dot(9, 11.5, 1.3) + dot(15, 11.5, 1.3) + line('M9.5 15.5c1.5 1.3 3.5 1.3 5 0M12 3.5c-1.5 1.5.8 2.5 0 3.8', 1.8),
  wave: line('M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0'),
  party: fill('M3 21 8.5 8.5l7 7z') + line('M14 9c0-3 2-5 4.5-5M16 12c2-1.5 4-1.5 5.5 0') + dot(12.5, 4.5, 1.2) + dot(20.5, 7.5, 1.2),
  note: fill('M9 17.5a3 3 0 1 1-2-2.83V5l12-2v12.5a3 3 0 1 1-2-2.83V7L9 8.3z'),
  frame: line('M4 4h16v16H4z', 2.6) + fill('M7 17l3.5-5 2.5 3 2-2.3 2.5 4.3z'),
  fish: fill('M3 12c3-5 9-6 13-1.5L20.5 7v10L16 13.5C12 18 6 17 3 12z'),
  engine: fill('M4 9h3l2-2.5h6L17 9h1.5v2.5H21v5h-2.5V19H8l-2.5-2.5H4z'),
  spring: line('M6 4h12M6 20h12M7 8l10 2M7 12l10 2M7 16l10 1.5M17 6 7 8M17 10 7 12M17 14 7 16', 1.8),
  phone: fill('M7 2h10a1.5 1.5 0 0 1 1.5 1.5v17A1.5 1.5 0 0 1 17 22H7a1.5 1.5 0 0 1-1.5-1.5v-17A1.5 1.5 0 0 1 7 2zm.6 3v12h8.8V5z'),
  food: fill('M3 11c0-4 4-6.5 9-6.5S21 7 21 11zM3 13h18v2.2H3zM4 17h16c0 2-1.5 3-3 3H7c-1.5 0-3-1-3-3z'),
  ask: line('M8 8.5C8 6 9.8 4.5 12 4.5s4 1.5 4 3.8c0 3-4 3.2-4 6', 2.8) + dot(12, 19, 1.7),
  sleep: line('M4 6h8l-8 9h8M15 13h5l-5 6h5', 2.4),
  anger: line('M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6', 2.6),
  hide: fill('M12 3c5 0 7 4 7 9v8H5v-8c0-5 2-9 7-9z') + '<circle cx="9.5" cy="12" r="1.4" fill="#fff"/><circle cx="14.5" cy="12" r="1.4" fill="#fff"/>',
  lock: fill('M6 10V8a6 6 0 0 1 12 0v2h1v11H5V10zm3 0h6V8a3 3 0 0 0-6 0z'),
  check: line('M4.5 12.5 10 18 19.5 6.5', 3.2),
  cross: line('M6 6l12 12M18 6 6 18', 3),
  share: line('M12 15V3.5M7.5 8 12 3.5 16.5 8M5 13v7h14v-7'),
  flame: fill('M12 2c1 4 6 5.5 6 11.5A6 6 0 0 1 12 20a6 6 0 0 1-6-6.5c0-2.5 1.5-4 2.5-5.5.5 1.5 1.3 2 2 2C10.5 7 10 4.5 12 2z'),
  map: line('M9 4 3.5 6.5v14L9 18l6 2.5 5.5-2.5V4L15 6.5zM9 4v14M15 6.5v14', 2),
  album: fill('M5 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5zm3 4v6h8V7z') + line('M8 17h6', 2),
  wrench: fill('M21 7.5a5.5 5.5 0 0 1-7.6 5L6.5 20.5a2.1 2.1 0 0 1-3-3l8-6.9a5.5 5.5 0 0 1 6.9-7.4L15 6.5 17.5 9l3.3-3.3c.1.6.2 1.2.2 1.8z'),
  gear: ring(12, 12, 4, 3) + line('M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1', 2.8),
  sun: dot(12, 12, 4.6) + line('M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7'),
  moon: fill('M20 14.5A8.5 8.5 0 1 1 10 3.5a7 7 0 0 0 10 11z'),
  dusk: fill('M5 15a7 7 0 0 1 14 0z') + line('M2.5 18.5h19M12 4v2.5M4 7.5l1.8 1.8M20 7.5l-1.8 1.8'),
  cloud: fill('M7 19a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.3 1.3A4 4 0 0 1 17.5 19z'),
  rain: fill('M7 14.5A4 4 0 0 1 6.6 6.5 5.5 5.5 0 0 1 17 7.7a3.5 3.5 0 0 1 .3 6.8z') + line('M8 17.5 7 20.5M12.5 17.5l-1 3M17 17.5l-1 3', 2),
  bus: fill('M5 3h14a2 2 0 0 1 2 2v12a1.5 1.5 0 0 1-1.5 1.5V20a1 1 0 0 1-1 1H17a1 1 0 0 1-1-1v-1.5H8V20a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1v-1.5A1.5 1.5 0 0 1 3 17V5a2 2 0 0 1 2-2zm.5 3v6h13V6zM7 14a1.3 1.3 0 1 0 0 2.6A1.3 1.3 0 0 0 7 14zm10 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z'),
  home: fill('M12 3 2.5 11.5H5V21h5.5v-6h3v6H19v-9.5h2.5z'),
  heart: fill('M12 20.5C5 15.5 2.5 12 2.5 8.5A4.8 4.8 0 0 1 12 6.8a4.8 4.8 0 0 1 9.5 1.7c0 3.5-2.5 7-9.5 12z'),
  turnL: line('M20 20v-7a4 4 0 0 0-4-4H5M9.5 4 4.5 9l5 5', 3),
  turnR: line('M4 20v-7a4 4 0 0 1 4-4h11M14.5 4l5 5-5 5', 3),
  book: fill('M4 4c3-1.3 6-1 8 .8V20c-2-1.5-5-1.7-8-.7zM20 4c-3-1.3-6-1-8 .8V20c2-1.5 5-1.7 8-.7z'),
  retry: line('M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3v4.5H15', 2.6)
};

export function icon(name, cls = '') {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${shapes[name] || shapes.ask}</svg>`;
}
