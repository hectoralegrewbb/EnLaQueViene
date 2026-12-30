// Paradas que comparten las líneas que salen de Puente Saavedra hacia el norte (203, 365 y 228).
// lat/lng aproximadas: ubicación de la parada o del lugar principal, para el mapa y los kilómetros.

export const puenteSaavedraNorte = {
  id: 'puenteSaavedraNorte', name: 'Puente Saavedra', street: 'Av. Maipú', lat: -34.5392, lng: -58.4772,
  zone: 'city',
  tags: ['terminal', 'bridge'],
  places: [
    { kind: 'highwayBridge', label: 'Puente Saavedra', side: 'over', note: 'Del Puente Saavedra para allá ya es provincia: arranca Vicente López.' },
    { kind: 'kiosco', label: 'Kiosco de la terminal', side: 'right' }
  ]
};

export const olivos = {
  id: 'olivos', name: 'Olivos', street: 'Av. Maipú', lat: -34.5128, lng: -58.4862,
  zone: 'suburb',
  tags: ['shops'],
  places: [
    { kind: 'plaza', label: 'Quinta de Olivos', side: 'right', note: 'Por Maipú se pasa al lado de la Quinta de Olivos, la residencia presidencial.' },
    { kind: 'shop', label: 'Comercios de Maipú', side: 'left' }
  ]
};

export const martinez = {
  id: 'martinez', name: 'Martínez', street: 'Av. Santa Fe', lat: -34.4925, lng: -58.5010,
  zone: 'suburb',
  tags: ['shops', 'station'],
  places: [
    { kind: 'station', label: 'Estación Martínez', side: 'left', note: 'La estación Martínez es del Mitre, ramal Tigre.' },
    { kind: 'shop', label: 'Comercios de Santa Fe', side: 'right' }
  ]
};

export const sanIsidro = {
  id: 'sanIsidro', name: 'San Isidro', street: 'Av. Centenario', lat: -34.4718, lng: -58.5110,
  zone: 'suburb',
  tags: ['tourism', 'park'],
  places: [
    { kind: 'church', label: 'Catedral de San Isidro', side: 'right', note: 'La Catedral de San Isidro es neogótica y se inauguró en 1895.' },
    { kind: 'plaza', label: 'Plaza Mitre', side: 'left' }
  ]
};

export const ruta197Panamericana = {
  id: 'ruta197Panamericana', name: 'Ruta 197 y Panamericana', street: 'Ruta 197', lat: -34.4664, lng: -58.6475,
  zone: 'route',
  tags: ['bridge', 'shops'],
  places: [
    { kind: 'highwayBridge', label: 'Panamericana', side: 'over', note: 'Por arriba pasa la Panamericana, con el tránsito de todo el norte.' },
    { kind: 'factory', label: 'Fábrica Ford', side: 'left', note: 'La planta de Ford en Pacheco está al costado de la Panamericana.' }
  ]
};

export const tortugas = {
  id: 'tortugas', name: 'Tortugas Open Mall', street: 'Panamericana ramal Pilar', lat: -34.4318, lng: -58.7466,
  zone: 'highway',
  tags: ['shops'],
  places: [
    { kind: 'mall', label: 'Tortugas Open Mall', side: 'right', note: 'El Tortugas Open Mall está sobre la colectora del ramal Pilar.' }
  ]
};
