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
