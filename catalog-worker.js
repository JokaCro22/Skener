function normalize(s){
 return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/[^a-z0-9]+/g,' ').trim()
}
function rolls(title){
 const t=title.toLowerCase()
 if(/\d\s*\+\s*\d/.test(t))return null
 const nums=[...t.matchAll(/\b([1-9]\d?)\s*(?:rola\b|role\b|roli\b|kom\b|\/1\b|[x×]\s*\d{3}\b)/g)].map(m=>Number(m[1]))
 return new Set(nums).size===1&&nums[0]<=48?nums[0]:null
}
function tableEggs(t){
 if(!/\bjaja\b/.test(t))return false
 if(/\b(?:za|bez|od|s|sa) jaja\b|\b(?:vaf|oblat|biskvit|oslik|stakl|stapic|offert|ukv|uzork|cok|usk|salvet|tubi|dek|pvc|vise|saren|vezic|objes|ukras|boj|pisan|slat|krem|kinder|mlijec|punjen|tekuc|paster|rezac|kuhal|tjesten|rezan|majone|keks|kutij|set|plastic|stirop|drven|vjes|kosar|salat|igrac|bombon|zelatin|kakao|marcip|prepel|patk|gusc|stalak|posud|spuzv|ambalaz|kalup|mutil|naljep|svijec|milka|lindt|ferrero)\w*|\d\s*(?:g|kg|ml|cm|mm)\b/.test(t))return false
 return t==='jaja'||/\b(?:svj\b|svjez|konz\b|konzum(n\w*)?\b|koko|domac|uzgo|podni|slobodni|kavez|razred|klasa|bio\b|eko|agrokoka|lukac|luneta)\w*/.test(t)||
 /^(?:bio )?jaja (?:(?:jaja|plodine|zito|galov|tomazin|farma|jaje|pu|s|m|l|xl) ){0,4}(?:6|10|12|15|18|20|24|30)\s*(?:1\b|kom\w*)(?:$| (?:pivac|piko|perfa|farma|agrkoka|agrokoka|samita|tomazin|galov|koka|m|l|s|xl|pak|ntl|podn|gala)\b)/.test(t)||
 /\bjaja (?:s|m|l|xl)$/.test(t)
}

let cached='',rows=[],total=0
function search({q,city,sort,offset,view,distances,eggMode}){
 const term=normalize(q)
 const eggs=term==='jaja'&&eggMode!=='all'
 const paper=/\b(wc|toal\w*)\b/.test(term)&&term.includes('papir')
 const dry=paper&&!term.includes('vlaz')
 const words=term.split(' ').filter(w=>!paper||!(/^(wc|toal\w*|papir)$/.test(w)))
 const key=JSON.stringify([term,eggs,city,view,sort,distances?[...distances]:null])
 const end=Number(offset)+20
 const compare=(a,b)=>(sort==='near'?a.distance-b.distance:sort==='unit'?a.unit-b.unit:sort==='desc'?b.price-a.price:a.price-b.price)||a.price-b.price||a.title.localeCompare(b.title,'hr')||a.branch-b.branch||a.code.localeCompare(b.code)
 if(cached!==key||end>rows.length&&rows.length<total){
 // Equal barcodes always belong to the same shard. Keep only the best pages across shards.
 const limit=Math.max(100,end)
 let found=new Map(),next=[],size=0,shard=-1
 function flush(){
 for(const row of found.values()){
 if(sort==='unit'&&!row.unit)continue
 size++
 next.push(row)
 if(next.length>=limit+2048){next.sort(compare);next.length=limit}
 }
 found.clear()
 }
 if(term.replaceAll(' ','').length>=3)for(let i=0;i<titles.length;i++){
 const t=titles[i]
 if(paper&&(!t.includes('papir')||! /\b(wc|toal\w*)\b/.test(t)))continue
 if(dry&&/\b(vlaz\w*|wet|vl|maram\w*)\b/.test(t))continue
 if(dry&&!term.includes("list")&&!term.includes("sloziv")&&/\b(listic\w*|sloziv\w*|100list|list\s+100)\b/.test(t))continue
 if(!words.every(w=>t.includes(w)))continue
 if(eggs&&!tableEggs(t))continue
 const [code,title,groups]=JSON.parse(lines[i])
 const part=Number(code)%128
 if(shard!==part){flush();shard=part}
 const r={code,title,chain:shops[groups[0][1]].chain}
 const group=r.chain+':'+r.code
 const count=dry&&!/listic|sloziv/.test(t)?rolls(r.title):null
 for(const [cents,...branches] of groups){const p=cents/100

 for(const branch of branches){
 const o=shops[branch]
 if(!o||(city&&o.city!==city))continue
 const distance=distances?.get(o.chain+':'+o.id)
 if(distances&&distance==null)continue
 const id=view==='all'?group+':'+branch:group
 const best=found.get(id)
 if(best&&(best.price<p||(best.price===p&&!(distance<best.distance))))continue
 found.set(id,{branch,distance,price:p,code,title,count,unit:count?p/count:null})
 if(view!=='all'&&!distances)break
 }
 }
 }
 flush()
 rows=next.sort(compare).slice(0,limit)
 cached=key;total=size
 }
 return {total,items:rows.slice(+offset,end).map(({branch,...item})=>({...shops[branch],...item})),dry}
}
let shops,root,loading,latest
const titles=[],lines=[]
async function load(){
 let index=0,done=0
 async function part(){
 while(index<128){
 const r=await fetch(root+(index++)+'.bin')
 if(!r.ok)throw Error('Katalog')
 const text=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text()
 for(const line of text.split('\n')){
 titles.push(normalize(JSON.parse(line)[1]));lines.push(line)
 }
 postMessage({progress:Math.ceil(++done*100/128)})
 }
 }
 await Promise.all(Array.from({length:5},part))
}
onmessage=async({data})=>{
 if(data.shops){shops=data.shops;root=data.root;for(const o of shops)o.city=o.city.trim().toLocaleUpperCase('hr');return}
 latest=data.id
 try{
 await (loading??=load())
 if(data.id===latest)postMessage({id:data.id,date:data.date,...search(data.params)})
 }catch(e){postMessage({id:data.id,error:e.message})}
}
