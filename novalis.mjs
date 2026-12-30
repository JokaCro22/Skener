import {execFileSync} from 'node:child_process'
import {isOffer} from './offers.mjs'
const curl=process.platform==='win32'?'curl.exe':'curl'
const download=url=>execFileSync(curl,['-fsS','--max-time','55','--retry','1',url],{encoding:'utf8',maxBuffer:30000000})
const branches=[
 ['900','Čiponjac III/2 · Hiper prehrana','Ciponjac_III_2'],
 ['903','Josipa Kunkere 8 · Novalis Expres','Josipa_Kunkere_8']
]
function parse(line){
 const cols=[]
 let part='',quoted=false
 for(let i=0;i<line.length;i++){
 const c=line[i]
 if(c==='"'){
 if(quoted&&line[i+1]==='"'){part+='"';i++}else quoted=!quoted
 }else if(c===';'&&!quoted){cols.push(part);part=''}
 else part+=c
 }
 cols.push(part)
 return cols
}
export function addNovalis(date,stores,pieces){
 if(stores.some(o=>o.chain==='novalis'))return
 let html
 try{html=download('https://novalis.hr/info-o-cijenama/')}catch{console.warn('Novalis nije dostupan');return}
 for(const [id,address,slug] of branches){
 try{
 const day=date.replaceAll('-','')
 const link=[...html.matchAll(/href="([^"]+\.csv)"/g)].map(m=>m[1].replace(/&#038;|&amp;/g,'&')).find(u=>u.startsWith('https://novalis.hr/?skc_download=1&skc_store='+id+'&skc_day='+day+'&')&&u.includes('_Prodavaona_'+slug+'_Novalja_'+id+'_ROBA_'))
 if(!link){console.warn('Nema cjenika za',id,date);continue}
 const lines=download(link).split(/\r?\n/)
 if(!lines[0].includes('Maloprodajna cijena')||!lines[0].includes('EAN barkod'))throw Error('Stupci')
 const goods=new Map()
 for(const line of lines.slice(1)){
 const cols=parse(line)
 if(cols.length!==11)continue
 const title=cols[0].trim(),code=(cols[9]||cols[8]).trim(),price=Math.round(Number(cols[5].replace(',','.'))*100)
 if(!title||!isOffer({title})||!/^([0-9]{8}|[0-9]{12,14})$/.test(code)||/^0+$/.test(code)||!Number.isSafeInteger(price)||price<=0)continue
 if(goods.has(code)&&goods.get(code)?.price!==price){goods.set(code,null);continue}
 goods.set(code,{title,price})
 }
 if(goods.size<100)throw Error('Nepotpun cjenik')
 const index=stores.push({chain:'novalis',id,address,city:'Novalja'})-1
 for(const [code,row] of goods)if(row)pieces[Number(code)%128].push(JSON.stringify([code,row.title,[[row.price,index]]]))
 console.log('Novalis',id,goods.size)
 }catch(e){console.warn('Preskačem Novalis',id,e.message.slice(0,100))}
 }
}
