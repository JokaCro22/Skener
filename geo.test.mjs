import {resolveStores,key,compatible} from './geo.mjs'
import assert from 'node:assert/strict'
const first={chain:'a',id:'1',city:'Požega',address:'Ulica Petra 12'}
const next={...first,id:'2',address:'Petra 14'}
const moved={...first,address:'Petra 13'}
const point=[45.34,17.68]
const backup={[key(first)]:point}
const sites=new Map([['a|pozega|petra 14',point]])
const {report,out}=resolveStores({stores:[moved,next],old:[first],backup,sites})
assert.equal(report.newStores.length,1)
assert.equal(report.newStores[0].id,'2')
assert.deepEqual(out[key(next)],point)
assert.equal(out[key(moved)],undefined)
assert.equal(resolveStores({stores:[first],backup}).report.located,1)
assert.equal(resolveStores({stores:[next,{...next,id:'3'}],sites}).report.located,0)
assert.equal(resolveStores({stores:[{...next,city:'Rijeka'}],sites}).report.located,0)
assert(compatible('M. Gupca 24','Matije Gupca 24'))
assert(!compatible('M. Gupca 24','Matije Gupca 24a'))
assert(!compatible('Marka Gupca 24','Matije Gupca 24'))
const places=new Map([['pozega',[[45.34,17.68]]]])
assert.equal(resolveStores({stores:[next],places,backup:{[key(next)]:[45.79,16.3]}}).report.located,0)
places.get('pozega').push([45.79,16.3])
assert.equal(resolveStores({stores:[next],places,backup:{[key(next)]:[45.79,16.3]}}).report.located,1)
import {directory,studenacPoints} from './geo.mjs'
const csv='id,chain_code,code,type,address,city,zipcode,lat,lon,phone\n4,a,2,shop,"Petra 14",Požega,,45.34,17.68,'
assert.equal(resolveStores({stores:[next],extra:directory(csv)}).report.located,1)
assert.equal(resolveStores({stores:[{...next,id:'3'}],extra:directory(csv)}).report.located,0)
const duplicate=new Map([...sites,['a|pozega|petra 12',point]])
assert.equal(resolveStores({stores:[first,next],sites:duplicate}).report.located,0)
const branch={chain:'studenac',city:'Kutina',address:'Kolodvorska ulica 19',id:'1010'}
const pins=shops=>studenacPoints([branch],new Map([['kutina',[point]]]),shops,new Set(['1010||kutina|kolodvorska 19']),{})
assert.equal(pins([point]).size,1)
assert.equal(pins([point,[45.3401,17.68]]).size,0)
assert.equal(pins([Object.assign([...point],{number:'21'})]).size,0)
assert.equal(pins([Object.assign([...point],{ref:'T1011'})]).size,0)
const cached={[key(first)]:point}
assert.equal(resolveStores({stores:[first],cached}).report.located,1)
assert.equal(resolveStores({stores:[moved],cached}).report.located,0)
assert.equal(resolveStores({stores:[next],cached}).report.located,0)
