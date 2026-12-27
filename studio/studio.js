'use strict';
const maxN=TreeMath.MAX_VERTICES,copy=o=>JSON.parse(JSON.stringify(o));
const pathTree=w=>({p:Array.from({length:w.length+1},(_,i)=>[Math.round(45+450*i/w.length),w.length>5?(i%2?213:117):165]),e:Array.from(w,(d,i)=>[i,i+1,Number(d)-1])});
const examples={
 new:{p:[[270,165]],e:[]},
 star:{p:[[270,45],[117,266],[423,266],[270,175]],e:[[0,3,0],[1,3,1],[2,3,2]]},
 path:pathTree('123'),
 double:{p:[[87,75],[270,75],[453,75],[87,255],[270,255],[453,255]],e:[[0,1,0],[1,2,1],[1,4,2],[3,4,0],[4,5,1]]},
 comb:{p:[[204,83],[204,247],[336,83],[72,83],[468,83],[468,247],[72,247],[336,247]],e:[[0,2,0],[0,3,1],[2,4,1],[0,1,2],[2,7,2],[3,6,2],[4,5,2]]},
 fano:{p:[[69,46],[471,46],[371,102],[270,300],[169,102],[270,228],[270,158]],e:[[6,2,0],[4,0,0],[6,5,1],[2,1,1],[6,4,2],[5,3,2]]},
 twig:{p:[[270,175],[142,74],[270,287],[395,74],[490,164]],e:[[0,1,0],[0,2,1],[0,3,2],[3,4,1]]},
 big:{p:[[42,91],[119,91],[196,91],[273,91],[350,91],[427,91],[504,91],[42,236],[196,236],[273,236],[427,236],[504,236]],e:[[0,1,0],[1,2,1],[2,3,0],[3,4,1],[4,5,0],[5,6,1],[0,7,1],[2,8,2],[3,9,2],[5,10,2],[6,11,0]]},
 ip:pathTree('1231'),flag:pathTree('123121321')
};
const modelLinks={star:'explore/index.html#torus',path:'explore/index.html#sphere',double:'explore/index.html#double',comb:'comb/index.html',fano:'fano/index.html'};
function matchExample(e){
 // Rooted, edge-coloured signatures; ignore vertex numbers and positions.
 function key(edges){
  const adj=Array.from({length:edges.length+1},()=>[]);
  for(let [x,y,c] of edges){adj[x].push([c,y]);adj[y].push([c,x])}
  const walk=(x,p)=>'('+adj[x].filter(a=>a[1]!==p).map(([c,y])=>c+walk(y,x)).sort().join('')+')';
  return adj.map((_,j)=>walk(j,-1)).sort()[0]
 }
 for(let name of Object.keys(modelLinks))if(examples[name].e.length===e.length&&key(examples[name].e)===key(e))return name;
 return null
}
let doc=copy(examples.double),past=[],future=[],tool='auto',anchor=-1,gesture=null,worker=null,epoch=0;
let s=null,id=0n,centre=2,mode='local',page=0n,last=-1,layoutTimer,shareTimer;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,tree=$('tree'),typeName=['red','blue','green'];
const pressed=(b,y)=>b.setAttribute('aria-pressed',String(y));
const tip=()=>tool==='drag'?'Drag a vertex to reposition it. Its neighbours stay attached.':tool==='erase'?'Select a leaf or its edge to remove it. Only leaves can be erased.':
 anchor!==-1?'Tap empty space to attach a leaf. Tap the selected vertex to cancel.':
 tool==='auto'?'Drag from a vertex to grow a branch. Auto picks a free colour. You can also tap a vertex, then empty space.':
 'Drag from a vertex to add a '+typeName[+tool]+' edge. Tap an existing edge to recolour it.';
function note(m=tip(),alert=false){$('note').textContent=m;$('note').classList.toggle('warn',alert)}
function degrees(v){return doc.e.filter(([a,b])=>v===a||v===b)}
function colour(v){
 const busy=new Set(degrees(v).map(e=>e[2])),used=new Set(doc.e.map(e=>e[2]));
 if(tool!=='auto')return busy.has(+tool)?-1:+tool;
 return types.find(c=>!busy.has(c)&&!used.has(c))??types.find(c=>!busy.has(c))??-1
}
function positions(){return s?s.tokens(id):TreeMath.identity(doc.p.length)}
function drawTree(previous=null){
 let edges='',nodes='',labels='',word=positions(),r=doc.p.length>16?15:18;
 for(const [j,[x,y,c]] of doc.e.entries()){
   const p=doc.p[x],q=doc.p[y],bold=c===last;
   edges+='<g data-e="'+j+'"><title>Colour '+(c+1)+' · '+(x+1)+'–'+(y+1)+'</title>'+line(p,q,'transparent',24)
     +(bold?line(p,q,'#ffecb3',16):'')+line(p,q,col[c],bold?10:6).replace('<line','<line class="stripe"')+'</g>'
 }
 for(const [j,p] of doc.p.entries()){
   let selected=j===anchor;
   nodes+='<g data-v="'+j+'" tabindex="0" role="button" aria-label="Vertex '+(j+1)+', token '+(word[j]+1)+'"><title>Vertex '+(j+1)+' · token '+(word[j]+1)+'</title>'+
    marker(p,r+5,'transparent','transparent','',0,ink)+marker(p,r,selected?gold:'white',ink,'',0,ink,selected?3:2.5)+'</g>';
   labels+='<text x="'+p[0]+'" y="'+(p[1]+6)+'" text-anchor="middle" fill="'+ink+'" font-size="'+(r===15?16:18)+'">'+(word[j]+1)+'</text>'
 }
 $('edges').innerHTML=edges;$('nodes').innerHTML=nodes;$('tokens').innerHTML=labels;
 if(previous&&!reduced)Array.from($('tokens').children).forEach((el,j)=>{
   const k=previous.indexOf(word[j]);if(k<0||k===j||!el.animate)return;
   const x=doc.p[k][0]-doc.p[j][0],y=doc.p[k][1]-doc.p[j][1],d=Math.hypot(x,y)||1;
   el.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate('+(x*.5-14*y/d)+'px,'+(y*.5+14*x/d)+'px)'},{transform:'translate(0px,0px)'}],{duration:480,easing:'cubic-bezier(.36,.1,.25,1)'})
 })
}
function drawInfo(){
 $('undo').disabled=!past.length;$('redo').disabled=!future.length;
 $('vertices').textContent=doc.p.length+(doc.p.length===1?' vertex':' vertices');
 $('cycles').innerHTML=types.map(c=>{
   let swaps=doc.e.filter(e=>e[2]===c).map(([a,b])=>'('+(a+1)+' '+(b+1)+')');
   return '<div class="'+css[c]+'"><b>'+(c+1)+'</b><span>'+(swaps.join(' ')||'—')+'</span></div>'
 }).join('');
 const ex=Object.keys(examples).find(name=>JSON.stringify(examples[name])===JSON.stringify(doc));
 $('example').value=ex&&ex!=='new'?ex:'';
 note()
}
function choose(next){
 tool=next;anchor=-1;
 for(const b of document.querySelectorAll('[data-tool]'))pressed(b,b.dataset.tool===tool);
 drawTree();note()
}
function pushHistory(before){past.push(before);if(past.length>120)past.shift();future=[]}
function unpin(){
 if(location.hash.startsWith('#t='))try{history.replaceState(null,'',location.pathname+location.search)}catch{}
}
function apply(next,record=true){
 if(record)pushHistory(doc);
 doc=next;anchor=-1;last=-1;gesture=null;$('ghost').innerHTML='';
 unpin()
 compute()
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function nearest(p,skip=-1){
 let at=-1,r=38;
 doc.p.forEach((v,j)=>{if(j!==skip&&dist(v,p)<r){at=j;r=dist(v,p)}});
 return at
}
function canStart(v){
 if(doc.p.length>=maxN){note('The editor supports up to '+maxN+' vertices. Erase a leaf to make room.',true);return false}
 if(degrees(v).length===3){note('All three colours meet here. Start from a different vertex.',true);return false}
 if(colour(v)===-1){note('This vertex already has a '+typeName[+tool]+' edge. Pick another colour or Auto.',true);return false}
 return true
}
function selectVertex(v){
 if(anchor===v){anchor=-1;drawTree();note();return}
 if(!canStart(v))return;
 anchor=v;drawTree();note()
}
function grow(v,p){
 if(!canStart(v))return;
 if(nearest(p)>=0){note('Choose an empty spot further from the existing vertices. Joining two vertices would create a cycle.',true);return}
 const a=copy(doc);a.e.push([v,a.p.length,colour(v)]);a.p.push(p);
 apply(a)
}
function recolour(k){
 const [x,y,c]=doc.e[k],busy=new Set([...degrees(x),...degrees(y)].map(e=>e[2]));
 let to=tool==='auto'?[(c+1)%3,(c+2)%3].find(i=>!busy.has(i)):+tool;
 if(to===c){note('This edge already has that colour.');return}
 if(to===undefined||busy.has(to)){note('That change would repeat a colour at an endpoint.',true);return}
 const a=copy(doc);a.e[k][2]=to;apply(a)
}
function erase(v,k){
 if(v<0&&k>=0)v=doc.e[k].slice(0,2).find(j=>degrees(j).length===1)??-1;
 if(v<0||degrees(v).length!==1){note('Only leaves can be removed. This keeps the drawing connected.',true);return}
 const a=copy(doc);a.p.splice(v,1);a.e=a.e.filter(([x,y])=>x!==v&&y!==v).map(([x,y,c])=>[x-(x>v),y-(y>v),c]);apply(a)
}
function xy(e){
 const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(tree.getScreenCTM().inverse());
 return [Math.max(23,Math.min(517,Math.round(pt.x))),Math.max(23,Math.min(307,Math.round(pt.y)))]
}
tree.onpointerdown=e=>{
 if(e.button!==0||gesture)return;
 const p=xy(e),v=+(e.target.closest('[data-v]')?.dataset.v??-1),k=+(e.target.closest('[data-e]')?.dataset.e??-1);
 gesture={pointer:e.pointerId,v,k,p,dragged:false};tree.setPointerCapture(e.pointerId);e.preventDefault()
};
tree.onpointermove=e=>{
 const g=gesture;if(!g||g.pointer!==e.pointerId||g.v<0||tool==='erase')return;
 const p=xy(e);if(!g.dragged&&dist(p,g.p)<7)return;
 g.dragged=true;let colourId=tool==='drag'?-1:colour(g.v),available=nearest(p,tool==='drag'?g.v:-1)<0;
 let ink2=available?col[colourId]||ink:'#ac4324';
 $('ghost').innerHTML=(tool==='drag'?degrees(g.v).map(([x,y,c])=>line(doc.p[g.v===x?y:x],p,col[c],4)).join(''):line(doc.p[g.v],p,ink2,5))
   +marker(p,17,available?'white':'#fee4dd',ink2,tool==='drag'?String(positions()[g.v]+1):'+',18,ink2,2);
};
tree.onpointerup=e=>{
 const g=gesture;if(!g||g.pointer!==e.pointerId)return;gesture=null;$('ghost').innerHTML='';
 const {v,k,dragged}=g,p=xy(e);
 if(tool==='erase'){erase(v,k);return}
 if(tool==='drag'){
   if(v<0||!dragged){note('Drag a numbered vertex to its new position.');return}
   if(nearest(p,v)!==-1){note('Leave some space between vertices.',true);return}
   pushHistory(copy(doc));unpin();doc.p[v]=p;drawTree();drawInfo();return
 }
 if(v>=0){if(dragged)grow(v,p);else selectVertex(v)}
 else if(k>=0)recolour(k);
 else if(anchor>=0)grow(anchor,p);
 else note('Start at a numbered vertex. Drag outwards to place a new leaf.',true)
};
tree.onpointercancel=tree.onlostpointercapture=()=>{gesture=null;$('ghost').innerHTML=''};
tree.onkeydown=e=>{
 let v=e.target.closest('[data-v]');if(!v||!['Enter',' '].includes(e.key))return;e.preventDefault();
 let j=+v.dataset.v;
 if(tool==='erase')erase(j,-1);
 else if(tool!=='drag'){
  if(!canStart(j))return;
  for(let d of [112,78,50])for(let a=0;a<12;a++){
    let p=[Math.round(doc.p[j][0]+d*Math.cos(a*Math.PI/6)),Math.round(doc.p[j][1]+d*Math.sin(a*Math.PI/6))];
    if(p[0]>=23&&p[0]<=517&&p[1]>=23&&p[1]<=307&&nearest(p)<0){grow(j,p);return}
  }
 }
};
function waiting(title,body){
 $('output').hidden=true;$('waiting').hidden=false;
 $('waitTitle').textContent=title;$('missing').textContent=body
}
function compute(start=0n){
 const version=++epoch;
 if(worker){worker.terminate();worker=null}
 s=null;id=0n;last=-1;page=0n;centre=2;mode='local';
 drawTree();drawInfo();
 const used=new Set(doc.e.map(e=>e[2])),missing=types.filter(c=>!used.has(c));
 if(missing.length){waiting('Use all three colours','Still needed — '+missing.map(i=>typeName[i]+' ('+(i+1)+')').join(', ')+'. The chamber system will appear here as soon as the tree has all three colours.');return}
 const n=doc.p.length,edges=doc.e;
 waiting('Computing the chamber system…','Calculating the permutation group and its two-colour residues.');
 function done(result){
   if(version!==epoch)return;
   s=new Chambers.System(result);id=start>=0n&&start<s.count?start:0n;
   $('waiting').hidden=true;$('output').hidden=false;
   const model=matchExample(edges);
   $('model').hidden=!model;
   if(model){$('model').textContent=model==='fano'?'Fano plane ↗':'3D model ↗';$('model').href='../'+modelLinks[model];$('model').target='_blank';$('model').rel='noopener'}
   $('surfaceKind').textContent=surfaceCaption(s);
   $('surface').textContent=s.regular?surfaceName(s):'No surface';
   $('surface').classList.toggle('large-number',String(s.genus).length>10);
   $('stats').classList.toggle('large',String(s.count).length>8);
   $('stats').innerHTML=[[s.count,'Chambers'],[s.V,'Objects'],[s.E,'Edges'],[s.V-s.E+s.count,'Euler χ']].map(([n,k])=>'<div><b>'+pretty(n)+'</b><span>'+k+'</span></div>').join('');
   $('exception').hidden=s.regular;
   if(!s.regular)$('exception').textContent=s.test.kind==='ip'?'The intersection property fails. Each panel missing '+letter[s.test.split[0]]+' lies in four chambers, so the triangles cannot form a surface.':'Flag-transitivity fails. There are two chamber orbits and four triangles at every edge.';
   $('local').textContent=s.regular?'Close-up':'Panels';
   $('csv').textContent=s.count>12000n?'Page CSV ↓':'CSV ↓';
   drawTree();render(true)
 }
 function fallback(){try{done(Chambers.analyse(n,edges))}catch(e){waiting('Could not build the system',e.message)}}
 if(location.protocol==='file:'||!window.Worker){fallback();return}
 try{
   const w=worker=new Worker('math.js?v=29435d53df');
   w.onmessage=ev=>{if(epoch!==version)return;w.terminate();worker=null;if(ev.data.error)waiting('Check the tree',ev.data.error);else done(ev.data.result)};
   w.onerror=e=>{if(epoch!==version)return;e.preventDefault();w.terminate();worker=null;fallback()};
   w.postMessage({n,edges})
 }catch{fallback()}
}
function visit(to){
 if(!s||to<0n||to>=s.count)return;
 if(to!==id)unpin();
 const old=s.flag(id);last=old.next.findIndex(a=>a[0]===to);id=to;
 drawTree(old.v);render(true)
}
function move(i){if(s)visit(s.flag(id).next[i][0])}
const tableSize=()=>s?.regular?7:3;
let pageCount=1n;
function render(follow=false){
 if(!s)return;
 const f=s.flag(id),size=2*s.pairOrders[centre];
 const canGrid=s.indexed&&size<=18;
 if(mode==='grid'&&!canGrid)mode='local';
 $('grid').hidden=!s.indexed;$('grid').disabled=!canGrid;
 $('grid').title=canGrid?'Show whole residues':'Select an object with at most 18 chambers to see whole polygons.';
 for(const b of document.querySelectorAll('[data-mode]'))pressed(b,b.dataset.mode===mode);
 $('objects').innerHTML=types.map(i=>'<button class="'+css[i]+'" data-centre="'+i+'" '+(s.regular?'aria-pressed="'+(centre===i)+'" title="Look around '+label(f,i)+'"':'disabled')+'><span>'+letter[i]+'<sub>'+f.labels[i]+'</sub></span></button>').join('');
 $('current').textContent='Chamber '+pretty(id+1n)+(s.test.kind==='flag'?' · Orbit '+(id>=s.order?2:1):'');
 $('rows').hidden=mode!=='table';$('diagram').hidden=mode==='table';
 $('pager').hidden=true;
 for(let i of types){
   const b=$('move'+i),g=s.flag(f.next[i][0]);b.title=label(f,i)+' → '+label(g,i)+' · Chamber '+(g.id+1n);
   b.classList.toggle('active',i===last)
 }
 const at=label(f,centre),hi=$('info');
 if(mode==='local'){
   $('diagram').innerHTML=s.regular?localView(s,id,centre):panelView(s,id);
   hi.textContent=s.regular?(size>12?'Five consecutive triangles from the '+pretty(size)+' at '+at+'.':'The '+size+' triangles at '+at+' and their outside neighbours.')+' Select a triangle to move.':'Select a neighbour to cross the chosen panel. The buttons below make the three full colour swaps.';
   return
 }
 const narrow=$('views').clientWidth<510;
 const total=mode==='grid'?s.objects[centre]:s.count;
 let columns=narrow?2:3;
 if(mode==='grid'&&total===4n)columns=2;
 if(mode==='grid'&&total>=7n&&total<=8n&&!narrow)columns=4;
 const per=BigInt(mode==='grid'?columns*2:tableSize());
 if(follow)page=(mode==='grid'?BigInt(f.labels[centre]-1):id)/per;
 pageCount=(total+per-1n)/per;
 if(page>=pageCount)page=pageCount-1n;
 if(page<0n)page=0n;
 const offset=page*per,stop=offset+per<total?offset+per:total;
 $('pager').hidden=pageCount<=1n;
 $('prev').disabled=page===0n;$('next').disabled=page===pageCount-1n;
 $('page').textContent=String(pageCount).length>6?'Browse':pretty(page+1n)+' / '+pretty(pageCount);
 if(mode==='grid'){
  $('diagram').innerHTML=gridView(s,id,centre,Number(offset),columns,2);
  hi.textContent=letter[centre]+' residues · '+size+' chambers per polygon. Select a triangle, then choose Close-up.'
 }else{
  $('rows').innerHTML=tableView(s,id,offset,Number(per));
  hi.textContent='Each row lists the neighbours of one chamber. Select any number to visit it.'
 }
}
function modal(title,html){
 $('modalName').textContent=title;$('content').innerHTML=html;
 $('modal').showModal();$('modal').scrollTop=0
}
function jump(){
 if(!s)return;
 modal('Go to a chamber','<p>Enter a chamber number from 1 to <b>'+pretty(s.count)+'</b>.</p><form id="jumpForm"><input aria-label="Chamber number" inputmode="numeric" id="target" maxlength="64" required><button class="dark">Go</button></form><p id="error" role="status"></p>');
 $('target').value=String(id+1n);$('target').select();
 $('jumpForm').onsubmit=e=>{
   e.preventDefault();let val=$('target').value.replace(/[,\s]/g,'');
   if(!/^\d+$/.test(val)||BigInt(val)>s.count||BigInt(val)<1n){$('error').textContent='Choose a number in the range above.';return}
   $('modal').close();visit(BigInt(val)-1n)
 }
}
function csv(){
 if(!s)return;
 const full=s.count<=12000n,k=BigInt(tableSize()),first=full?0n:(mode==='table'?page:id/k)*k;
 const rows=['Chamber,Orbit,A,B,C,Change A,Change B,Change C,Tokens'];
 for(let x=first;x<s.count&&(full||x<first+k);x++){
   const f=s.flag(x);
   rows.push([x+1n,x<s.order?1:2,...types.map(i=>label(f,i)),...f.next.map(a=>a.map(v=>v+1n).join(' ')),f.v.map(a=>a+1).join(' ')].join(','))
 }
 const url=URL.createObjectURL(new Blob([rows.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='chambers-'+doc.p.length+'-vertices'+(full?'':'-from-'+(first+1n))+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function shared(){
 if(!location.hash.startsWith('#t='))return null;
 const h=location.hash.slice(3);if(h.length>2800)throw Error('Link too long');
 const [p,e,number]=JSON.parse(atob(h));
 if(!Array.isArray(p)||!p.length||p.length>maxN||!Array.isArray(e)||e.length!==p.length-1||!/^\d{1,40}$/.test(String(number)))throw Error();
 for(let a of p)if(!Array.isArray(a)||a.length!==2||!a.every(Number.isInteger)||a[0]<20||a[0]>520||a[1]<20||a[1]>310)throw Error();
 for(let a of e)if(!Array.isArray(a)||a.length!==3)throw Error();
 const g=TreeMath.generators(p.length,e),reach=new Set([0]);for(let x of reach)g.forEach(row=>reach.add(row[x]));
 if(reach.size!==p.length)throw Error();
 return {doc:{p,e},id:BigInt(number)}
}
async function share(){
 const url=location.href.split('#')[0]+'#t='+btoa(JSON.stringify([doc.p,doc.e,String(id)]));
 try{history.replaceState(null,'',url)}catch{}
 try{
   await navigator.clipboard.writeText(url);
   if(!$('share').dataset.original)$('share').dataset.original=$('share').innerHTML;
   $('share').textContent='Copied!';clearTimeout(shareTimer);shareTimer=setTimeout(()=>$('share').innerHTML=$('share').dataset.original,1700)
 }catch{
   modal('Share this tree','<p>The link includes your tree and chamber number.</p><input readonly aria-label="Share link" id="copyText">');$('copyText').value=url;$('copyText').select()
 }
}
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>choose(b.dataset.tool);
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;render(true)};
$('objects').onclick=e=>{
 const b=e.target.closest('[data-centre]');if(!s?.regular||!b)return;
 centre=+b.dataset.centre;if(mode==='table')mode='local';render(true)
};
function hit(e){
 const g=e.target.closest('[data-go]');
 if(g){e.preventDefault();visit(BigInt(g.dataset.go))}
}
$('views').addEventListener('click',hit);
$('diagram').onkeydown=e=>{if(['Enter',' '].includes(e.key))hit(e)};
$('new').onclick=()=>{choose('auto');apply(copy(examples.new))};
$('example').onchange=e=>{let ex=examples[e.target.value];if(ex){choose('auto');apply(copy(ex))}};
$('undo').onclick=()=>{if(past.length){future.push(doc);apply(past.pop(),false)}};
$('redo').onclick=()=>{if(future.length){past.push(doc);apply(future.pop(),false)}};
$('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()};
$('reset').onclick=()=>{if(s){unpin();last=-1;id=0n;drawTree();render(true)}};
$('whyBtn').onclick=()=>{if(s)modal('The calculation',mathNotes(s))};
$('guideBtn').onclick=()=>modal('Using the tree studio',$('guide').innerHTML);
$('jumpBtn').onclick=jump;$('share').onclick=share;$('csv').onclick=csv;
$('close').onclick=()=>$('modal').close();
$('modal').onclick=e=>{if(e.target===$('modal')){const b=e.target.getBoundingClientRect();if(e.clientY<b.top||e.clientY>b.bottom||e.clientX<b.left||e.clientX>b.right)$('modal').close()}};
for(let i of types)$('move'+i).onclick=()=>move(i);
window.addEventListener('keydown',e=>{
 if($('modal').open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.altKey||gesture)return;
 const k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){
   if(k==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
   return
 }
 if(k==='escape'){anchor=-1;note();drawTree()}
 else if(k==='r')$('reset').click();
 else if(['1','2','3'].includes(k))move(+k-1);
 else return;
 e.preventDefault()
});
window.addEventListener('resize',()=>{clearTimeout(layoutTimer);layoutTimer=setTimeout(()=>{if(mode==='grid')render(true)},100)});
function init(){
 let a;try{a=shared()}catch{doc=copy(examples.double);compute();note('This link is invalid. The double star is shown instead.',true);return}
 if(a){doc=a.doc;compute(a.id)}else compute()
}
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#t=')){pushHistory(doc);choose('auto');init()}});
init();
