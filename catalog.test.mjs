import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const context={}
runInNewContext(readFileSync(new URL('./catalog-worker.js',import.meta.url),'utf8')+'\nthis.setup=(s,l)=>{shops=s;for(const row of l){lines.push(JSON.stringify(row));titles.push(normalize(row[1]))}}',context)
const stores=Array.from({length:150},(_,id)=>({chain:'a',id:String(id),city:id===0?'RIJEKA':'ZAGREB'}))
context.setup(stores,[['3856021300547','Mlijeko',stores.map((_,i)=>[100+i,i])],['3856021300547','Mlijeko',[[120,149]]]])
const find=args=>context.search({q:'mlijeko',view:'all',offset:0,sort:'asc',...args})
assert.equal(find({}).total,150)
assert.equal(find({offset:140}).items.length,10)
assert.equal(find({city:'RIJEKA'}).total,1)
assert.equal(find({view:'chain'}).total,1)
const distances=new Map([['a:1',1500],['a:2',150]])
assert.equal(find({distances,sort:'near'}).items[0].id,'2')
assert.equal(find({distances,view:'chain'}).items[0].id,'1')
assert.equal(find({distances:new Map()}).total,0)
assert.equal(find({sort:'desc'}).items[0].id,'148')
const eggNames=['JAJA SVJEŽA M 10/1','Čokoladna jaja 100 g','Ukrasna jaja 6 kom','Vafli od svježih jaja','Boja za jaja','JAJA L 6/1','Tjestenina bez jaja','JAJA U TUBI 6 KOM','Prepeličja jaja']
context.setup(stores,eggNames.map((name,i)=>[String(10000000+i),name,[[i+1,0]]]))
assert.equal(find({q:'JAJA'}).total,2)
assert.equal(find({q:'jaja',eggMode:'all'}).total,eggNames.length)
assert.equal(find({q:'jaja'}).items[0].title,eggNames[0])
assert.equal(find({q:'cokoladna jaja'}).total,1)
assert.equal(find({q:'ukrasna jaja'}).total,1)
