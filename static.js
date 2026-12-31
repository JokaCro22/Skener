let storeRequest,catalogThread,staticId=0
const waiting=new Map()
function staticStores(){
 return storeRequest??=fetch(priceRoot+'stores.json').then(r=>r.json()).catch(e=>{storeRequest=null;throw e})
}
async function staticFetch(path,{signal,distances}={}){
 const url=new URL(path,location.href),p=url.searchParams
 const shops=await staticStores()
 const reply=data=>({ok:true,json:async()=>data})
 if(url.pathname==='/stores')return reply(shops)
 if(url.pathname==='/search'){
 if(!catalogThread){
 catalogThread=new Worker('./catalog-worker.js?v=filters1')
 catalogThread.onmessage=({data})=>{
 if(data.progress){
 const el=document.querySelector('#searchStatus')
 if(waiting.size)el.textContent='Učitavam katalog za pretragu… '+data.progress+' %'
 return
 }
 const task=waiting.get(data.id)
 if(task){waiting.delete(data.id);data.error?task.reject(Error(data.error)):task.resolve(reply(data))}
 }
 catalogThread.onerror=()=>{
 for(const t of waiting.values())t.reject(Error('Katalog'))
 waiting.clear();catalogThread.terminate();catalogThread=null
 }
 catalogThread.postMessage({shops,root:priceRoot})
 }
 if(signal?.aborted)throw Error('Prekinuto')
 return new Promise((resolve,reject)=>{
 const id=++staticId
 waiting.set(id,{resolve,reject})
 signal?.addEventListener('abort',()=>{waiting.delete(id);reject(Error('Prekinuto'))},{once:true})
 catalogThread.postMessage({id,params:{...Object.fromEntries(p),distances},date:priceDate})
 })
 }
 const code=p.get('code'),matches=new Map()
 const response=await fetch(priceRoot+(Number(code)%128)+'.bin')
 if(!response.ok)throw Error('Osvježi stranicu')
 const lines=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).text()
 let title
 for(const line of lines.split('\n')){
 if(!line.startsWith('["'+code+'",'))continue
 const [,name,groups]=JSON.parse(line)
 title??=name
 for(const [cents,...branches] of groups)for(const i of branches){
 const o=shops[i],key=o.chain+':'+o.id
 if(!matches.has(key)||matches.get(key).price>cents/100)matches.set(key,{...o,price:cents/100})
 }
 }
 const offers=[...matches.values()].sort((a,b)=>a.price-b.price)
 return reply({title,date:priceDate,total:offers.length,offers:p.has('quick')?[matches.get(p.get('branch'))].filter(Boolean):offers})
}
