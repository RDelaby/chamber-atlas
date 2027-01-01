// SVG projection and two planar embeddings. The incidence drawing has one
// triangular outer face. The dual drawing has the octagon for F6 outside.
(function(root) {
'use strict';
const {objects:O,flags:Q,links,moves,product,inverse}=root.Cube;
const ink='#192e50', gold='#ffcf48', col=['#c83b3b','#1d63c5','#008266'];
const pale=['#ffdbd9','#d9eaff','#c7f5e4'];
const planar=[[406,369],[316,452],[189,463],[357,257],[524,476],[398,548],[0,613],[385,120],[349,398],[252,456],[294,285],[366,320],[542,537],[210,573],[360,0],[536,413],[449,418],[357,500],[109,528],[365,194],[303,348],[442,317],[413,470],[242,518],[274,225],[720,613]].map(([x,y])=>[x+40,y+34]);
const wedge=[[28.42,68.61],[28.42,125.44],[83.32,140.15],[123.55,180.30],[95.13,229.52],[118.63,286.40]];
function chamberPoint(c){
  const [x,y,z]=O[c.a[0]].p,[e,,f]=c.axes;
  const i=f===2?0:e===2?2:1;
  let [u,v]=wedge[z>0?i:5-i];
  if(f===0||(f===2&&e===1))[u,v]=[v,u];
  return [400+x*u,340-y*v];
}
const chamberPoints=Q.map(chamberPoint);
const neighbours=moves.flatMap((m,i)=>m.map((j,t)=>[i,j,t]).filter(l=>l[0]<l[1]));
const faces=O.filter(o=>o.t===2),edges=O.filter(o=>o.t===1);
const centre=arr=>arr[0].map((_,i)=>arr.reduce((s,p)=>s+p[i],0)/arr.length);
const centres=Q.map(f=>centre(f.a.map(i=>O[i].p)));
const half=neighbours.map(([i,j,t])=>centre(Q[i].a.filter((a,k)=>t!==k).map(a=>O[a].p)));
const rad=Math.PI/180;
function view(yaw,pitch,scale=1){
  const a=rad*yaw,b=rad*pitch,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  const dir=[sa*cb,sb,ca*cb];
  const depth=([x,y,z])=>dir[0]*x+dir[1]*y+dir[2]*z;
  function project(p){
    const [x,y,z]=p,k=scale*172/(1-depth(p)/12);
    return [400+k*(ca*x-sa*z),343-k*(cb*y-sb*(ca*z+sa*x))];
  }
  const front=faces.filter(f=>depth(f.p)>1/12+.0001).map(f=>f.id);
  const visible=new Set(front.flatMap(f=>[f,...O[f].vs,...edges.filter(e=>e.vs.every(v=>O[f].vs.includes(v))).map(e=>e.id)]));
  return {project,front,visible,depth};
}
// Look towards the chosen face with the selected edge and vertex in view.
function aimAt(c){
  const [v,e,f]=Q[c].a.map(i=>O[i].p);
  const d=f.map((a,i)=>.5*a+.22*e[i]+.48*v[i]);
  return [Math.atan2(d[0],d[2])/rad,Math.asin(d[1]/Math.hypot(...d))/rad];
}
const pair=(p,q,u)=>[p[0]+u*(q[0]-p[0]),p[1]+u*(q[1]-p[1])];
const pts=points=>points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ');
const line=(points,c,w,opt='')=>'<polyline points="'+pts(points)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" '+opt+'/>';
const poly=(points,c,w=0,stroke='none',opt='')=>'<polygon points="'+pts(points)+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'" '+opt+'/>';
const dot=([x,y],r,c,stroke='none',w=0,opt='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'" '+opt+'/>';
const label=([x,y],txt,size,c='white')=>'<text x="'+x+'" y="'+(y+.34*size)+'" text-anchor="middle" fill="'+c+'" font-size="'+size+'" font-weight="700" pointer-events="none">'+txt+'</text>';
const tag=i=>O[i].name.replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]);
const svgTag=i=>O[i].name[0]+'<tspan dy="4" font-size="13">'+O[i].number+'</tspan>';
const name=i=>['Vertex ','Edge ','Face '][O[i].t]+tag(i);
const group=(key,id,title,body)=>'<g data-'+key+'="'+id+'" role="button" aria-label="'+title+'"><title>'+title+'</title>'+body+'</g>';
function defs(prefix){
  const grad=(id,a,b)=>'<linearGradient id="'+prefix+id+'" x1="0%" y1="0%" x2="78%" y2="100%"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
  return '<defs>'+grad('top','#f6fbff','#c6e4ff')+grad('front','#e9edff','#b1caf5')+
    grad('side','#b4c6ff','#949be0')+grad('mint','#e2fff3','#84d7c7')+
    grad('honey','#ffed99','#ffbf36')+'<radialGradient cx="50%" cy="50%" r="50%" id="'+prefix+'shadow"><stop offset="0" stop-color="#364776" stop-opacity=".26"/><stop offset="1" stop-color="#465d8b" stop-opacity="0"/></radialGradient></defs>';
}
const asUrl=(id,pre)=>'url(#'+pre+id+')';
function paint(s,cam,blend=s.flat?1:0,pre='cube-'){
  const {step,c,b,cut,labels,local,linksOn}=s;
  const view3=view(...cam), dual=step>=4;
  const flat=blend>=1, onsurface=blend===0;
  const showLines=linksOn||blend>0;
  const P=O.map((o,i)=>pair(view3.project(o.p),planar[i],dual?0:blend));
  const M=centres.map((a,i)=>pair(view3.project(a),chamberPoints[i],blend));
  const target=Q[c].a, focus=target[s.t], ids=s.pick;
  const intro=step===0&&s.partNo===0,nodesOnly=step===1&&s.partNo===0;
  const cosets=step===3&&s.cosetGraph&&!s.expanded;
  const selected=step===3?s.types.map(t=>ids[t]):intro||nodesOnly||step===2&&s.partNo>0?[focus]:target;
  const fixed=dual&&cut>=0, part=new Set(s.part||[]);
  const showFace=i=>flat||view3.front.includes(i);
  const isFront=i=>showFace(Q[i].a[2]);
  const has=i=>flat||view3.visible.has(i);
  const chamberId=i=>product(i,inverse(b))+1;
  const url=id=>asUrl(id,pre);
  let img=defs(pre),objects='',path='',over='';
  if(!flat){
    img+='<g opacity="'+(1-blend)+'"><ellipse cx="400" cy="621" rx="291" ry="50" opacity=".58" fill="'+url('shadow')+'"/>';
    for(const id of view3.front){
      const o=O[id],vs=o.vs.map(v=>P[v]);
      const fill=selected.includes(id)&&!dual?'mint':o.p[1]>0?'top':o.p[0]!==0?'side':'front';
      const face=poly(vs,url(fill),3,'#334d77');
      img+=dual?face:group('obj',id,name(id),face);
    }
    if(!dual){
      for(const e of edges)if(has(e.id)){
        const end=e.vs.map(i=>P[i]),active=selected.includes(e.id);
        img+=group('obj',e.id,name(e.id),line(end,active?col[1]:ink,active?9:3.3)+line(end,ink,22,'stroke-opacity="0"'));
      }
    }
    img+='</g>';
  }
  if(!dual){
    // In the flattened graph the outside triangle is a chamber too.
    // Leave its interior transparent and mark its three links.
    const valid=!intro&&!nodesOnly&&(step!==3||s.types.every(t=>ids[t]===target[t]));
    const tri=target.map(i=>P[i]),outside=target.includes(6)&&target.includes(25)&&target.includes(14);
    if(valid&&(showFace(target[2])||blend>0)&&!(outside&&flat)){
      const opacity=(step===2||step===3&&s.types.length===2?.48:1)*(outside?1-blend:1);
      img+=group('flag',c,'Chamber '+chamberId(c),poly(tri,url('honey'),3.5,'#885b13','opacity="'+opacity+'"'));
    }
    if(showLines){
      const normal=[],bright=[],lit=[];
      for(const [a,d] of (cosets?s.reconstructed:links)){
        const selectedLink=selected.includes(a)&&selected.includes(d)&&(!local||step!==1||a===focus||d===focus);
        const row=[a,d].includes(focus);
        const visible=O[d].t===2?showFace(d):has(d);
        if(onsurface&&!visible)continue;
        const ends=[P[a],P[d]],low=step===1&&local&&!row&&!selectedLink;
        const alpha=low?.12:visible?1:blend;
        let color=selectedLink?'#66440e':row&&step===1?'#35468a':cosets?'#236865':'#49648d';
        const thick=selectedLink?4.5:row&&step===1?4:2.4;
        const body=(selectedLink?line(ends,gold,10):'')+line(ends,color,thick)+line(ends,ink,13,'stroke-opacity="0"');
        const item=group('link',a+'-'+d,tag(a)+' and '+tag(d),'<g opacity="'+alpha+'">'+body+'</g>');
        (selectedLink?lit:row?bright:normal).push(item);
      }
      img+=[...normal,...bright,...lit].join('');
    }
    for(const o of O){
      const i=o.id,sel=selected.includes(i),main=step===1&&i===focus||step===2&&sel;
      if(onsurface&&!has(i))continue;
      if(intro&&o.t!==s.t){
        if(!o.t)objects+=group('obj',i,name(i),dot(P[i],20,ink,'none',0,'fill-opacity="0"'));
        continue;
      }
      const txt=labels||sel||flat,rr=cosets?25:txt?sel?24:20:intro?11:9;
      const muted=local&&step===1&&i!==focus&&!root.Cube.incident(i,focus);
      const alpha=(has(i)?1:blend)*(muted?.27:1);
      let body='';
      if(sel)body+=dot(P[i],rr+5,main?gold:'#fff1b1',ink,main?2.8:1.9);
      body+=dot(P[i],rr,col[o.t],'white',2.8);
      if(txt)body+=label(P[i],cosets?'C('+svgTag(i)+')':svgTag(i),cosets?o.number>=10?14:16:o.number>=10?18:20);
      body+=dot(P[i],Math.max(19,rr+3),ink,'none',0,'fill-opacity="0"');
      const item=group('obj',i,name(i),'<g opacity="'+alpha+'">'+body+'</g>');
      if(sel)over+=item;else objects+=item;
    }
  }else{
    // At a fold, each half of a chamber link lies on its own cube face.
    if(!flat){
      for(const f of Q)if(isFront(f.id)){
        const triangle=f.a.map(i=>P[i]),sel=f.id===c;
        const fill=sel?url('honey'):fixed&&part.has(f.id)?'#fff2ad':'none';
        const body=poly(triangle,fill,linksOn?1.7:0,'#52668c','pointer-events="all" opacity="'+(1-blend)+'"');
        img+=step===5&&!part.has(f.id)?body:group('flag',f.id,'Chamber '+chamberId(f.id),body);
      }
    }
    neighbours.forEach(([i,j,t],k)=>{
      if(t===cut)return;
      const lit=part.has(i)||!fixed&&(i===c||j===c);
      const mid=pair(view3.project(half[k]),centre([M[i],M[j]]),blend);
      let p=[M[i],mid,M[j]];
      if(onsurface){
        if(!isFront(i)&&!isFront(j))return;
        if(!isFront(i))p.shift();
        if(!isFront(j))p.pop();
      }
      const alpha=(fixed&&!lit?.32:1)*(isFront(i)||isFront(j)?1:blend);
      const sw=lit?7:4.7;
      path+='<g opacity="'+alpha+'">'+line(p,'#fff',sw+3)+line(p,col[t],sw)+'</g>';
    });
    for(const f of Q){
      const i=f.id,p=M[i],active=i===c,lit=part.has(i);
      if(onsurface&&!isFront(i))continue;
      const rr=flat?19:labels?14:active?11:7;
      const alpha=(fixed&&!lit?.58:1)*(isFront(i)?1:blend);
      let body=active?dot(p,rr+4,'white',ink,2.2):'';
      body+=dot(p,rr,active?gold:lit?'#fff4c2':ink,lit&&!active?ink:'white',2.5);
      if(labels||flat)body+=label(p,chamberId(i),flat?18:14,active||lit?ink:'white');
      const title='Chamber '+chamberId(i)+' · '+f.a.map(tag).join(' ');
      const item=step===5&&!lit?'<g opacity=".42">'+body+'</g>':group('flag',i,title,'<g opacity="'+alpha+'">'+body+'</g>');
      if(active)over+=item;else objects+=item;
    }
    if(!flat&&fixed&&has(target[cut])){
      const o=target[cut],p=P[o];
      over+=dot(p,17,col[cut],'white',2.5)+label(p,svgTag(o),17);
    }
  }
  return img+path+objects+over;
}
root.CubeDrawing={paint,aimAt,view,tag,planar,chamberPoints};
})(globalThis);
