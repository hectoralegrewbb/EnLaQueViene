import { icon } from '../icons.js';
import { settingsPanel } from '../settingsPanel.js';

const faq = [
  ['¿El mapa es el de verdad?', 'Sí. Calles, casas, locales, plazas, semáforos y paradas salen de mapas abiertos hechos con imágenes aéreas y con lo que carga la gente. Una cuadra del juego mide lo mismo que en la calle. La altura de los edificios es una estimación satelital, y donde el mapa no tiene cargada una parada, la puse en la esquina que le toca.'],
  ['¿Por qué dobla solo?', 'Las esquinas son las reales y el colectivo levanta el pie y dobla solo. Vos elegís carril, frenás, parás y atendés a la gente.'],
  ['¿Manual, semi o auto?', 'Manual: vos acelerás, frenás y elegís carril. Semi: anda solo a unos 44 por hora y vos elegís carril, frenás y lo apurás con el botón verde. Auto: maneja él y vos atendés a la gente; la experiencia y el puntaje rinden menos. Se cambia acá o en la pausa.'],
  ['¿Acelero y no avanza?', 'Tenés un auto adelante. La flecha que titila te dice por qué lado hay lugar para pasarlo.'],
  ['¿Cómo consigo las tres estrellas?', 'Una por no dejar gente tirada, otra por llegar en horario y otra por manejar limpio: sin choques, rojos, sustos ni peleas.'],
  ['¿Tengo que parar en todas?', 'No. Arriba se ve cuántos esperan y cuántos bajan en la próxima. Si no hay nadie, seguí de largo sin culpa.'],
  ['¿Cómo cobro?', 'El pasajero dice adónde va y se ven los kilómetros. Marcá la sección donde entran. Si cobrás de menos y sube el inspector, hay multa.'],
  ['¿Y si me quedo sin paciencia?', 'No perdés, pero te peleás con cualquiera. Un mate con el colectivo parado, una buena charla o un cumplido ayudan.'],
  ['¿Me pasé de la parada?', 'Con el colectivo parado, dejá apretado el freno: pone marcha atrás.'],
  ['¿Qué hace el volante chico del costado?', 'Prende y apaga el automático en el momento. Si tocás un pedal o una flecha, volvés a manejar vos.'],
  ['¿Para qué sirve la plata?', 'Es tu sueldo más las propinas. En el taller mejorás motor, frenos, suspensión, termo y tapizado, o le ponés adornos.'],
  ['¿Quiénes son los habitués?', 'Gente que vuelve a subir y sigue contando su historia. Contestales y vas a ver cómo termina.']
];

// Ajustes, preguntas frecuentes y de dónde sale el mapa.
export function settingsPage() {
  return {
    cls: 'shade',
    html: `<div class="wrap"><div class="headbar"><button class="iconbtn" data-go="page" data-v="home">${icon('left')}</button><h2>Ajustes y ayuda</h2></div>
      <div data-settings></div>
      <h4>Partida</h4><button class="btn wide" data-go="fresh">${icon('retry')} Nueva partida</button>
      <h4>Preguntas</h4><div class="faq">${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
      <h4>De dónde sale el mapa</h4>
      <p class="credits">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">colaboradores de OpenStreetMap</a> y <a href="https://overturemaps.org" target="_blank" rel="noopener">Overture Maps Foundation</a>, con licencia ODbL. Contornos de edificios: OpenStreetMap, Google Open Buildings y Microsoft. Alturas: Google Open Buildings 2.5D Temporal (CC BY 4.0). Arbolado: High Resolution Canopy Height, Meta y World Resources Institute (CC BY 4.0). Comercios: Overture Maps Places (CDLA Permissive 2.0).</p>
      <p class="credits">Juego hecho por Hector Alegre con Phaser 3. Los personajes y las radios son inventados. No tiene relación con ninguna empresa de transporte.</p></div>`,
    ready: (node) => { node.querySelector('[data-settings]').append(settingsPanel()); return {}; }
  };
}
