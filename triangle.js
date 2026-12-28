(()=>{
'use strict';
const $=id=>document.getElementById(id),ink='#152d48',gold='#ffca48',col=['#c52f28','#195fbd','#00795d'],pale=['#ffeded','#e5f0ff','#dcf7ee'];
const affine=document.body.dataset.plane==='affine';
const all=Array.from({length:affine?9:7},(_,i)=>i+1);
const sides=affine?12:8, countName=affine?'twelve':'eight', polygon=affine?'dodecagon':'octagon';

// In AG(2,3) the point (x,y) has label 1 + x + 3y. In PG(2,2)
// the label is the binary expansion of a nonzero vector.
const mod=n=>(n%3+3)%3, xy=n=>[(n-1)%3,Math.floor((n-1)/3)];
const point=(x,y)=>1+mod(x)+3*mod(y);
function third(a,b){
 if(!affine)return a^b;
 const [x,y]=xy(a),[u,v]=xy(b);
 return point(-x-u,-y-v)
}
const line=(x,y)=>[x,y,third(x,y)].sort().join('');
const flags=([p,q,r])=>[p+' | '+line(p,q),q+' | '+line(q,r),r+' | '+line(r,p)];
function switchAt(v,i){
 const next=v.slice();
 next[i]=third(v[i],v[(i+2)%3]);
 return next
}
// A polygon is the residue of one fixed C flag. Its boundary is
// traversed by alternating the first two chamber involutions.
const lines=[...new Set(all.flatMap(a=>all.filter(b=>b!==a).map(b=>line(a,b))))].sort();
const cells=[],ch=[],lookup=new Map();
for(let j=0;j<(affine?4:3);j++)for(let r of all){
 const L=lines.filter(x=>x.includes(r))[j],cell={L,r,label:r+' | '+L,i:cells.length,items:[]};cells.push(cell);
 let v=[Number([...L].find(n=>+n!==r)),all.find(n=>!L.includes(n)),r];
 for(let k=0;k<sides;k++){
  const c={v,k,cell,no:ch.length+1,flags:flags(v)};
  cell.items.push(c);ch.push(c);lookup.set(v.join(''),c);v=switchAt(v,k%2)
 }
}
const find=v=>lookup.get(v.join(''));
// In PG(2,2), the pole of the line xy is the unique nonzero vector
// orthogonal to both x and y under the binary dot product.
function pole(x,y){
 const orthogonal=(u,v)=>{
  const bits=u&v;
  return ((bits^(bits>>1)^(bits>>2))&1)===0
 };
 return all.find(u=>orthogonal(u,x)&&orthogonal(u,y))
}
for(const c of ch){
 const [p,q,r]=c.v;
 c.next=[0,1,2].map(i=>find(switchAt(c.v,i)));
 c.tau=find([q,r,p]);
 // Dualise (point, line) in each flag and place them in order A, C, B.
 if(!affine)c.dual=find([pole(p,q),pole(r,p),pole(q,r)])
}
const base=find(affine?[8,3,1]:[1,2,4]);
let current=base,mode=affine?'plane':'all',mark=null,links=false,labels=true,picks=[],msg='',planeLabels=true,zoom=false,focusCell=null;
const chart=$('chart'),press=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
const circle=(x,y,r,fill,stroke='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const text=(x,y,t,size,color=ink,weight=650)=>'<text x="'+x+'" y="'+(y+.345*size)+'" text-anchor="middle" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'">'+t+'</text>';
const path=(a,b,color,width=1,extra='')=>'<path d="M'+a+'L'+b+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" '+extra+'/>';
const interactive=(key,n,title,tab=false)=>'<g data-'+key+'="'+n+'" '+(tab?'tabindex="0" role="button" aria-label="'+title+'"':'')+'><title>'+title+'</title>';
// The graph positions are fixed. Its labels are the images of the
// standard basis or affine frame under the current group element.
const graph=affine?{
 pos:[null,[32,21],[278,21],[239,50],[155,165],[116,21],[194,21],[71,50],[155,79],[155,122]],
 edges:[[1,7,0],[3,6,0],[5,8,0],[2,3,1],[5,6,1],[8,9,1],[4,9,2],[5,7,2],[6,8,2]]
}:{
 pos:[null,[37,20],[273,20],[216,44],[155,139],[94,44],[155,94],[155,49]],
 edges:[[7,3,0],[7,6,1],[7,5,2],[5,1,0],[3,2,1],[6,4,2]]
};
function tokens([p,q,r]){
 if(!affine)return [0,p,q,p^q,r,p^r,q^r,p^q^r];
 const [a,b]=xy(p),[c,d]=xy(q),[e,f]=xy(r);
 return [0,...all.map(n=>{
  const [x,y]=xy(n);
  return point(a+x*(c-a)+y*(e-a),b+x*(d-b)+y*(f-b))
 })]
}
function tree(before,move){
 const {pos,edges}=graph,vals=tokens(current.v);
 let h='';
 for(let [a,b,i] of edges){
  h+=interactive('move',i,'Move '+(i+1))+path(pos[a],pos[b],'transparent',26)+path(pos[a],pos[b],col[i],move===i?9:5.7,'class="stripe" stroke-linecap="round"')+'</g>'
 }
 for(let n of all){
  let [x,y]=pos[n],leaf=[1,2,4].indexOf(n),color=leaf<0?ink:col[leaf];
  h+=circle(x,y,16.3,!affine&&n===7?ink:'white',color,2);
  if(leaf>=0)h+=text(x+(n===1?-23:23),y,'pqr'[leaf],17,color,700)
 }
 for(let n of all){
  let [x,y]=pos[n],color=!affine&&n===7?'white':ink;
  h+='<g data-token="'+n+'">'+text(x,y,vals[n],18.7,color,700)+'</g>'
 }
 $('tree').innerHTML=h;
 if(before&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  let prev=tokens(before.v);
  for(let el of $('tree').querySelectorAll('[data-token]')){
   let n=+el.dataset.token,o=prev.indexOf(vals[n]);if(n===o||!el.animate)continue;
   let dx=pos[o][0]-pos[n][0],dy=pos[o][1]-pos[n][1],l=Math.hypot(dx,dy);
   const shift=(x,y)=>'translate('+x+'px,'+y+'px)';
   el.animate([{transform:shift(dx,dy)},{transform:shift(dx*.5+dy/l*11,dy*.5-dx/l*11)},{transform:shift(0,0)}],{duration:420,easing:'ease-in-out'})
  }
 }
}
const polar=(x,y,r,k)=>[x+r*Math.cos(k*2*Math.PI/sides-Math.PI/2),y+r*Math.sin(k*2*Math.PI/sides-Math.PI/2)];
function wedge(c,points,position,size,alt=false){
 let sel=c===current,m=current.next.indexOf(c),hit=mark!==null&&current.flags[mark]===c.flags[mark];
 let fill=sel?gold:m>=0?pale[m]:hit?'#ffe9a7':alt?'#f7faff':c.k%2?'#deebf8':'#eff6fd',edge=m>=0?col[m]:sel?ink:hit?'#b87e09':'#7893ad';
 let number=text(...position,c.no,size,m>=0?col[m]:ink,m>=0||sel?780:600);
 // In a twelve-sector fan the long direction of a sector is radial.
 if(affine&&!alt){
  let angle=c.k*360/sides-90;
  if(angle>90)angle-=180;
  number='<g transform="rotate('+angle+' '+position.join(' ')+')">'+number+'</g>'
 }
 return interactive('no',c.no,'Chamber '+c.no+' · ('+c.v.join(', ')+')')+'<path d="M'+points.join('L')+'Z" stroke-linejoin="round" stroke="'+edge+'" stroke-width="'+(sel?2:m>=0?1.8:1.04)+'" fill="'+fill+'"/>'+number+'</g>'
}
function drawAtlas(W,H){
 
 const ratio=W/H;
 const n=affine?(ratio>=1.48?9:ratio>=.84?6:ratio>=.63?5:4):(ratio>=1.43?7:ratio>=.80?5:ratio>=.53?4:3);
 const rows=Math.ceil(cells.length/n),cw=affine?198:142,r=affine?91:65,step=affine?211:151,VW=n*cw,VH=rows*step;
 const top=affine?93:64, labY=affine?101:73.5;
 chart.setAttribute('viewBox','0 0 '+VW+' '+VH);
 let h='',captions='',pins=[];
 for(let cell of cells){
  let row=Math.floor(cell.i/n),count=Math.min(n,cells.length-row*n),x=(cell.i%n+.5+(n-count)*.5)*cw,y=top+step*row;
  const on=cell===current.cell;
  if(on){
   focusCell={x,y,VW,VH};
   h+='<rect x="'+(x-cw/2+2)+'" y="'+(y-top+1)+'" width="'+(cw-4)+'" height="'+(step-2)+'" rx="14" fill="#dceaf8" stroke="#90adc8" stroke-width="1.25"/>';
  }
  for(let c of cell.items){
   let a=polar(x,y,r,c.k-.5),b=polar(x,y,r,c.k+.5);
   h+=wedge(c,[[x,y],a,b],polar(x,y,r*.632,c.k),affine?17.6:c.no>=100?14.4:15.5);
   pins[c.no]=polar(x,y,r*Math.cos(Math.PI/sides),c.k)
  }
  h+=circle(x,y,on?5:3.5,on?col[2]:'#779ab0','white',1.45);
  captions+=interactive('flag',cell.i,'Select the '+countName+' chambers at C = '+cell.label)+'<rect x="'+(x-40)+'" y="'+(y+labY-10.5)+'" width="80" height="21" rx="6" fill="'+(on?ink:'#f0f5fa')+'"/>'+text(x,y+labY,cell.label,affine?17:15.2,on?'white':'#44627d',on?750:590)+'</g>'
 }
 let a=pins[current.no],b=pins[current.next[2].no];
 if(links){
  let mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1],u=Math.hypot(dx,dy);
  let mx2=Math.max(15,Math.min(VW-15,mx-dy/u*45)),my2=Math.max(15,Math.min(VH-15,my+dx/u*45));
  let p='<path pointer-events="none" fill="none" d="M'+a+' Q'+mx2+' '+my2+' '+b+'" ';
  h+=p+'stroke="white" stroke-width="6"/>'+p+'stroke="'+col[2]+'" stroke-width="3" stroke-dasharray="6 4"/>'
 }
 for(let pt of [a,b])h+='<g class="pairpin">'+circle(...pt,5,col[2],'white',1.8)+'</g>';
 return h+captions
}
function drawLocal(){
 chart.setAttribute('viewBox','-264 -264 528 528');let h='',lab='';
 for(let c of current.cell.items){
  let k=c.k,a=polar(0,0,162,k-.5),b=polar(0,0,162,k+.5),end=polar(0,0,249,k);
  h+=wedge(c,[[0,0],a,b],polar(0,0,affine?92:99,k),affine?18:22);
  h+=wedge(c.next[2],[a,b,end],polar(0,0,affine?194:181,k),affine?17.5:20,true);
  let i=k%2,side=c.flags[i];
  if(labels&&affine)lab+= '<rect x="'+(a[0]-32)+'" y="'+(a[1]-12)+'" width="64" height="24" rx="12" fill="'+col[i]+'" stroke="white" stroke-width="2"/>'+text(...a,side,14,'white',720);
  else if(labels)lab+='<rect x="'+(a[0]-37)+'" y="'+(a[1]-14)+'" width="74" height="28" rx="13" fill="'+col[i]+'" stroke="white" stroke-width="2"/>'+text(...a,side,15,'white',720);
  h+=path(a,b,col[2],1.7);
 }
 for(let c of current.cell.items){
  let end=polar(0,0,162,c.k+.5);h+=path([0,0],end,col[c.k%2],2);
 }
 let c=current.cell;
 h+=lab+'<rect x="-45" y="-17" width="90" height="34" rx="16" stroke="white" stroke-width="2" fill="'+col[2]+'"/>'+text(0,0,c.label,18,'white');
 return h
}
// The affine diagram follows the illustration in Delaby, Leemans &
// Tranchida (2026), p. 379, doi:10.5802/alco.482. Each curve continues
// through the next grid point as a straight diagonal.
const affinePaths={
 '123':'M0 0H300','456':'M0 150H300','789':'M0 300H300',
 '147':'M0 0V300','258':'M150 0V300','369':'M300 0V300',
 '159':'M0 0L300 300','357':'M300 0L0 300',
 '168':'M0 0C207 -207 467 -17 300 150L150 300',
 '348':'M300 0C507 207 317 467 150 300L0 150',
 '249':'M300 300C93 507 -167 317 0 150L150 0',
 '267':'M0 300C-207 93 -17 -167 150 0L300 150'
};
const pos=affine?[null,...all.map(n=>xy(n).map(u=>150*u))]:[null,[260,40],[26,446],[143,243],[494,446],[377,243],[260,446],[260,311]];
function drawPlane(){
 chart.setAttribute('viewBox',affine?'-117 -117 534 534':'-18 0 562 496');let h='';
 const paths={'123':[1,2],'145':[1,4],'246':[2,4],'167':[1,6],'257':[2,5],'347':[4,3]};
 const ordered=lines.slice().sort((a,b)=>+current.flags.some(v=>v.endsWith(a))-+current.flags.some(v=>v.endsWith(b)));
 for(let l of ordered){
  let i=current.flags.findIndex(v=>v.endsWith(l)),em=i!==-1&&(mark===null||mark===i)&&!picks.length;
  let c=em?col[i]:affine?'#617996':'#9bb0c6',w=em?6:affine?2.2:3;
  if(affine){
   h+='<path d="'+affinePaths[l]+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" fill="none"><title>Line '+l+'</title></path>'
  }else h+=l==='356'?circle(260,311,135.2,'none',c,w):path(pos[paths[l][0]],pos[paths[l][1]],c,w);
 }
 let basis=picks.length?picks:current.v;
 for(let a of all){
  let [x,y]=pos[a],i=basis.indexOf(a),on=i!==-1,valid=!picks.includes(a)&&!(picks.length===2&&a===third(...picks));
  h+=interactive('point',a,'Point '+a,true);
  if(!planeLabels&&!picks.length){
   h+='<circle cx="'+x+'" cy="'+y+'" r="22" fill="none" pointer-events="all"/>'+circle(x,y,on?14:5.2,on?col[i]:ink,'white',on?2:1)+'</g>';
   continue
  }
  if(on)h+=circle(x,y,30,'white',mark===i?ink:'white',2);
  h+=circle(x,y,24,on?col[i]:'white',on?col[i]:valid?ink:'#bcc8d8',2.8)+text(x,y,a,24,on?'white':valid?ink:'#97a9bb',750);
  if(on){
   let dx=affine&&a===3?-23:23;
   h+=circle(x+dx,y-20,13,'white',col[i],1.7)+text(x+dx,y-20,'pqr'[i],16,col[i],750)
  }
  h+='</g>'
 }
 return h
}
function display(){
 const panel=$('viewport'),enlarged=mode==='all'&&zoom;
 panel.classList.toggle('zoomed',enlarged);
 let W=panel.clientWidth,H=panel.clientHeight;
 const previous=focusCell;
 $('detail').hidden=mode==='local'||!affine;
 $('detail').textContent=mode==='plane'?'Labels':zoom?'Fit all':'Zoom in';
 press('detail',mode==='plane'?planeLabels:zoom);
 $('detail').disabled=mode==='plane'&&picks.length>0;
 if(!enlarged)focusCell=null;
 chart.innerHTML=mode==='all'?drawAtlas(W,H):mode==='local'?drawLocal():drawPlane();
 if(enlarged){
  const {x,y,VW,VH}=focusCell;
  const scale=Math.max(1.12,1.8*Math.min(W/VW,H/VH));
  panel.style.setProperty('--zwidth',VW*scale+'px');
  panel.style.setProperty('--zheight',VH*scale+'px');
  if(!previous||x!==previous.x||y!==previous.y||previous.scale!==scale){
   panel.scrollLeft=x*scale-W/2;
   panel.scrollTop=y*scale-H/2
  }
  focusCell.scale=scale;
 }else focusCell=null;
 let legend=mode==='plane'?['p','q','r']:['Move 1','Move 2','Move 3'];
 $('legend').innerHTML=(mode==='plane'?'':'<span><i style="--color:#ffca48"></i>Active</span>')+legend.map((t,i)=>'<span><i style="--color:'+col[i]+'"></i>'+t+(mode==='plane'?' = '+(picks.length?picks[i]||'…':current.v[i]):'')+'</span>').join('');
 $('partner').textContent=mode==='all'?'Link pair':mode==='local'?'Labels':'Clear picks';
 if(mode==='plane')$('partner').removeAttribute('aria-pressed');else press('partner',mode==='all'?links:labels);
 $('partner').disabled=mode==='plane'&&!picks.length;
 let note;
 if(mode==='all'){
  note='<b>'+cells.length+' '+polygon+'s</b> · '+sides+' chambers each.<span class="long"> Choose a triangle or its C label.</span>';
  if(links)note='<b>Move 3</b> · Chamber '+current.no+' ↔ '+current.next[2].no+'.<span class="long"> The green dots mark paired sides.</span>'
 }else if(mode==='local'){
  note='<b>C = '+current.cell.label+'</b> · The '+countName+' outer triangles are the move 3 partners.'
 }else{
  const tip=affine?'Each curved line passes through three points.':'The circle is also a line.';
  note=msg||(!picks.length?'Pick three non-collinear points in order.<span class="long"> '+tip+'</span>':'Choose point <b>'+('pqr'[picks.length])+'</b>.')
 }
 $('notes').innerHTML=note;
 for(let id of ['all','local','plane'])press(id,mode===id);
 for(let id of ['next','prev'])$(id).hidden=mode==='plane';
}
// For each new flag, record the type from which it came.
const sourceTypes={trial:[1,2,0],dual:[0,2,1]};
function preview(button,target,action,from,to){
 const label=v=>'('+v.join(', ')+')';
 $(target).textContent='→ '+label(to.v);
 $(button).setAttribute('aria-label',action+' '+label(from.v)+' → '+label(to.v))
}
function update(before=null,i=-1){
 $('active').textContent='Chamber '+current.no;
 $('triple').innerHTML='('+current.v.map((a,j)=>'<span style="color:'+col[j]+'">'+a+'</span>').join(', ')+')';
 preview('trial','cycle','Triality',current,current.tau);
 if(!affine)preview('dual','dualTarget','Duality',current,current.dual);
 const sources=sourceTypes[i];
 for(let j=0;j<3;j++){
  const origin=sources?'<span style="color:'+col[sources[j]]+'">'+'ABC'[sources[j]]+'</span> → ':'';
  $('chip'+j).innerHTML='<b>'+origin+'ABC'[j]+'</b><span>'+current.flags[j]+'</span>';
  $('chip'+j).setAttribute('aria-label','Type '+'ABC'[j]+', '+current.flags[j]+(sources?', from type '+'ABC'[sources[j]]:''));
  press('chip'+j,j===mark);
  $('value'+j).textContent=current.v[j]+' → '+current.next[j].v[j];
  $('move'+j).classList.toggle('flash',j===i)
 }
 let status='Each label gives a point and a line. Select one to find its '+countName+' chambers.';
 if(i==='dual')status=before===current?'This chamber is fixed. Duality still exchanges its B and C flags.':'A keeps its type. B and C exchange types. Press D again to return.';
 else if(i==='trial')status='Triality cycles all three types. Three applications give the identity.';
 else if(mark!==null)status=sides+' chambers contain '+('ABC'[mark])+' = '+current.flags[mark]+'. Select it again to clear.';
 else if(i>=0){
  const a=before.v[i],b=before.v[(i+2)%3];
  status='Move '+(i+1)+' replaces '+('pqr'[i])+' by '+(affine?current.v[i]+', the third point on line '+line(a,b):a+' ⊕ '+b+' = '+current.v[i])+'.'
 }
 $('status').textContent=status;
 tree(before,i);display()
}
function visit(c,i=-1){
 let before=current;current=c;picks=[];msg='';
 if(mark!==null&&sourceTypes[i])mark=sourceTypes[i].indexOf(mark);
 else if(mark!==null&&before.flags[mark]!==c.flags[mark])mark=null;
 update(before,i)
}
function move(i){visit(current.next[i],i)}
function browse(n){let c=cells[(current.cell.i+n+cells.length)%cells.length];visit(c.items[current.k])}
function pick(p){
 if(picks.includes(p)){msg='Pick a different point.';display();return}
 if(picks.length===2&&p===third(...picks)){msg='Those three points lie on one line. Choose another point.';display();return}
 picks.push(p);msg='';
 if(picks.length===3){visit(find(picks));return}display()
}
function act(e){
 let g=e.target.closest('[data-no],[data-flag],[data-point],[data-move]');if(!g)return;
 if(g.dataset.no){let c=ch[g.dataset.no-1];visit(c,current.next.indexOf(c))}
 if(g.dataset.flag){let cell=cells[+g.dataset.flag];if(current.cell===cell){mark=mark===2?null:2;update()}else{visit(cell.items[0]);mark=2;update()}}
 if(g.dataset.point){
  const n=+g.dataset.point;
  pick(n);
  if(e.type==='keydown')chart.querySelector('[data-point="'+n+'"]')?.focus()
 }
 if(g.dataset.move)move(+g.dataset.move)
}
for(let j=0;j<3;j++){
 let chip=document.createElement('button'),b=document.createElement('button');
 chip.id='chip'+j;chip.className='chip';chip.onclick=()=>{mark=mark===j?null:j;picks=[];msg='';if(mark!==null&&mode!=='all')mode='all';update()};$('chips').append(chip);
 b.id='move'+j;b.className='move';b.innerHTML='<span class="key">'+(j+1)+'</span>Move '+(j+1)+'<span id="value'+j+'" class="change"></span>';
 b.onclick=()=>move(j);$('moves').append(b);
 chip.style.cssText=b.style.cssText='--col:'+col[j]+';--pale:'+pale[j]
}
$('tree').onclick=chart.onclick=act;
chart.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act(e)}};
for(let id of ['all','local','plane'])$(id).onclick=()=>{mode=id;mark=null;picks=[];msg='';update()};
$('detail').onclick=()=>{if(mode==='plane')planeLabels=!planeLabels;else zoom=!zoom;display()};
$('partner').onclick=()=>{if(mode==='all')links=!links;else if(mode==='local')labels=!labels;else{picks=[];msg=''}display()};
$('next').onclick=()=>browse(1);$('prev').onclick=()=>browse(-1);
$('trial').onclick=()=>visit(current.tau,'trial');
if(affine){
 $('why').onclick=()=>$('contrast').showModal();
 $('closeWhy').onclick=()=>$('contrast').close()
}else $('dual').onclick=()=>visit(current.dual,'dual');
$('reset').onclick=()=>{links=false;labels=true;planeLabels=true;zoom=false;mark=null;visit(base)};
$('guide').onclick=()=>$('help').showModal();$('close').onclick=()=>$('help').close();
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||$('help').open||(affine&&$('contrast').open))return;
 let k=e.key.toLowerCase();
 if(['1','2','3'].includes(k))move(+k-1);
 else if(k==='r')$('reset').click();else if(k==='t')$('trial').click();
 else if(k==='d'&&!affine)$('dual').click();
 else if(k==='arrowleft'||k==='arrowright')browse(k==='arrowleft'?-1:1);
 else if(k==='escape'){picks=[];msg='';mark=null;update()}else return;
 e.preventDefault()
});
new ResizeObserver(display).observe($('viewport'));update()
})();
