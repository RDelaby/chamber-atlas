/*
 * Rank-three coset geometries. Input vertices, colours and permutations
 * are zero-based. We use LEFT cosets and (ab)(x) = a(b(x)).
 * Full-group enumeration is never needed for the rank-three tests.
 */
(function(root){
'use strict';
const {identity,compose:mul,inverse:inv,groupInfo,groupOrder}=root.TreeMath;
const T=[0,1,2], MAX=12, OBJ_LIMIT=820, perms=[[0,1,2],[1,0,2],[2,1,0],[0,2,1],[1,2,0],[2,0,1]];
const key=x=>String.fromCharCode(...x);
function validate(n,edges){
 if(!Number.isInteger(n)||n<1||n>MAX||!Array.isArray(edges)||edges.length>3*Math.floor(n/2)||
    edges.some(e=>!Array.isArray(e)||e.length!==3))throw Error('Use 1–12 vertices and three matchings.');
 return root.TreeMath.generators(n,edges)
}
function orderOf(p){
 let seen=new Set(),m=1;
 for(let a=0;a<p.length;a++)if(!seen.has(a)){
  let i=a,d=0;
  do{seen.add(i);i=p[i];d++}while(i!==a);
  let u=d,v=m;
  while(u)[u,v]=[v%u,u];
  m=m/v*d
 }
 return m
}
function actionOf(g){
 const n=g[0].length,orbits=[],seen=new Set();
 for(let a=0;a<n;a++)if(!seen.has(a)){
  const s=new Set([a]);for(const x of s)for(const r of g)s.add(r[x]);
  for(const x of s)seen.add(x);
  orbits.push([...s].sort((a,b)=>a-b))
 }
 if(orbits.length!==1)return {transitive:false,primitive:false,orbits,blocks:null};
 // Generate the least invariant equivalence containing (0,z). Every
 // nontrivial block system identifies 0 with some z in this range.
 for(let z=1;z<n;z++){
  let labels=identity(n),pairs=[[0,z]];
  for(const [a,b] of pairs){
   if(labels[a]===labels[b])continue;
   const remove=labels[b],into=labels[a];
   labels=labels.map(i=>i===remove?into:i);
   for(const r of g)pairs.push([r[a],r[b]])
  }
  if(new Set(labels).size>1){
   const blocks=[...new Set(labels)].map(k=>identity(n).filter(x=>labels[x]===k));
   return {transitive:true,primitive:false,orbits,blocks}
  }
 }
 return {transitive:true,primitive:true,orbits,blocks:null}
}
// Every proper standard subgroup is at most dihedral of order 120.
function subgroup(gs,mask){
 const one=identity(gs[0].length),H=new Map([[key(one),{p:one,word:''}]]);
 for(const x of H.values())for(const i of T)if(mask&(1<<i)){
  const p=mul(x.p,gs[i]),k=key(p);
  if(!H.has(k))H.set(k,{p,word:x.word+(i+1)})
 }
 return H
}
function intersections(S){
 let witness=null;
 for(let a=1;a<7;a++)for(let b=a+1;b<7;b++)
  for(let [k,x] of S[a])if(S[b].has(k)&&!S[a&b].has(k)){
   witness={a,b,element:x.p,words:[x.word,S[b].get(k).word],expected:S[a&b].size};
   return {ip:false,witness}
  }
 return {ip:true,witness}
}
function kernelOf(B,g){
 // The kernel on all objects is the largest normal subgroup in B.
 let K=new Map(B);
 for(;;){
  const next=new Map([...K].filter(([,x])=>g.every(r=>K.has(key(mul(r,mul(x.p,r)))))));
  if(next.size===K.size)return K;
  K=next
 }
}
function distances(size,edges,start){
 const adj=Array.from({length:size},()=>[]);
 for(const [a,b] of edges){adj[a].push(b);adj[b].push(a)}
 const d=Array(size).fill(-1),q=[start],parent=[];
 let cycle=Infinity;
 d[start]=0;
 for(const x of q)for(const y of adj[x]){
  if(d[y]===-1){d[y]=1+d[x];parent[y]=x;q.push(y)}
  else if(parent[x]!==y&&parent[y]!==x)cycle=Math.min(cycle,d[x]+d[y]+1)
 }
 return {diam:q.length===size?Math.max(...d):null,cycle:Number.isFinite(cycle)?cycle:null}
}
// Around H_i the objects of type j are xH_j for x in H_i.
// Build a map from each group element in this union to its unique object.
// Matching keys on the two sides gives ALL incidences, even those with no
// common representative in H_i. These latter edges are the FT obstruction.
function side(A,H){
 const at=new Map(),reps=[];
 for(const a of A.values()){
  if(at.has(key(a.p)))continue;
  const j=reps.length;
  reps.push(a);
  for(const b of H.values())at.set(key(mul(a.p,b.p)),j)
 }
 return {at,reps}
}
function residue(i,H,gs){
 const j=(i+1)%3,k=(i+2)%3,A=H[i],L=side(A,H[j]),R=side(A,H[k]);
 const l=L.reps.length,r=R.reps.length,edges=[],edgeId=new Map(),common=new Set();
 for(const x of A.keys())common.add(L.at.get(x)*r+R.at.get(x));
 let obstruction=null;
 for(const [x,a] of L.at){
  const b=R.at.get(x);
  if(b===undefined)continue;
  const idx=a*r+b;
  if(edgeId.has(idx))continue;
  edgeId.set(idx,edges.length);
  edges.push([a,b+l]);
  if(!common.has(idx)&&!obstruction){
   const u=L.reps[a],v=R.reps[b];
   const p=Array.from(x,c=>c.charCodeAt(0));
   obstruction={i,j,k,x:u.p,y:v.p,z:p,words:[u.word,v.word]}
  }
 }
 // The stabilizer A is transitive on each side, so one BFS from
 // each side suffices for both diameters. Every shortest cycle meets
 // both sides and can be moved through the first vertex.
 const d=distances(l+r,edges,0),e=distances(l+r,edges,l);
 const action=[j,k].map(c=>[L,R].map(S=>S.reps.map(t=>S.at.get(key(mul(gs[c],t.p))))));
 const orbit=Array(edges.length).fill(-1);
 let orbits=0;
 for(let z=0;z<edges.length;z++)if(orbit[z]===-1){
  const q=new Set([z]);
  for(const h of q){
   orbit[h]=orbits;
   let [a,b]=edges[h];
   for(const [p,t] of action)q.add(edgeId.get(p[a]*r+t[b-l]))
  }
  orbits++
 }
 return {i,j,k,l,r,edges,orbit,orbits,di:d.diam,dj:e.diam,g:d.cycle===null?null:d.cycle/2,
   connected:d.diam!==null,obstruction,complete:l*r===edges.length,base:common.size}
}
function analyse(n,edges){
 const gs=validate(n,edges),action=actionOf(gs);
 if(gs.some(g=>g.every((v,i)=>v===i)))throw Error('Use at least one edge of each colour.');
 const group=groupInfo(gs),order=Number(group.order);
 const S=Array.from({length:7},(_,mask)=>subgroup(gs,mask));
 const H=T.map(i=>S[7^(1<<i)]),B=new Map([...H[0]].filter(([x])=>H[1].has(x)&&H[2].has(x)));
 const kernel=kernelOf(B,gs),tests=intersections(S);
 const objects=H.map(h=>order/h.size),sizes=H.map(h=>h.size);
 const res=T.map(i=>residue(i,H,gs));
 const chambers=res[0].edges.length*objects[0];
 const panels=T.map(i=>res[(i+1)%3].edges.length/res[(i+1)%3].l);
 const pairs=T.map(i=>orderOf(mul(gs[(i+1)%3],gs[(i+2)%3])));
 const crossings=T.map(i=>[...H[(i+1)%3].keys()].filter(x=>H[(i+2)%3].has(x)).length);
 const ft=chambers===order/B.size,thin=panels.every(t=>t===2),firm=panels.every(t=>t>=2);
 const rc=res.every(t=>t.connected),hyper=rc&&thin;
 // Thinness forces every H_i to be proper. Its generator then gives the
 // other chamber at the base panel. Gallery connectivity implies FT, and
 // the action on chambers is regular after dividing out its kernel.
 if(res.some((t,i)=>t.edges.length*objects[i]!==chambers||t.orbits!==res[0].orbits||
    (order/B.size)!==objects[i]*t.base||panels[i]*order/crossings[i]!==chambers)||
    (hyper&&(!ft||kernel.size!==B.size))||(tests.ip&&ft&&!hyper))throw Error('Inconsistent coset counts.');
 const top=hyper?(()=>{const chi=objects.reduce((a,b)=>a+b)-chambers/2;
   const orientable=group.orientable&&[...B.values()].every(b=>b.word.length%2===0);
   return {chi,orientable,genus:(2-chi)/(orientable?2:1)}})():null;
 return {n,gs,action,order,sizes,objects,panels,pairs,crossings,res,chambers,ft,thin,rc,firm,hyper,top,
    ...tests,borel:B.size,kernel:kernel.size,kernelGens:[...kernel.values()].filter(x=>x.word).map(x=>x.p),
    baseSize:order/B.size,orbits:res[0].orbits}
}
// For a regular hypertope Aut_I = G/K. A permutation of types lifts
// exactly when the paired generators, modulo K x K, generate the graph
// of an automorphism. Test this by its order on two disjoint copies.
// For other geometries this still certifies a subgroup of Cor.
function lifts(d){
 const {n,gs,order,kernelGens,kernel}=d,one=identity(n);
 return perms.filter((pi,index)=>{
  if(index===0)return true;
  if(T.some(i=>d.objects[i]!==d.objects[pi[i]]||d.panels[i]!==d.panels[pi[i]]))return false;
  const paired=T.map(i=>gs[i].concat(gs[pi[i]].map(x=>x+n)));
  for(const b of kernelGens)paired.push(b.concat(one.map(x=>x+n)),one.concat(b.map(x=>x+n)));
  return groupOrder(paired)===BigInt(order*kernel)
 })
}
// Full incidence graph only for small non-thin systems. Enumerate
// each type independently by BFS on its left cosets.
function incidence(d){
 if(d.objects.reduce((a,b)=>a+b)>OBJ_LIMIT)return null;
 let offset=0;
 const reps=[],at=T.map(i=>{
  const H=subgroup(d.gs,7^(1<<i)),ids=new Map(),list=[identity(d.n)];
  for(let k=0;k<list.length;k++){
   let x=list[k];
   if(ids.has(key(x)))continue;
   if(offset>=OBJ_LIMIT)throw Error('Too many cosets');
   reps.push(x);
   for(const h of H.values())ids.set(key(mul(x,h.p)),offset);
   offset++;
   for(const g of d.gs)list.push(mul(g,x))
  }
  if(ids.size!==d.order)throw Error('Incomplete coset partition.');
  return ids
 });
 const edges=[],seen=new Set();
 for(const x of at[0].keys())for(const i of T){
  const a=at[i].get(x),b=at[(i+1)%3].get(x),code=a*offset+b;
  if(!seen.has(code)){edges.push([a,b]);seen.add(code)}
 }
 return {edges,reps}
}
function correlations(d,induced=lifts(d)){
 const aut=d.order/d.kernel;
 if(d.hyper)return {exact:true,regular:true,types:induced,order:aut*induced.length,aut,autFT:true};
 const graph=incidence(d);
 const full=graph&&root.PRCor.solve(d.objects,graph.edges);
 if(full){
  if(full.aut%BigInt(aut)!==0n||full.order!==full.aut*BigInt(full.types.length)||
      !induced.every(p=>full.types.some(t=>key(t)===key(p))))throw Error('Group check failed.');
  const autFT=d.ft?true:full.aut===BigInt(aut)||full.aut%BigInt(d.chambers)!==0n?false:
    root.PRCor.flagTransitive(d.objects,full.gens,d.chambers);
  return {...full,exact:true,regular:false,induced,reps:graph.reps,edges:graph.edges,autFT}
 }
 return {exact:false,regular:false,types:induced,aut,order:aut*induced.length,autFT:d.ft?true:null,
  reason:graph?'search':'size'}
}
// A short relation witnessing a rejected type permutation. This optional
// breadth-first search is bounded independently of the exact order test.
function counterword(d,pi){
 if(!d.hyper||d.kernel!==1)return null;
 const one=identity(d.n),seen=new Map([[key(one),{a:one,b:one,w:''}]]);
 for(const {a,b,w} of seen.values())for(const i of T){
  const x=mul(a,d.gs[i]),y=mul(b,d.gs[pi[i]]),u=w+(i+1),id=key(x);
  const v=seen.get(id);
  if(v){
   if(key(y)!==key(v.b)){
    const word=u+Array.from(v.w).reverse().join('');
    return [word,Array.from(word,t=>pi[+t-1]+1).join('')]
   }
  }else if(seen.size<3600)seen.set(id,{a:x,b:y,w:u});
  else return null
 }
 return null
}
root.PRMath={validate,analyse,correlations,lifts,counterword,incidence,actionOf,MAX,OBJ_LIMIT};
})(globalThis);
