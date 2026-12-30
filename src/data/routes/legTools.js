// Arma la vuelta de una línea que vuelve por el mismo corredor: paradas al revés y
// cada cambio de calle en el tramo espejado. Los lugares cambian de vereda.
export function reverseLeg(ida, startStreet) {
  const n = ida.stops.length;
  const stops = ida.stops.slice().reverse().map((stop) => ({
    ...stop,
    places: stop.places.map((p) => (p.side === 'over' ? p : { ...p, side: p.side === 'left' ? 'right' : 'left' }))
  }));
  const corners = ida.corners
    .slice()
    .reverse()
    .map((c) => ({ after: n - 2 - c.after, street: ida.stops[c.after].street, lat: c.lat, lng: c.lng }));
  return { stops, corners, startStreet };
}
