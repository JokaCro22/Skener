import sys,json
sys.path.insert(0,'.geo-libs')
import osmium as m
f=open('points.ndjson','w',encoding='utf8')
for o in m.FileProcessor('hr.osm.pbf',m.osm.NODE|m.osm.WAY).with_locations().with_filter(m.filter.KeyFilter('addr:housenumber','place','shop','amenity')):
 t=o.tags
 place=t.get('place','')
 if place not in ['city','town','village','hamlet','suburb']:place=''
 shop=t.get('shop','') or ('fuel' if t.get('amenity')=='fuel' else '')
 num=t.get('addr:housenumber','')
 if not (place or shop or num):continue
 if o.is_node():x,y=o.location.lon,o.location.lat
 else:
  co=[(a.lon,a.lat) for a in o.nodes if a.location.valid()]
  if not co:continue
  x,y=[sum(v)/len(v) for v in zip(*co)]
 print(json.dumps([round(y,6),round(x,6),place,shop,t.get('name',''),t.get('brand',''),t.get('addr:city',''),t.get('addr:street','') or t.get('addr:place',''),num,t.get('ref','')],ensure_ascii=False),file=f)
