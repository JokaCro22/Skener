import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import {createInterface} from 'node:readline'
import {createReadStream} from 'node:fs'
const run=promisify(execFile)
const get=async url=>(await run(process.platform==='win32'?'curl.exe':'curl',['-fsSL','--max-time','35','--retry','1',url],{maxBuffer:25000000})).stdout
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/[^a-z0-9]+/g,' ').trim()
const words=s=>clean(s).replace(/\b(ulica|ul|br|broj)\b/g,' ').replace(/\bset\b/g,'setaliste').replace(/(\d)\s+([a-z])$/,'$1$2').trim().split(/\s+/)
const street=s=>words(s).join(' ')
export function abbreviated(s){
 const parts=words(s)
 if(parts.length<3||!/^\d+[a-z]?$/.test(parts.at(-1))||parts.at(-2).length<4)return null
 return [...parts.slice(0,-2).map(x=>x[0]),...parts.slice(-2)].join(' ')
}
export function compatible(a,b){
 if(!abbreviated(a)||abbreviated(a)!==abbreviated(b))return false
 const right=words(b)
 return words(a).every((w,i)=>w===right[i]||w.length===1||right[i].length===1)
}
const city=s=>clean(s).replace(/^\d{5} /,'')
export const key=o=>[o.chain,o.id,o.city,o.address].join('|')
const addr=(chain,c,a)=>[chain,city(c),street(a)].join('|')
const valid=p=>Array.isArray(p)&&p[0]>42.35&&p[0]<46.6&&p[1]>13.45&&p[1]<19.5
const metres=(a,b)=>Math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*79000)
function add(map,k,p){
 if(!valid(p))return
 if(!map.has(k))map.set(k,p)
 else if(map.get(k)&&metres(map.get(k),p)>80)map.set(k,null)
}
async function retailers(chain,put){
 const split=(a,p,id)=>{let parts=a.split(',');if(parts.length>=2)put(parts.at(-1),parts[0],p,id)}
 switch(chain){
 case 'konzum':
  for(const o of JSON.parse(await get('https://trgovine.konzum.hr/api/locations/')).locations)
   split(o.address,o.coordinates,o.id)
  break
 case 'trgovina-krk':
  for(const o of JSON.parse(await get('https://trgovina-krk.hr/wp-admin/admin-ajax.php?action=nedjelje_map_fetch_stores')))
   split(o.adresa,o,o.title.match(/\b\d{6}\b/)?.[0])
  break
 case 'ntl':{
  const data=(await get('https://ntl.hr/prodajna-mjesta/')).match(/var locations = (.*?\]);/)[1]
  for(const o of JSON.parse(data))put(o.place,o.street,o.position)
  break
 }
 case 'boso':
  for(const [,lat,lng,a] of (await get('https://www.boso.hr/poslovnice/')).matchAll(/position:\s*\{lat:\s*([\d.]+), lng:\s*([\d.]+)\}[^}]*?Adresa:\s*([^<]+)/g))
   split(a.replace(/,\s*(Croatia|Hrvatska)\s*$/i,''),{lat,lng})
  break
 case 'tommy':
  for(const s of (await get('https://www.tommy.hr/prodavaonice')).split('"storeCode":"T-').slice(1)){
   const m=s.match(/^(\d+).*?"street":"([^"]+)","city":"([^"]+)".*?"latitude":([\d.]+),"longitude":([\d.]+)/)
   if(m)put(m[3],m[2],{lat:m[4],lng:m[5]},10000+Number(m[1]))
  }
  break
 case 'bakmaz':{
  const base='https://www.bakmaz.hr'
  const path=(await get(base+'/prodajna-mjesta')).match(/src="(\/assets\/index-[\w-]+\.js)"/)[1]
  for(const [,a,c,lat,lng] of (await get(base+path)).matchAll(/adresa:\x60([^\x60]+)\x60,grad:\x60([^\x60]+)\x60[^}]*?lat:([\d.]+),lng:([\d.]+)/g))put(c,a,{lat,lng})
  break
 }
 case 'plodine':
 case 'pivac':{
  const pl=chain==='plodine'
  const html=await get(pl?'https://www.plodine.hr/supermarketi':'https://www.pivac.hr/hr/prodajna-mjesta')
  for(const s of html.split(pl?'class="marker"':'data-lat="').slice(1)){
   const m=pl?s.match(/data-lat="([\d.]+)" data-lng="([\d.]+)"[\s\S]*?Upute kako do poslovnice<\/a><\/p>\s*<p>\s*([^<]+)/):s.match(/^([\d.]+)" data-lng="([\d.]+)"[\s\S]*?class="address">([^<]+)/)
   if(m)split(m[3],{lat:m[1],lng:m[2]})
  }
 }
 }
}
async function osm(wanted,places){
 const map=new Map()
 if(process.env.GITHUB_ACTIONS){
  const python='.geo-env/bin/python'
  await run('python3',['-m','venv','.geo-env'])
  await run(python,['-m','pip','install','--only-binary=:all:','osmium==4.4.0'],{timeout:90000})
  await run('curl',['-fsSL','--max-time','150','https://download.geofabrik.de/europe/croatia-latest.osm.pbf','-o','hr.osm.pbf'])
  await run(python,['points.py'],{timeout:180000})
 }
 if(!existsSync('points.ndjson'))throw Error('Nema lokalnog izvoda')
 for await(const line of createInterface({input:createReadStream('points.ndjson')})){
  const [y,x,kind,,name,,c,s,n]=JSON.parse(line)
  if(name&&['city','town','village','hamlet'].includes(kind)){
   const k=city(name)
   if(!places.has(k))places.set(k,[])
   places.get(k).push([y,x])
  }
  if(!c||!s||!n)continue
  const k=addr('',c,s+' '+n)
  if(wanted.has(k))add(map,k,[+y.toFixed(6),+x.toFixed(6)])
 }
 return map
}
const base='https://jokacro22.github.io/Skener/'
async function previous(){
 const folder=(await get(base)).match(/priceRoot="\.\/([\w.-]+)\/"/)[1]
 return JSON.parse(await get(base+folder+'/stores.json'))
}
export async function refresh(stores,date,dir){
 const seed=JSON.parse(readFileSync('locations.json'))
 const places=new Map(),sites=new Map(),short=new Map(),status={}
 const chains=['konzum','trgovina-krk','ntl','boso','bakmaz','tommy','pivac','plodine']
 const [old,backup,points]=await Promise.all([
  previous().catch(()=>null),get(base+'locations.json').then(JSON.parse).catch(()=>({})),
  osm(new Set(stores.map(o=>addr('',o.city,o.address))),places).catch(e=>{console.warn('OSM',e.message.slice(0,180));return null}),
  ...chains.map(async chain=>{
   let count=0
   try{
    await retailers(chain,(c,a,p,id)=>{
     if(!c||!a||!p)return
     const xy=[+Number(p.lat).toFixed(6),+Number(p.lng).toFixed(6)]
     if(!valid(xy))return
     count++
     const k=addr(chain,c,a)
     add(sites,k,xy)
     if(abbreviated(a)){
      const sk=addr(chain,c,abbreviated(a))
      if(!short.has(sk))short.set(sk,new Map())
      add(short.get(sk),a,xy)
     }
     if(id)add(sites,k+'|'+id,xy)
    })
   }catch(e){console.warn(chain,e.message.slice(0,130))}
   status[chain]=count
  })
 ])
 const {out,report}=resolveStores({stores,date,seed,old,sites,short,backup,points,status,places})
 console.log('GPS',report.located,report.counts,status,'Nove poslovnice',report.newStores?.length)
 writeFileSync(dir+'/locations.json',JSON.stringify(out))
 writeFileSync(dir+'/coverage.json',JSON.stringify(report))
 return report
}
export function resolveStores({stores,date,seed={},old,sites=new Map(),short=new Map(),backup={},points,status,places=new Map()}){
 const anchors=new Map()
 for(const [k,p] of Object.entries(seed)){
  const c=city(k.split('|')[2])
  if(!anchors.has(c))anchors.set(c,[])
  anchors.get(c).push(p)
 }
 const known=new Set(old?.map(o=>o.chain+'|'+o.id))
 const out={},added=[],counts={},keys=new Set(stores.map(key))
 const unique=new Map(),shortCounts=new Map()
 for(const o of stores){
  const k=addr(o.chain,o.city,o.address)
  unique.set(k,(unique.get(k)||0)+1)
  const sk=addr(o.chain,o.city,abbreviated(o.address)||'')
  shortCounts.set(sk,(shortCounts.get(sk)||0)+1)
 }
 for(const o of stores){
  const k=key(o),a=addr(o.chain,o.city,o.address)
  const exact=sites.get(a+'|'+o.id)
  let official=exact||(unique.get(a)===1&&sites.get(a))
  const sk=addr(o.chain,o.city,abbreviated(o.address)||'')
  if(!sites.has(a)&&shortCounts.get(sk)===1&&short.get(sk)?.size===1){
   const [[other,p]]=short.get(sk)
   if(compatible(o.address,other))official=p
  }
  const point=points?.get(addr('',o.city,o.address))
  const c=city(o.city)
  const centers=places.get(c)||(anchors.get(c)?.length>=3?anchors.get(c):[])
  const sources={seed:seed[k],official,previous:backup[k],osm:point}
  for(const [source,p] of Object.entries(sources)){
   if(!valid(p))continue
   if(source!=='seed'&&centers.length&&centers.every(q=>metres(q,p)>20000))continue
   if(source==='official'&&valid(point)&&metres(point,p)>500)continue
   out[k]=p
   counts[source]=(counts[source]||0)+1
   break
  }
  if(old&&!known.has(o.chain+'|'+o.id))added.push({...o,gps:!!out[k]})
 }
 const report={date,stores:keys.size,located:Object.keys(out).length,counts,status,osm:!!points,newStores:old?added:null,missing:[...keys].filter(k=>!out[k])}
 return {out,report}
}
