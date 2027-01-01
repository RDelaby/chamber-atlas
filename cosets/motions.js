// Axis, angle and mirror of the *actual* signed permutation in the cube model.
// All annotations use the same camera and coordinates as the interactive cube.
(function(root) {
'use strict';
const {objects,flags}=root.Cube;
const {tag,view}=root.CubeDrawing;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const scale=(a,k)=>a.map(x=>x*k);
const sum=(a,b)=>a.map((x,i)=>x+b[i]);
const norm=a=>Math.hypot(...a);
const unit=a=>scale(a,1/norm(a));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const deg=180/Math.PI;
const directions=objects.filter(o=>o.p.find(x=>x)===1);
const sameLine=(a,b)=>norm(cross(a,b))<1e-8;
const axisName=a=>{
  const through=objects.filter(o=>sameLine(o.p,a));
  const names=['vertices','edge midpoints','face centres'];
  return names[through[0].t]+' '+through.map(o=>tag(o.id)).join(' and ');
};
function planeName(n){
  const axes=[0,1,2].filter(i=>n[i]);
  if(axes.length===1)return 'XYZ'[axes[0]]+' = 0';
  if(axes.length===2){
    const [i,j]=axes;
    return 'XYZ'[i]+' = '+(n[i]*n[j]<0?'':'−')+'XYZ'[j];
  }
  return n.map((s,i)=>(s*n[0]<0?' − ':i?' + ':'')+'XYZ'[i]).join('')+' = 0';
}
// Columns of the matrix are images of the three positive face centres.
const basis=[0,1,2].map(i=>objects.find(o=>o.t===2&&o.p[i]===1));
function classify(f){
  const det=f.det;
  const [a,b,c]=basis.map(o=>objects[f.perm[o.id]].p);
  const trace=a[0]+b[1]+c[2];
  // The axis eigenvalue is det. On its orthogonal plane the map is a
  // rotation, so trace = det + 2 cos(theta). A mirror has theta = 0.
  const key=trace-det;
  const angle=Math.acos(key/2);
  const radians=['π','2π/3','π/2','π/3','0'][key+2];
  let kind,title,detail,axis=null,normal=null;
  if(trace===3){
    kind='identity';title='Identity';
    detail='Every point of the cube stays where it is.';
  }else if(trace===-3){
    kind='inversion';title='Central inversion';
    detail='Every point goes to the opposite point through the centre of the cube. Only the centre stays fixed.';
  }else{
    // The skew part is 2 sin(theta) times the unit vector giving the
    // right-hand sense of rotation. For a half turn or a mirror, find
    // the invariant line among the 13 directions through cube elements.
    const skew=[b[2]-c[1],c[0]-a[2],a[1]-b[0]];
    const d=unit(norm(skew)>0?skew:directions.find(o=>
      dot(o.p,objects[f.perm[o.id]].p)===det*dot(o.p,o.p)).p);
    if(det<0)normal=d;
    if(angle>0)axis=d;
    if(!axis){
      kind='reflection';title='Plane reflection';
      const corners=objects.filter(o=>o.t===0&&!dot(o.p,d));
      const markers=corners.length?corners:objects.filter(o=>o.t===2&&!dot(o.p,d));
      const names=markers.map(o=>tag(o.id));
      detail='The violet plane '+planeName(normal)+' passes through the '+(corners.length?'vertices ':'centres of ')+
        names.slice(0,-1).join(', ')+' and '+names.at(-1)+'. Every point in this plane stays fixed.';
    }else if(!normal){
      kind='rotation';title='Rotation by '+radians;
      detail='The axis passes through the '+axisName(d)+'. The arrow shows the direction of the turn.';
    }else{
      kind='rotoreflection';title='Rotoreflection';
      detail='Turn by '+radians+' radians about the axis through the '+axisName(d)+', then reflect in the perpendicular plane '+planeName(d)+'.';
    }
  }
  return {kind,title,detail,axis,normal,angle,radians};
}
const descriptions=flags.map(classify);
const describe=g=>descriptions[g];

// Interpolate in space before projecting. Only the endpoints of a mirror
// crossing are isometries. Each token keeps its tangential coordinates
// while its signed distance to the mirror changes from d to -d.
function position(g,p,t){
  const m=describe(g);
  const ease=x=>(1-Math.cos(Math.PI*Math.max(0,Math.min(x,1))))/2;
  const both=m.kind==='rotoreflection';
  if(m.kind==='inversion')return scale(p,1-2*ease(t));
  let q=p;
  if(m.axis){
    const theta=m.angle*ease(both?t*2:t);
    const u=m.axis,c=Math.cos(theta);
    q=sum(sum(scale(p,c),scale(cross(u,p),Math.sin(theta))),scale(u,(1-c)*dot(u,p)));
  }
  if(m.normal){
    const d=dot(q,m.normal);
    q=sum(q,scale(m.normal,-2*d*ease(both?2*t-1:t)));
  }
  return q;
}

// Construct a symmetry by successively matching a vertex, an edge and
// a face. Each leg starts at the preceding image, so skipped operations
// can be displayed as identity steps without changing the construction.
function route(base,target){
  const {product}=root.Cube;
  const goal=flags[target].a,legs=[];
  let c=base;
  function append(type,g){
    const to=product(g,c);
    legs.push({type,from:c,to,g});
    c=to;
  }
  // Change one mismatching sign at a time, following a shortest path in the
  // cube graph. Either square containing the chosen edge gives a quarter-turn.
  const end=objects[goal[0]].p;
  for(let k=0;k<3;k++){
    const [v,,face]=flags[c].a,start=objects[v].p;
    if(start[k]===end[k])continue;
    const choices=flags.filter(f=>{
      if(f.det<0||describe(f.id).radians!=='π/2')return false;
      const q=objects[f.perm[v]].p;
      return q.every((x,j)=>x===(j===k?end[j]:start[j]));
    });
    append(0,(choices.find(f=>f.perm[face]===face)||choices[0]).id);
  }
  if(!legs.length)append(0,0);
  const e=flags[c].a[1];
  append(1,flags.find(f=>f.det===1&&f.perm[goal[0]]===goal[0]&&f.perm[e]===goal[1]).id);
  const face=flags[c].a[2];
  append(2,flags.find(f=>f.perm[goal[0]]===goal[0]&&f.perm[goal[1]]===goal[1]&&f.perm[face]===goal[2]).id);
  return legs;
}

// Within a view showing the image chamber, keep enough obliqueness to
// see the plane as a surface and the axis as a line. The selected face
// is always towards the viewer. The camera can still be dragged freely.
function aim(g,c=g){
  const {axis,normal}=describe(g),line=axis||normal;
  const [v,e,f]=flags[c].a.map(i=>objects[i].p);
  let best=-Infinity,dir;
  for(const a of [-.54,-.34,.32,.5,.68])for(const b of [-.58,-.38,.36,.56,.74]){
    const d=unit(f.map((x,i)=>x||v[i]*(e[i]?a:b)));
    const cost=line?Math.abs(Math.abs(dot(d,line))-.49):0;
    const score=-3*cost-.22*Math.abs(a-.48)-.22*Math.abs(b-.40)-Math.abs(dot(d,f)-.80);
    if(score>best){best=score;dir=d}
  }
  return [Math.atan2(dir[0],dir[2])*deg,Math.asin(dir[1])*deg,line ? .80 : .93];
}

const ink='#4c2b97',purple='#6639c0',white='#ffffff';
const fmt=x=>Number(x.toFixed(2));
const points=ps=>ps.map(p=>p.map(fmt).join(',')).join(' ');
const line=(ps,col,w,more='')=>'<polyline points="'+points(ps)+'" fill="none" stroke="'+col+'" stroke-width="'+w+'" '+more+'/>';
const shape=(ps,col,more='')=>'<polygon points="'+points(ps)+'" fill="'+col+'" '+more+'/>';
const circle=(p,r,col)=>'<circle cx="'+fmt(p[0])+'" cy="'+fmt(p[1])+'" r="'+r+'" fill="'+col+'" stroke="white" stroke-width="2.8"/>';
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
function caption(p,str,w){
  const x=clamp(p[0],w/2+6,794-w/2),y=clamp(p[1],25,655);
  return '<g transform="translate('+fmt(x)+' '+fmt(y)+')"><rect x="'+(-w/2)+'" y="-19" width="'+w+'" height="38" rx="10" fill="'+ink+'" stroke="white" stroke-width="2"/>'+
    '<text x="0" y="7" text-anchor="middle" fill="white" font-weight="700" font-size="21">'+str+'</text></g>';
}
function arrow(ps){
  const tip=ps.at(-1),d=sum(tip,scale(ps.at(-2),-1));
  if(norm(d)<.001)return '';
  const [x,y]=unit(d),base=sum(tip,[-18*x,-18*y]);
  const triangle=[tip,sum(base,[-9*y,9*x]),sum(base,[9*y,-9*x])];
  const stem=ps.filter(p=>norm(sum(p,scale(tip,-1)))>18).concat([base]);
  return line(stem,white,10)+shape(triangle,white,'stroke="white" stroke-width="5"')+
    line(stem,purple,5.5)+shape(triangle,purple,'stroke="'+purple+'" stroke-width="1"');
}
// Intersect the plane through the centre with each cube edge. Diagonal
// mirrors contain whole edges and some rotoreflections give a hexagon.
function section(n){
  const hits=[];
  for(const e of objects)if(e.t===1){
    const [a,b]=e.vs.map(i=>objects[i].p),h=dot(a,n),k=dot(b,n);
    if(h*k>0)continue;
    const ps=h===k?[a,b]:[sum(scale(a,k/(k-h)),scale(b,-h/(k-h)))];
    for(const p of ps)if(!hits.some(q=>norm(sum(p,scale(q,-1)))<1e-8))hits.push(p);
  }
  const u=unit(hits[0]),v=cross(n,u);
  const az=p=>Math.atan2(dot(p,v),dot(p,u));
  return hits.sort((p,q)=>az(p)-az(q));
}
const sections=descriptions.map(d=>d.normal?section(d.normal):null);
function mirror(g,cam){
  const {project,depth}=cam;
  const vertices=sections[g];
  const outer=vertices.map(p=>scale(p,1.23));
  const outline=outer.map(project);
  let svg=shape(outline,'#9765f1','fill-opacity=".22"');
  const legs=outer.map((p,i)=>[p,outer[(i+1)%outer.length]]);
  for(const [a,b] of legs){
    const ps=[project(a),project(b)];
    const dash=depth(a)+depth(b)<0?'stroke-dasharray="10 9"':'';
    svg+=line(ps,white,6,dash)+line(ps,purple,3.2,dash);
  }
  // The thin inner polygon marks the exact section of the solid.
  const inside=vertices.map(project);
  return svg+line(inside.concat([inside[0]]),purple,2,'stroke-opacity=".8"');
}
const origin=[0,0,0];
// Keep the angle next to the arc without covering another cube element.
// Most views admit the radial position. At the viewport edge, consider
// additional offsets on either side of the projected arc.
function arcCaption(cam,arc,txt,out){
  const w=txt.length===5?80:txt.length===7?96:110;
  const markers=[...cam.visible].map(i=>cam.project(objects[i].p));
  const top=arc[18],normal=[-out[1],out[0]];
  const clear=([x,y],ps,r)=>ps.every(([a,b])=>
    Math.hypot(Math.max(0,Math.abs(a-x)-w/2),Math.max(0,Math.abs(b-y)-19))>=r);
  const preferred=sum(top,scale(out,38+25*Math.abs(out[0])));
  let best=preferred,cost=Infinity;
  for(const radial of [0,26,-26,-55,55,-86,86]){
    const p=sum(preferred,scale(out,radial));
    for(const tangent of [0,48,-48,85,-85,118,-118,160,-160]){
      const [x,y]=sum(p,scale(normal,tangent));
      const q=[clamp(x,w/2+6,794-w/2),clamp(y,25,655)];
      const penalty=norm(sum(q,scale(preferred,-1)))+
        (clear(q,markers,32)?0:500)+(clear(q,arc,14)?0:250);
      if(penalty<cost){best=q;cost=penalty}
      if(!cost)return caption(best,txt,w);
    }
  }
  return caption(best,txt,w);
}
function rotation(m,cam,zoom){
  const {project,depth}=cam;
  const a=m.axis;
  const edge=1/Math.max(...a.map(Math.abs));
  const along=t=>project(scale(a,t));
  const far=depth(a)>0?-1:1,near=-far;
  const eye=[depth([1,0,0]),depth([0,1,0]),depth([0,0,1])];
  // Put the turn just beyond the cube silhouette. The ring is a real
  // circle perpendicular to the rotation axis, on its nearer side.
  const projected=sum(along(near),scale(project(origin),-1));
  const out=norm(projected)>.0001?unit(projected):[1,0];
  const radius=Math.max(...objects.slice(0,8).map(o=>dot(sum(project(o.p),scale(project(origin),-1)),out)));
  const d=Math.min(1,Math.abs(depth(a))),r=Math.min(zoom,1);
  const target=Math.min(268,radius+43);
  const L=Math.min(2.48,Math.max(edge+.21,target/(172*zoom*Math.sqrt(1-d*d)+target*d/12)));
  const inner=[along(-edge),along(edge)];
  const ends=[along(far*L),along(near*L)];
  let svg=line(ends,white,7.5,'stroke-opacity=".92"')+line(ends,ink,3.8);
  svg+=line(inner,white,5)+line(inner,ink,3.7,'stroke-dasharray="7 7"');
  const separation=sum(scale(a,depth(a)),scale(eye,-1));
  const u=norm(separation)>.0001?unit(separation):unit(cross(a,Math.abs(a[0])>.9?[0,1,0]:[1,0,0]));
  const v=cross(a,u);
  const hub=scale(a,near*L);
  const point=t=>project(sum(hub,sum(scale(u,.49*r/zoom*Math.cos(t)),scale(v,.49*r/zoom*Math.sin(t)))));
  const arc=Array.from({length:37},(_,i)=>point((i/36-.5)*m.angle));
  svg+=circle(ends[0],5,ink)+circle(ends[1],5,ink);
  svg+=arrow(arc)+circle(arc[0],5,purple);
  return svg+arcCaption(cam,arc,m.radians+' rad',out);
}
function inversion({project,depth,visible}){
  // Use a body diagonal that stays long enough to see as the cube turns.
  const v=directions.filter(o=>o.t===0).sort((a,b)=>Math.abs(depth(a.p))-Math.abs(depth(b.p)))[0].p;
  const a=project(scale(v,.88)),b=project(scale(v,-.88)),centre=project(origin);
  const d=unit(sum(a,scale(b,-1)));
  const side=[-d[1],d[0]];
  const markers=[...visible].map(i=>project(objects[i].p));
  const options=[50,-50,89,-89,132,-132].map(t=>sum(centre,scale(side,t)));
  const p=options.find(([x,y])=>markers.every(([u,v])=>
    Math.hypot(Math.max(0,Math.abs(u-x)-49),Math.max(0,Math.abs(v-y)-19))>=32))||options[0];
  return line([a,b],white,7)+line([a,b],ink,3.8,'stroke-dasharray="9 7"')+
    line([centre,p],ink,2.4)+circle(centre,10,ink)+caption(p,'Centre',98);
}
function overlay(g,cam){
  const m=describe(g);
  if(!m||m.kind==='identity')return '';
  const projection=view(...cam);
  let svg=m.normal?mirror(g,projection):'';
  if(m.axis)svg+=rotation(m,projection,cam[2]||1);
  if(m.kind==='inversion')svg+=inversion(projection);
  return '<g aria-hidden="true" pointer-events="none" stroke-linecap="round" stroke-linejoin="round">'+svg+'</g>';
}
root.CubeMotion={describe,aim,overlay,position,route};
})(globalThis);
