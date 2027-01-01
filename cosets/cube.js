// The same indices label the 48 chambers and the 48 symmetries taking
// (v1,e1,F1) to them. All arrays use zero-based indices internally.
(function(root) {
'use strict';
const objects=[], byPoint=new Map();
function make(t,vs){
  const id=objects.length;
  const p=t===0?vs:[0,1,2].map(j=>vs.reduce((s,v)=>s+objects[v].p[j],0)/vs.length);
  const number=objects.filter(o=>o.t===t).length+1;
  objects.push({id,t,p,vs:t?vs:[id],number,name:'veF'[t]+number});
  byPoint.set(p.join(),id);
}
for(const z of [1,-1])for(const [x,y] of [[1,1],[-1,1],[-1,-1],[1,-1]])make(0,[x,y,z]);
for(const first of [0,4])for(let i=0;i<4;i++)make(1,[first+i,first+(i+1)%4]);
for(let i=0;i<4;i++)make(1,[i,i+4]);
for(const vs of [[0,1,2,3],[0,3,7,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[4,7,6,5]])make(2,vs);

function incident(a,b){
  const A=objects[a],B=objects[b];
  if(A.t===B.t)return false;
  return A.t>B.t?incident(b,a):A.vs.every(v=>B.vs.includes(v));
}
const links=[];
for(const a of objects)for(const b of objects)if(a.t<b.t&&incident(a.id,b.id))links.push([a.id,b.id]);

const flags=[],byTriple=new Map(),base=[0,8,20];
// The image of v1 determines the signs. The free axis of e1 and the
// normal axis of F1 determine the images of axes 0 and 2, hence also 1.
for(const v of objects.slice(0,8)){
  for(const axes of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
    const map=p=>v.p.map((sign,i)=>sign*p[axes.indexOf(i)]);
    const perm=objects.map(o=>byPoint.get(map(o.p).join()));
    const a=base.map(i=>perm[i]),id=flags.length;
    const det=(axes[1]===(axes[0]+1)%3?1:-1)*v.p[0]*v.p[1]*v.p[2];
    flags.push({a,id,perm,det,axes});
    byTriple.set(a.join(),id);
  }
}
function product(i,j){return byTriple.get(flags[j].a.map(x=>flags[i].perm[x]).join())}
function inverse(i){return byTriple.get(base.map(x=>flags[i].perm.indexOf(x)).join())}
const moves=flags.map(f=>base.map((_,t)=>flags.find(h=>
  f.id!==h.id&&f.a.every((v,k)=>k===t||v===h.a[k])).id));
const transporters=objects.map(o=>flags.filter(f=>f.a[o.t]===o.id).map(f=>f.id));
function coset(id,rotations=false){
  return transporters[id].filter(i=>!rotations||flags[i].det===1);
}
function common(ids,rotations=false){
  return flags.filter(g=>(!rotations||g.det===1)&&ids.every(id=>g.a[objects[id].t]===id)).map(g=>g.id);
}
// Keep the connectivity computation independent of membership in a coset.
function components(t){
  const seen=new Set(),parts=[];
  for(const {id} of flags)if(!seen.has(id)){
    const part=[id];seen.add(id);
    for(const i of part)moves[i].forEach((j,k)=>{
      if(k!==t&&!seen.has(j)){seen.add(j);part.push(j)}
    });
    parts.push(part);
  }
  return parts;
}
const api={objects,base,flags,links,moves,coset,common,incident,components,product,inverse};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.Cube=api;
})(globalThis);
