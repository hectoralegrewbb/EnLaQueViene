import json, os, subprocess, sys, time
UA = 'EnLaQueViene-mapbake/1.0 (github.com/hectoralegrewbb/EnLaQueViene)'
def get(path, cache):
    f = f'osm/{cache}.json'
    if not os.path.exists(f):
        r = subprocess.run(['curl','-sS','-m','90','--compressed','-A',UA,'-f','-o',f,'https://api.openstreetmap.org/api/0.6/'+path], capture_output=True, text=True)
        if r.returncode: raise SystemExit(f'{path}: {r.stderr.strip()}')
        time.sleep(1.0)
    return json.load(open(f))
def relation_full(rid): return get(f'relation/{rid}/full.json', f'rel_{rid}')
def way_relations(wid): return get(f'way/{wid}/relations.json', f'wayrel_{wid}')
def node_relations(nid): return get(f'node/{nid}/relations.json', f'noderel_{nid}')
