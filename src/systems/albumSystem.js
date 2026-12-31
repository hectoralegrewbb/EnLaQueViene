import { placeFor } from '../data/places.js';
import { gameBus } from '../core/gameBus.js';
import { loadSave, updateSave } from '../core/saveData.js';
import { sfx } from '../audio/sfx.js';

// Figuritas de lugares reales: se consiguen pasando por al lado manejando.
export class AlbumSystem {
  constructor({ state, world }) {
    this.state = state;
    const owned = new Set(loadSave().album);
    const found = new Map();
    const add = (s, name) => {
      const place = placeFor(name);
      if (place && !owned.has(place.id) && !found.has(place.id)) found.set(place.id, { s, place });
    };
    world.data.lm.forEach(([s, , , , , name]) => add(s, name));
    state.route.stops.forEach((stop) => add(stop.s, stop.name));
    this.pending = [...found.values()].sort((a, b) => a.s - b.s);
    state.stickers = [];
    state.stickersAhead = this.pending.length;
  }

  update() {
    const next = this.pending[0];
    if (!next || -this.state.busY < next.s - 60) return;
    this.pending.shift();
    this.state.stickers.push(next.place.id);
    updateSave((save) => { if (!save.album.includes(next.place.id)) save.album.push(next.place.id); });
    sfx.sticker();
    gameBus.emit('sticker', { place: next.place });
  }
}
