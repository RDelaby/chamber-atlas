// Run with node tests/motions.cjs. No packages or browser required.
const assert=require('node:assert/strict');
global.Cube=require('../cosets/cube.js');
require('../cosets/drawing.js');
require('../cosets/motions.js');
const {objects,flags}=Cube;
const {describe,aim,overlay}=CubeMotion;
const {view}=CubeDrawing;
const counts={},angles={};
const radians={'0':0,'π/3':Math.PI/3,'π/2':Math.PI/2,'2π/3':2*Math.PI/3,'π':Math.PI};
const close=(a,b)=>Math.abs(a-b)<1e-8;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);

// Reconstruct the isometry from only the geometric data shown to the reader.
// Rodrigues' formula independently checks the sign and axis of each turn.
function transform(p,m){
  if(m.kind==='inversion')return p.map(x=>-x);
  if(m.axis){
    const u=m.axis;
    const c=Math.cos(m.angle),s=Math.sin(m.angle);
    p=p.map((x,i)=>{
      const j=(i+1)%3,k=(i+2)%3;
      return x*c+(u[j]*p[k]-u[k]*p[j])*s+u[i]*dot(p,u)*(1-c);
    });
  }
  if(m.normal)p=p.map((x,i)=>x-2*m.normal[i]*dot(p,m.normal));
  return p;
}
for(const g of flags){
  const m=describe(g.id);
  counts[m.kind]=(counts[m.kind]||0)+1;
  if(m.axis)angles[m.radians]=(angles[m.radians]||0)+1;
  assert(close(m.angle,radians[m.radians]));
  for(const u of [m.axis,m.normal])if(u)assert(close(Math.hypot(...u),1));
  assert.equal(!!m.axis,['rotation','rotoreflection'].includes(m.kind));
  assert.equal(!!m.normal,['reflection','rotoreflection'].includes(m.kind));
  for(const o of objects){
    const actual=transform(o.p,m);
    const expected=objects[g.perm[o.id]].p;
    assert(actual.every((x,k)=>close(x,expected[k])),m.title+' #'+g.id+' on '+o.name);
  }

  // Every image chamber is possible for a suitable base. Its face must be
  // visible in the suggested view, and the annotation must fit the viewport.
  for(const c of flags){
    const camera=aim(g.id,c.id);
    assert(view(...camera).front.includes(c.a[2]));
    const svg=overlay(g.id,camera);
    assert(!/NaN|Infinity|undefined/.test(svg));
    if(g.id!==0)assert.match(svg,/pointer-events="none"/);
    if(m.normal)assert.match(svg,/<polygon/);
    if(m.axis)assert(svg.includes('>'+m.radians+' rad<'));
    for(const [,points] of svg.matchAll(/points="([^"]+)"/g)){
      for(const pair of points.split(' ')){
        const [x,y]=pair.split(',').map(Number);
        assert(x>=0&&x<=800&&y>=0&&y<=680);
      }
    }
  }
  for(const camera of [[0,0,1],[90,0,1],[0,90,1],[-45,-35.264389682754654,.66]]){
    assert(!/NaN|Infinity|undefined/.test(overlay(g.id,camera)));
  }
}
assert.deepEqual(counts,{identity:1,rotation:23,reflection:9,inversion:1,rotoreflection:14});
assert.deepEqual(angles,{'π/3':8,'π/2':12,'2π/3':8,'π':9});
console.log('All 48 isometries, 1,248 element images and 2,304 camera views passed.');
