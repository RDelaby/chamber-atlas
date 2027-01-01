// Run with node tests/cosets.cjs. No packages or browser required.
const assert = require('node:assert/strict');
const {objects, base, flags, links, moves, coset, common, incident, components, product, inverse}
  = require('../cosets/cube.js');
const types = [0,1,2];
const ids = xs => xs.map(x=>x.id);
const key = xs => [...xs].sort((a,b)=>a-b).join(',');
const byType = types.map(t=>objects.filter(o=>o.t===t));

// A cube element fixes one, two or three coordinates to ±1. The other
// coordinates of its centre are zero. Check incidence by coordinate containment.
const liesIn = (a,b) => b.p.every((x,j)=>!x || x===a.p[j]);
assert.deepEqual(byType.map(xs=>xs.length),[8,12,6]);
assert.equal(new Set(objects.map(o=>o.p.join())).size,26);
objects.forEach((o,i)=>{
  assert.equal(o.id,i);
  assert.equal(o.p.length,3);
  assert(o.p.every(x=>[-1,0,1].includes(x)));
  assert.equal(o.p.filter(x=>x===0).length,o.t);
  assert.equal(key(o.vs),key(ids(byType[0].filter(v=>liesIn(v,o)))));
});
const pairs = [];
for(const a of objects)for(const b of objects)if(a.t<b.t){
  const expected=liesIn(a,b);
  assert.equal(incident(a.id,b.id),expected);
  assert.equal(incident(b.id,a.id),expected);
  if(expected)pairs.push([a.id,b.id]);
}
assert.equal(pairs.length,72);
assert.deepEqual(links.map(key).sort(),pairs.map(key).sort());
for(const o of objects)assert.equal(links.filter(e=>e.includes(o.id)).length,[6,4,8][o.t]);

// Recover each linear transformation from the images of the three positive
// face centres. Verify every object, including the orientation of the action.
const axes=types.map(i=>byType[2].find(o=>o.p[i]===1));
const determinant = ([a,b,c],[d,e,f],[g,h,i]) => a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);
assert.equal(flags.length,48);
assert.equal(new Set(flags.map(f=>f.a.join())).size,48);
assert.deepEqual(base.map(i=>objects[i].name),['v1','e1','F1']);
assert.deepEqual(flags[0].perm,ids(objects));
assert.deepEqual(base.map(i=>objects[i].t),types);
assert(liesIn(objects[base[0]],objects[base[1]]) && liesIn(objects[base[1]],objects[base[2]]));
flags.forEach(({id,a,perm,det},i)=>{
  assert.equal(id,i);
  assert.equal(key(perm),key(ids(objects)));
  assert.deepEqual(a,base.map(j=>perm[j]));
  const columns=axes.map(o=>objects[perm[o.id]].p);
  assert.equal(determinant(...columns),det);
  assert.equal(Math.abs(det),1);
  for(const o of objects){
    const image=types.map(k=>o.p.reduce((s,x,j)=>s+x*columns[j][k],0));
    assert.deepEqual(image,objects[perm[o.id]].p);
  }
  assert.equal(product(i,inverse(i)),0);
  assert.equal(product(inverse(i),i),0);
  for(const h of flags){
    const gh=flags[product(i,h.id)];
    assert.deepEqual(gh.perm,h.perm.map(j=>perm[j]));
    assert.equal(gh.det,det*h.det);
  }
});

// For either group, test every representative of every left coset gH.
// Rotations still realise every incident pair but only half the chambers.
for(const rotations of [false,true]){
  const group=flags.filter(g=>!rotations || g.det===1);
  const sets=objects.map(o=>coset(o.id,rotations));
  assert.equal(group.length,rotations?24:48);
  for(const o of objects){
    const H=group.filter(h=>h.perm[base[o.t]]===base[o.t]);
    const images=group.filter(g=>g.perm[base[o.t]]===o.id);
    assert.equal(images.length,group.length/byType[o.t].length);
    assert.equal(key(sets[o.id]),key(ids(images)));
    for(const g of images)assert.equal(key(sets[o.id]),key(H.map(h=>product(g.id,h.id))));
  }
  const intersection = ([a,...rest]) => sets[a].filter(i=>rest.every(b=>sets[b].includes(i)));
  for(const a of objects)for(const b of objects)if(a.t<b.t){
    const pair=[a.id,b.id], witnesses=common(pair,rotations);
    assert.equal(key(witnesses),key(intersection(pair)));
    assert.equal(witnesses.length,liesIn(a,b)?(rotations?1:2):0);
  }
  for(const v of byType[0])for(const e of byType[1])for(const F of byType[2]){
    const triple=[v.id,e.id,F.id], witnesses=common(triple,rotations);
    const f=group.find(g=>g.a.every((x,j)=>x===triple[j]));
    assert.deepEqual(witnesses,f?[f.id]:[]);
    assert.equal(key(witnesses),key(intersection(triple)));
  }
}

// In the optional example the user can change the base. Recover the orbit
// from rotations, then independently intersect the three sets of images.
const rotations=flags.filter(g=>g.det===1);
for(const origin of flags){
  const orbit=new Set(rotations.map(g=>product(g.id,origin.id)));
  assert.equal(orbit.size,24);
  for(const target of flags){
    const witnesses=types.map(omit=>rotations.filter(g=>
      types.every(t=>t===omit||g.perm[origin.a[t]]===target.a[t])));
    for(const pair of witnesses)assert.equal(pair.length,1);
    const distinct=new Set(witnesses.map(pair=>pair[0].id));
    assert.equal(distinct.size,orbit.has(target.id)?1:3);
    for(const adjacent of moves[target.id])assert.notEqual(orbit.has(adjacent),orbit.has(target.id));
  }
}

// Alternating the two surviving moves must visit the entire residue once.
for(const t of types){
  const cycleLength=[6,4,8][t], other=types.filter(i=>i!==t);
  const expected=byType[t].map(o=>key(coset(o.id)));
  assert.deepEqual(components(t).map(key).sort(),expected.sort());
  for(const f of flags){
    const g=flags[moves[f.id][t]];
    assert.equal(moves[g.id][t],f.id);
    assert.equal(product(f.id,moves[0][t]),g.id);
    assert.equal(g.det,-f.det);
    for(const j of types)assert.equal(g.a[j]===f.a[j],j!==t);
    const walk=[];
    let c=f.id;
    for(let i=0;i<cycleLength;i++){
      walk.push(c);
      c=moves[c][other[i%2]];
    }
    assert.equal(c,f.id);
    assert.equal(key(walk),key(coset(f.a[t])));
  }
}
console.log('Cube incidence, all 48 symmetries, rotations, transporter cosets and chamber cycles passed.');
