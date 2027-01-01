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
const pairTag=i=>O[i].name[0]+'<tspan dy="5" font-size="17">'+O[i].number+'</tspan>';
const name=i=>['Vertex ','Edge ','Face '][O[i].t]+tag(i);
const group=(key,id,title,body)=>'<g data-'+key+'="'+id+'" role="button" aria-label="'+title+'"><title>'+title+'</title>'+body+'</g>';
const chamberName=i=>'Chamber '+Q[i].a.map(tag).join(' · ');
// The outer face has the same three vertices as the boundary of the drawing.
const outsideId=Q.find(f=>f.a[0]===6&&f.a[1]===14&&f.a[2]===25).id;
function outsideRegion(tri,fill,opt=''){
  return '<path d="M0 0H800V680H0Z M'+pts(tri)+'Z" fill-rule="evenodd" fill="'+fill+'" '+opt+'/>';
}
// Keep targets above all lettering. Even small triangular faces then have
// their entire area available, including the region outside the boundary.
function chamberTargets(P,flat,visible){
  const opt='class="pick-triangle" pointer-events="fill" fill-opacity="0"';
  return Q.filter(f=>visible(f.id)).map(f=>{
    const tri=f.a.map(i=>P[i]),outside=flat&&f.id===outsideId;
    const hit=outside?outsideRegion(tri,gold,opt):poly(tri,gold,0,'none',opt);
    return group('flag',f.id,(outside?'Outer face · ':'')+chamberName(f.id),hit);
  }).join('');
}
function defs(prefix){
  const grad=(id,a,b)=>'<linearGradient id="'+prefix+id+'" x1="0%" y1="0%" x2="78%" y2="100%"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
  return '<defs>'+grad('top','#f6fbff','#c6e4ff')+grad('front','#e9edff','#b1caf5')+
    grad('side','#b4c6ff','#949be0')+grad('mint','#e2fff3','#84d7c7')+
    grad('honey','#ffed99','#ffbf36')+'<radialGradient cx="50%" cy="50%" r="50%" id="'+prefix+'shadow"><stop offset="0" stop-color="#364776" stop-opacity=".26"/><stop offset="1" stop-color="#465d8b" stop-opacity="0"/></radialGradient></defs>';
}
const asUrl=(id,pre)=>'url(#'+pre+id+')';
// Fixed geometry supplies the reference positions. During the demonstration
// only copies of the numbered vertices and the selected triangle travel.
const teal='#006574';
function referenceTriangle(tri,shared){
  const closed=tri.concat([tri[0]]);
  return '<g data-base-chamber="" pointer-events="none">'+
    (shared?'':poly(tri,'#62e3ee',0,'none','fill-opacity=".52"'))+
    line(closed,'white',7,'stroke-opacity=".92"')+
    line(closed,teal,4.6,'stroke-dasharray="10 8"')+
    tri.map(p=>dot(p,5,teal,'white',1.8)).join('')+'</g>';
}
function travelling(s,view3,progress,url){
  const {motion:g,b,labels}=s,{project,depth}=view3;
  const {position,describe}=root.CubeMotion;
  const {kind,normal}=describe(g);
  const base=Q[b].a;
  const point=(i,t)=>project(position(g,O[i].p,t));
  const triangle=base.map(i=>point(i,progress));
  const vertices=O.slice(0,8).map(o=>{
    const p=position(g,o.p,progress);
    return {i:o.id,p:project(p),z:depth(p)};
  }).sort((a,b)=>a.z-b.z);
  let paths='',markers='';
  for(const {i,p} of vertices){
    const primary=i===base[0],end=Q[g].perm[i];
    if(end!==i){
      // A short trail gives the direction even when a pair shares one track.
      const trail=Array.from({length:15},(_,j)=>point(i,Math.max(0,progress-.20*(1-j/14))));
      paths+=line(trail,'white',primary?8:5,'opacity=".72"')+
        line(trail,primary?'#b32325':'#ba3549',primary?4.8:2.7,'opacity=".8"');
    }
    const r=primary?23:labels?18:11;
    // Reflected partners really coincide on the plane. Slide only their
    // name tags apart at that instant, leaving a pin at the exact position.
    let tagPoint=p,pin='';
    if(normal&&labels){
      const start=position(g,O[i].p,kind==='rotoreflection' ? .5 : 0);
      const signed=start.reduce((sum,x,j)=>sum+x*normal[j],0);
      if(Math.abs(signed)>.001){
        const mid=start.map((x,j)=>x-signed*normal[j]);
        const a=project(mid),b=project(start),dx=b[0]-a[0],dy=b[1]-a[1];
        const d=Math.hypot(dx,dy),gap=Math.hypot(p[0]-a[0],p[1]-a[1]);
        const k=Math.max(0,1-gap/48),offset=34*k*k*(3-2*k);
        if(offset>.01&&d>1e-4){
          tagPoint=[p[0]-dy/d*offset,p[1]+dx/d*offset];
          pin=line([p,tagPoint],ink,2.4)+dot(p,5,col[0],'white',1.6);
        }
      }
    }
    const pulse=kind==='identity'?Math.sin(Math.PI*progress):0;
    const ring=primary?dot(tagPoint,r+5,gold,ink,2):'';
    markers+='<g data-traveller="'+i+'">'+pin+ring+
      (pulse?dot(p,r+5+11*pulse,'none','#ad2a3e',2.8,'opacity="'+pulse+'"'):'')+
      dot(tagPoint,r,col[0],'#fff',2.6)+(labels||primary?label(tagPoint,svgTag(i),primary?21:18):'')+'</g>';
  }
  const moving=poly(triangle,url('honey'),4,'#885b13','fill-opacity=".93"')+
    triangle.slice(1).map((p,t)=>dot(p,8,col[t+1],'white',2.4)).join('');
  return '<g data-journey="" pointer-events="none">'+paths+moving+markers+'</g>';
}
function paint(s,cam,blend=s.flat?1:0,pre='cube-'){
  const {step,c,b,cut,labels,local,linksOn}=s;
  const view3=view(...cam), dual=step>=4;
  const flat=blend>=1, onsurface=blend===0;
  const demo=step===2&&s.motion!=null&&onsurface;
  const stabilizer=step===5;
  const travellingNow=(demo||stabilizer&&onsurface)&&s.progress!=null;
  const orbit=step===3&&s.orbit;
  const paired=step===1,cells=!!orbit||paired&&s.showChamber,neighbourhood=paired&&!cells&&(s.partNo===1||local);
  const showLines=paired?flat||cells:linksOn||blend>0;
  const P=O.map((o,i)=>pair(view3.project(o.p),planar[i],dual?0:blend));
  const M=centres.map((a,i)=>pair(view3.project(a),chamberPoints[i],blend));
  const target=Q[c].a, focus=target[s.t], ids=s.pick;
  const intro=step===0&&s.partNo===0,nodesOnly=paired&&!cells;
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
      const fill=selected.includes(id)&&!dual&&!travellingNow?'mint':o.p[1]>0?'top':o.p[0]!==0?'side':'front';
      const face=poly(vs,url(fill),3,'#334d77');
      img+=dual||cells?face:group('obj',id,name(id),face);
    }
    if(!dual){
      for(const e of edges)if(has(e.id)||travellingNow){
        const end=e.vs.map(i=>P[i]),active=selected.includes(e.id)&&!travellingNow;
        if(!has(e.id)){
          img+=line(end,'#455f85',2.3,'stroke-dasharray="7 7" opacity=".52" pointer-events="none"');
          continue;
        }
        const segment=line(end,active?col[1]:ink,active?9:3.3);
        img+=cells?segment:group('obj',e.id,name(e.id),segment+line(end,ink,paired?30:22,'stroke-opacity="0"'));
      }
    }
    img+='</g>';
  }
  if(!dual){
    // In the flattened graph the outside triangle is a chamber too.
    // Leave its interior transparent and mark its three links.
    const valid=!intro&&!nodesOnly&&(step!==3||s.types.every(t=>ids[t]===target[t]));
    const tri=target.map(i=>P[i]),outside=c===outsideId;
    // Keep every triangle, even when its three cosets have empty intersection.
    // Only the colour of the interior depends on the chosen group.
    if(orbit&&(flat||onsurface)){
      for(const f of Q)if(isFront(f.id)){
        const vs=f.a.map(i=>P[i]),inOrbit=orbit.has(f.id);
        const fill=inOrbit?'#80dacd':'#baa8f1';
        const opt='data-orbit="'+(inOrbit?'base':'other')+'" fill-opacity="'+(flat&&f.id===outsideId?'.46':'.72')+'"';
        img+=flat&&f.id===outsideId?outsideRegion(vs,fill,opt):poly(vs,fill,0,'none',opt);
      }
    }
    if(cells&&flat){
      if(outside&&!orbit)img+=outsideRegion(tri,url('honey'),'opacity=".76"');
      img+=label([115,54],'Outer chamber',22,outside?'#694400':'#405779');
    }
    if(valid&&!orbit&&!travellingNow&&(demo||showFace(target[2])||blend>0)&&!(outside&&flat)){
      const opacity=demo ? .95 : (step===2||step===3&&s.types.length===2 ? .48 : 1)*(outside?1-blend:1);
      const triangle=poly(tri,url('honey'),3.5,'#885b13','opacity="'+opacity+'"');
      img+=cells?triangle:group('flag',c,step<3?chamberName(c):'Chamber '+chamberId(c),triangle);
    }
    if(showLines||orbit){
      const normal=[],bright=[],lit=[];
      for(const [a,d] of (cosets||step===3&&s.expanded?s.reconstructed:links)){
        const selectedLink=selected.includes(a)&&selected.includes(d);
        const row=[a,d].includes(focus);
        const visible=O[d].t===2?showFace(d):has(d);
        if(onsurface&&!visible)continue;
        const emphasis=neighbourhood&&row;
        const ends=[P[a],P[d]],low=neighbourhood&&local&&!row;
        const alpha=low?.12:visible?1:blend;
        const color=selectedLink?'#66440e':emphasis?'#213c74':cosets?'#236865':'#49648d';
        const thick=selectedLink?4.5:emphasis?6:paired?2.9:2.4;
        const body=(selectedLink?line(ends,gold,10):'')+line(ends,color,thick);
        const item=cells?body:group('link',a+'-'+d,tag(a)+' and '+tag(d),'<g opacity="'+alpha+'">'+body+line(ends,ink,13,'stroke-opacity="0"')+'</g>');
        (selectedLink?lit:row?bright:normal).push(item);
      }
      img+=[...normal,...bright,...lit].join('');
    }
    for(const o of O){
      const i=o.id,sel=selected.includes(i),main=nodesOnly&&i===focus||step===2&&sel;
      if(onsurface&&!has(i))continue;
      if(travellingNow){
        objects+=group('obj',i,name(i),dot(P[i],o.t?5:7,o.t?col[o.t]:'#fff',ink,1.5,'opacity=".4"')+
          dot(P[i],18,ink,'none',0,'fill-opacity="0"'));
        continue;
      }
      if(intro&&o.t!==s.t){
        if(!o.t)objects+=group('obj',i,name(i),dot(P[i],20,ink,'none',0,'fill-opacity="0"'));
        continue;
      }
      // Suppress a label on a foreshortened face if it would obscure a
      // selected element or another label closer to the viewer.
      const crowded=paired&&!flat&&!sel&&[...view3.visible].some(j=>j!==i&&
        (selected.includes(j)||view3.depth(O[j].p)>view3.depth(o.p))&&
        Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1])<54);
      const txt=!crowded&&(labels||sel||flat);
      const rr=orbit?(txt?17:8):paired?(txt?(cells?21:sel?26:23):8):cosets?25:txt?sel?24:20:intro?11:9;
      const neighbour=neighbourhood&&root.Cube.incident(i,focus);
      const muted=neighbourhood&&local&&!sel&&!neighbour;
      const alpha=(has(i)?1:blend)*(muted?.27:1);
      let body='';
      if(neighbour)body+=dot(P[i],rr+2.6,'white','#213c74',2.4);
      if(sel)body+=dot(P[i],rr+(nodesOnly?7:5),main?gold:'#fff1b1',ink,main?2.8:1.9);
      body+=dot(P[i],rr,col[o.t],'white',2.8);
      if(txt)body+=label(P[i],paired?pairTag(i):cosets?'C('+svgTag(i)+')':svgTag(i),orbit?o.number>=10?15:18:paired?o.number>=10?21:25:cosets?o.number>=10?14:16:o.number>=10?18:20);
      if(!cells)body+=dot(P[i],Math.max(19,rr+3),ink,'none',0,'fill-opacity="0"');
      const item=cells?body:group('obj',i,name(i),'<g opacity="'+alpha+'">'+body+'</g>');
      if(sel)over+=item;else objects+=item;
    }
    if(cells)over+=chamberTargets(P,flat,isFront);
  }else{
    // At a fold, each half of a chamber link lies on its own cube face.
    if(!flat){
      for(const f of Q)if(isFront(f.id)){
        const triangle=f.a.map(i=>P[i]),sel=f.id===c&&!travellingNow;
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
      const alpha=(travellingNow?.14:fixed&&!lit?.32:1)*(isFront(i)||isFront(j)?1:blend);
      const sw=lit?7:4.7;
      path+='<g opacity="'+alpha+'">'+line(p,'#fff',sw+3)+line(p,col[t],sw)+'</g>';
    });
    for(const f of Q){
      const i=f.id,p=M[i],active=i===c,lit=part.has(i);
      if(travellingNow||onsurface&&!isFront(i))continue;
      // Avoid overprinting numbers on faces seen almost edge-on.
      const numbered=flat||labels&&(!stabilizer||lit)&&(active||!onsurface||view3.depth(O[f.a[2]].p)>.32);
      const rr=flat?19:numbered?14:active?11:7;
      const alpha=(fixed&&!lit?.58:1)*(isFront(i)?1:blend);
      let body=active?dot(p,rr+4,'white',ink,2.2):'';
      if(stabilizer&&s.baseVisible&&i===b){
        body+='<g data-base-node="" pointer-events="none">'+dot(p,rr+8,'none','white',6)+
          dot(p,rr+8,'none',teal,4,'stroke-dasharray="7 5"')+'</g>';
      }
      body+=dot(p,rr,active?gold:lit?'#fff4c2':ink,lit&&!active?ink:'white',2.5);
      if(numbered)body+=label(p,chamberId(i),flat?18:14,active||lit?ink:'white');
      const title='Chamber '+chamberId(i)+' · '+f.a.map(tag).join(' ');
      const item=step===5&&!lit?'<g opacity=".42">'+body+'</g>':group('flag',i,title,'<g opacity="'+alpha+'">'+body+'</g>');
      if(active)over+=item;else objects+=item;
    }
    if(!flat&&fixed&&has(target[cut])&&!(travellingNow&&cut===0)){
      const o=target[cut],p=P[o];
      over+=dot(p,17,col[cut],'white',2.5)+label(p,svgTag(o),17);
    }
  }
  const motion=s.showGuides!==false&&s.motion!=null&&!blend?root.CubeMotion.overlay(s.motion,cam):'';
  const reference=(demo||stabilizer&&onsurface&&isFront(b))&&s.baseVisible?referenceTriangle(Q[b].a.map(i=>P[i]),b===c):'';
  const tokens=travellingNow?travelling(s,view3,s.progress,url):'';
  return img+path+motion+reference+objects+over+tokens;
}
root.CubeDrawing={paint,aimAt,view,tag,planar,chamberPoints};
})(globalThis);
