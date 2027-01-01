// Run with node tests/animation.cjs. No browser or packages required.
'use strict';
const assert=require('node:assert/strict');
global.Cube=require('../cosets/cube.js');
require('../cosets/drawing.js');
require('../cosets/motions.js');
const {flags,objects}=Cube;
const {describe,position}=CubeMotion;
const eps=1e-8,steps=128;
const dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const distance=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));
const centre=[0,0,0];
const points=objects.map(o=>Object.freeze(o.p.slice()));

// Reconstruct each frame from two independent probes. The timing can
// change without affecting the geometric checks on all 26 elements.
function turn(p,axis,angle){
  const c=Math.cos(angle),s=Math.sin(angle),v=cross(axis,p);
  return p.map((x,i)=>x*c+v[i]*s+(1-c)*dot(p,axis)*axis[i]);
}
for(const g of flags){
  const {kind,axis,angle,normal}=describe(g.id);
  const probe=axis&&points.find(p=>Math.abs(dot(p,axis))<eps);
  const pole=normal&&points.find(p=>Math.abs(dot(p,normal))>.5);
  let prevAngle=0,prevScale=1,previous=points;
  for(let k=0;k<=steps;k++){
    const t=k/steps,here=kind+' #'+(g.id+1)+' at '+t;
    const at=p=>position(g.id,p,t);
    const frame=points.map(at);
    assert(distance(at(centre),centre)<eps,'Centre moved, '+here);
    let theta=0,scale=1;
    if(axis){
      // The perpendicular probe is unchanged by the mirror stage.
      const q=at(probe);
      theta=Math.atan2(dot(axis,cross(probe,q)),dot(probe,q));
      if(Math.abs(theta+Math.PI)<eps)theta=Math.PI;
      assert(theta>=prevAngle-eps&&theta<=angle+eps,'Turn direction, '+here);
      if(k===steps)assert(Math.abs(theta-angle)<eps,'Turn angle, '+here);
    }
    if(normal)scale=dot(at(pole),normal)/dot(pole,normal);
    if(kind==='inversion')scale=dot(at(points[0]),points[0])/3;
    assert(scale<=prevScale+eps&&scale>=-1-eps,'Mirror direction, '+here);
    if(kind==='reflection'||kind==='inversion'){
      if(k===steps/2)assert(Math.abs(scale)<eps,'Midpoint crossing, '+here);
      else assert((.5-t)*scale>0,'Wrong side of midpoint, '+here);
    }
    if(kind==='rotoreflection'&&scale<1-eps){
      assert(Math.abs(theta-angle)<eps,'Reflection before turn finished, '+here);
    }
    for(const o of objects){
      const i=o.id,p=points[i],q=frame[i],end=points[g.perm[i]];
      const label=here+' on '+o.name;
      assert(q.length===3&&q.every(Number.isFinite),'Invalid position, '+label);
      if(k===0||g.perm[i]===i)assert(distance(p,q)<eps,'Initial or fixed point, '+label);
      if(k===steps)assert(distance(q,end)<eps,'Incorrect image, '+label);
      assert(distance(previous[i],q)<.3,'Discontinuous motion, '+label);
      let expected=axis?turn(p,axis,theta):p;
      if(normal)expected=expected.map((x,j)=>x+(scale-1)*dot(p,normal)*normal[j]);
      if(kind==='inversion')expected=p.map(x=>scale*x);
      assert(distance(q,expected)<eps,'Incorrect trajectory, '+label);
    }
    previous=frame;prevAngle=theta;prevScale=scale;
  }
}
console.log('Verified all 1,248 cube element trajectories at 129 frames each.');

// Test the constructive transitivity proof independently of the direct
// multiplication formula for the unique symmetry between chambers.
for(const a of flags)for(const b of flags){
  let current=a.id,total=0;
  const path=CubeMotion.route(a.id,b.id);
  const delta=points[a.a[0]].filter((x,j)=>x!==points[b.a[0]][j]).length;
  assert.equal(path.length,Math.max(1,delta)+2);
  for(const [k,{type,from,to,g}] of path.entries()){
    assert.equal(type,Math.max(0,k+3-path.length));
    assert.equal(from,current);
    const before=flags[from].a,after=flags[to].a;
    assert.deepEqual(before.map(i=>flags[g].perm[i]),after);
    for(let i=0;i<type;i++)assert.equal(after[i],b.a[i]);
    if(type===0){
      if(delta){
        assert.equal(describe(g).kind,'rotation');
        assert.equal(describe(g).radians,'π/2');
        assert.equal(distance(points[before[0]],points[after[0]]),2);
      }else assert.equal(g,0);
    }else if(type===1&&g){
      assert.equal(describe(g).kind,'rotation');
      assert.equal(describe(g).radians,'2π/3');
    }else if(type===2&&g){
      assert.equal(describe(g).kind,'reflection');
      for(const v of objects[before[1]].vs)assert.equal(flags[g].perm[v],v);
    }
    total=Cube.product(g,total);current=to;
  }
  assert.equal(current,b.id);
  assert.equal(total,Cube.product(b.id,Cube.inverse(a.id)));
}
console.log('Verified the vertex, edge and face construction for 2,304 pairs of chambers.');
