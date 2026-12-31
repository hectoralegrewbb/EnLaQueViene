"""Copas de árboles (High Resolution Canopy Height, Meta y WRI, CC BY 4.0), ~1 m por píxel."""
import os, math, numpy as np, rasterio
from rasterio.windows import from_bounds
from pyproj import Transformer
import heights  # reutiliza la configuración de GDAL
to_merc = Transformer.from_crs(4326, 3857, always_xy=True)
BASE = '/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/{}.tif'
def quadkey(lat, lng, z=9):
    n = 2 ** z; x = int((lng + 180) / 360 * n); r = math.radians(lat); y = int((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n)
    return ''.join(str(((x >> i) & 1) + 2 * ((y >> i) & 1)) for i in range(z - 1, -1, -1))
