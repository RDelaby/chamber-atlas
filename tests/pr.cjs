/* Run with node tests/pr.cjs. No packages or network access required. */
const assert=require('node:assert/strict');
require('../studio/math.js');
for(const f of ['cor','groups','geometry','report'])require('../pr/'+f+'.js');
const {analyse,correlations,lifts,actionOf,validate,counterword}=PRMath;
const path=w=>analyse(w.length+1,Array.from(w,(v,i)=>[i,i+1,+v-1]));
function check(d,expected){
 // Read back the three permutations in the GAP list. A comma between
 // adjacent cycles would split a single involution into two generators.
 const input=PRReport.gapInput(d.gs).split('\n')[0];
 const items=input.match(/^r := \[(.*)\];;$/)[1].split(', ');
 assert.equal(items.length,3);
 assert.deepEqual(items.map(item=>{
  assert.match(item,/^(?:\(\d+,\d+\))+$/);
  const p=TreeMath.identity(d.n);
  for(const [,a,b] of item.matchAll(/\((\d+),(\d+)\)/g)){
   p[a-1]=b-1;p[b-1]=a-1;
  }
  return p;
 }),d.gs);
 const c=correlations(d);
 assert.ok(c.exact);
 const group=PRGroups.describe(d.gs,BigInt(d.order),d.action);
 const summary={name:group.name,order:d.order,kernel:d.kernel,ip:d.ip,ft:d.ft,panels:d.panels,
  chambers:d.chambers,objects:d.objects,primitive:d.action.primitive,regular:d.hyper,
  genus:d.top?.genus,orientable:d.top?.orientable,aut:Number(c.aut),cor:Number(c.order),
  autFT:c.autFT,gonality:d.res.map(x=>x.g)};
 for(const k in expected)assert.deepEqual(summary[k],expected[k],group.name+' / '+k);
 if(c.gens&&c.gens[0]&&c.gens[0].length<=60)assert.equal(TreeMath.groupOrder(c.gens),c.order);
 return c
}
check(path('123'),{name:'S₄',order:24,objects:[4,6,4],gonality:[3,2,3],regular:true,genus:0,cor:48});
check(path('1231'),{ip:false,ft:true,panels:[4,2,2],regular:false,cor:240});
const star=analyse(4,[[0,1,0],[0,2,1],[0,3,2]]);
const hex=analyse(6,Array.from('123123',(c,i)=>[i,(i+1)%6,+c-1]));
for(const graph of [star,hex])check(graph,{name:'S₄',ip:true,ft:true,genus:1,cor:144});
assert.equal(star.action.primitive,true);assert.equal(hex.action.primitive,false);
const a5=analyse(5,[[0,1,0],[3,4,0],[0,3,1],[2,4,1],[0,2,2],[1,4,2]]);
check(a5,{name:'A₅',ip:true,ft:false,primitive:true,regular:false,order:60,panels:[4,4,4],chambers:120,aut:720,cor:4320,autFT:true});
check(analyse(6,[[0,4,0],[3,5,0],[0,1,1],[3,5,1],[0,1,2],[2,3,2]]),{ip:true,ft:false,order:18,chambers:27,cor:1296,autFT:true});
check(analyse(8,[[0,2,0],[1,5,0],[4,6,0],[0,1,1],[3,4,1],[6,7,1],[2,6,2],[3,7,2],[4,5,2]]),
 {name:'GL(2, 3)',kernel:2,ip:false,ft:true,order:48,chambers:24,regular:true,genus:0,cor:48});
check(analyse(7,[[6,2,0],[4,0,0],[6,5,1],[2,1,1],[6,4,2],[5,3,2]]),{name:'PSL(3, 2)',chambers:168,genus:23,orientable:false,cor:1008});
const affine=analyse(9,[[0,6,0],[2,5,0],[4,7,0],[1,2,1],[4,5,1],[7,8,1],[3,8,2],[4,6,2],[5,7,2]]);
check(affine,{name:'AGL(2, 3)',order:432,genus:55,orientable:true,cor:1296});
assert.deepEqual(lifts(affine),[[0,1,2],[1,2,0],[2,0,1]]);
const acts=(d,w)=>Array.from(w).reduce((p,i)=>TreeMath.compose(p,d.gs[i-1]),TreeMath.identity(d.n));
const [w,v]=counterword(affine,[0,2,1]);
assert.deepEqual(acts(affine,w),TreeMath.identity(9));
assert.notDeepEqual(acts(affine,v),TreeMath.identity(9));
check(analyse(12,[[0,6,0],[1,5,0],[7,10,0],[8,9,0],[0,2,1],[1,8,1],[3,10,1],[4,5,1],[6,7,1],[9,11,1],[0,8,2],[1,10,2],[3,5,2],[6,11,2]]),
 {name:'M₁₂',order:95040,regular:true,cor:95040,primitive:true});
check(analyse(12,[[0,1,0],[1,2,1],[2,3,0],[3,4,1],[4,5,0],[5,6,1],[0,7,1],[2,8,2],[3,9,2],[5,10,2],[6,11,0]]),
 {name:'S₁₂',order:479001600,genus:153014402,regular:true,cor:479001600});
const huge=analyse(7,[[0,3,0],[1,4,0],[2,5,0],[0,6,1],[1,5,1],[2,3,1],[1,2,2],[4,6,2]]);
assert.equal(correlations(huge).exact,false);
assert.equal(PRCor.solve([1,1,1],[],{maxMs:0}),null);
assert.equal(actionOf(validate(6,[[0,1,0],[2,3,1],[4,5,2]])).transitive,false);
assert.throws(()=>validate(13,[]));assert.throws(()=>validate(10000,[]));
assert.throws(()=>validate(3,[[0,1,0],[0,2,0]]));assert.throws(()=>validate(3,[[0,0,0]]));
assert.throws(()=>validate(3,[[0,4,0]]));assert.throws(()=>analyse(4,[[0,1,1]]));
console.log('PR studio regression tests passed.');
