// Esquinas reales donde dobla la Línea 60. `after` es el índice de la parada anterior.
// Las coordenadas son aproximadas (esquina de las dos calles); dan el rumbo de cada tramo.
// `street` es la calle a la que entra el colectivo al doblar.

export const idaCorners = [
  { after: 0, street: 'Av. de Mayo', lat: -34.6088, lng: -58.3866 },
  { after: 0, street: 'Av. Callao', lat: -34.6094, lng: -58.3920 },
  { after: 2, street: 'Tucumán', lat: -34.6025, lng: -58.3924 },
  { after: 2, street: 'Ayacucho', lat: -34.6021, lng: -58.3954 },
  { after: 2, street: 'Av. Las Heras', lat: -34.5899, lng: -58.3925 },
  { after: 3, street: 'Av. Santa Fe', lat: -34.5814, lng: -58.4195 },
  { after: 5, street: 'Av. Luis M. Campos', lat: -34.5768, lng: -58.4300 },
  { after: 6, street: 'Virrey Vértiz', lat: -34.5655, lng: -58.4395 },
  { after: 6, street: 'Av. Juramento', lat: -34.5575, lng: -58.4470 },
  { after: 7, street: 'Av. Cabildo', lat: -34.5617, lng: -58.4563 }
];

export const vueltaCorners = [
  { after: 1, street: 'Av. Juramento', lat: -34.5617, lng: -58.4563 },
  { after: 2, street: 'Virrey Vértiz', lat: -34.5575, lng: -58.4470 },
  { after: 2, street: 'Av. Luis M. Campos', lat: -34.5655, lng: -58.4395 },
  { after: 3, street: 'Av. Santa Fe', lat: -34.5768, lng: -58.4300 },
  { after: 5, street: 'Av. Las Heras', lat: -34.5814, lng: -58.4195 },
  { after: 6, street: 'Junín', lat: -34.5905, lng: -58.3955 },
  { after: 7, street: 'Juncal', lat: -34.5868, lng: -58.3912 },
  { after: 7, street: 'Av. Corrientes', lat: -34.6040, lng: -58.3870 },
  { after: 8, street: 'Rodríguez Peña', lat: -34.6041, lng: -58.3906 },
  { after: 8, street: 'Av. Rivadavia', lat: -34.6093, lng: -58.3909 },
  { after: 9, street: 'Solís', lat: -34.6097, lng: -58.3893 },
  { after: 9, street: 'Hipólito Yrigoyen', lat: -34.6105, lng: -58.3893 },
  { after: 9, street: 'Santiago del Estero', lat: -34.6107, lng: -58.3836 },
  { after: 9, street: 'Av. Brasil', lat: -34.6270, lng: -58.3836 }
];
