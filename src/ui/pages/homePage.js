import { icon } from '../icons.js';
import { esc } from '../dom.js';
import { levelFromXp, rankName } from '../../core/saveData.js';
import { lineById } from '../../data/lines.js';
import { dailyService, currentStreak } from '../../data/daily.js';
import { totalStars } from '../../core/progress.js';
import { diceArt } from '../fuzzyDice.js';

// Inicio: seguir donde quedaste, el servicio del día y lo demás a un toque.
export function homePage({ save, scene }) {
  const lv = levelFromXp(save.xp);
  const today = dailyService();
  const played = save.daily.results[today.key];
  const streak = currentStreak(save);
  const last = save.last;
  const sub = last ? `Línea ${last.line}` : 'Línea 60: de Constitución a San Isidro';
  return {
    cls: 'title-screen',
    html: `
      <div class="logo"><h1>EN LA QUE VIENE</h1><span>Manejá un colectivo por el mapa de verdad</span>
        <div class="dice">${diceArt(scene).map((src) => `<i><img src="${src}" alt=""></i>`).join('')}</div></div>
      <div class="menu">
        <div class="rankline"><b>${esc(rankName(lv.level))}</b><div class="xp"><i style="width:${Math.round((lv.into / lv.need) * 100)}%"></i></div><b>${icon('star', 'y')} ${totalStars(save)}</b></div>
        <button class="btn main" data-go="continue">${icon('play')}<span>${last ? 'SEGUIR' : 'ARRANCAR'}<small data-next>${esc(sub)}</small></span></button>
        ${last ? `<button class="btn fresh" data-go="fresh">${icon('retry')} Nueva partida</button>` : ''}
        <button class="btn gold daily" data-go="daily">${icon('sun')}<span>Servicio del día<small>Línea ${lineById(today.line).id} · ${esc(today.rule.name)}</small></span><em>${played ? `${played.score.toLocaleString('es-AR')}` : streak ? `${icon('flame')}${streak}` : 'NUEVO'}</em></button>
        <div class="tiles">
          <button data-go="page" data-v="lines">${icon('map')}Líneas</button>
          <button data-go="page" data-v="workshop">${icon('wrench')}Taller</button>
          <button data-go="page" data-v="album">${icon('album')}Álbum</button>
          <button data-go="page" data-v="settings">${icon('gear')}Ajustes</button>
        </div>
      </div>`
  };
}
