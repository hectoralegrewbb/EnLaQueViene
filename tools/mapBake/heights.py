"""Alturas de edificios (Google Open Buildings 2.5D Temporal, junio 2023, CC BY 4.0 / ODbL).
Lee solo las ventanas del ráster que tocan el corredor y las guarda en disco."""
import json, os, numpy as np, rasterio
from rasterio.windows import Window
from pyproj import Transformer
os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN','EMPTY_DIR')
os.environ.setdefault('CPL_VSIL_CURL_ALLOWED_EXTENSIONS','.tif')
os.environ.setdefault('GDAL_HTTP_MULTIRANGE','YES')
os.environ.setdefault('GDAL_HTTP_MERGE_CONSECUTIVE_RANGES','YES')
os.environ.setdefault('VSI_CACHE','TRUE')
os.environ.setdefault('GDAL_HTTP_MAX_RETRY','5')
os.environ.setdefault('GDAL_HTTP_RETRY_DELAY','2')
to_utm = Transformer.from_crs(4326, 32721, always_xy=True)
_m = json.load(open('osm/man95.json'))
_pre = _m['uriPrefix'].replace('gs://','/vsicurl/https://storage.googleapis.com/')
_tiles = [(s['affineTransform']['translateX'], s['affineTransform']['translateY'], _pre + s['uris'][0]) for s in _m['tilesets'][0]['sources']]
def tiles_at(x, y): return [u for tx, ty, u in _tiles if tx <= x < tx + 12500 and ty - 12500 < y <= ty]
