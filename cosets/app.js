(()=>{
'use strict';
const {objects:O,flags:Q,incident,moves,product,inverse,components}=Cube;
const {tag,paint,view,aimAt}=CubeDrawing;
const $=id=>document.getElementById(id);
const types=[0,1,2],noun=['vertex','edge','face'],cap=['Vertex','Edge','Face'],plural=['vertices','edges','faces'];
const letters=['v','e','f'],sym=['x','e','F'],colors=['red','blue','green'];
const sets=types.map(t=>O.filter(o=>o.t===t).map(o=>o.id));
const parts=types.map(components);
const titles=['Cube','Incidence graph','Elements as cosets','Intersections','Chambers','Stabilizers'];
const paths=['cube','incidence','cosets','intersections','chambers','stabilizers'];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
const btn=(action,text,cls='',attrs='')=>'<button data-do="'+action+'" class="'+cls+'" '+attrs+'>'+text+'</button>';
const press=v=>'aria-pressed="'+!!v+'"';
const tabs=(action,items,current)=>'<div class="tabs">'+items.map(([id,text])=>btn(action+' '+id,text,'',press(id===current))).join('')+'</div>';
const layer=(act,name,pressed)=>btn(act,'<span class="tick">'+icon('check')+'</span>'+name,'',press(pressed));
const guideSwitch=(action='guides')=>layer(action,'Planes &amp; axes',s.showGuides);
const sgn=n=>'<i>g</i><sub>'+(n+1)+'</sub>';
const gen=t=>'<i>r</i><sub>'+(t+1)+'</sub>';
const sub=t=>'<i>H</i><sub>'+sym[t]+'</sub>';
const math=v=>'<span class="math">'+v+'</span>';
const eq=v=>'<div class="eq">'+v+'</div>';
const obj=(i,chip=false)=>'<span class="'+(chip?'chip':'paint')+' '+letters[O[i].t]+'">'+O[i].name[0]+'<sub>'+O[i].number+'</sub></span>';
const fullName=i=>cap[O[i].t]+' '+tag(i);
const triple=a=>a.map(i=>obj(i)).join(' · ');
const seq=ids=>'{'+ids.map(i=>btn('sym '+i,sgn(i),'witness','aria-label="Show symmetry '+(i+1)+' on the cube" title="Show on the cube"')).join(', ')+'}';
const row=(a,b)=>'<div class="row">'+a+b+'</div>';
const block=(title,body)=>'<div class="block">'+(title?'<h3>'+title+'</h3>':'')+body+'</div>';
const para=(v,cls='')=>'<p class="'+cls+'">'+v+'</p>';
const note=v=>para(v,'small');
const box=(v,on=false)=>'<div class="callout'+(on?' gold':'')+'">'+v+'</div>';
const textbtn=(a,t)=>btn(a,t,'textbutton');
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function initial(){
  return {step:0,partNo:0,expanded:false,lab:false,cosetGraph:false,b:0,c:0,t:0,types:[0,1],pick:Q[0].a.slice(),rot:false,cut:-1,g:0,part:[],
    flat:false,chambersFlat:false,chamberNumbers:true,linksOn:false,labels:false,local:false,showChamber:false,baseVisible:true,showGuides:true,history:[]};
}
let s=initial(),timer=0,cam=[34,24,1],anim=null,frameId=0,blend=0,spin=false,last=0;
const C=()=>Q[s.c].a,B=()=>Q[s.b].a;
// Symmetry labels are fixed. Changing the base changes the map between
// symmetries and chambers, as well as all three stabilizers.
const image=g=>product(g,s.b);
const symmetry=c=>product(c,inverse(s.b));
const target=t=>C()[t],focus=()=>target(s.t);
const group=()=>Q.filter(g=>!(s.step===3&&s.rot)||g.det===1);
const transport=ids=>group().filter(g=>ids.every(i=>g.perm[B()[O[i].t]]===i)).map(g=>g.id);
const coset=i=>transport([i]);
const stabilizer=t=>coset(B()[t]);
const chosen=()=>s.types.map(t=>s.pick[t]);
const matches=()=>transport(chosen());
const objectsAgree=(f,ids)=>ids.every(i=>f.a[O[i].t]===i);
const incidentSet=ids=>ids.every((a,k)=>ids.slice(k+1).every(b=>incident(a,b)));
// Construct the second graph from three lists of left cosets, without
// consulting the cube's containment relation.
function rebuild(){
  const fibres=O.map(o=>new Set(coset(o.id))),result=[];
  for(const a of O)for(const d of O)if(a.t<d.t){
    if([...fibres[a.id]].some(g=>fibres[d.id].has(g)))result.push([a.id,d.id]);
  }
  return result;
}
const partAt=(c,t)=>parts[t].find(p=>p.includes(c));
const walkFrom=(c,t)=>{
  const order=[c],steps=types.filter(k=>k!==t);
  do{
    const next=moves[order.at(-1)][steps[(order.length-1)%2]];
    if(next===c)break;
    order.push(next);
  }while(order.length<Q.length);
  return order;
};
const distance=Array.from(Q,({id})=>{
  const dist=Array(48).fill(Infinity),queue=[id];dist[id]=0;
  for(const i of queue)for(const j of moves[i])if(dist[j]===Infinity){
    queue.push(j);dist[j]=dist[i]+1;
  }
  return dist;
});
function closest(ids){
  return Q.filter(f=>objectsAgree(f,ids)).sort((a,b)=>distance[s.c][a.id]-distance[s.c][b.id])[0]?.id;
}
function syncTest(){
  const gs=matches();
  const next=closest(chosen());
  if(!gs.includes(s.g))s.g=gs[0]??null;
  if(s.g!==null)s.c=image(s.g);
  else if(next!==undefined)s.c=next;
}
function changeObject(id){
  const t=O[id].t;
  if(s.step===2&&s.partNo===1){
    s.t=t;s.c=s.b;s.g=0;return;
  }
  if(s.step===3){
    s.pick[t]=id;
    if(!s.types.includes(t))s.types=[s.types[0],t].sort();
    syncTest();
  }else if(s.step===5){
    s.c=s.b;s.cut=s.t=t;s.history=[];
  }else{
    s.t=t;
    s.c=closest([id]);
    s.g=symmetry(s.c);
  }
}
function selectChamber(i){
  if(s.step===5){
    if(!s.part.includes(i))return;
    s.history=shortWord(i);
  }
  s.c=i;s.g=symmetry(i);
  if(s.step===3){s.pick=C().slice();syncTest()}
}
function move(t){
  if(s.step===0&&!s.partNo){changeObject(sets[t][0]);return}
  if(t===s.cut||s.step===3||s.step===2&&s.partNo===1&&t===s.t)return;
  s.c=moves[s.c][t];s.g=symmetry(s.c);
  if(s.step===5){
    if(s.history.at(-1)===t)s.history.pop();
    else s.history.push(t);
    if(s.history.length>=s.part.length)s.history=shortWord(s.c);
  }
}
function shortWord(c){
  const other=types.filter(t=>t!==s.cut),order=walkFrom(s.b,s.cut);
  const i=order.indexOf(c),rev=i>order.length/2;
  return Array.from({length:rev?order.length-i:i},(_,j)=>other[(j+Number(rev))%2]);
}
const stages=[
  ['Objects','Chamber'],
  ['Elements','Adjacency'],
  ['Symmetries','Stabilizer','Left coset'],
  ['Incident pairs','Criterion','Coset geometry'],
  ['Chamber graph','Components'],
  ['Cycle and stabilizer','Walk','Proof']
];
function step(n,hash=true,p=0){
  stop();
  clearMotion();
  const previous=s.step,oldUnit=s.partNo;
  if(previous===n&&p===oldUnit&&hash){update();return}
  s.step=n;s.partNo=p;s.expanded=false;s.lab=false;s.returnToGraph=null;s.local=false;s.cut=-1;s.history=[];
  s.rot=false;s.linksOn=n>=4||n===1&&p===1;s.labels=n>=4?s.chamberNumbers:n>0;
  s.cosetGraph=n===3&&p===2;
  if(n===1&&previous!==1)s.showChamber=false;
  if(n===2){
    if(p===0&&s.c===s.b)s.c=moves[s.b][0];
    if(p===1)s.c=s.b;
    if(p===2&&focus()===B()[s.t])s.c=moves[s.b][s.t];
  }
  if(n===3){
    if(previous!==3||s.types.length!==2){
      s.types=s.t===2?[0,2]:[0,1];s.pick=C().slice();
    }
    s.g=symmetry(s.c);syncTest();
  }
  if(n===4){
    if(previous===3)s.t=s.types[0];
    if(p===1)s.cut=s.t;
  }
  if(n===5){
    if(previous!==5&&previous!==4)s.t=0;
    if(previous!==5||oldUnit===0)s.c=s.b;
    s.cut=s.t;
    if(p===0)s.c=moves[s.b][s.t===0?1:0];
    if(!partAt(s.b,s.cut).includes(s.c))s.c=s.b;
    s.history=shortWord(s.c);
  }
  if(n!==3)s.g=symmetry(s.c);
  const targetHash='#'+paths[n]+(p?'/'+(p+1):'');
  if(hash&&location.hash!==targetHash)location.hash=targetHash;
  if(previous===2&&n!==2)cam[2]=1;
  const flat=n>=4?s.chambersFlat:n===3;
  if(n===1)blend=0;
  s.flat=flat;
  if((n>=4)!==(previous>=4))blend=Number(flat);
  update(true);
  setDrawing(s.flat);
  if(!s.flat)reveal(n>=4);
  if(hash&&window.innerWidth<=800)window.scrollTo({top:0,behavior:'instant'});
}
function selector(t,id,caption=cap[t]){
  return '<label class="'+letters[t]+'">'+caption+'<select aria-label="'+caption+'" data-type="'+t+'">'+sets[t].map(i=>'<option value="'+i+'"'+(id===i?' selected':'')+'>'+tag(i)+'</option>').join('')+'</select></label>';
}
const choose=(arr,ids)=>'<div class="selects">'+arr.map(t=>selector(t,ids[t])).join('')+'</div>';
function objectTabs(t){
  return tabs('type',types.map(k=>[k,cap[k]]),t);
}
const objectBtn=(i,action='object',lit=false)=>btn(action+' '+i,obj(i),'chip '+letters[O[i].t],press(lit)+' aria-label="'+fullName(i)+'"');
function moveButtons(){
  return '<div class="actions moves">'+types.map(t=>btn('move '+t,'<span class="key">'+(t+1)+'</span>'+cap[t],letters[t],
   (s.cut===t?'disabled ':'')+'title="Change only the '+noun[t]+'" aria-label="Move '+(t+1)+', change '+noun[t]+'"')).join('')+'</div>';
}
const head=(name,lead)=>'<div class="lesson-title"><div class="kicker">'+titles[s.step]+' &nbsp; / &nbsp; '+(s.partNo+1)+' of '+stages[s.step].length+'</div><div class="progress">'+stages[s.step].map((x,i)=>btn('jump '+i,'',i<=s.partNo?'filled':'','title="'+x+'" aria-label="Go to '+x+'"')).join('')+'</div></div><h1>'+name+'</h1>'+para(lead);
const idLabel=g=>'Symmetry '+(g+1)+', '+B().map(i=>tag(i)+' to '+tag(Q[g].perm[i])).join(', ');
function list(gs,action='sym',lit=s.g,cls=''){
  return '<div class="indexes '+cls+'">'+gs.map(i=>btn(action+' '+i,sgn(i),i===lit?'picked current':'','aria-label="'+idLabel(i)+'" title="'+idLabel(i)+'"')).join('')+'</div>';
}
function grid(){
  const ids=s.step===3?chosen():[focus()];
  const tiles=Q.map(g=>{
    const off=s.step===3&&s.rot&&g.det<0;
    const hits=ids.filter(i=>g.perm[B()[O[i].t]]===i);
    const all=hits.length===ids.length, two=hits.length===2&&!all;
    const color=i=>['#ffdbd9','#c9e2ff','#b3f1df'][O[i].t];
    const attr=two?'style="background:linear-gradient(125deg,'+color(hits[0])+' 49%,'+color(hits[1])+' 51%)"':'';
    const cls=off?'off':(all&&ids.length>1?'both':hits.length===1?'member '+letters[O[hits[0]].t]:'')+(s.g===g.id?' picked':'');
    const title=off?'Symmetry '+(g.id+1)+' reverses orientation':idLabel(g.id);
    return btn('sym '+g.id,g.id+1,cls,'title="'+title+'" aria-label="'+title+'" '+(off?' disabled':attr));
  });
  return '<div class="groupgrid" aria-label="Symmetries numbered 1 to 48">'+tiles.join('')+'</div>';
}
function cubeLesson(){
  if(!s.partNo){
    const t=s.t,i=focus();
    const hints=['Three edges and three faces contain this vertex.','Its endpoints are '+O[i].vs.slice(0,2).map(j=>obj(j)).join(' and ')+'. Two faces contain this edge.','Its vertices are '+O[i].vs.map(j=>obj(j)).join(', ')+'. Four edges bound this face.'];
    return head('From incidence to cosets','Our aim is to express an incidence geometry as a <b>coset geometry</b>. We will represent each element of the cube by a coset in its symmetry group and recover incidence from coset intersections.')+
      block('The elements of the cube',para('The cube has three types of elements. Drag to rotate it and select a vertex, an edge or a face.'))+
      '<div class="typecards">'+types.map(k=>btn('type '+k,'<i class="dot"></i><strong>'+sets[k].length+' '+plural[k]+'</strong>',letters[k],press(k===t))).join('')+'</div>'+
      box('<div class="row"><h3>'+cap[t]+' '+obj(i)+'</h3>'+btn('object '+sets[t][(sets[t].indexOf(i)+1)%sets[t].length],'Next '+noun[t]+' →','textbutton')+'</div>'+para(hints[t]))+
      block('Incidence and symmetry',para('Two elements of different types are <b>incident</b> when one lies on the other.')+
        para('We will use <b>incidence transitivity</b>. For each pair of types, a symmetry can send any incident pair to any other incident pair of those types.'));
  }
  return head('Chambers of the cube','A vertex, an edge and a face form a <b>chamber</b> when they are pairwise incident. They are represented by a gold triangle.')+
    block('The selected chamber',choose(types,C())+
    note('The menus keep the three elements incident. Each button below changes just one of them.')+moveButtons())+
    block('The base chamber',para('Choose a chamber as a reference. Its vertex, edge and face will be the starting points for the three families of cosets.')+
    row('<b>Base chamber</b>','<span>'+triple(B())+'</span>')+
    btn('base',s.c===s.b?'This is the base chamber':'Use this chamber as the base','whole',s.c===s.b?'disabled':''));
}
function incidenceLesson(){
  const i=focus(),t=s.t,near=O.filter(o=>incident(i,o.id));
  const others=types.filter(k=>k!==t);
  const title=s.partNo?'Adjacency and incidence':'The incidence graph of the cube';
  const lead=s.partNo?'Two nodes of the <b>incidence graph</b> are adjacent precisely when the elements they represent are incident. This includes a vertex and any face containing it.':
    'The <b>incidence graph</b> records the geometry we want to reconstruct. Each element gives a node, its colour records the type, and the edges record incidence.';
  const detail=s.showChamber?
    block('Chamber '+triple(C()),choose(types,C())+moveButtons()+
      para('These three elements are pairwise incident. Their nodes form a triangle in the graph. Every triangle represents a chamber, including the outer triangle.')+
      note('Choose a triangle in either drawing or change a single element above.')):
    block('Elements and nodes',objectTabs(t)+choose([t],C())+
      para('The '+noun[t]+' '+obj(i)+' corresponds to the '+colors[t]+' node '+obj(i)+'. Select an element in either drawing to see it in both.'));
  if(!s.partNo)return head(title,lead)+detail+
    box('<h3>26 nodes</h3>'+para('There are 8 vertices, 12 edges and 6 faces. A blue node represents an entire edge of the cube. A green node represents an entire face.'))+
    (s.showChamber?'':btn('mode 1','Show a chamber in both drawings','whole'));
  return head(title,lead)+detail+
    (s.showChamber?btn('mode 0','Inspect incident elements','whole'):
    block('Elements incident with '+obj(i),
      row('<b>'+near.length+' neighbours</b>',textbtn('local',s.local?'Show the full graph':'Isolate neighbours'))+
      others.map(k=>'<div class="chips">'+near.filter(o=>o.t===k).map(o=>objectBtn(o.id)).join('')+'</div>').join('')+
      note('Select a neighbour to inspect its incident elements.')))+
    box('<h3>72 edges of the incidence graph</h3>'+para('There are 24 vertex–edge, 24 vertex–face and 24 edge–face incidences. Our next aim is to recover all of them from the group.'));
}
// Identical grid columns keep corresponding elements aligned, even for e10–e12.
function chamberRows(label,ids){
  const oneRow=(label,ids)=>'<span class="mapping-label">'+label+'</span>'+ids.map(i=>obj(i,true)).join('');
  return '<div class="mapping">'+oneRow('Base chamber',B())+oneRow(label,ids)+'</div>';
}
function comparison(g,numbered){
  return chamberRows('Image under '+math(numbered?sgn(g):'<i>g</i>'),Q[image(g)].a);
}
const stabName=x=>'Stab<sub>G</sub>('+tag(x)+')';
function cosetLesson(){
  const t=s.t,x=B()[t],y=focus(),H=stabilizer(t),Y=coset(y),g=symmetry(s.c);
  const next=sets[t][(sets[t].indexOf(y)+1)%sets[t].length];
  const motion=CubeMotion.describe(g);
  if(s.partNo===0){
    const r=symmetry(moves[s.b][0]),a=product(r,symmetry(moves[s.b][1]));
    return head('The automorphism group','An <b>automorphism</b> is a permutation of the elements that preserves types and incidence in both directions. The full automorphism group '+math('<i>G</i>')+' of the cube consists of its 48 symmetries.')+
      block('The action of a symmetry '+math('<i>g</i>'),
        '<div class="actions presets">'+btn('origin','Identity','',press(!g))+btn('neighbour 0','Reflection','',press(g===r))+btn('sym '+a,'Rotation','',press(g===a))+'</div>'+
        para(motion.detail,'small')+comparison(g,false)+
        note('Choose a symmetry to see the vertices move. The dashed triangle marks the base chamber. The gold triangle moves to its image.')+
        btn('inspect '+g,'Compare base and image','whole'))+
      box('<h3>Strict transitivity on chambers</h3>'+para('For every chamber there is <b>exactly one</b> element of '+math('<i>G</i>')+' sending the base chamber to it. The 12 edges, each with two endpoints and two incident faces, give 48 chambers.')+
        textbtn('proof48','Why does this symmetry exist and why is it unique?'));
  }
  if(s.partNo===1)return head('The stabilizer of a base element','We want to represent each '+noun[t]+' by <b>all</b> the symmetries sending the base '+noun[t]+' '+obj(x)+' to it. What set represents '+obj(x)+' itself?')+
    block('The base '+noun[t],objectTabs(t)+
      para('The symmetries fixing '+obj(x)+' form a subgroup of '+math('<i>G</i>')+', called its <b>stabilizer</b>.')+
      eq(stabName(x)+' = { g ∈ G ∣ g('+tag(x)+') = '+tag(x)+' }'))+
    block(H.length+' symmetries fix '+obj(x),
      note('We now number the 48 symmetries, with '+math(sgn(0))+' the identity. Choose one below to see how it acts.')+
      list(H,'sym',g,letters[t])+
      box(para(motion.detail,'small')+comparison(g,true)+textbtn('inspect '+g,'Compare the chambers'))+
      note('Fixing an edge or a face means preserving it as a whole. Its vertices may move.'));
  return head('Elements as left cosets','For a chosen '+noun[t]+' '+obj(y)+', collect all symmetries that send the base '+noun[t]+' '+obj(x)+' to '+obj(y)+'. This set will label the node '+obj(y)+' in the incidence graph.')+
    '<div class="stack target-choice">'+objectTabs(t)+
    '<div class="selects"><div>'+note('Base '+noun[t])+'<div style="margin-top:4px">'+obj(x,true)+'</div></div>'+selector(t,y,'Target '+noun[t])+'</div></div>'+
    eq('C('+tag(y)+') = { g ∈ G ∣ g('+tag(x)+') = '+tag(y)+' }')+
    block('Why is this a coset?',
      para('Choose one symmetry '+math('a = '+sgn(g))+' sending '+obj(x)+' to '+obj(y)+'. Write '+math('H = '+stabName(x))+'. The <b>left coset</b> '+math('aH')+' is the set of all products '+math('ah')+' with '+math('h ∈ H')+'.')+
      para('Each '+math('h ∈ H')+' fixes '+obj(x)+', so '+math('ah')+' sends it to '+obj(y)+'. Conversely, if '+math('g')+' also does this, then '+math('a<sup>−1</sup>g')+' fixes '+obj(x)+'. Thus '+math('a<sup>−1</sup>g ∈ H')+' and '+math('g ∈ aH')+'.')+
      box(eq('C('+tag(y)+') = aH = a '+stabName(x)),true))+
    block('The two sets of symmetries',
      row('<span>'+math('H')+' fixes '+obj(x)+'</span>',textbtn('object '+next,'Try '+tag(next)+' →'))+
      list(H,'inspect',null)+
      row('<span>'+math('aH')+' sends '+obj(x)+' to '+obj(y)+'</span>',textbtn('inspect '+g,'See '+sgn(g)))+
      list(H.map(h=>product(g,h)),'sym',g,letters[t])+
      note('Each lower entry is '+math('a')+' times the entry above. Choose a different representative '+math('a')+' below the stabilizer. The same '+Y.length+' symmetries remain in the coset.')+
      textbtn('matrix','Locate the coset in the group'));
}
function intersections(){
  const ids=chosen(),good=matches(),[a,d]=ids;
  const [u,v]=s.types.map(t=>B()[t]);
  const formula=ids.map(i=>'C('+tag(i)+')').join(' ∩ ')+' = '+(good.length?seq(good):'∅');
  const filter=t=>'<div class="stack">'+row('<b>Coset of '+obj(s.pick[t])+'</b>',note('From '+obj(B()[t])))+
    '<div class="indexes '+letters[t]+'">'+coset(s.pick[t]).map(g=>btn('sym '+g,sgn(g),(good.includes(g)?'current ':'')+(s.g===g?'picked':''),'title="'+idLabel(g)+'" aria-label="'+idLabel(g)+'"')).join('')+'</div></div>';
  if(!s.partNo)return head('Incidence as intersection','We have a coset for each of the 8 vertices, 12 edges and 6 faces. When should two of these 26 nodes be adjacent to recover the incidence graph of the cube?')+
    '<div class="stack target-choice">'+tabs('example',[['yes','Incident pair'],['no','Nonincident pair']],good.length?'yes':'no')+
      note('A symmetry in both cosets appears in gold. Select it to see its action on the cube.')+'</div>'+
    block('',s.types.map(filter).join(''))+
    box(eq(formula)+para(good.length?'The cosets intersect, so '+obj(a)+' and '+obj(d)+' are adjacent.':'The cosets are disjoint, so '+obj(a)+' and '+obj(d)+' are not adjacent.'),good.length>0);
  if(s.partNo===1)return head('Why the criterion works','Two nodes of different types are adjacent exactly when their cosets have a <b>nonempty intersection</b>.')+
    '<div class="stack target-choice">'+tabs('pair',[['01','Vertex · edge'],['02','Vertex · face'],['12','Edge · face']],s.types.join(''))+
    choose(s.types,s.pick)+eq(formula)+'</div>'+
    block('From intersection to incidence',
      para('Any symmetry in both cosets sends '+obj(u)+' to '+obj(a)+' and '+obj(v)+' to '+obj(d)+'. The base pair is incident, and automorphisms preserve incidence. Its image is therefore incident.'))+
    block('From incidence to intersection',
      para('If '+obj(a)+' and '+obj(d)+' are incident, <b>incidence transitivity</b> gives a single symmetry taking the base pair to them. It belongs to both cosets.'))+
    box(para(good.length?'For this pair, '+math(sgn(s.g))+' sends '+obj(u)+' to '+obj(a)+' and '+obj(v)+' to '+obj(d)+' simultaneously.':'Here the intersection is empty. If the elements were incident, the second implication would give a common symmetry.')+
      (good.length?textbtn('inspect '+s.g,'See both images together'):textbtn('example yes','Show an incident pair')),good.length>0);
  return head('The coset geometry','Replace every element by its typed left coset. Join two nodes of different types when the cosets intersect. The resulting graph is the incidence graph of the <b>coset geometry</b>.')+
    block('The two incidence graphs',tabs('rebuild',[[0,'Cube elements'],[1,'Cosets']],+s.cosetGraph)+
      note(s.cosetGraph?'These edges are computed from coset intersections alone. Select an edge to see the intersection.':'These edges come from containment on the cube. Switch to cosets to compare the two graphs.')+
      box('<h3>The same incidence graph</h3>'+eq(formula)+
      para('Once we identify each element with its coset, the two graphs have exactly the same nodes and the same adjacencies. They describe the <b>same incidence geometry</b>.'))+
      textbtn('proof','Read the proof in both directions'))+
    block('Is flag transitivity necessary?',para('Incidence transitivity suffices. The 24 rotations can send each incident pair to every other pair of its types, although they have two orbits on chambers.')+textbtn('expand','Optional example · The two chamber orbits'));
}
const orbitPath='#intersections/orbits';
const orbitHeading=()=>row('<span class="kicker">Optional example</span>',textbtn('collapse','← Coset geometry'));
const groupTabs=()=>tabs('group',[[1,'24 rotations'],[0,'All 48 symmetries']],Number(s.rot));
const intersectionName=ids=>ids.map(i=>'C('+tag(i)+')').join(' ∩ ');
function orbitExample(){
  const [v,e,f]=C(),g=s.g,adjacent=s.c===moves[s.b][0];
  // Keep the entire target chamber selected while inspecting one of its sides.
  const pairs=[[v,e],[v,f],[e,f]].map(pair=>{
    const witnesses=transport(pair).map(h=>btn('inspect '+h,sgn(h),'witness','aria-label="Inspect symmetry '+(h+1)+' for '+pair.map(tag).join(' and ')+'"'));
    return '<div class="eq">'+intersectionName(pair)+' = {'+witnesses.join(', ')+'}</div>';
  }).join('');
  const result=g===null?
    (adjacent?'Among rotations, only the identity fixes both '+obj(e)+' and '+obj(f)+'. It also fixes '+obj(B()[0])+', so no rotation sends the base chamber to this one.':
      'The three pairs require different rotations. This triangle is a chamber, but no rotation sends the base chamber to it.'):
    (adjacent?'The reflection '+math(sgn(g))+' fixes '+obj(e)+' and '+obj(f)+' and exchanges the two endpoints of '+obj(e)+'.':
     Q[g].det<0?math(sgn(g))+' sends the base chamber to this one. It reverses orientation, so it lies outside the rotation group.':
     g===0?'The selected chamber is the base chamber. The identity '+math(sgn(0))+' belongs to all three cosets.':
     'The rotation '+math(sgn(g))+' occurs in every pairwise intersection. It sends the base chamber to this one.');
  return orbitHeading()+'<h1>Which chambers can rotations reach?</h1>'+
    para('The 24 rotations already recover the entire incidence graph, including all 48 triangles. The <b>triple intersection</b> tells us which elements of the chosen group send the base chamber to the selected chamber.')+
    '<div class="stack target-choice">'+chamberRows('Selected chamber',C())+
      '<div class="actions">'+types.map(t=>btn('other '+t,'Change '+noun[t])).join('')+'</div>'+
      groupTabs()+'</div>'+
    block('The three sides of the triangle',
      note('Each pair of cosets intersects. Select a symmetry to see which elements it matches.')+
      '<div class="pair-eqs">'+pairs+'</div>')+
    box('<h3>The triple intersection</h3>'+eq(intersectionName(C())+' = '+(g===null?'∅':seq([g])))+para(result),g!==null)+
    block('Two orbits under rotations',
      para('Only the identity fixes a chamber. Starting from any chamber, the 24 rotations therefore give 24 distinct images. This splits the 48 chambers into two orbits of 24.')+
      textbtn('lab','Inspect individual cosets'));
}
function testLesson(){
  if(!s.expanded)return intersections();
  if(!s.lab)return orbitExample();
  const ids=chosen(),good=matches(),tripleTest=ids.length===3,ok=incidentSet(ids),g=good.length?s.g:null;
  const formula=ids.map(i=>'C('+tag(i)+')').join(' ∩ ')+' = '+(good.length?seq(good):'∅');
  const words=ids.map(i=>obj(B()[O[i].t])+' → '+obj(i)).join(', &nbsp; ');
  const verdict=!ok?'Empty intersection':tripleTest?(good.length?'One common '+(s.rot?'rotation':'symmetry'):'A chamber outside the base orbit'):'Incident pair';
  const expl=!ok?'At least one pair is nonincident. A symmetry preserves incidence, so none can meet all the conditions.':
    !good.length?'The cosets intersect pairwise, so this is a chamber. No rotation sends the base chamber to it. Select all 48 symmetries to find the one that does.':
    'For example, '+math(sgn(g))+' sends '+words+'.';
  const inequalities=tripleTest&&ok&&s.rot?'<div class="chips">'+[[0,1],[0,2],[1,2]].map(a=>{
    const pair=a.map(t=>s.pick[t]),h=transport(pair)[0];
    return btn('inspect '+h,tag(pair[0])+' · '+tag(pair[1])+' → '+sgn(h),'','title="Inspect symmetry '+(h+1)+'"');
  }).join(''):'';
  return orbitHeading()+'<h1>Individual cosets</h1>'+textbtn('lab','← Back to chamber orbits')+
    para('A pairwise intersection tests incidence. A triple intersection tells us which group elements send the base chamber '+triple(B())+' to the chosen triple.')+
    '<div class="stack" style="margin-top:14px">'+
    tabs('pair',[['01','v · e'],['02','v · F'],['12','e · F'],['012','Triple']],s.types.join(''))+
    choose(s.types,s.pick)+
    '<div class="actions">'+btn('example yes','Incident pair')+btn('example no','Nonincident pair')+btn('example triple','Other orbit')+'</div>'+
    groupTabs()+
    box('<h3>'+verdict+'</h3>'+eq(formula)+para(expl,'result')+inequalities+
      (good.length?row(textbtn('inspect '+g,'Inspect '+sgn(g)),good.length>1?textbtn('sym '+good.find(h=>h!==g),'Other witness'):''):'')+
      (tripleTest&&ok?textbtn('other','Change just the vertex'):''),
      good.length>0)+grid()+
    note('Red, blue and green mark membership in the selected cosets. Gold marks their intersection. Select a number to inspect its three images.')+
    note(s.rot?'Faded entries reverse orientation. Rotations reach every incident pair and 24 of the 48 chambers.':tripleTest?'For a chamber the intersection contains exactly one symmetry, by strict transitivity.':'Each incident pair belongs to two chambers. Each gives a different symmetry in the intersection.')+'</div>';
}
function cycleOrder(){
  const start=s.step===5?s.b:image(Math.min(...s.part.map(symmetry)));
  return walkFrom(start,s.cut);
}
function walkTools(){
  const order=cycleOrder();
  const label=timer?'Pause walk':reduce?'Take one step':'Walk the cycle';
  return list(order.map(symmetry),'chamber',symmetry(s.c),letters[s.cut])+
    '<div class="actions">'+btn('walk',label)+(s.step===5?btn('origin','Return to base'):'')+'</div>';
}
function chamberLesson(){
  if(!s.partNo){
    const g=symmetry(s.c);
    return head('Constructing the chamber system','Each triangle in the incidence graph represents a chamber. To construct the <b>chamber graph</b>, place a node in each of the 48 triangles.')+
      block('Adjacency of chambers',
        para('Whenever two chambers differ only in their element of type <i>i</i>, join their nodes by an edge of colour <i>i</i>. We say that the chambers are <b><i>i</i>-adjacent</b>.')+
        para('These three adjacency relations on the set of chambers define the <b>chamber system</b>.')+
        note('The colours correspond to <span class="paint v">vertices (red)</span>, <span class="paint e">edges (blue)</span> and <span class="paint f">faces (green)</span>.')+
        moveButtons()+note('Choose a colour and watch which entry of the chamber changes.'))+
      box('<h3>Labelling the nodes</h3>'+
        para('The full symmetry group acts <b>strictly transitively on chambers</b>. For each chamber, there is a unique symmetry '+math('<i>g</i><sub>j</sub>')+' sending the base chamber to it. We label the corresponding node '+math('<i>j</i>')+'.')+
        chamberRows('Node '+(g+1),C())+
        textbtn('inspect '+g,'See how '+sgn(g)+' maps the base chamber'))+
      btn('view',s.flat?'See the chambers on the cube':'Flatten the chamber graph','whole');
  }
  const t=s.cut,o=t<0?null:C()[t],cycle=t<0?[]:s.part;
  const word=t<0?'':(['hexagon','square','octagon'][t]);
  return head('Recover the objects','Suppose we are given only the edge-coloured chamber graph. How can we recover the vertices, edges and faces of the cube?')+
    para('We identify each object with <b>the set of all chambers that contain it</b>. How can we recognise this set in the graph?')+
    block('Chamber '+(symmetry(s.c)+1)+' &nbsp; · &nbsp; '+triple(C()),
      moveButtons()+note(t<0?'The gold node marks the selected chamber. Each move follows an edge of the chosen colour.':
        'Only a '+colors[t]+' edge can change the '+noun[t]+'. Without these edges, every path from the gold node keeps '+obj(o)+' fixed.'))+
    block('Remove one colour',
      tabs('cut',[[-1,'Keep all'],[0,'Red'],[1,'Blue'],[2,'Green']],t)+
      (t<0?box('<h3>Try removing red</h3>'+para('Red is the only move that changes the vertex. Which chambers can you still reach?')):
      box('<h3>The '+word+' for '+obj(o)+'</h3>'+para('Deleting the '+colors[t]+' edges leaves <b>'+parts[t].length+' connected components</b>, one for each '+noun[t]+'. The highlighted cycle visits all '+cycle.length+' chambers containing '+obj(o)+' and no others.'),true)+
      walkTools()+note('Select another component in the graph or choose another '+noun[t]+' below.')+
      choose([t],C()))+
      btn('view',s.flat?'See these chambers on the cube':'Flatten the chamber graph','whole'))+
    block('Back to incidence',para('Two objects of different types are incident exactly when their components share a chamber. Reading each node label '+math('<i>j</i>')+' as the symmetry '+math('<i>g</i><sub>j</sub>')+', we recover the same cosets as before.'));
}
function stabLesson(){
  const t=s.cut,base=B(),x=base[t],n=s.part.length;
  const others=types.filter(k=>k!==t),[i,j]=others;
  const w=s.history.length?s.history.map(gen).join(' '):'1';
  const lines=others.map(k=>{
    const f=moves[s.b][k],fixed=base.filter((_,l)=>l!==k);
    return '<div class="row">'+math(gen(k)+' = '+sgn(symmetry(f)))+'<span>'+obj(base[k])+' → '+obj(Q[f].a[k])+'</span><span class="small">fixes '+fixed.map(i=>obj(i)).join(', ')+'</span></div>';
  }).join('');
  if(s.partNo===0){
    const k=moves[s.b].indexOf(s.c),g=s.g;
    const both=base.filter((_,l)=>l!==k);
    const mirror=[
      'Its mirror plane bisects '+obj(base[1])+' at right angles.',
      'Its mirror plane cuts '+obj(base[2])+' along the diagonal through '+obj(base[0])+'.',
      'Its mirror plane contains '+obj(base[1])+' and the centre of the cube.'
    ];
    const explanation=k<0?CubeMotion.describe(g).detail:
      math(gen(k)+' = '+sgn(g))+' fixes '+obj(both[0])+' and '+obj(both[1])+' and exchanges '+obj(base[k])+' and '+obj(C()[k])+'. '+mirror[k];
    return head('From the cycle to the stabilizer','The highlighted cycle consists of the '+n+' chambers containing the base '+noun[t]+' '+obj(x)+'. A symmetry sending one of these chambers to another must fix '+obj(x)+', since it is the '+noun[t]+' in both.')+
      '<div class="stack target-choice">'+objectTabs(t)+
        para('Conversely, every symmetry fixing '+obj(x)+' sends the base chamber into this cycle. The labels on the cycle therefore give exactly the elements of '+math(stabName(x))+'.')+
        list(cycleOrder().map(symmetry),'chamber',g,letters[t])+'</div>'+
      block('Two reflections at the base chamber',
        para('The base chamber has two neighbours on this cycle. For each, the unique symmetry taking the base chamber to it is a reflection. Write '+math('r<sub>i</sub>')+' for the reflection that changes the element of type <i>i</i>.')+
        '<div class="actions moves">'+others.map(l=>btn('neighbour '+l,math(gen(l))+' · Change '+noun[l],letters[l],press(k===l)+' aria-label="Show r'+(l+1)+', change '+noun[l]+' from the base chamber"')).join('')+'</div>'+
        box(comparison(g,true)+para(explanation,'small')+
          row(textbtn('origin','Return to base'),textbtn('inspect '+g,'Inspect '+sgn(g)))))+
      para('Each reflection is an <b>involution</b>. Applying it twice gives the identity. Can we obtain every element of '+math(stabName(x))+' by composing these two reflections?');
  }
  if(s.partNo===2)return conclusion(t,i,j);
  return head('Generating the stabilizer','Start at the base chamber '+triple(base)+' and follow the cycle through '+obj(x)+'. Can you reach every node using the two remaining colours?')+
    '<div class="stack" style="margin-top:14px">'+objectTabs(t)+box(lines+note('Each symmetry exchanges the base chamber with its neighbour. Applying it twice fixes the chamber, so it is an involution.'))+'</div>'+
    block('Walk with the two generators',
      '<div class="actions moves">'+others.map(k=>btn('move '+k,'Append '+math(gen(k))+' · '+noun[k],letters[k])).join('')+'</div>'+
      eq(w+' = '+sgn(symmetry(s.c)))+
      para('Current chamber &nbsp; '+triple(C()),'small')+
      walkTools()+
      note('The displayed product sends the base chamber to the selected node.'))+
    box('<h3>Why multiply on the right?</h3>'+para('Suppose we are at '+math('gC₀')+'. The symmetry '+math('g')+' carries the colour-<i>i</i> edge at the base chamber '+math('C₀')+' to the colour-<i>i</i> edge here. Its other endpoint is '+math('g(r<sub>i</sub>C₀) = (gr<sub>i</sub>)C₀')+'.'));
}
function conclusion(t,i,j){
  const x=B()[t],ys=sets[t],n=stabilizer(t).length;
  return head('Why the groups coincide','The two moves connect all '+n+' chambers containing the base '+noun[t]+' '+obj(x)+'. Why does that give us the entire stabilizer?')+
    box(eq('Stab<sub>G</sub>('+tag(x)+') = ⟨'+gen(i)+', '+gen(j)+'⟩'),true)+
    block('Every word fixes '+obj(x),para('Each generator fixes '+obj(x)+', so any product of them belongs to the stabilizer.'))+
    block('Every symmetry fixing '+obj(x)+' is a word',para('If '+math('h')+' fixes '+obj(x)+', the chamber '+math('hC₀')+' still contains it. A path in the highlighted cycle reaches that chamber, giving a word '+math('w')+' in the two generators.')+
      eq('wC₀ = hC₀ &nbsp; ⇒ &nbsp; w = h')+
      para('This last implication uses <b>strict transitivity on chambers</b>.')+textbtn('proof','Where do thinness and connectivity enter?'))+
    block('From a subgroup to all '+ys.length+' '+plural[t],para('Each translated cycle is a left coset of this stabilizer. Two cycles from different types share a chamber exactly when the corresponding objects are incident.')+objectTabs(t));
}
const pages=[cubeLesson,incidenceLesson,cosetLesson,testLesson,chamberLesson,stabLesson];
function displayInfo(){
  if(!s.step)return s.partNo?'Chamber '+C().map(tag).join(', '):fullName(focus());
  if(s.step===1)return s.showChamber?'Chamber '+C().map(tag).join(', '):fullName(focus())+' selected on the cube and in the incidence graph.';
  if(s.step===2)return CubeMotion.describe(s.g).title+'. '+C().map(tag).join(', ')+'. '+CubeMotion.describe(s.g).detail;
  if(s.step===3){
    const n=matches().length;
    const name=s.rot?(n===1?'rotation':'rotations'):(n===1?'symmetry':'symmetries');
    return chosen().map(tag).join(' and ')+'. '+n+' common '+name+'.';
  }
  const i=symmetry(s.c)+1;
  return 'Chamber '+i+', '+C().map(tag).join(', ')+'. '+(s.cut>=0?'Fixed '+tag(C()[s.cut])+'.':'');
}
function update(scroll=false){
  if(s.step===3)s.reconstructed=rebuild();
  s.orbit=s.expanded&&!s.lab?new Set(group().map(g=>image(g.id))):null;
  if(s.cut>=0)s.part=partAt(s.c,s.cut);else s.part=[];
  const old=document.activeElement,wasInside=$('lesson').contains(old);
  const position=$('lesson').scrollTop;
  const notes=[...$('lesson').querySelectorAll('button,select')];
  const oldIndex=notes.indexOf(old);
  const prevDo=old?.dataset?.do,prevType=old?.dataset?.type;
  $('lesson').innerHTML=pages[s.step]();
  if(!scroll&&wasInside){
    const choices=[...$('lesson').querySelectorAll('button,select')];
    const restore=choices.find(e=>e.dataset.do===prevDo&&e.dataset.type===prevType)||choices[oldIndex];
    if(restore&&!restore.disabled)restore.focus({preventScroll:true});
  }
  $('lesson').scrollTop=scroll?0:position;
  $('announce').textContent=displayInfo();
  $('prev').disabled=s.step===0&&s.partNo===0;
  $('advance').innerHTML=(stages[s.step][s.partNo+1]||titles[s.step+1]||'Back to cube')+icon('next');
  for(const [i,b] of [...$('chapters').children].entries())b.setAttribute('aria-pressed',String(i===s.step));
  if(s.step===1)$('graph').innerHTML=paint(s,cam,1,'inc-');
  controls();draw();
}
function controls(){
  const dual=s.step>=4,paired=s.step===1,motion=s.step===2,stab=s.step===5;
  $('scene').classList.toggle('paired',paired);
  $('scene').classList.toggle('motion',motion||stab&&!s.flat);
  $('selection').hidden=$('diagram').hidden=$('cubeCaption').hidden=!paired;
  if(paired){
    $('elementsMode').setAttribute('aria-pressed',String(!s.showChamber));
    $('chambersMode').setAttribute('aria-pressed',String(s.showChamber));
  }
  $('motionTitle').hidden=!motion;
  if(motion)$('motionTitle').innerHTML=math(s.partNo?sgn(s.g):'<i>g</i>')+' &nbsp;·&nbsp; '+CubeMotion.describe(s.g).title;
  $('solid').setAttribute('aria-pressed',String(!s.flat));$('flat').setAttribute('aria-pressed',String(s.flat));
  $('figure').classList.toggle('flat',s.flat);$('scene').classList.toggle('isflat',s.flat);
  const first=s.step===0&&!s.partNo;
  $('flat').parentElement.hidden=s.step<=2;
  $('camera').hidden=s.flat;
  $('layers').hidden=first;
  $('in').hidden=$('out').hidden=$('find').hidden=first;
  const guides=motion||stab||s.step===3&&s.g!=null;
  $('layers').innerHTML=s.flat?'':(guides?guideSwitch():'')+
    (s.step<=2||s.orbit?'':layer('links',dual?'Triangles':'Incidences',s.linksOn))+layer('labels',dual?'Numbers':'Labels',s.labels);
  $('legend').classList.toggle('dual',dual&&!stab);
  $('playback').hidden=!canAnimate();
  if(motion||stab){
    const key=base=>s.flat?'<i class="node-key '+(base?'base':'image')+'"></i>':triangleKey(base);
    $('legend').innerHTML=btn('reference',key(true)+'Base chamber','base-key',press(s.baseVisible)+' title="Show or hide the base chamber"')+
      '<span>'+key(false)+'Image chamber</span>';
    syncPlayback();
  }else if(s.orbit){
    $('legend').innerHTML='<span class="reachable"><i></i>Base orbit ('+s.orbit.size+')</span>'+
      (s.rot?'<span class="unreachable"><i></i>Other orbit ('+(Q.length-s.orbit.size)+')</span>':'')+
      '<span class="selected-chamber"><i></i>Selected</span>';
  }else $('legend').innerHTML=types.map(t=>'<span class="'+letters[t]+(s.cut===t?' removed':'')+'"><i></i>'+(dual?'Change '+noun[t]:[8,12,6][t]+' '+plural[t])+'</span>').join('');
  const outside=s.flat&&!dual&&C().includes(6)&&C().includes(25)&&C().includes(14);
  $('cue').innerHTML=first?icon('drag')+'Drag to rotate · Select an element':paired?(s.showChamber?'Choose a triangle in either drawing':'Select an element in either drawing'):s.flat?(dual?'Select a chamber · Keys 1–3 move':outside?'This chamber is the outer triangle.':'Select a node or an edge · 26 nodes and 72 edges'):
      icon('drag')+'Drag to rotate · F to find';
  if(s.step===3&&!s.flat&&!incidentSet(chosen()))$('cue').textContent='Use Flat graph to see both targets';
  if(s.step===3&&!s.flat&&s.g!=null)$('cue').innerHTML=math(sgn(s.g))+' · '+CubeMotion.describe(s.g).title;
  if(s.orbit&&s.flat)$('cue').textContent=outside?'The selected chamber is the outer triangle.':'Select a triangle to compare it with the base chamber.';
  $('hover').hidden=true;
}
// The chamber computation always uses the exact permutation. This clock only
// affects its illustration. Replaying a symmetry starts again at the base.
const triangleKey=base=>'<svg width="23" height="21" viewBox="0 0 25 23" aria-hidden="true"><path d="M2 20V3L23 20Z" stroke-linejoin="round" stroke-width="2.2" '+(base?'fill="#89e6eb" stroke="#006574" stroke-dasharray="4 2"':'fill="#ffcf48" stroke="#865711"')+'/></svg>';
let flight=null;
function canAnimate(){return s.step===2||s.step===5&&!s.flat}
function clearMotion(){flight=null}
function syncPlayback(){
  const u=flight?clamp(flight.u,0,1):1;
  const pct=Math.round(u*100)+'%';
  const playing=flight&&flight.running;
  const title=playing?'Pause':flight&&u<1?(u?'Resume':'Play'):'Replay';
  const control=$('playMotion');
  if(control.dataset.mode!==title){
    control.dataset.mode=title;
    control.innerHTML=icon(playing?'pause':title==='Replay'?'reset':'play')+title;
  }
  $('motionTime').value=Math.round(u*1000);
  $('motionTime').setAttribute('aria-valuetext',pct);
  $('motionPercent').textContent=pct;
}
function chooseMotion(play){
  const kind=CubeMotion.describe(s.g).kind;
  const ms=kind==='identity'?1150:kind==='rotoreflection'?4200:2450;
  // Finish any change of viewpoint before the symmetry begins.
  const wait=anim?anim.ms:0;
  flight={u:0,running:play,ms,start:performance.now()+wait+150};
  syncPlayback();draw();
  if(play)request();
}
function pauseMotion(){
  if(!flight?.running)return;
  if(flight.u>=1)clearMotion();
  else flight.running=false;
  syncPlayback();draw();
}
function clockMotion(now){
  if(!flight?.running)return;
  // Briefly hold the travelling labels at their destinations before
  // restoring the fixed labels of the reference cube.
  flight.u=Math.max(0,(now-flight.start)/flight.ms);
  if(flight.u>=1.21)clearMotion();
  syncPlayback();
}
$('playMotion').onclick=()=>{
  if(!canAnimate())return;
  if(flight?.running){pauseMotion();return}
  stop();
  if(!flight||flight.u>=1){chooseMotion(true);return}
  flight.start=performance.now()-flight.ms*flight.u;
  flight.running=true;
  syncPlayback();request();
};
$('motionTime').oninput=e=>{
  if(!canAnimate())return;
  stop();
  if(anim){cam=anim.to;anim=null;blend=0}
  const u=clamp(Number(e.target.value)/1000,0,1);
  if(u===1)clearMotion();
  else{
    if(!flight)chooseMotion(false);
    flight.running=false;flight.u=u;
  }
  syncPlayback();draw();
};
function motionFrame(state,camera,flat,u,prefix){
  if(u==null||u>=1.21)return paint(state,camera,flat,prefix);
  const frame=paint({...state,progress:Math.min(1,u)},camera,flat,prefix);
  if(u<=1.10)return frame;
  const k=clamp((u-1.10)/.11,0,1);
  const rest=paint(state,camera,flat,prefix+'landing-');
  return '<g opacity="'+(1-k)+'">'+frame+'</g><g opacity="'+k+'">'+rest+'</g>';
}
function draw(){
  if(s.step===5){
    $('figure').innerHTML=motionFrame({...s,motion:s.g},cam,blend,flight?.u,'cube-');
    $('cue').innerHTML=s.flat?'The base chamber is node 1. Select a node on the cycle.':
      math(sgn(s.g))+' · '+CubeMotion.describe(s.g).title+(flight?' from the base chamber':'');
    return;
  }
  if(s.step===3){
    $('figure').innerHTML=paint({...s,motion:s.g},cam,blend);
    return;
  }
  if(s.step!==2){$('figure').innerHTML=paint(s,cam,blend);return}
  $('figure').innerHTML=motionFrame({...s,motion:s.g},cam,blend,flight?.u,'cube-');
  $('cue').innerHTML=flight?(s.labels?'Moving labels show their starting vertices.':'The gold triangle follows the symmetry.'):icon('drag')+'Drag to rotate · F to find';
}
function tick(now){
  frameId=0;
  if(spin)cam[0]+=Math.min(now-last,45)*.021;
  last=now;
  if(anim){
    const t=clamp((now-anim.start)/anim.ms,0,1),k=t*t*(3-2*t);
    cam=anim.from.map((v,i)=>v+(anim.to[i]-v)*k);
    blend=anim.flat0+(anim.flat1-anim.flat0)*k;
    if(t===1){cam=anim.to;blend=anim.flat1;anim=null}
  }
  clockMotion(now);draw();
  if(anim||spin||flight?.running)request();
}
function request(){if(!frameId)frameId=requestAnimationFrame(tick)}
function tween(to,ms=420){
  const flat1=Number(s.flat);
  if(reduce){anim=null;cam=to;blend=flat1;draw();return}
  anim={to,ms,from:cam.slice(),start:performance.now(),flat0:blend,flat1};request();
}
function setDrawing(flat){
  setSpin(false);s.flat=flat;controls();
  if(blend!==Number(flat))tween(cam,520);
  else{anim=null;draw()}
}
function motionCamera(){
  // Give all three examples the same frame so a change of camera cannot
  // be mistaken for a rotation. All three chambers lie on the base face.
  const mirror=symmetry(moves[s.b][0]);
  const turn=product(mirror,symmetry(moves[s.b][1]));
  if(!s.partNo&&[0,mirror,turn].includes(s.g))return CubeMotion.aim(mirror,image(mirror));
  return CubeMotion.aim(s.g,s.c);
}
function reveal(force=false){
  if(s.flat)return;
  if(s.step===2||s.step===3&&s.g!=null){
    const [yaw,pitch,scale]=s.step===2?motionCamera():CubeMotion.aim(s.g,s.c);
    const diff=((yaw-cam[0])%360+540)%360-180;
    if(!blend&&Math.abs(diff)<.01&&Math.abs(pitch-cam[1])<.01&&Math.abs(scale-cam[2])<.001){
      anim=null;return;
    }
    tween([cam[0]+diff,pitch,scale],Math.min(660,310+2*Math.abs(diff)));
    return;
  }
  const v=view(...cam);
  if(s.step===5){
    // Keep the base, the whole residue and both mirrors in one frame.
    // In the base corner's coordinates, the generators reflect in
    // X=0, X=Y and Y=Z. Looking along a body diagonal hides two mirrors.
    const [x,e,f]=B().map(i=>O[i].p);
    const weights=[[.49,1,.68],[.32,.54,1],[.76,.32,1]][s.cut];
    const d=x.map((sign,k)=>sign*weights[f[k]?2:e[k]?1:0]);
    const yaw=Math.atan2(d[0],d[2])*180/Math.PI;
    const pitch=Math.asin(d[1]/Math.hypot(...d))*180/Math.PI;
    const diff=((yaw-cam[0])%360+540)%360-180;
    const scale=.84;
    if(!blend&&Math.abs(diff)<.01&&Math.abs(pitch-cam[1])<.01&&Math.abs(scale-cam[2])<.001){anim=null;return}
    tween([cam[0]+diff,pitch,scale],Math.min(640,280+2*Math.abs(diff)));
    return;
  }
  if(s.step>=4){
    // Keep the entire highlighted cycle in view. With all colours present,
    // show the selected chamber and all three of its neighbours.
    const fixed=s.cut>=0;
    const required=fixed?s.part:[s.c,...moves[s.c]];
    const visible=required.every(i=>v.depth(O[Q[i].a[2]].p)>.32);
    if(!force&&visible&&blend===0&&!anim)return;
    const d=O[C()[fixed?s.cut:0]].p.map((x,k)=>x||.28*O[C()[0]].p[k]);
    const yaw=Math.atan2(d[0],d[2])*180/Math.PI;
    const pitch=Math.asin(d[1]/Math.hypot(...d))*180/Math.PI;
    const diff=((yaw-cam[0])%360+540)%360-180;
    tween([cam[0]+diff,pitch,Math.min(1,cam[2])],Math.min(650,300+2*Math.abs(diff)));
    return;
  }
  let frame=s.c;
  if(s.step===3&&!objectsAgree(Q[frame],chosen())){
    // Nonincident targets can be on opposite sides of the cube.
    frame=closest([s.pick[s.types[0]]]);
  }
  if(!force){
    const objectOnly=s.step===0&&!s.partNo||s.step===1&&!s.showChamber;
    const visible=objectOnly?v.visible.has(focus()):v.front.includes(Q[frame].a[2]);
    if(visible){
      if(anim&&blend===0&&anim.flat1===0)anim=null;
      return;
    }
  }
  const [yaw,pitch]=aimAt(frame);
  const diff=((yaw-cam[0])%360+540)%360-180;
  const next=[cam[0]+diff,pitch,cam[2]];
  tween(next,Math.min(720,300+2*Math.abs(diff)));
}
function setSpin(b){
  spin=b;last=performance.now();$('spin').innerHTML=icon(b?'pause':'play');
  $('spin').setAttribute('aria-label',b?'Pause spin':'Spin');$('spin').setAttribute('aria-pressed',String(b));
  if(b){anim=null;blend=Number(s.flat);request()}
}
function pauseWalk(){if(timer){clearInterval(timer);timer=0}}
function stop(){pauseWalk();setSpin(false)}
function walk(){
  if(timer){pauseWalk();update();return}
  const order=cycleOrder(),start=order.indexOf(s.c);
  let k=0;
  const advance=()=>{
    if(s.cut<0){pauseWalk();return}
    const next=order[(start+(++k))%order.length];
    move(moves[s.c].indexOf(next));
    if(k===order.length)pauseWalk();
    update();reveal();
  };
  if(!reduce)timer=setInterval(advance,1100);
  advance();
}
// The example uses its own clock and camera. Closing the proof leaves the
// chosen symmetry, the user's viewpoint and the main scrubber untouched.
let example=null;
function showLeg(index,replay=false){
  const legs=CubeMotion.route(s.b,s.c);
  const {type,from,to,g}=legs[index],before=Q[from].a,after=Q[to].a;
  const motion=CubeMotion.describe(g);
  const count=legs.length-2;
  const title='Match the '+noun[type]+(!type&&count>1?' · turn '+(index+1)+' of '+count:'');
  const explanation=g===0?'The '+noun[type]+' already matches. No motion is needed.':
    [ 'This quarter-turn sends '+obj(before[0])+' to '+obj(after[0])+'. The axis joins the centres of two opposite faces.',
      'A turn of '+math('2π/3')+' about the body diagonal fixes '+obj(after[0])+' and sends '+obj(before[1])+' to '+obj(after[1])+'.',
      'The mirror contains the edge '+obj(after[1])+'. It fixes '+obj(after[0])+' and '+obj(after[1])+' and exchanges '+obj(before[2])+' and '+obj(after[2])+'.'
    ][type];
  const last=index===legs.length-1;
  const line=(label,ids)=>'<span class="mapping-label">'+label+'</span>'+ids.map(i=>obj(i,true)).join('');
  const automatic=g!==0&&(!reduce||replay);
  modal('Step '+(index+1)+' of '+legs.length+' · '+title,
    '<div class="worked">'+para(explanation)+
    '<svg id="legFigure" viewBox="0 0 800 680" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="'+motion.title+'"></svg>'+
    '<div class="mapping">'+line('Before',before)+line('After',after)+'</div>'+
    '<div class="actions">'+btn('exampleLeg '+(index-1),'Previous','',index===0?'disabled':'')+
    (g?btn('repeatLeg '+index,icon('reset')+'Replay'):'')+
    (last?btn('proof48','Back to proof','primary'):btn('exampleLeg '+(index+1),'Next step '+icon('next'),'primary'))+'</div>'+
    note('The dashed triangle marks the start of this step. The gold triangle shows its image.')+'</div>');
  const state={b:from,c:to,t:0,step:2,partNo:0,labels:true,baseVisible:true,motion:g};
  const cam=CubeMotion.aim(g,to);
  const svg=$('legFigure');
  const start=performance.now()+220;
  const render=now=>{
    if(example!==svg||!$('dialog').open)return;
    const u=automatic?Math.max(0,(now-start)/2300):1.21;
    svg.innerHTML=motionFrame(state,cam,0,u,'leg-');
    if(u<1.21)requestAnimationFrame(render);
  };
  example=svg;
  render(performance.now());
}
function modal(title,body){
  example=null;
  $('modalHeading').textContent=title;
  $('content').innerHTML=body;
  if(!$('dialog').open)$('dialog').showModal();
  $('dialog').scrollTop=0;
}
const section=(title,...body)=>'<h3>'+title+'</h3>'+body.map(v=>v.startsWith('<div')||v.startsWith('<table')?v:para(v)).join('');
function proof(n=s.step){
  const base=B(),x=base[s.t],y=focus(),t=s.t,H=sub(t);
  const a=types.filter(k=>k!==t);
  const texts=[
    ()=>section('The construction',
      'We start with a geometry and a group of type-preserving automorphisms. Our aim is to describe the same geometry using only the group and the stabilizers of the elements in a base chamber.',
      'The incidence graph separates the problem into two questions. Which coset represents each node? When should two such nodes be adjacent?')+
      section('Elements, flags and chambers',
      'In the cube, a vertex is incident with each edge ending there and with each face containing it. An edge is incident with the two faces that contain it.',
      'A <b>flag</b> consists of pairwise incident elements. A <b>chamber</b> is a maximal flag, here one vertex, one edge and one face. The current base chamber is '+triple(base)+'.')+
      section('The role of the base chamber',
      'Choosing a chamber gives us three reference elements, one of each type. Because these are pairwise incident, every symmetry takes each pair to an incident pair. Incidence transitivity means that every incident pair of the same two types arises in this way.'),
    ()=>section('The incidence graph',
      'Draw a node for each element of the geometry and colour it according to its type. Two nodes are adjacent exactly when their elements have different types and are incident. This retains all the information needed to reconstruct the geometry.',
      '<table><thead><tr><th>Types</th><th>Incidences</th></tr></thead><tbody><tr><td>Vertex and edge</td><td>12 edges × 2 ends</td></tr><tr><td>Edge and face</td><td>12 edges × 2 faces</td></tr><tr><td>Vertex and face</td><td>6 faces × 4 corners</td></tr></tbody></table>',
      'The 12 blue nodes correspond to the 12 edges of the cube. The graph itself has 72 edges, one for each incident pair.')+
      section('Chambers in the graph',
      'An incident triple gives a triangle. Conversely, every triangle has three distinct colours, so it represents a chamber. Each of the six square faces splits into eight such triangles, for a total of 48.',
      'To draw the incidence graph in the plane, choose one triangle as the exterior region. It is still a chamber. In Chambers mode, select the region outside the large triangle to find it on the cube.'),
    ()=>s.partNo===0?section('Why is the action strictly transitive?',
      'We want to send the base chamber '+triple(base)+' to '+triple(C())+'. The same construction works for any two chambers.')+
      section('Existence',
      '<b>1. Match the vertex.</b> Take a path along the edges of the cube from the base vertex to the target vertex. To move along one edge, choose a square face containing it. Turn the cube by '+math('π/2')+' about the line through the centres of that face and its opposite. Choose the direction that takes the current vertex to the next one. Repeat for each edge of the path.',
      '<b>2. Match the edge.</b> The image edge now meets the target vertex. A turn of '+math('2π/3')+' about the body diagonal through that vertex fixes it and cycles the three edges there. If the edge needs to move, one such turn in the appropriate direction brings it to the target edge.',
      '<b>3. Match the face.</b> Only two faces contain the target edge. If the image face is already correct, we are done. Otherwise reflect in the plane containing the target edge and the centre of the cube. It bisects the angle between the two faces and exchanges them while fixing every point of the edge, including the target vertex.',
      'Composing these symmetries sends the entire base chamber to the target chamber.',
      '<div>'+btn('exampleLeg 0','Animate this construction','primary whole')+'</div>')+
      section('Uniqueness',
      'Suppose an automorphism fixes the base chamber. At its vertex it fixes the chosen edge, the other edge of the chosen face, and the only remaining edge. It therefore fixes the three neighbouring vertices.',
      'Each pair of neighbours has just one other common neighbour besides the base vertex. Those three further vertices are fixed too, and so is the last vertex. Edges and faces are determined by their vertices, so the automorphism is the identity.',
      'If two automorphisms take the base chamber to the same chamber, applying one followed by the inverse of the other fixes the base chamber. The two automorphisms must therefore coincide.')+
      section('Why incidence transitivity follows',
      'Every incident pair extends to a chamber. Extend both pairs, then use a symmetry carrying the first chamber to the second. Its action on the two chosen types is the required action on the pairs.'):
      section('Representing an element by symmetries',
      'Write '+math('v')+' for the base element '+obj(x)+' and '+math('p')+' for the target '+obj(y)+'. We want to retain just the image of '+math('v')+'. Two symmetries represent the same element if they agree at '+math('v')+', even if their actions elsewhere differ.',
      'The set corresponding to '+math('v')+' itself is '+math('H = Stab<sub>G</sub>(v)')+'. It contains the identity and is closed under products and inverses, since these operations preserve the condition of fixing '+math('v')+'.')+
      section('Why a left coset?',
      'Choose '+math('a ∈ G')+' with '+math('a(v) = p')+'. We compose from right to left. Every '+math('h ∈ H')+' fixes '+math('v')+', so '+math('(ah)(v) = a(h(v)) = p')+'. Conversely, if '+math('g(v) = p')+', then '+math('a<sup>−1</sup>g')+' fixes '+math('v')+'. Hence '+math('g ∈ aH')+'. Together these give',
      eq('C(p) = { g ∈ G ∣ g(v) = p } = aH.'),
      'This set depends only on the target. Replacing '+math('a')+' by another representative '+math('ah')+' gives the same set.')+
      section('The three families of cosets',
      'Every element is reached by transitivity on its type. Distinct targets of the same type give disjoint cosets, since a symmetry sends the base element to just one target. The map '+math('aH ↦ a(v)')+' is therefore a bijection.',
      '<table><thead><tr><th>Type</th><th>Cosets</th><th>Size of each coset</th></tr></thead><tbody><tr><td>Vertex</td><td>8</td><td>6</td></tr><tr><td>Edge</td><td>12</td><td>4</td></tr><tr><td>Face</td><td>6</td><td>8</td></tr></tbody></table>',
      'Under a symmetry '+math('t')+', the coset becomes '+math('taH')+' and the element becomes '+math('t(a(v))')+'. Thus the correspondence also respects the group action.'),
    ()=>section('The incidence criterion',
      'Choose two different types. For instance, take the base vertex '+obj(base[0])+' and the base edge '+obj(base[1])+', and denote them by '+math('v')+' and '+math('e')+'. For a target vertex '+math('p')+' and a target edge '+math('d')+' we have',
      eq('C(p) = { g ∈ G ∣ g(v) = p },'),
      eq('C(d) = { g ∈ G ∣ g(e) = d }.'),
      'We claim that '+math('p')+' lies on '+math('d')+' exactly when '+math('C(p) ∩ C(d) ≠ ∅')+'.')+
      section('From intersection to incidence',
      'Take '+math('t ∈ C(p) ∩ C(d)')+'. The same automorphism satisfies '+math('t(v) = p')+' and '+math('t(e) = d')+'. Since '+math('v')+' lies on '+math('e')+', its image '+math('p')+' lies on the image edge '+math('d')+'. This direction uses only preservation of incidence.')+
      section('From incidence to intersection',
      'Suppose '+math('p')+' lies on '+math('d')+'. By <b>incidence transitivity</b> there is a single '+math('t ∈ G')+' taking the incident pair '+math('(v, e)')+' to '+math('(p, d)')+'. Then '+math('t')+' belongs to both cosets. The identical argument applies to every other pair of types.')+
      section('The general construction',
      'Choose one base chamber, and take as elements the left cosets of the stabilizers of its elements, keeping their types. Transitivity on each type identifies these cosets with all the original elements. Transitivity on incident pairs of each pair of types gives precisely the original incidence relation. This is an isomorphism of incidence geometries.',
      'Flag transitivity suffices, since incident pairs are flags. For the cube even the 24 rotations reach every incident pair. Each pair has two completions, whose unique symmetries have opposite orientations. Only one is a rotation. Three cosets in the rotation group may therefore intersect pairwise without sharing a common element.'),
    ()=>section('Why one component gives one object',
      'Delete the edges of colour '+(t+1)+' ('+colors[t]+'). Only moves of this colour can change the '+noun[t]+'. Every chamber we can reach from '+triple(C())+' therefore contains '+obj(y)+'.',
      ['Conversely, three edges meet at '+obj(y)+', and each lies in two faces. Alternately changing the face and the edge takes us once around the vertex, visiting all six chambers.',
       'Conversely, '+obj(y)+' has two endpoints and lies in two faces. Changing the vertex and the face in turn visits all four combinations.',
       'Conversely, '+obj(y)+' has four edges, each with two endpoints. Alternately changing the vertex and the edge takes us around the boundary of the face, visiting all eight chambers.'][t],
      'Thus the connected component of the selected node is exactly the set of chambers containing '+obj(y)+'.')+
      section('Reading the coset from the component',
      'The chamber '+math('gC₀')+' contains '+obj(y)+' exactly when '+math('g')+' takes the base '+noun[t]+' '+obj(x)+' to '+obj(y)+'. Its component therefore has the elements of the left coset '+math('C('+tag(y)+')')+' as its labels.')+
      section('Three partitions of the same graph',
      '<table><thead><tr><th>Remove</th><th>Components</th><th>Object</th></tr></thead><tbody><tr><td>Red</td><td>8 hexagons</td><td>Vertex</td></tr><tr><td>Blue</td><td>12 squares</td><td>Edge</td></tr><tr><td>Green</td><td>6 octagons</td><td>Face</td></tr></tbody></table>',
      'Components from two different partitions intersect exactly when the corresponding objects occur together in a chamber, which is exactly incidence.')+
      section('Beyond the cube',
      'This component argument requires that the chambers through an object be connected by moves preserving it. In general, flag transitivity by itself does not give that connectivity. Also, if the chamber stabilizer is nontrivial, chambers are cosets of that stabilizer instead of individual symmetries.'),
    ()=>(s.partNo===0?section('Why the cycle gives the stabilizer',
      'Take two chambers on the cycle through '+obj(x)+'. A symmetry sending the first to the second sends the '+noun[t]+' of the first to the '+noun[t]+' of the second. Both are '+obj(x)+', so this symmetry belongs to '+math(stabName(x))+'.',
      'In particular, the node labelled '+math('g')+' lies on this cycle exactly when '+math('gC₀')+' contains '+obj(x)+', or equivalently when '+math('g')+' fixes '+obj(x)+'. Every node of the cycle thus corresponds to one element of the stabilizer, and every element occurs exactly once.'): '')+
      section('Why strict transitivity on chambers?',
      'The cube is <b>thin</b>. Each incident pair has exactly two completions. A type-preserving automorphism fixing the base chamber must therefore fix its unique neighbour of each type.',
      'The chamber graph is connected, so the argument propagates along every path. All chambers, hence all objects, are fixed. The action is free. This gives <b>at most one</b> symmetry between two chambers.',
      'To see that one always exists, order the three edges at the chosen vertex. Take the chamber edge first, the other edge in its face second and the edge leaving that face third. Match these three perpendicular directions to the corresponding ones at the target vertex. The resulting isometry carries the whole cube onto itself and sends one chamber to the other. Thus the full group acts <b>strictly transitively on chambers</b>.')+
      section('The three distinguished involutions',
      'For each type '+math('i')+', let '+math('rᵢ')+' be the unique symmetry sending the base chamber to its type-'+math('i')+' neighbour. It fixes the other two base objects and exchanges the two completions. Its square fixes the chamber and so is the identity.',
      'In our left action, the type-'+math('i')+' neighbour of '+math('gC₀')+' is '+math('g(rᵢC₀) = (grᵢ)C₀')+'. This is why the walk multiplies on the <b>right</b>. The symmetry exchanging these two chambers by left action is '+math('grᵢg<sup>−1</sup>')+'.')+
      section('Both inclusions for the '+noun[t],
      eq(H+' = ⟨'+gen(a[0])+', '+gen(a[1])+'⟩.'),
      'Both generators fix '+obj(x)+', so their subgroup lies in '+math(H)+'. Conversely, take '+math('h ∈ '+H)+'. Both the base chamber and '+math('hC₀')+' contain '+obj(x)+'. They are connected around the '+noun[t]+' by moves of the other two types. Let '+math('w')+' be the corresponding word.',
      'Then '+math('wC₀ = hC₀')+'. Strict transitivity gives '+math('w = h')+'. This proves the reverse inclusion. For a different object '+math('y = g(x)')+', its chamber set is '+math('gH<sub>x</sub>')+', while its stabilizer is '+math('gH<sub>x</sub>g<sup>−1</sup>')+'.')
  ];
  modal(titles[n]+' · Why it works',texts[n]());
}
function inspect(g){
  const f=Q[g],a=Q[image(g)].a;
  const early=s.step===2&&!s.partNo;
  const name=early?'<i>g</i>':sgn(g);
  const detail=s.step===2||s.step===3||s.step===5?CubeMotion.describe(g):null;
  const mini=(c,pre)=>'<svg viewBox="0 0 800 680" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
    paint({...s,c,step:0,partNo:1,flat:false,linksOn:false,labels:false,motion:detail&&pre==='img-'?g:null},detail&&pre==='img-'?CubeMotion.aim(g,c):[...aimAt(c),1],0,pre)+'</svg>';
  const xyz=O[f.a[0]].p.map((sign,i)=>(sign<0?'−':'')+'XYZ'[f.axes.indexOf(i)]).join(', ');
  const required=s.step===3?chosen():[];
  const table=types.map(t=>'<tr><td>'+obj(B()[t])+'</td><td>→</td><td>'+obj(a[t])+'</td>'+
    (required.length?'<td>'+(s.types.includes(t)?obj(s.pick[t])+(a[t]===s.pick[t]?' ✓':' ✕'):'—')+'</td>':'')+'</tr>').join('');
  modal(detail?((early?'g':'Symmetry '+(g+1))+' · '+detail.title):'Symmetry '+(g+1)+(g===0?' · Identity':f.det>0?' · Rotation':' · Reverses orientation'),
   '<div class="diagramrow"><div>'+mini(s.b,'ref-')+'Base chamber</div><div>'+mini(image(g),'img-')+'Image chamber</div></div>'+
   (detail?'<div class="guide-choice">'+guideSwitch('guides '+g)+'</div>':'')+
   note('Each view is turned towards its marked triangle. Compare the labels to follow the symmetry.')+
   '<table><thead><tr><th>Base</th><th></th><th>Image</th>'+(required.length?'<th>Target</th>':'')+'</tr></thead><tbody>'+table+'</tbody></table>'+
   (detail?note(detail.detail):'')+
   section('The actual transformation',eq(name+'(X, Y, Z) = ('+xyz+')'),
    'Take the centre as the origin and use vertices (±1, ±1, ±1). This symmetry sends '+obj(0)+' at (1, 1, 1) to '+obj(f.a[0])+' at ('+O[f.a[0]].p.join(', ')+').')+
   (s.step===3?'':btn('take '+g,'Select this image chamber','primary whole')));
}
function act(cmd){
  const [action,value]=cmd.split(' '),i=Number(value);
  if(action==='step'){step(i);return}
  if(action==='jump'){step(s.step,true,i);return}
  if(action==='walk'){clearMotion();setSpin(false);walk();return}
  if(action==='guides'){
    s.showGuides=!s.showGuides;
    controls();draw();
    if(value!==undefined){
      const top=$('dialog').scrollTop;
      inspect(i);
      $('dialog').scrollTop=top;
    }
    return;
  }
  if(action==='reference'){
    s.baseVisible=!s.baseVisible;
    controls();draw();return
  }
  const playing=!!timer;
  stop();
  if(playing)update();
  if(['proof','proof48','inspect','matrix'].includes(action))pauseMotion();
  if(action==='exampleLeg'||action==='repeatLeg'){showLeg(i,action==='repeatLeg');return}
  if(action==='proof'){proof();return}
  if(action==='proof48'){proof(2);return}
  if(action==='inspect'){inspect(i);return}
  if(action==='view'){
    clearMotion();
    if(s.step>=4)s.chambersFlat=!s.flat;
    setDrawing(!s.flat);update();reveal(false);return;
  }
  if(action==='labels'||action==='links'){
    if(action==='links')s.linksOn=!s.linksOn;
    else{s.labels=!s.labels;if(s.step>=4)s.chamberNumbers=s.labels}
    controls();draw();return
  }
  if(action==='mode'){
    s.showChamber=!!i;s.local=false;
    update(true);reveal(false);return
  }
  if(s.step===2||s.step===5)clearMotion();
  if(action==='local')s.local=!s.local;
  if(action==='neighbour'){
    if(s.step===5)s.flat=s.chambersFlat=false;
    selectChamber(moves[s.b][i]);
  }
  if(action==='rebuild'){
    s.cosetGraph=!!i;
    if(!s.flat)setDrawing(true);
  }
  if(action==='expand'||action==='collapse'){showOrbits(action==='expand');return}
  if(action==='lab'){
    s.lab=!s.lab;
    if(!s.lab){s.types=types.slice();s.pick=C().slice();syncTest()}
    update(true);setDrawing(true);return;
  }
  if(action==='matrix'){modal('The 48 symmetries',para('Colour marks the selected coset. Each number is one symmetry. Choose a number to see where it sends the base object.')+grid());return}

  if(action==='base'){s.b=s.c;s.g=0}
  if(action==='near')s.c=closest([focus(),i]);
  if(action==='object')changeObject(i);
  if(action==='type'){
    s.t=i;
    if(s.step===2&&s.partNo===1)s.c=s.b;
    if(s.step===5){s.cut=i;s.c=s.partNo?s.b:moves[s.b][i===0?1:0];s.history=shortWord(s.c)}
  }
  if(action==='flag')selectChamber(i);
  if(action==='link'){
    const ids=value.split('-').map(Number);
    if(s.step===2&&s.partNo===1){changeObject(ids[0]);update();reveal();return}
    if(s.step===3){
      s.types=ids.map(k=>O[k].t);
      ids.forEach(k=>s.pick[O[k].t]=k);syncTest();
    }else if(s.step<4){
      s.c=closest(ids);if(!ids.includes(focus()))s.t=O[ids[0]].t;
    }
  }
  if(action==='move'){if(s.step===1){s.showChamber=true;s.local=false}move(i)}
  if(action==='sym'){
    if($('dialog').open)$('dialog').close();
    if(s.step===3&&!matches().includes(i)){inspect(i);return}
    s.g=i;s.c=image(i);
    if(s.step===3)s.flat=false;
  }
  if(action==='take'){
    $('dialog').close();
    if(s.step===5&&!s.part.includes(image(i)))step(0);
    selectChamber(image(i));
  }
  if(action==='pair'){s.types=value.split('').map(Number);syncTest()}
  if(action==='group'){s.rot=!!i;syncTest()}
  if(action==='example'){
    if(value==='triple'){
      s.rot=true;s.types=types.slice();s.pick=Q[moves[s.b][0]].a.slice();
    }else{
      if(s.types.length===3)s.types=[0,1];
      const [u,v]=s.types;
      s.pick[v]=sets[v].find(k=>incident(s.pick[u],k)===(value==='yes'));
    }
    syncTest();
  }
  if(action==='other'){
    s.pick=Q[moves[closest(chosen())][i||0]].a.slice();syncTest();
  }
  if(action==='cut'){s.cut=i;if(i>=0)s.t=i}
  if(action==='chamber')selectChamber(image(i));
  if(action==='origin')selectChamber(s.b);
  if(s.step!==3)s.g=symmetry(s.c);
  const demonstrate=s.step===2&&['origin','neighbour','sym','take','move'].includes(action)||
    s.step===5&&canAnimate()&&(['neighbour','chamber','take'].includes(action)||!s.partNo&&action==='flag');
  update();
  if(demonstrate&&!s.g&&!blend)anim=null;
  else reveal(s.step>=4&&s.cut>=0&&['cut','type','object'].includes(action));
  if(demonstrate&&!reduce)chooseMotion(true);
}
$('chapters').innerHTML=titles.map((title,i)=>btn('step '+i,'<span>'+(i+1)+'</span>'+title,'','aria-label="'+title+'"')).join('');
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-do]');
  if(button&&!button.disabled)act(button.dataset.do);
});
$('lesson').onchange=e=>{if(e.target.matches('select[data-type]'))act('object '+e.target.value)};
$('info').onclick=$('theory').onclick=()=>act('proof');
$('dismiss').onclick=()=>$('dialog').close();
$('dialog').onclick=e=>{
  if(e.target!==$('dialog'))return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
};
$('advance').onclick=()=>s.partNo+1<stages[s.step].length?step(s.step,true,s.partNo+1):step((s.step+1)%titles.length);
$('prev').onclick=()=>s.expanded?act(s.lab?'lab':'collapse'):s.partNo?step(s.step,true,s.partNo-1):step(s.step-1,true,stages[s.step-1].length-1);
$('restart').onclick=()=>{
  stop();clearMotion();s=initial();cam=[34,24,1];blend=0;anim=null;
  location.hash='cube';update(true);
};
$('flat').onclick=()=>{if(!s.flat)act('view')};
$('solid').onclick=()=>{if(s.flat)act('view')};
$('find').onclick=()=>{stop();update();reveal(true)};
$('home').onclick=()=>{stop();update();if(s.step===2)reveal(true);else tween([34,24,1])};
$('spin').onclick=()=>{pauseWalk();pauseMotion();update();setSpin(!spin)};
function zoom(f){
  stop();anim=null;blend=0;cam[2]=clamp(cam[2]*f,.66,1.55);update();
}
$('in').onclick=()=>zoom(1.13);
$('out').onclick=()=>zoom(1/1.13);
function rotate(dx,dy){
  anim=null;blend=0;cam[0]-=dx;cam[1]=clamp(cam[1]+dy,-89,89);
  request();
}
const svg=$('figure');
let drag=null;
function actionAt(e){
  const el=e.target.closest('[data-obj],[data-flag],[data-link]');
  if(!el)return null;
  if(el.dataset.obj!==undefined)return 'object '+el.dataset.obj;
  if(el.dataset.flag!==undefined)return 'flag '+el.dataset.flag;
  return 'link '+el.dataset.link;
}
function cursorText(cmd){
  const [key,v]=cmd.split(' '),i=+v;
  if(key==='object'){
    if(s.step<2||s.step===2&&s.partNo<2)return fullName(i);
    if(s.step===3&&s.cosetGraph)return 'C('+tag(i)+') = {'+coset(i).map(n=>n+1).join(', ')+'}';
    return fullName(i)+' · '+coset(i).length+' '+(s.step===3&&s.rot?'rotations':'symmetries');
  }
  if(key==='link')return v.split('-').map(n=>tag(+n)).join(' and ')+' are incident';
  if(s.orbit)return Q[i].a.map(tag).join(' · ')+' · '+(s.orbit.has(i)?'Base orbit':'Other orbit');
  return 'Chamber '+(s.step<=2?'':symmetry(i)+1+' · ')+Q[i].a.map(tag).join(' · ');
}
svg.onpointerdown=e=>{
  if(e.button||drag||s.flat)return;
  stop();anim=null;blend=0;
  $('hover').hidden=true;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,cmd:actionAt(e),moved:false};
  svg.setPointerCapture(e.pointerId);
};
svg.onpointermove=e=>{
  if(!drag){
    const cmd=actionAt(e);
    $('hover').hidden=!cmd||spin||!!anim||!!flight||e.pointerType==='touch';
    if(cmd)$('hover').textContent=cursorText(cmd);
    return;
  }
  if(e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<4)return;
  drag.moved=true;svg.classList.add('dragging');
  drag.x=e.clientX;drag.y=e.clientY;rotate(dx*.45,dy*.45);
};
svg.onpointerleave=()=>{$('hover').hidden=true};
svg.onpointerup=svg.onpointercancel=svg.onlostpointercapture=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const cmd=!drag.moved&&e.type==='pointerup'&&drag.cmd;
  drag=null;svg.classList.remove('dragging');
  if(cmd)act(cmd);else update();
};
svg.onclick=e=>{
  if(!s.flat&&e.detail!==0)return;
  const cmd=actionAt(e);if(cmd)act(cmd);
};
const graph=$('graph');
graph.onclick=e=>{const cmd=actionAt(e);if(cmd)act(cmd)};
graph.onpointermove=svg.onpointermove;
graph.onpointerleave=svg.onpointerleave;
svg.addEventListener('wheel',e=>{
  if(s.flat||e.ctrlKey)return;
  e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-150,150)*.0014));
},{passive:false});
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||$('dialog').open||e.target.matches('select,input,textarea'))return;
  const k=e.key.toLowerCase();
  if(['1','2','3'].includes(k)&&s.step!==3)act('move '+(+k-1));
  else if(k==='f'&&!s.flat)$('find').click();
  else if(k.startsWith('arrow')&&!s.flat){
    stop();rotate(({arrowleft:-12,arrowright:12}[k]||0),({arrowup:12,arrowdown:-12}[k]||0));
  }else if(k==='?'&&s.step>=0)act('proof');
  else return;
  e.preventDefault();
});
// The orbit example is an optional aside. On return, keep the reader's
// original pair and the choice of cube or coset labels.
function showOrbits(open,hash=true){
  if(open===s.expanded)return;
  if(open){
    s.returnToGraph={types:s.types.slice(),pick:s.pick.slice(),c:s.c,g:s.g,linksOn:s.linksOn};
    s.types=types.slice();s.pick=Q[moves[s.b][0]].a.slice();s.linksOn=true;
  }else{
    Object.assign(s,s.returnToGraph);s.returnToGraph=null;
  }
  s.expanded=open;s.rot=open;s.lab=false;syncTest();
  update(true);setDrawing(true);
  if(hash)location.hash=open?orbitPath:'#intersections/3';
  if(window.innerWidth<=800)window.scrollTo({top:0,behavior:'instant'});
}
function readHash(){
  const [chapter,unit]=location.hash.slice(1).split('/');
  const optional=location.hash===orbitPath;
  const n=Math.max(0,paths.indexOf(chapter)),p=optional?2:clamp(parseInt(unit,10)||1,1,stages[n].length)-1;
  if(n!==s.step||p!==s.partNo)step(n,false,p);
  if(optional!==s.expanded)showOrbits(optional,false);
}
window.addEventListener('hashchange',readHash);
readHash();update(true);
})();
