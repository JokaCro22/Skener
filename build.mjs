import {refresh} from './geo.mjs'
import {addNovalis} from './novalis.mjs'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {isOffer} from './offers.mjs'
const {date,name}=JSON.parse(readFileSync('current.json'))
const db=new DatabaseSync(name,{readOnly:true})
const stores=db.prepare('select * from stores').all()
const ids=new Map(stores.map((s,i)=>[s.chain+':'+s.id,i]))
const version=name+'-gps3'
const dir='public/'+version
mkdirSync(dir,{recursive:true})
const pieces=Array.from({length:128},()=>[])
let count=0
for(const row of db.prepare('select * from items').iterate()){
 if(!isOffer(row))continue
 const offers=[]
 for(const [price,list] of Object.entries(JSON.parse(row.offers))){
 const loc=list.map(id=>ids.get(row.chain+':'+id)).filter(i=>i!==undefined)
 if(loc.length)offers.push([Math.round(+price*100),...loc])
 }
 if(!offers.length)continue
 pieces[Number(row.code)%128].push(JSON.stringify([row.code,row.title,offers]))
 count++
}
addNovalis(date,stores,pieces)
if(!count||!stores.length||!pieces.every(p=>p.length))throw Error('Nepotpuni podaci')
writeFileSync(dir+'/stores.json',JSON.stringify(stores))
let size=0
for(const [i,piece] of pieces.entries()){
 const bytes=gzipSync(piece.join('\n'))
 writeFileSync(dir+'/'+i+'.bin',bytes);size+=bytes.length
}
console.log({date,count,stores:stores.length,size})
const coverage=await refresh(stores,date,dir)
copyFileSync(dir+'/locations.json','public/locations.json')
for(const file of ['scanner.js','ZXING-LICENSE.txt','WASM-LICENSE.txt'])copyFileSync(file,'public/'+file)
const gpsSummary='GPS pokriva '+coverage.located.toLocaleString('hr-HR')+' od '+coverage.stores.toLocaleString('hr-HR')+' poslovnica u Hrvatskoj. '
const html=readFileSync('index.html','utf8').replace('Prikazane su poslovnice s poznatim koordinatama. ',gpsSummary).replace("el.src='/scanner.js'","el.src='./scanner.js'").replace('<script>',()=>'<script>const priceRoot="./'+version+'/",priceDate="'+date+'";</script><script src="./static.js?v=filters1"></script><script>').replaceAll("await fetch('/","await staticFetch('/").replace('await fetch(url)','await staticFetch(url)')
writeFileSync('public/index.html',html)
copyFileSync('static.js','public/static.js')
copyFileSync('catalog-worker.js','public/catalog-worker.js')
