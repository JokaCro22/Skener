import {execFileSync,spawn} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {statSync,renameSync,writeFileSync,readFileSync} from 'node:fs'
const run=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:100000000})
const curl=process.platform==='win32'?'curl.exe':'curl'
const tarTool=process.platform==='win32'?'tar.exe':'bsdtar'
const latest=JSON.parse(run(curl,'-fsSL','https://api.cijene.dev/v0/list')).archives[0]
const file=latest.date+'-'+latest.size+'.zip'
if(statSync(file,{throwIfNoEntry:false})?.size!==latest.size){
 run(curl,'-fsSL','--retry','2',latest.url,'-o',file)
 if(statSync(file).size!==latest.size) throw Error('Nepotpuna arhiva')
}
const name=file+'.db'
if(statSync(name,{throwIfNoEntry:false})?.size&&statSync('current.json',{throwIfNoEntry:false})&&JSON.parse(readFileSync('current.json')).name===name)process.exit(0)
const db=new DatabaseSync(name+'.tmp')
db.exec('DROP TABLE IF EXISTS items; DROP TABLE IF EXISTS stores; CREATE TABLE items(code TEXT, chain TEXT, title TEXT, offers TEXT); CREATE TABLE stores(chain TEXT,id TEXT, address TEXT, city TEXT,PRIMARY KEY(chain,id)); BEGIN')
const add=db.prepare('INSERT INTO items VALUES(?,?,?,?)'),store=db.prepare('INSERT OR REPLACE INTO stores VALUES(?,?,?,?)')
function csv(line){
 if(!line.includes('"')) return line.split(',')
 return line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s=>s.replace(/^"|"$/g,'').replaceAll('""','"'))
}
for(const path of run(tarTool,'-tf',file).split(/\r?\n/).filter(x=>x.endsWith('/products.csv'))){
 const chain=path.split('/')[0]
 console.log(chain)
 const rows=type=>run(tarTool,'-xOf',file,chain+'/'+type+'.csv').trimEnd().split(/\r?\n/).slice(1)
 for(const line of rows('stores')){
 const [id,,address,city]=csv(line)
 if(city)store.run(chain,id,address,city)
 }
 const products=new Map()
 for(const line of rows('products')){
 const [id,code,title]=csv(line)
 if(/^\d{8,14}$/.test(code)&&title)products.set(id,{code,title,offers:{}})
 }
 const tar=spawn(tarTool,['-xOf',file,chain+'/prices.csv'],{windowsHide:true})
 const done=new Promise(resolve=>tar.on('close',resolve))
 let tail=''
 tar.stdout.setEncoding('utf8')
 for await(const chunk of tar.stdout){
 const lines=(tail+chunk).split('\n')
 tail=lines.pop()
 for(const line of lines)price(line)
 }
 if(tail)price(tail)
 if(await done)throw Error(chain)
 function price(line){
 const [shop,id,value,,,,,available]=csv(line)
 const p=products.get(id)
 if(!p||!(+value>0)||/^(false|0|no)$/i.test(available))return
 ;(p.offers[value]??=[]).push(shop)
 }
 for(const p of products.values())if(Object.keys(p.offers).length)add.run(p.code,chain,p.title,JSON.stringify(p.offers))
}
db.exec('COMMIT; CREATE INDEX codes ON items(code)')
db.close()
renameSync(name+'.tmp',name)
writeFileSync('current.json.tmp',JSON.stringify({name,date:latest.date}))
renameSync('current.json.tmp','current.json')
