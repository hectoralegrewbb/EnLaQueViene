// Lugares reales del recorrido con su dato. Se juntan en el álbum al pasar o parar cerca.
// match: nombre del lugar o de la parada tal como viene del mapa (OpenStreetMap).
export const places = [
  { id: 'constitucion', match: ['Plaza de la Constitución', 'Plaza Constitución', 'Centro de Trasbordo Constitución'], title: 'Plaza Constitución', kind: 'station', note: 'Terminal del tren Roca y del subte C. Acá arranca media ciudad.' },
  { id: 'congreso', match: ['Congreso de la Nación Argentina'], title: 'Congreso de la Nación', kind: 'gov', note: 'Se inauguró en 1906. La cúpula verde ronda los 80 metros.' },
  { id: 'molino', match: ['Confitería El Molino'], title: 'Confitería El Molino', kind: 'gov', note: 'Art nouveau de 1916, con aspas de molino en la fachada.' },
  { id: 'kmCero', match: ['Plaza Mariano Moreno'], title: 'Kilómetro cero', kind: 'park', note: 'En Plaza Mariano Moreno está el monolito desde donde se miden las rutas nacionales.' },
  { id: 'lorea', match: ['Plaza Lorea'], title: 'Plaza Lorea', kind: 'park', note: 'Lleva el nombre de Isidro Lorea, el tallista del altar mayor de la Catedral.' },
  { id: 'aguas', match: ['Palacio de Aguas Corrientes'], title: 'Palacio de Aguas Corrientes', kind: 'gov', note: 'De 1894: por fuera un palacio, por dentro doce tanques de agua.' },
  { id: 'salvador', match: ['Colegio del Salvador', 'Iglesia San Salvador'], title: 'Colegio del Salvador', kind: 'school', note: 'El colegio de los jesuitas sobre Callao.' },
  { id: 'ingenieria', match: ['Facultad de Ingeniería'], title: 'Facultad de Ingeniería', kind: 'school', note: 'El edificio neogótico de Las Heras nunca se terminó: le faltan las torres.' },
  { id: 'rivadavia', match: ['Hospital Rivadavia'], title: 'Hospital Rivadavia', kind: 'hospital', note: 'De los más antiguos de la ciudad: nació en 1774 como Hospital de Mujeres.' },
  { id: 'lasHeras', match: ['Parque General Juan Gregorio de Las Heras', 'Parque Las Heras'], title: 'Parque Las Heras', kind: 'park', note: 'Donde hoy se toma mate estuvo la Penitenciaría Nacional.' },
  { id: 'botanico', match: ['Jardín Botánico Carlos Thays', 'Jardín Botánico'], title: 'Jardín Botánico', kind: 'park', note: 'Lo diseñó Carlos Thays y abrió en 1898.' },
  { id: 'ecoparque', match: ['Ecoparque', 'Zoológico'], title: 'Ecoparque', kind: 'park', note: 'El viejo Zoológico de 1888. Desde 2016 es Ecoparque.' },
  { id: 'plazaItalia', match: ['Plaza Italia'], title: 'Plaza Italia', kind: 'park', note: 'En el medio, Garibaldi a caballo mira pasar los colectivos.' },
  { id: 'rural', match: ['Pabellón Frers', 'Pabellón Ocre'], title: 'La Rural', kind: 'theater', note: 'Acá se hace la Feria del Libro.' },
  { id: 'granaderos', match: ['Regimiento de Granaderos'], title: 'Regimiento de Granaderos', kind: 'gov', note: 'La casa de los Granaderos a Caballo, los que creó San Martín.' },
  { id: 'patricios', match: ['Regimiento de Patricios'], title: 'Regimiento de Patricios', kind: 'gov', note: 'El regimiento más antiguo del Ejército: viene de 1806.' },
  { id: 'militar', match: ['Hospital Militar'], title: 'Hospital Militar', kind: 'hospital', note: 'Hospital Militar Central, sobre Luis María Campos.' },
  { id: 'abadia', match: ['El Solar de la Abadía', 'Solar de la Abadía'], title: 'Solar de la Abadía', kind: 'mall', note: 'El shopping de Las Cañitas.' },
  { id: 'barrancas', match: ['Plaza Barrancas de Belgrano', 'Barrancas de Belgrano'], title: 'Barrancas de Belgrano', kind: 'park', note: 'Hay una réplica chica de la Estatua de la Libertad y una glorieta donde se baila tango.' },
  { id: 'belgrano', match: ['Plaza General Manuel Belgrano', 'Plaza Belgrano'], title: 'Plaza Belgrano', kind: 'park', note: 'Enfrente está la Redonda, la iglesia de planta circular de Belgrano.' },
  { id: 'subteD', match: ['Congreso de Tucumán'], title: 'Congreso de Tucumán', kind: 'subway', note: 'Cabecera de la línea D del subte.' },
  { id: 'puenteSaavedra', match: ['General Paz', 'Puente Saavedra', 'Terminal Saavedra', 'Terminal línea 203'], title: 'Puente Saavedra', kind: 'station', note: 'Cruza la General Paz: de un lado la Capital, del otro la provincia.' },
  { id: 'hipodromo', match: ['Hipódromo de San Isidro'], title: 'Hipódromo de San Isidro', kind: 'park', note: 'Se corre desde 1935 y tiene una pista de césped enorme.' },
  { id: 'sanIsidro', match: ['Estación San Isidro', 'Municipalidad de San Isidro'], title: 'San Isidro', kind: 'station', note: 'La estación del Mitre, a pocas cuadras de la Catedral.' },
  { id: 'miserere', match: ['Plaza Miserere'], title: 'Plaza Miserere', kind: 'park', note: 'La plaza de Once. Ahí descansa Bernardino Rivadavia.' },
  { id: 'britanico', match: ['Hospital Británico de Buenos Aires', 'Hospital Británico'], title: 'Hospital Británico', kind: 'hospital', note: 'Funciona desde 1844.' },
  { id: 'malbran', match: ['Instituto Doctor C. G. Malbrán'], title: 'Instituto Malbrán', kind: 'hospital', note: 'El laboratorio de referencia de todo el país.' },
  { id: 'muniz', match: ['Hospital Muñiz'], title: 'Hospital Muñiz', kind: 'hospital', note: 'El hospital de infecciosas, en Parque Patricios.' },
  { id: 'pulgas', match: ['Mercado de las Pulgas'], title: 'Mercado de las Pulgas', kind: 'mall', note: 'Muebles viejos, lámparas y tesoros en Dorrego y Álvarez Thomas.' },
  { id: 'mafalda', match: ['Plaza Mafalda'], title: 'Plaza Mafalda', kind: 'park', note: 'Colegiales le puso a su plaza el nombre de la nena más preguntona.' },
  { id: 'dot', match: ['Dot Baires'], title: 'Dot Baires', kind: 'mall', note: 'El shopping donde se juntan la General Paz y la Panamericana.' },
  { id: 'escobar', match: ['Maschwitz Mall'], title: 'Maschwitz', kind: 'mall', note: 'Paseo de compras armado con materiales de demolición.' },
  { id: 'austral', match: ['Hospital Universitario Austral'], title: 'Hospital Austral', kind: 'hospital', note: 'El hospital universitario de Pilar, entre el centro y Derqui.' },
  { id: 'pilar', match: ['Plaza Estación Pilar', 'Estación Pilar', 'Estación Pilar Sector Playón'], title: 'Estación Pilar', kind: 'station', note: 'Estación del San Martín y nudo de todos los colectivos de Pilar.' },
  { id: 'derqui', match: ['Estación Derqui', 'Plaza Teófilo Tolosa'], title: 'Presidente Derqui', kind: 'station', note: 'Derqui creció alrededor de la estación del San Martín.' },
  { id: 'laferrere', match: ['Estación Gregorio de Laferrere'], title: 'Laferrere', kind: 'station', note: 'Lleva el nombre del dramaturgo que fundó el pueblo.' },
  { id: 'lujan', match: ['Terminal Luján'], title: 'Luján', kind: 'church', note: 'La basílica neogótica recibe peregrinos todo el año.' },
  { id: 'liniers', match: ['Terminal Puente Liniers'], title: 'Liniers', kind: 'station', note: 'San Cayetano, la feria y uno de los nudos de colectivos más grandes del oeste.' }
];

const byName = new Map(places.flatMap((p) => p.match.map((m) => [m.toLowerCase(), p])));

export function placeFor(name) {
  return byName.get((name || '').toLowerCase()) || null;
}

export function noteFor(name) {
  const p = placeFor(name);
  return p ? p.note : null;
}

// Del mapa salen miles de nombres: en la calle solo se muestran los que sirven de referencia.
const rules = {
  park: /^(plaza|parque|jard[ií]n|paseo|ecoparque|hip[oó]dromo|rotonda|cementerio)/i,
  hospital: /^(hospital|sanatorio|instituto doctor)/i,
  church: /^(parroquia|bas[ií]lica|catedral|iglesia|san cayetano)/i,
  station: /^(estaci[oó]n(?!amiento)|terminal|centro de tras)/i,
  gov: /(congreso|municipalidad|biblioteca|palacio|bomberos|correo|comisar[ií]a|sindicato|posta)/i,
  theater: /(teatro|cine|museo|molino|groove|niceto|pabell[oó]n|centro cultural|predio)/i,
  mall: /(coto|carrefour|disco|dot |chango|makro|galer[ií]a|mercado|mall|shopping|abad[ií]a|feria|mcdonald)/i,
  school: /(universidad|facultad|colegio|escuela|instituto)/i,
  hotel: /hotel/i,
  subway: /./
};

export function isLandmark(kind, name) {
  return !!placeFor(name) || (rules[kind] ? rules[kind].test(name) : false);
}
