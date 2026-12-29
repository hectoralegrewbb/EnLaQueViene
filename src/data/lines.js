// Líneas de En La Que Viene.
// Los corredores salen de recorridos publicados (Transit, OpenStreetMap, Wikipedia) relevados el 29/12/2026.
// Los lugares de cada parada son reales; la distancia entre paradas está comprimida para el juego.

export const lineCatalog = [
  {
    id: '60',
    playable: true,
    livery: { body: 0x2f6fd6, stripe: 0xf2c14e, roof: 0xdfe7f2 },
    terminals: ['Constitución', 'Tigre / Escobar'],
    corridor: 'Montes de Oca, Callao, Las Heras, Santa Fe, Luis M. Campos, Juramento, Cabildo, Puente Saavedra, Maipú, Centenario, Libertador, Cazón',
    note: 'Primer recorrido jugable: tramo porteño Constitución - Puente Saavedra.'
  },
  {
    id: '203',
    playable: false,
    livery: { body: 0x1f8a5b, stripe: 0xf4f1de, roof: 0xd8eadf },
    terminals: ['Puente Saavedra', 'Moreno / Pilar'],
    corridor: 'Maipú, Santa Fe (Martínez), Centenario, Ruta 197, Hipólito Yrigoyen, Balbín; ramales x Panamericana, x Virreyes y x Hospital Houssay - Del Viso',
    note: 'Pronto'
  },
  {
    id: '365',
    playable: false,
    livery: { body: 0xd9482b, stripe: 0xfaf3dd, roof: 0xf1dcd5 },
    terminals: ['Puente Saavedra', 'José C. Paz / Stefani'],
    corridor: 'Maipú, Santa Fe (Martínez), Centenario, Ruta 197, Hipólito Yrigoyen, Sesquicentenario, Ruta 24; x Carupá',
    note: 'Pronto'
  },
  {
    id: '228',
    playable: false,
    livery: { body: 0x7a3fb0, stripe: 0xffd166, roof: 0xe6dcef },
    terminals: ['Puente Saavedra', 'Del Viso / Estación Toro'],
    corridor: 'Panamericana (Melo, Malaver, Ugarte, Edison, Fondo de la Legua, Ruta 202, Ruta 197), Tortugas Open Mall, Constituyentes; ramal Zárate x Pilar y Escobar',
    note: 'Pronto'
  },
  {
    id: '520',
    playable: false,
    livery: { body: 0xe08a1e, stripe: 0x1e2a44, roof: 0xf6e7cf },
    terminals: ['Derqui', 'Zelaya'],
    corridor: 'Línea municipal de Pilar (a confirmar si es la que querés: también hay una 520 en La Plata)',
    note: 'Pronto'
  }
];

// Etiquetas de lugar que mueven el gameplay. Ver docs/GDD.md, sección "Lugares reales".
export const placeTags = {
  station: { crowd: 1.6, label: 'Estación', hint: 'Llega el tren: sube mucha gente de golpe.' },
  hospital: { crowd: 0.9, quiet: true, label: 'Hospital', hint: 'Zona de silencio: la bocina te juega en contra.' },
  nightlife: { crowd: 1.1, drunk: 0.55, label: 'Teatros y kioscos', hint: 'Teatros, pizzerías y kioscos: puede subir alguien pasado de copas.' },
  park: { crowd: 1.0, label: 'Plaza', hint: 'Paseantes, turistas y familias.' },
  bridge: { crowd: 1.0, label: 'Puente', hint: 'Pasás por abajo de un puente.' },
  shops: { crowd: 1.3, colado: 0.35, label: 'Comercios', hint: 'Mucha gente y puertas llenas: ojo con los colados.' },
  plaza: { crowd: 1.1, aggressive: 0.25, label: 'Plaza del Congreso', hint: 'Gente apurada y con poca paciencia.' },
  subway: { crowd: 1.4, label: 'Subte', hint: 'Combinación con el subte.' },
  terminal: { crowd: 1.5, label: 'Cabecera', hint: 'Cabecera del recorrido.' }
};

// Paradas del primer recorrido (ida). La vuelta usa la misma lista al revés.
// side: lado de la avenida donde está el lugar (la parada siempre es a la derecha).
export const route60 = {
  lineId: '60',
  name: 'Línea 60 - Constitución > Puente Saavedra',
  stops: [
    {
      id: 'constitucion', name: 'Constitución', street: 'Av. Brasil',
      tags: ['terminal', 'station'],
      places: [{ kind: 'station', label: 'Estación Constitución', side: 'left' }, { kind: 'kiosco', label: 'Kiosco', side: 'right' }]
    },
    {
      id: 'congreso', name: 'Congreso', street: 'Av. Callao',
      tags: ['plaza'],
      places: [{ kind: 'congreso', label: 'Congreso Nacional', side: 'left' }, { kind: 'molino', label: 'Confitería El Molino', side: 'right' }]
    },
    {
      id: 'corrientes', name: 'Callao y Corrientes', street: 'Av. Callao',
      tags: ['nightlife', 'shops'],
      places: [{ kind: 'theater', label: 'Teatros', side: 'left' }, { kind: 'pizzeria', label: 'Pizzería', side: 'right' }, { kind: 'kiosco', label: 'Kiosco 24 hs', side: 'right' }]
    },
    {
      id: 'rivadavia', name: 'Hospital Rivadavia', street: 'Av. Las Heras',
      tags: ['hospital'],
      places: [{ kind: 'hospital', label: 'Hospital Rivadavia', side: 'left' }, { kind: 'plazaLasHeras', label: 'Plaza Las Heras', side: 'right' }]
    },
    {
      id: 'plazaItalia', name: 'Plaza Italia', street: 'Av. Santa Fe',
      tags: ['park', 'subway'],
      places: [{ kind: 'ecoparque', label: 'Ecoparque', side: 'left' }, { kind: 'botanico', label: 'Jardín Botánico', side: 'right' }, { kind: 'rural', label: 'La Rural', side: 'left' }]
    },
    {
      id: 'pacifico', name: 'Pacífico', street: 'Av. Santa Fe',
      tags: ['bridge', 'station', 'shops'],
      places: [{ kind: 'railBridge', label: 'Puente Pacífico', side: 'over' }, { kind: 'shop', label: 'Comercios', side: 'left' }]
    },
    {
      id: 'hospitalMilitar', name: 'Hospital Militar', street: 'Av. Luis M. Campos',
      tags: ['hospital'],
      places: [{ kind: 'hospital', label: 'Hospital Militar Central', side: 'left' }]
    },
    {
      id: 'barrancas', name: 'Barrancas de Belgrano', street: 'Av. Juramento',
      tags: ['park', 'shops'],
      places: [{ kind: 'chinaArch', label: 'Barrio Chino', side: 'over' }, { kind: 'barrancas', label: 'Barrancas de Belgrano', side: 'left' }]
    },
    {
      id: 'cabildoCongreso', name: 'Cabildo y Congreso', street: 'Av. Cabildo',
      tags: ['subway', 'shops'],
      places: [{ kind: 'subte', label: 'Subte D', side: 'right' }, { kind: 'shop', label: 'Comercios', side: 'left' }]
    },
    {
      id: 'puenteSaavedra', name: 'Puente Saavedra', street: 'Av. Cabildo',
      tags: ['terminal', 'bridge'],
      places: [{ kind: 'highwayBridge', label: 'Puente Saavedra', side: 'over' }, { kind: 'kiosco', label: 'Kiosco', side: 'right' }]
    }
  ]
};

export function getRouteForLeg(leg) {
  const stops = leg === 'vuelta' ? [...route60.stops].reverse() : route60.stops;
  const from = stops[0].name;
  const to = stops[stops.length - 1].name;
  return { lineId: route60.lineId, leg, title: `Línea 60 · ${leg === 'vuelta' ? 'Vuelta' : 'Ida'}`, from, to, stops };
}
