(()=>{
'use strict';
const $=id=>document.getElementById(id),copy=d=>JSON.parse(JSON.stringify(d));
const {MAX,validate}=PRMath, {identity}=TreeMath, T=[0,1,2], colours=['#ca352e','#1a63c3','#00835f'],names=['red','blue','green'],css=['a','b','c'];
const ink='#182446',gold='#ffcc50',svg=$('tree'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const path=w=>({p:Array.from({length:w.length+1},(_,i)=>[Math.round(54+432*i/w.length),165]),e:Array.from(w,(d,i)=>[i,i+1,Number(d)-1])});
const examples={
 new:{p:[[270,165]],e:[]},
 affine:{p:[[49,55],[491,55],[419,131],[270,301],[191,55],[349,55],[121,131],[270,142],[270,222]],e:[[0,6,0],[2,5,0],[4,7,0],[1,2,1],[4,5,1],[7,8,1],[3,8,2],[4,6,2],[5,7,2]]},
 fano:{p:[[58,59],[482,59],[379,119],[270,295],[161,119],[270,221],[270,149]],e:[[6,2,0],[4,0,0],[6,5,1],[2,1,1],[6,4,2],[5,3,2]]},
 star:{p:[[270,49],[106,267],[434,267],[270,168]],e:[[0,3,0],[1,3,1],[2,3,2]]},
 path:path('123'),ip:path('1231'),
 double:{p:[[87,75],[270,75],[453,75],[87,255],[270,255],[453,255]],e:[[0,1,0],[1,2,1],[1,4,2],[3,4,0],[4,5,1]]},
 hex:{p:[[173,55],[367,55],[456,165],[367,275],[173,275],[84,165]],e:Array.from({length:6},(_,i)=>[i,(i+1)%6,i%3])},
 cube:{p:[[73,38],[467,38],[73,292],[467,292],[173,107],[367,107],[173,223],[367,223]],e:T.flatMap(i=>identity(8).filter(a=>!(a&(1<<i))).map(a=>[a,a+(1<<i),i]))},
 ft:{p:[[73,165],[270,40],[270,165],[270,290],[467,165]],e:[[0,1,0],[3,4,0],[0,3,1],[2,4,1],[0,2,2],[1,4,2]]},
 missing:{p:[[109,137],[270,30],[431,137],[42,287],[498,287],[270,134],[270,302],[194,227],[346,227]],e:[[1,2,0],[3,6,0],[4,8,0],[5,7,0],[0,1,1],[3,7,1],[4,6,1],[5,8,1],[0,3,2],[1,5,2],[2,4,2],[7,8,2]]},
 kernel:{p:[[92,101],[193,44],[92,229],[448,229],[448,101],[347,44],[193,286],[347,286]],e:[[0,2,0],[1,5,0],[4,6,0],[0,1,1],[3,4,1],[6,7,1],[2,6,2],[3,7,2],[4,5,2]]},
 parallel:{p:[[68,165],[198,165],[342,165],[472,165]],e:[[0,1,0],[0,1,1],[1,2,2],[2,3,0],[2,3,1]]},
 orbits:{p:[[101,55],[101,275],[270,55],[270,275],[439,55],[439,275]],e:[[0,1,0],[2,3,1],[4,5,2]]},
 mathieu:{p:[[200,165],[360,120],[100,165],[450,210],[505,40],[450,120],[180,260],[300,260],[180,70],[60,70],[360,210],[60,260]],e:[[0,6,0],[1,5,0],[7,10,0],[8,9,0],[0,2,1],[1,8,1],[3,10,1],[4,5,1],[6,7,1],[9,11,1],[0,8,2],[1,10,2],[3,5,2],[6,11,2]]},
 big:{p:[[42,91],[119,91],[196,91],[273,91],[350,91],[427,91],[504,91],[42,236],[196,236],[273,236],[427,236],[504,236]],e:[[0,1,0],[1,2,1],[2,3,0],[3,4,1],[4,5,0],[5,6,1],[0,7,1],[2,8,2],[3,9,2],[5,10,2],[6,11,0]]}
};
let doc=copy(examples.affine),gs,past=[],future=[],tool='auto',anchor=-1,gesture=null,worker=null,epoch=0;
let tokens=[],word='',last=-1,shareTimer,workTimer,startTimer,blocks=null,playTimer;
const report=PRReport.create({modal,showBlocks,play,read:()=>doc});
const press=(b,y)=>b.setAttribute('aria-pressed',String(y));
const tip=()=>tool==='drag'?'Drag a numbered vertex to move it. Its edges stay attached.':tool==='erase'?'Tap an edge to remove it, or a vertex to remove it and all its edges.':
 anchor!==-1?'Choose another vertex to join them, or empty space for a new endpoint. Tap the selected vertex to cancel.':
 tool==='auto'?'Drag from a vertex to add an edge, or tap two vertices to join them. Tap empty space to add a vertex.':
 'Join two vertices in '+names[+tool]+', or tap an edge to recolour it. Each colour can meet a vertex only once.';
function note(m=tip(),alert=false){$('note').textContent=m;$('note').classList.toggle('warn',alert)}
function colour(v,w=-1){
 const busy=new Set(doc.e.filter(([a,b])=>[a,b].includes(v)||[a,b].includes(w)).map(e=>e[2])),used=new Set(doc.e.map(e=>e[2]));
 if(tool!=='auto')return busy.has(+tool)?-1:+tool;
 return T.find(c=>!busy.has(c)&&!used.has(c))??T.find(c=>!busy.has(c))??-1
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function nearest(p,skip=-1,range=39){
 let at=-1;
 doc.p.forEach((v,j)=>{if(j!==skip&&dist(v,p)<range){at=j;range=dist(v,p)}});
 return at
}
const circle=(p,r,fill,stroke='none',w=0)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const label=(p,k)=>'<text x="'+p[0]+'" y="'+(p[1]+6)+'" text-anchor="middle" fill="'+ink+'" font-size="18">'+k+'</text>';
const line=(d,col,w,cls='')=>'<path d="'+d+'" stroke="'+col+'" fill="none" stroke-width="'+w+'" class="'+cls+'" stroke-linecap="round"/>';
const hasEnds=(e,a,b)=>(e[0]===a&&e[1]===b)||(e[1]===a&&e[0]===b);
function route(u,v,c){
 const a=Math.min(u,v),b=Math.max(u,v),p=doc.p[a],q=doc.p[b];
 const bundle=doc.e.filter(e=>hasEnds(e,a,b)).map(e=>e[2]).sort();
 const ind=bundle.indexOf(c)-(bundle.length-1)/2;
 const dx=q[0]-p[0],dy=q[1]-p[1],size=Math.hypot(dx,dy)||1;
 let bend=ind*(bundle.length===2?80:63);
 // A long straight edge passing under an unrelated vertex is ambiguous.
 // Bow it away from that vertex, preserving its endpoints.
 if(bundle.length===1&&doc.p.some((r,i)=>{
  const t=((r[0]-p[0])*dx+(r[1]-p[1])*dy)/(size*size);
  return i!==a&&i!==b&&t>0&&t<1&&dist([p[0]+t*dx,p[1]+t*dy],r)<23
 }))bend=((p[1]+q[1]>330)===(dx>0))?-83:83;
 const mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];
 let cx=mid[0]-dy*bend/size,cy=mid[1]+dx*bend/size;
 if(bundle.length===1&&(cx<1||cx>539||cy<1||cy>329)){cx=2*mid[0]-cx;cy=2*mid[1]-cy}
 cx=Math.max(7-mid[0],Math.min(1073-mid[0],cx));cy=Math.max(7-mid[1],Math.min(653-mid[1],cy));
 return 'M'+p+' Q'+cx+','+cy+' '+q
}
function draw(before=null){
 let edges='',nodes='',labels='';
 for(const [j,[x,y,c]] of doc.e.entries()){
  const d=route(x,y,c),bold=c===last;
  const title='Colour '+(c+1)+', edge '+(x+1)+'–'+(y+1);
  edges+='<g data-e="'+j+'" tabindex="0" role="button" aria-label="'+title+'"><title>'+title+'</title>'+line(d,'transparent',20)+line(d,bold?'#ffde87':'#fcfdff',bold?15:9)+line(d,colours[c],bold?10:6,'stripe')+'</g>'
 }
 const fills=['#ffdc84','#98d2ff','#bde9b2','#ebc1fc','#ffc7bd','#94ede4','#d9df96','#d0d1ff','#f6a0cf','#e0ceaa','#c5dcf1','#b0eccb'];
 for(const [j,p] of doc.p.entries()){
  const bl=blocks?.findIndex(b=>b.includes(j))??-1,name='Vertex '+(j+1)+', token '+(tokens[j]+1)+(bl<0?'':', part '+(bl+1));
  nodes+='<g data-v="'+j+'" tabindex="0" role="button" aria-label="'+name+'"><title>'+name+'</title>'+circle(p,22,'transparent')+
   circle(p,18,j===anchor?gold:bl<0?'white':fills[bl],ink,j===anchor?3.5:2.4)+'</g>';
  labels+=label(p,tokens[j]+1)
 }
 $('edges').innerHTML=edges;$('nodes').innerHTML=nodes;$('tokens').innerHTML=labels;
 if(before&&!reduced)Array.from($('tokens').children).forEach((el,j)=>{
  const k=before.indexOf(tokens[j]);if(k<0||k===j||!el.animate)return;
  const x=doc.p[k][0]-doc.p[j][0],y=doc.p[k][1]-doc.p[j][1],d=Math.hypot(x,y)||1;
  el.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'translate('+(x*.5-14*y/d)+'px,'+(y*.5+14*x/d)+'px)'},{transform:'translate(0px,0px)'}],{duration:420,easing:'cubic-bezier(.36,.1,.25,1)'})
 });
 for(let i of T)$('move'+i).classList.toggle('active',i===last);
 $('word').textContent=word?(word.length>22?'…':'')+word.slice(-22)+(tokens.every((x,j)=>x===j)?' · identity':''):'Starting labels';
 $('reset').disabled=!word
}
function notation(i){
 return doc.e.filter(e=>e[2]===i).map(([a,b])=>'('+(a+1)+' '+(b+1)+')').join(' ')
}
function drawInfo(){
 $('undo').disabled=!past.length;$('redo').disabled=!future.length;
 $('vertices').textContent=doc.p.length+' / '+MAX+' vertices';
 $('cycles').innerHTML=T.map(c=>{
  const swaps=notation(c);$('move'+c).disabled=!swaps;
  return '<div class="'+css[c]+'"><b>'+(c+1)+'</b><span>'+(swaps||'—')+'</span></div>'
 }).join('');
 const ex=Object.keys(examples).find(name=>JSON.stringify(examples[name])===JSON.stringify(doc));
 $('example').value=ex&&ex!=='new'?ex:'';
 note()
}
function choose(next){
 tool=next;anchor=-1;
 for(const b of document.querySelectorAll('[data-tool]'))press(b,b.dataset.tool===tool);
 draw();note()
}
function clearHash(){
 if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
}
function push(d){past.push(d);if(past.length>80)past.shift();future=[]}
function apply(next,record=true){
 gs=validate(next.p.length,next.e);
 if(record)push(doc);
 doc=next;anchor=-1;gesture=null;$('ghost').innerHTML='';blocks=null;
 clearHash();reset();drawInfo();compute()
}
function canStart(v){
 if(colour(v)!==-1)return true;
 note(tool==='auto'?'All three colours meet here. Choose another vertex.':'Colour '+(+tool+1)+' is already used at this vertex.',true);return false
}
function selectVertex(v){
 if(anchor===v){anchor=-1;draw();note();return}
 if(anchor>=0){join(anchor,v);return}
 if(!canStart(v))return;
 anchor=v;draw();note()
}
function join(v,w){
 const c=colour(v,w);
 if(v===w){note('An edge must have two different ends.',true);return}
 if(c<0){note('No compatible colour at these endpoints. Choose a free colour or cancel the selection.',true);return}
 const a=copy(doc);a.e.push([v,w,c]);apply(a)
}
function add(v,p){
 if(doc.p.length>=MAX){note('Limit of '+MAX+' vertices reached. You can still join existing vertices.',true);return}
 if(nearest(p)>=0){note('Leave a little more space between vertices.',true);return}
 if(v>=0&&!canStart(v))return;
 const a=copy(doc);if(v>=0)a.e.push([v,a.p.length,colour(v)]);a.p.push(p);apply(a)
}
function recolour(k){
 const [x,y,c]=doc.e[k],busy=new Set(doc.e.filter(([a,b])=>[a,b].includes(x)||[a,b].includes(y)).map(e=>e[2]));
 let to=tool==='auto'?[(c+1)%3,(c+2)%3].find(i=>!busy.has(i)):+tool;
 if(to===c){note('This edge already has that colour.');return}
 if(to===undefined||busy.has(to)){note('That change would repeat a colour at an endpoint.',true);return}
 const a=copy(doc);a.e[k][2]=to;apply(a)
}
function erase(v,k){
 const a=copy(doc);
 if(v>=0){
  if(doc.p.length===1){note('Keep one starting vertex.');return}
  a.p.splice(v,1);a.e=a.e.filter(([x,y])=>x!==v&&y!==v).map(([x,y,c])=>[x-(x>v),y-(y>v),c])
 }else if(k>=0)a.e.splice(k,1);
 else{note();return}
 apply(a)
}
function xy(e){
 const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
 return [Math.max(24,Math.min(516,Math.round(pt.x))),Math.max(24,Math.min(306,Math.round(pt.y)))]
}
svg.onpointerdown=e=>{
 if(e.button!==0||gesture)return;
 const p=xy(e),v=+(e.target.closest('[data-v]')?.dataset.v??-1),k=+(e.target.closest('[data-e]')?.dataset.e??-1);
 gesture={pointer:e.pointerId,v,k,p,dragged:false};svg.setPointerCapture(e.pointerId);e.preventDefault()
};
svg.onpointermove=e=>{
 const g=gesture;if(!g||g.pointer!==e.pointerId||g.v<0||tool==='erase')return;
 const p=xy(e);if(!g.dragged&&dist(p,g.p)<7)return;
 g.dragged=true;
 const moving=tool==='drag',w=moving?-1:nearest(p,-1,28),q=w>=0?doc.p[w]:p;
 const c=moving?-1:colour(g.v,w);
 const ok=moving?nearest(p,g.v)<0:c>=0&&g.v!==w&&(w>=0||doc.p.length<MAX&&nearest(p)<0);
 const color=ok?(colours[c]||ink):'#a83a1b';
 $('ghost').innerHTML=(moving?doc.e.filter(([x,y])=>x===g.v||y===g.v).map(([x,y,c])=>line('M'+doc.p[g.v===x?y:x]+'L'+p,colours[c],4)).join(''):line('M'+doc.p[g.v]+'L'+q,color,5))+
 circle(q,18,ok?'#fff5ce':'#fee4dd',color,2)+label(q,moving?tokens[g.v]+1:w>=0?tokens[w]+1:'+')
};
svg.onpointerup=e=>{
 const g=gesture;if(!g||g.pointer!==e.pointerId)return;gesture=null;$('ghost').innerHTML='';
 const {v,k,dragged}=g,p=xy(e);
 if(tool==='erase'){erase(v,k);return}
 if(tool==='drag'){
  if(v<0||!dragged){note('Drag a numbered vertex to its new position.');return}
  if(nearest(p,v)!==-1){note('Leave some space between vertices.',true);return}
  push(copy(doc));clearHash();doc.p[v]=p;draw();drawInfo();return
 }
 if(v>=0&&dragged){const w=nearest(p,-1,28);if(w>=0)join(v,w);else add(v,p)}
 else if(v>=0)selectVertex(v);
 else if(k>=0)recolour(k);
 else add(anchor,p)
};
svg.onpointercancel=svg.onlostpointercapture=()=>{gesture=null;$('ghost').innerHTML=''};
svg.onkeydown=e=>{
 let v=e.target.closest('[data-v]'),k=e.target.closest('[data-e]');
 if(!(v||k)||!['Enter',' '].includes(e.key))return;e.preventDefault();
 let j=v?+v.dataset.v:-1,h=k?+k.dataset.e:-1;
 if(tool==='erase')erase(j,h);
 else if(tool!=='drag'){if(j>=0)selectVertex(j);else recolour(h)}
 svg.querySelector(v?'[data-v="'+j+'"]':'[data-e="'+h+'"]')?.focus()
};
function move(i,auto=false){
 if(!auto)clearTimeout(playTimer);
 if(!$('move'+i).disabled){
  const before=tokens;tokens=gs[i].map(j=>before[j]);last=i;word=(word+(i+1)).slice(-32);draw(before)
 }
}
function reset(){clearTimeout(playTimer);last=-1;tokens=identity(doc.p.length);word='';draw()}
function play(seq){
 reset();if($('modal').open)$('modal').close();
 if(innerWidth<=940)svg.scrollIntoView({block:'center'});
 let j=0;
 const step=()=>{move(+seq[j++]-1,true);if(j<seq.length)playTimer=setTimeout(step,reduced?200:520)};
 if(seq)step()
}
function showBlocks(next){
 blocks=next;
 if($('modal').open)$('modal').close();
 draw();
 if(innerWidth<=940)svg.scrollIntoView({block:'center'});
 note(next?'Vertex backgrounds show the parts. A generator permutes whole parts.':'Vertex colours cleared.')
}
function modal(title,html){
 $('modalName').textContent=title;$('content').innerHTML=html;
 if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0
}
function compute(){
 const version=++epoch;
 clearTimeout(workTimer);clearTimeout(startTimer);
 if(worker){worker.terminate();worker=null}
 const n=doc.p.length,edges=doc.e,missing=T.filter(i=>!edges.some(e=>e[2]===i));
 report.clear();
 if(missing.length){report.wait('Use all three colours','Still needed — '+missing.map(i=>names[i]+' ('+(i+1)+')').join(', ')+'. The analysis appears automatically.');return}
 report.wait('Checking the graph…','Computing stabilisers, cosets and rank-two residues.');
 const stop=()=>{clearTimeout(workTimer);if(worker){worker.terminate();worker=null}};
 const fail=m=>{if(version!==epoch)return;stop();report.fail(m)};
 const receive=p=>{
  if(version!==epoch)return;
  if(p.error){fail(p.error);return}
  if(p.result)report.display(p.result);
  if(p.induced)report.lower(p.induced);
  if(p.cor){stop();report.finish(p.cor)}
 };
 function offline(){
  try{
   const result=PRMath.analyse(n,edges);
   result.group=PRGroups.describe(result.gs,BigInt(result.order),result.action);
   receive({result});
   const induced=PRMath.lifts(result);if(!result.hyper)receive({induced});
   receive({cor:PRMath.correlations(result,induced)})
  }catch(e){fail(e.message)}
 }
 startTimer=setTimeout(()=>{
  if(version!==epoch)return;
  if(location.protocol==='file:'||!window.Worker){offline();return}
  try{
   const w=worker=new Worker('worker.js?v=1');
   w.onmessage=e=>receive(e.data);
   w.onerror=e=>{e.preventDefault();fail('The analysis worker could not finish. Refresh the page or try again.')};
   workTimer=setTimeout(()=>fail('The calculation reached the safety time limit.'),7000);
   w.postMessage({n,edges})
  }catch{fail('This browser could not start a calculation worker.')}
 },65)
}
function circular(n,edges){
 const p=identity(n).map(j=>[Math.round(270+(n>1?209:0)*Math.cos(2*Math.PI*j/n)),Math.round(165+126*Math.sin(2*Math.PI*j/n))]);
 // Shorten the edges without ever placing two points on top of each other.
 const cost=()=>edges.reduce((t,[x,y])=>t+dist(p[x],p[y])**2,0);
 let cur=cost();
 for(let pass=0;pass<6;pass++)for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
  [p[i],p[j]]=[p[j],p[i]];
  const c=cost();
  if(c<cur)cur=c;else [p[i],p[j]]=[p[j],p[i]]
 }
 return p
}
function edit(){
 modal('Enter three involutions','<p>Use disjoint pairs, such as <b>(1 2)(4 6)</b> or <b>(1,2)(4,6)</b>. Fixed points are implicit. Leave a row empty while drafting.</p>'+
 '<form id="form"><label>Number of vertices <input id="degree" type="number" min="1" max="'+MAX+'" required value="'+doc.p.length+'"></label>'+
 T.map(i=>'<label class="'+css[i]+'">ρ'+(i+1)+'<input autocomplete="off" id="r'+i+'" maxlength="100" placeholder="(1 2)(3 4)" value="'+notation(i)+'"></label>').join('')+
 '<p id="error" role="alert"></p><div class="row"><button id="cancel" type="button" class="link">Cancel</button><button type="submit" class="dark">Apply generators</button></div></form>');
 $('cancel').onclick=()=>$('modal').close();
 $('form').onsubmit=e=>{
  e.preventDefault();
  try{
   const n=Number($('degree').value),edges=[];
   for(const i of T){
    const t=$('r'+i).value.trim(),pair=/\(\s*(\d{1,2})(?:\s*,\s*|\s+)(\d{1,2})\s*\)/g;
    if(t===''||t==='()')continue;
    if(t.replace(pair,'').trim())throw Error('Generator '+(i+1)+' must be a product of disjoint transpositions.');
    const seen=new Set();
    for(const [,a,b] of t.matchAll(pair)){
     for(const x of [+a,+b]){
      if(x<1||x>n)throw Error('Generator '+(i+1)+' must use numbers from 1 to '+n+'.');
      if(seen.has(x))throw Error('Generator '+(i+1)+' repeats vertex '+x+'.');
      seen.add(x)
     }
     edges.push([+a-1,+b-1,i])
    }
   }
   validate(n,edges);
   const p=n===doc.p.length?copy(doc.p):circular(n,edges);
   $('modal').close();choose('auto');apply({p,e:edges})
  }catch(err){$('error').textContent=err.message}
 }
}
function fromURL(){
 if(location.hash.startsWith('#example=')){
  const id=location.hash.slice(9);
  if(!Object.hasOwn(examples,id))throw Error();
  return copy(examples[id])
 }
 if(!location.hash.startsWith('#pr='))return null;
 const h=location.hash.slice(4);
 if(h.length>1300)throw Error();
 const [p,e]=JSON.parse(atob(h));
 return checked(p,e)
}
function checked(p,e){
 if(!Array.isArray(p)||p.length>MAX)throw Error();
 validate(p.length,e);
 for(let i=0;i<p.length;i++){
  const a=p[i];
  if(!Array.isArray(a)||a.length!==2||!a.every(Number.isInteger)||a[0]<20||a[0]>520||a[1]<20||a[1]>310||
    p.slice(0,i).some(b=>dist(a,b)<35))throw Error()
 }
 return {p,e}
}
$('savefile').onclick=()=>{
 const link=document.createElement('a'),address=URL.createObjectURL(new Blob([JSON.stringify({schema:'Chamber Atlas drawing 1',drawing:doc})],{type:'application/json'}));
 link.href=address;
 link.download='drawing-'+doc.p.length+'-vertices.json';
 link.click();
 setTimeout(()=>URL.revokeObjectURL(address),2000)
};
$('openfile').onclick=()=>$('loadfile').click();
$('loadfile').onchange=async e=>{
 const input=e.target,file=input.files[0];input.value='';
 if(!file)return;
 if(file.size>2*1024*1024){note('This file exceeds the 2 MB limit.',true);return}
 try{
  const saved=JSON.parse(await file.text());
  if(!['Chamber Atlas drawing 1','Chamber Atlas PR 1'].includes(saved.schema))throw Error();
  const next=checked(saved.drawing.p,saved.drawing.e);
  choose('auto');apply(next);
  note('Drawing opened. All results are recomputed from its edges.')
 }catch{note('Choose a valid Chamber Atlas drawing or report. The current drawing is unchanged.',true)}
};

async function share(){
 const base=location.protocol==='file:'?'https://rdelaby.github.io/chamber-atlas/pr/':location.href.split('#')[0];
 const url=base+'#pr='+btoa(JSON.stringify([doc.p,doc.e]));
 try{history.replaceState(null,'',url)}catch{}
 try{
  await navigator.clipboard.writeText(url);
  if(!$('share').dataset.original)$('share').dataset.original=$('share').innerHTML;
  $('share').textContent='Copied!';clearTimeout(shareTimer);shareTimer=setTimeout(()=>$('share').innerHTML=$('share').dataset.original,1700)
 }catch{
  modal('Share this graph','<p>Copy this link to reopen the drawing.</p><input readonly aria-label="Share link" id="copyText">');$('copyText').value=url;$('copyText').select()
 }
}
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>choose(b.dataset.tool);
$('new').onclick=()=>{choose('auto');apply(copy(examples.new))};
$('example').onchange=e=>{if(Object.hasOwn(examples,e.target.value)){choose('auto');apply(copy(examples[e.target.value]))}};
$('undo').onclick=()=>{if(past.length){future.push(doc);apply(past.pop(),false)}};
$('redo').onclick=()=>{if(future.length){past.push(doc);apply(future.pop(),false)}};
$('retry').onclick=compute;$('reset').onclick=reset;$('edit').onclick=edit;
$('guideBtn').onclick=()=>{
 modal('Using the PR graph studio',$('guide').innerHTML);
 $('bounds').textContent='For non-thin systems the full correlation search runs on up to '+PRMath.OBJ_LIMIT+' objects for at most '+PRCor.MAX_MS/1000+' seconds, with a work limit. A new edit cancels the last worker. The worker has a seven-second safety timeout.'
};
$('share').onclick=share;$('close').onclick=()=>$('modal').close();
$('modal').onclick=e=>{if(e.target===$('modal')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('modal').close()}};
for(let i of T)$('move'+i).onclick=()=>move(i);
window.addEventListener('keydown',e=>{
 if($('modal').open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.altKey||gesture)return;
 const k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){
  if(k==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
  return
 }
 if(k==='escape'){anchor=-1;note();draw()}
 else if(k==='r')reset();
 else if(['1','2','3'].includes(k))move(+k-1);
 else return;
 e.preventDefault()
});
function init(fresh){
 let a,invalid=false;
 try{a=fromURL()}catch{invalid=true}
 const initial=a||copy(examples.affine);
 if(!fresh)push(doc);
 doc=initial;gs=validate(doc.p.length,doc.e);blocks=null;anchor=-1;
 reset();choose('auto');drawInfo();compute();
 if(invalid)note('Invalid graph link. Showing the affine plane instead.',true)
}
window.addEventListener('hashchange',()=>init(false));init(true)
})();
