(()=>{
'use strict';
const $=id=>document.getElementById(id);
const chart=$('chart'),ink='#182446',gold='#ffcd50',col=['#c52f28','#195fbd','#00795d'];
const types='ABC',vars='pqr',views=['graph','orbit','residue'];
const tuple=v=>'('+v.join(', ')+')';
const same=(v,w)=>v.every((x,i)=>x===w[i]);
const sorted=v=>v.slice().sort((x,y)=>x-y);
const sub=n=>String(n).replace(/[0-9]/g,c=>'₀₁₂₃₄₅₆₇₈₉'[+c]);
const edge=(v,i)=>[v[i],v[(i+1)%3]];
const flag=(v,i)=>edge(v,i).join(' → ');

// Construction 1 and Example 3.1. In atlas order (types 0,2,1) the
// three flags are p→q, q→r, r→p. Each pair determines the third.
const tau=([p,q,r])=>[q,r,p];  // Proposition 3.6
const beta=([p,q,r])=>[q,p,r]; // Lemma 3.16
const origins={trial:[1,2,0],dual:[0,2,1]};
function triangles(n){
 const sets=[];
 for(let a=1;a<=n-2;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<=n;c++)sets.push([a,b,c]);
 return sets
}
function orbit(v){
 const a=sorted(v),row=[a,tau(a),tau(tau(a))];
 return row.concat(row.map(beta))
}
function through(v,i,n){
 const list=[],free=(i+2)%3;
 for(let x=1;x<=n;x++)if(!edge(v,i).includes(x)){
  const w=v.slice();w[free]=x;list.push(w)
 }
 return list
}
let n=6,sets=triangles(n),v=[1,3,5],view='graph',fixed=0,picks=[],notice='';
const setIndex=w=>sets.findIndex(t=>same(t,sorted(w)));
const rank=w=>6*setIndex(w)+orbit(w).findIndex(t=>same(t,w))+1;
const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
const coord=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
const round=x=>Math.round(x*100)/100;
const move=(x,y)=>'translate('+round(x)+' '+round(y)+')';
const link=(a,b,color,width,more='')=>'<path d="M'+a+'L'+b+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" '+more+'/>';
const label=(x,y,t,size,color=ink,weight=700)=>'<text x="'+x+'" y="'+(y+.345*size)+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" text-anchor="middle">'+t+'</text>';
const dot=(x,y,r,fill,border,w,cls='')=>'<circle class="'+cls+'" cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+border+'" stroke-width="'+w+'"/>';
const control=(key,id,title)=>'<g role="button" tabindex="0" data-'+key+'="'+id+'" aria-label="'+title+'"><title>'+title+'</title>';
function box(x,y,w,h,fill,border,rx,cls='',stroke=1){
 return '<rect class="'+cls+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+border+'" stroke-width="'+stroke+'"/>'
}
function canvas(w,h,description){
 chart.setAttribute('viewBox','0 0 '+w+' '+h);
 chart.setAttribute('aria-label',description)
}

// Keep the vertices in place. A duality turns the heads on the same
// three edges, while triality only moves the colours between edges.
function arrow(a,b,i,scale=1,action=''){
 const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.atan2(dy,dx)*180/Math.PI;
 const len=Math.hypot(dx,dy),s=Math.min(scale,len/116);
 const color=col[i],start=action?col[origins[action][i]]:color;
 const fade=attribute=>start===color?'':'<animate attributeName="'+attribute+'" from="'+start+'" to="'+color+'" dur=".38s"/>';
 const turn=action==='dual'?'<animateTransform attributeName="transform" type="rotate" from="-180" to="0" dur=".38s"/>':'';
 const at=move((a[0]+b[0])/2,(a[1]+b[1])/2)+' rotate('+t+')';
 return link(a,b,'white',10*s)+
  '<path d="M'+a+'L'+b+'" stroke="'+color+'" stroke-width="'+7*s+'">'+fade('stroke')+'</path>'+
  '<g transform="'+at+'"><g>'+turn+'<path transform="scale('+s+')" d="M21 0 -12 -15 -8 0 -12 15Z" fill="'+color+'" stroke="white" stroke-width="2" stroke-linejoin="round">'+fade('fill')+'</path></g></g>'
}
function graphDrawing(action){
 canvas(564,564,'Complete graph with '+n+' vertices. Select three distinct vertices in order.');
 const pos=[],angles=[],radius=225,offset=n%2?radius*(1-Math.cos(Math.PI/n))/2:0;
 const selected=picks.length?picks:v;
 let h='';
 for(let k=1;k<=n;k++){
  const t=(k-1)*Math.PI*2/n-Math.PI/2;
  angles[k]=t;pos[k]=[282+radius*Math.cos(t),282+offset+radius*Math.sin(t)];
  for(let j=1;j<k;j++)h+=link(pos[k],pos[j],n<8?'#8197b3':'#95a8c3',n<8?2.45:1.55)
 }
 if(!picks.length){
  h+='<path d="M'+v.map(x=>pos[x]).join('L')+'Z" fill="#ffca48" fill-opacity=".19"/>';
  for(let i=0;i<3;i++)h+=arrow(pos[v[i]],pos[v[(i+1)%3]],i,1,action)
 }else if(picks.length===2)h+=arrow(pos[picks[0]],pos[picks[1]],0);
 for(let k=1;k<=n;k++){
  const [x,y]=pos[k],i=selected.indexOf(k),on=i!==-1;
  h+=control('point',k,'Point '+k);
  h+=dot(x,y,on?26:24,on?col[i]:'white',on?'white':ink,on?4:2.6,'disc')+label(x,y,k,k>9?21:24,on?'white':ink);
  if(on){
   const [u,w]=coord(29,angles[k]+.56);
   h+=dot(x+u,y+w,13.2,'white',col[i],1.9,'badge')+label(x+u,y+w,vars[i],16,col[i])
  }
  h+='</g>'
 }
 return h
}

// Two opposite 3-cycles above the same unordered triangle. The dashed
// connectors pair dual chambers. They never represent shared panels.
function miniTriangle(w,x,y){
 const pos={},[a,b,c]=sorted(w);
 pos[a]=[0,-65];pos[b]=[66,42];pos[c]=[-66,42];
 let h='<g transform="'+move(x,y)+'">';
 for(let i=0;i<3;i++)h+=arrow(pos[w[i]],pos[w[(i+1)%3]],i,.62);
 for(let i=0;i<3;i++){
  const k=w[i],p=pos[k];
  h+=dot(...p,18.5,col[i],'white',2.5)+label(...p,k,k>9?15:18,'white')
 }
 return h+'</g>'
}
function orbitDrawing(portrait){
 const group=orbit(v),width=portrait?492:798,height=portrait?798:492;
 canvas(width,height,'Six chambers of triangle '+tuple(sorted(v))+'. Select any chamber.');
 const location=i=>{
  const u=(i%3)*284+115,w=113+Math.floor(i/3)*266;
  return portrait?[w,u]:[u,w]
 };
 let h='';
 for(let j=0;j<3;j++){
  const a=location(j),b=location(j+3);
  h+=link(a,b,'#465594',2.7,'stroke-dasharray="6 6"');
  const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
  h+=dot(x,y,15,'#414d91','white',2)+label(x,y,'D',16,'white')
 }
 for(let j of [0,1,3,4]){
  const a=location(j),b=location(j+1),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
  const dir=(j<3?0:180)+(portrait?90:0);
  h+='<g transform="'+move(x,y)+' rotate('+dir+')">'+link([-25,0],[22,0],ink,2.7)+'<path d="M17 -6 25 0 17 6" fill="none" stroke="'+ink+'" stroke-width="3" stroke-linecap="round"/></g>';
  h+=dot(x,y,13.5,ink,'white',2)+label(x,y,'T',15,'white')
 }
 for(const [j,w] of group.entries()){
  const [x,y]=location(j),active=same(v,w);
  h+=control('index',j,'Chamber '+rank(w)+' '+tuple(w))+
    box(x-108,y-104,216,208,active?'#fff5ce':'#f8fbff',active?'#ce901d':'#abbfdb',20,'tile',active?3:1.6)+
    miniTriangle(w,x,y-5)+label(x,y+76,tuple(w),21,active?'#805500':ink)+'</g>'
 }
 return h
}

// Each incident pair fixes its chamber, so each petal meets the others
// at the central object only. The outside edge is one residue component.
function residueDrawing(){
 const list=through(v,fixed,n),k=list.length;
 const r=k<4?176:235,center=k<4?235:291;
 const pt=(t)=>coord(r,t).map(x=>x+center);
 canvas(2*center,2*center,'Chambers containing type '+types[fixed]+' flag '+flag(v,fixed));
 function tag(p,w,i,main=false){
  const wide=main?106:k>7?68:88,high=main?45:k>7?30:37;
  const size=main?21:k>7?15:18;
  return box(p[0]-wide/2,p[1]-high/2,wide,high,col[i],'white',high/2,'',2.5)+label(...p,flag(w,i),size,'white')
 }
 const c=k===1?[center,368]:[center,center];
 let h='',tags='';
 for(let [j,w] of list.entries()){
  const angle=j*2*Math.PI/k-Math.PI/2,delta=Math.PI/(2*k);
  const a=k===1?[81,102]:pt(angle-delta),b=k===1?[389,102]:pt(angle+delta),on=same(w,v);
  const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3;
  h+=control('index',j,'Chamber '+rank(w)+' '+tuple(w))+
   '<path class="sector" d="M'+a+'L'+b+'L'+c+'Z" fill="'+(on?'#ffe394':'#eaf0fc')+'" stroke="'+(on?'#ab7512':'#819bbb')+'" stroke-width="2.3" stroke-linejoin="round"/>'+
   label(x,y,rank(w),k>7?14:18,on?'#744700':ink)+'</g>';
  tags+=tag(a,w,(fixed+1)%3)+tag(b,w,(fixed+2)%3)
 }
 return h+'<g pointer-events="none">'+tags+tag(c,v,fixed,true)+'</g>'
}
function draw(action=''){
 const portrait=$('viewport').clientWidth < .9*$('viewport').clientHeight;
 const animate=matchMedia('(prefers-reduced-motion: reduce)').matches?'':action;
 chart.innerHTML=view==='graph'?graphDrawing(animate):view==='orbit'?orbitDrawing(portrait):residueDrawing();
 if(animate&&view==='graph')chart.setCurrentTime?.(0);
 const choosing=Boolean(picks.length);
 const old=view==='graph'&&choosing?[...picks]:v;
 $('legend').innerHTML=col.map((color,i)=>{
  const t=view==='graph'?vars[i]+' = '+(old[i]||'…'):'Type '+types[i];
  return '<span><i style="--color:'+color+'"></i>'+t+'</span>'
 }).join('');
 $('clear').hidden=!choosing;
 $('viewLabel').hidden=choosing;
 $('viewLabel').textContent=view==='residue'?types[fixed]+' = '+flag(v,fixed):'Triangle '+(setIndex(v)+1)+' of '+sets.length;
 $('prev').disabled=$('next').disabled=view==='residue'?n===3:sets.length===1;
 for(const id of ['prev','next'])$(id).title=(id==='prev'?'Previous ':'Next ')+(view==='residue'?'chamber at this flag':'triangle');
 let note='';
 if(view==='graph')note=notice||(choosing?'Choose a different vertex for '+vars[picks.length]+'.':'Pick three vertices in order. Each arrow starts at its flag’s chosen point.');
 if(view==='orbit')note=portrait?'T cycles each column. D swaps columns.':'T cycles each row. D exchanges the two rows. Select a chamber to visit it.';
 if(view==='residue')note=n===3?'Only one chamber contains this flag.':(n-2)+' chambers share the central flag. Select a triangle to visit it.';
 $('notes').textContent=note
}
function render(action=''){
 for(const id of views)press(id,id===view);
 $('order').value=n;
 $('count').textContent=n;
 $('more').disabled=n===12;
 $('less').disabled=n===3;
 $('notation').textContent='K'+sub(n);
 $('group').textContent='S'+sub(n===3?6:n);
 $('triangles').textContent=sets.length+(sets.length===1?' triangle':' triangles')+' · '+n*(n-1)/2+' edges';
 $('objects').textContent=3*n*(n-1);
 $('incidences').textContent=18*sets.length;
 $('total').textContent=6*sets.length;
 $('active').textContent='Chamber '+rank(v);
 $('triple').innerHTML='('+v.map((x,i)=>'<span style="color:'+col[i]+'">'+x+'</span>').join(', ')+')';
 for(let i=0;i<3;i++){
  const id='chip'+i;
  const from=origins[action]?.[i];
  const shown=from===undefined?'':'<span style="color:'+col[from]+'">'+types[from]+'</span> → ';
  $(id).innerHTML='<b>'+shown+types[i]+'</b><span>'+flag(v,i)+'</span>';
  $(id).setAttribute('aria-label','Type '+types[i]+', '+flag(v,i)+(from===undefined?'':', from type '+types[from])+'. Show chambers at this flag');
  press(id,view==='residue'&&fixed===i)
 }
 $('flagHint').textContent=view==='residue'?'Select a different flag to change the centre.':'Select an arrow to see the chambers that contain that flag.';
 $('cycle').textContent='→ '+tuple(tau(v));
 $('dualTarget').textContent='→ '+tuple(beta(v));
 $('trial').setAttribute('aria-label','Triality '+tuple(v)+' → '+tuple(tau(v)));
 $('dual').setAttribute('aria-label','Duality '+tuple(v)+' → '+tuple(beta(v)));
 $('status').textContent=action==='dual'?'All arrows reversed. A keeps its type. B and C exchange types.':
  action==='trial'?'The colours cycle. Each arrow still points in its original direction.':
  'Triality cycles the types. Duality reverses the arrows and swaps B and C.';
 $('reason').textContent=n===3?'The triangle itself admits a point–line duality. Here the button chooses the opposite endpoint of each edge.':
  'Each vertex of K'+sub(n)+' lies on '+(n-1)+' edges. Each edge has just two endpoints. Only the triangle complex admits a duality.';
 draw(action)
}
function visit(w,action=''){
 v=w;picks=[];notice='';
 if(origins[action])fixed=origins[action].indexOf(fixed);
 render(action)
}
function choose(k){
 if(picks.includes(k)){notice='That vertex is already selected. Pick another.';draw();return}
 picks.push(k);notice='';
 if(picks.length===3)visit(picks);
 else draw()
}
function flagView(i){fixed=i;view='residue';visit(v)}
function setOrder(size){
 n=Math.min(12,Math.max(3,size));sets=triangles(n);
 visit(v.some(x=>x>n)?[1,2,3]:v)
}
function browse(step){
 if(view==='residue'){
  const list=through(v,fixed,n);
  const i=list.findIndex(w=>same(w,v));
  visit(list[(i+step+list.length)%list.length])
 }else{
  const which=orbit(v).findIndex(w=>same(w,v));
  const next=sets[(setIndex(v)+step+sets.length)%sets.length];
  visit(orbit(next)[which])
 }
}
function select(e){
 const g=e.target.closest('[data-point],[data-index]');
 if(!g)return;
 const {point,index}=g.dataset;
 if(point!==undefined)choose(+point);
 else if(index!==undefined)visit((view==='orbit'?orbit(v):through(v,fixed,n))[+index]);
 if(e.type==='keydown'){
  const selector=point!==undefined?'[data-point="'+point+'"]':'[data-index="'+index+'"]';
  chart.querySelector(selector)?.focus()
 }
}
chart.onclick=select;
chart.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();select(e)}};
for(const id of views)$(id).onclick=()=>{view=id;visit(v)};
for(let i=0;i<3;i++)$('chip'+i).onclick=()=>flagView(i);
$('order').oninput=e=>setOrder(+e.target.value);
$('less').onclick=()=>setOrder(n-1);
$('more').onclick=()=>setOrder(n+1);
$('prev').onclick=()=>browse(-1);
$('next').onclick=()=>browse(1);
$('clear').onclick=()=>visit(v);
$('trial').onclick=()=>visit(tau(v),'trial');
$('dual').onclick=()=>visit(beta(v),'dual');
$('guide').onclick=()=>$('help').showModal();
$('close').onclick=()=>$('help').close();
$('reset').onclick=()=>{n=6;sets=triangles(n);fixed=0;visit([1,3,5])};
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||$('help').open)return;
 const key=e.key.toLowerCase();
 if(key==='d')$('dual').click();
 else if(key==='t')$('trial').click();
 else if(key==='r')$('reset').click();
 else if(key==='escape')visit(v);
 else if(['1','2','3'].includes(key))flagView(+key-1);
 else if(e.target!==$('order')&&(key==='arrowleft'||key==='arrowright'))browse(key==='arrowleft'?-1:1);
 else return;
 e.preventDefault()
});
new ResizeObserver(()=>draw()).observe($('viewport'));
render()
})();
