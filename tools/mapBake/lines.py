"""Relaciones de OSM que usa cada línea del juego y dónde se corta (paradas de inicio y fin; None = toda)."""
LINES = {
 '60':  {'ida': (6323169, 'Plaza Constitución', 'Estación San Isidro'), 'vuelta': (6323170, 'Estación San Isidro', 'Santiago del Estero y Constitución')},
 '203': {'ida': (13752174, None, 'Estación Pilar'), 'vuelta': (13751744, 'Pilar Sector Tomás Márquez', None)},
 '365': {'ida': (13875052, None, None), 'vuelta': (14181455, None, None)},
 '228': {'ida': (18820791, None, None), 'vuelta': (18820790, None, None)},
 '520': {'ida': (20604010, None, None), 'vuelta': (20604011, None, None)},
 '57':  {'ida': (3236382, None, None), 'vuelta': (3238344, None, None)},
 '510': {'ida': (20010275, None, None), 'vuelta': (20010386, None, None)},
 '90':  {'ida': (19481773, None, None), 'vuelta': (19481774, None, None)},
 '325': {'ida': (9071888, None, None), 'vuelta': (8275120, None, None)},
}

CENTRAL = 'Terminal La Central, Derqui'
# Cabeceras que OSM no tiene como parada: el recorrido empieza antes de la primera (HEADS) o sigue después de la última (TAILS).
HEADS = {('90', 'ida'): 'Barrio 21-24', ('228', 'vuelta'): CENTRAL}
TAILS = {('90', 'vuelta'): 'Barrio 21-24', ('228', 'ida'): CENTRAL, ('520', 'ida'): CENTRAL, ('520', 'vuelta'): 'Estación Pilar', ('365', 'ida'): 'Terminal Línea 365 Cuartel V'}
# Paradas cargadas solo en la otra mano (o en otra línea) que este sentido también tiene.
DERQUI = {'Perón y Ruta 8': (-34.4510803, -58.8704049), 'Estación Derqui': (-34.4912804, -58.8391675)}
EXTRA = {('520', 'ida'): DERQUI, ('228', 'ida'): DERQUI, ('365', 'ida'): {'Barrio Stefani': (-34.5525982, -58.8220225)}, ('203', 'ida'): {'Estación Pilar': (-34.4682709, -58.9081217)}}
RENAME = {'Terminal La Central de Escobar': CENTRAL, '202': 'Ruta 202', '197': 'Ruta 197'}
