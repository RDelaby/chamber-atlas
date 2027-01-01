(()=>{
'use strict';
const {objects:O,flags:Q,incident,moves,product,inverse,components}=Cube;
const {tag,paint,view,aimAt}=CubeDrawing;
const $=id=>document.getElementById(id);
const types=[0,1,2],noun=['vertex','edge','face'],cap=['Vertex','Edge','Face'],plural=['vertices','edges','faces'];
const letters=['v','e','f'],colors=['red','blue','green'];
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
  // Start Intersections on the cube. Keep the chosen view for the criterion
  // and open the flat graph for the comparison of the two incidence graphs.
  const keepPairView=n===3&&p===1&&previous===3&&oldUnit===0;
  const flat=n>=4?s.chambersFlat:s.cosetGraph||(keepPairView&&s.flat);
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
        textbtn('guide','Why does this symmetry exist and why is it unique?'));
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
      textbtn('guide','Read the proof in both directions'))+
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
      para('This last implication uses <b>strict transitivity on chambers</b>.')+textbtn('guide','Where do thinness and connectivity enter?'))+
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
// The example uses its own clock and camera. Closing the guide leaves the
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
    (last?btn('guide','Back to guide','primary'):btn('exampleLeg '+(index+1),'Next step '+icon('next'),'primary'))+'</div>'+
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
// Each guide reads the current example. Its pages never move the main cube
// or change the reader's choice of base, pair, coset or component.
const guidePage=(title,...body)=>[title,body.join('')];
const strip=ids=>'<div class="guide-strip">'+ids.map(i=>obj(i,true)).join('')+'</div>';
const tagSet=gs=>gs.length?'{'+gs.map(sgn).join(', ')+'}':'∅';
function guideTriangle(c){
  const ids=Q[c].a;
  const figure=paint({step:0,partNo:1,b:s.b,c,labels:false,linksOn:false},[...aimAt(c),1],0,'read-');
  const nodes=ids.map((o,i)=>{
    const [x,y]=[[38,124],[120,30],[202,124]][i];
    return '<g class="'+letters[i]+'"><circle cx="'+x+'" cy="'+y+'" r="24" fill="var(--type)" stroke="white" stroke-width="3"/>'+
      '<text x="'+x+'" y="'+(y+6)+'" text-anchor="middle" fill="white" font-size="18" font-weight="700">'+tag(o)+'</text></g>';
  }).join('');
  return '<div class="guide-picture" aria-hidden="true" inert>'+
    '<svg viewBox="0 0 800 680" stroke-linejoin="round" stroke-linecap="round">'+figure+'</svg>'+icon('next')+
    '<svg viewBox="0 0 240 158"><path d="M38 124 120 30 202 124Z" fill="#ffdb71" stroke="#304b76" stroke-width="4"/>'+nodes+'</svg></div>';
}
function guideCycle(c,t){
  const order=walkFrom(c,t),n=order.length;
  const points=order.map((_,i)=>[120+91*Math.sin(2*Math.PI*i/n),120-91*Math.cos(2*Math.PI*i/n)]);
  const edges=order.map((a,i)=>{
    const j=(i+1)%n,k=moves[a].indexOf(order[j]);
    return '<line class="'+letters[k]+'" x1="'+points[i][0]+'" y1="'+points[i][1]+'" x2="'+points[j][0]+'" y2="'+points[j][1]+'" stroke="var(--type)" stroke-width="6"/>';
  });
  const nodes=order.map((a,i)=>{
    const [x,y]=points[i],selected=a===s.c;
    return '<circle cx="'+x+'" cy="'+y+'" r="19" fill="'+(selected?'#ffd35b':'#233c64')+'" stroke="white" stroke-width="2"/>'+
      '<text x="'+x+'" y="'+(y+6)+'" fill="'+(selected?'#172749':'white')+'">'+(symmetry(a)+1)+'</text>';
  });
  return '<svg class="guide-cycle" viewBox="0 0 240 240" text-anchor="middle" role="img" aria-label="Cycle through '+tag(Q[c].a[t])+'. Chambers '+order.map(a=>symmetry(a)+1).join(', ')+'.">'+
    edges.join('')+nodes.join('')+'<text x="120" y="127" class="'+letters[t]+'" fill="var(--type)" font-size="22">'+tag(Q[c].a[t])+'</text></svg>';
}
function cubeGuide(){
  const [v,e,f]=C(),x=focus(),t=s.t;
  if(!s.partNo){
    const neighbour=C()[(t+1)%3];
    const other=sets[O[neighbour].t].find(i=>!incident(x,i));
    const near=O.filter(o=>incident(x,o.id)).map(o=>o.id);
    return [
      guidePage('What do we want to reconstruct?',
        para('We know which vertices lie on which edges and faces because we can see the cube. Could we recover the same information from its symmetries alone?'),
        para('Start with the selected '+noun[t]+' '+obj(x)+'. We need a way to name it using symmetries, and a way to recognise which elements are incident with it.')),
      guidePage('Which elements meet '+tag(x)+'?',
        para(['The edge '+obj(neighbour)+' has '+obj(x)+' as an endpoint. The edge '+obj(other)+' does not.',
          'The face '+obj(neighbour)+' contains '+obj(x)+'. The face '+obj(other)+' does not.',
          'The vertex '+obj(neighbour)+' lies on '+obj(x)+'. The vertex '+obj(other)+' does not.'][t]),
        para('Here are all the elements incident with '+obj(x)+'.'),
        ...types.filter(k=>k!==t).map(k=>strip(near.filter(i=>O[i].t===k)))),
      guidePage('What does the incidence graph record?',
        para('Give each vertex, edge and face a node of its own. Join the node for '+obj(x)+' to each of its '+near.length+' neighbours. Doing this for every element gives the <b>incidence graph</b>.'),
        para('We will give each node a second name, a set of symmetries called a <b>coset</b>. To choose these sets, we first need a reference vertex, edge and face.'))
    ];
  }
  return [
    guidePage('Which three elements form a chamber?',
      para('Look at '+triple(C())+'. The vertex is an endpoint of the edge, and the face contains both.'),
      guideTriangle(s.c),
      para('A set of pairwise incident elements is a <b>flag</b>. Here we have one of every type, so the flag is maximal. We call it a <b>chamber</b>.')),
    guidePage('What can we change?',
      para('Keep '+obj(v)+' and '+obj(e)+' fixed. Exactly two faces contain '+obj(e)+'. The two chambers below differ only in their face.'),
      strip([v,e,f]),strip(Q[moves[s.c][2]].a),
      para('The <b>Face</b> move takes us from one to the other. Applying it again brings us back.')),
    guidePage('Which chamber is our reference?',
      chamberRows('Selected',C()),
      para('We will describe a symmetry by asking where it sends the vertex, edge and face of the <b>base chamber</b>.'),
      para(s.b===s.c?'The selected chamber is already our base. To choose another, change one element and select <b>Use this chamber as the base</b>.':'Choose <b>Use this chamber as the base</b> to make the second row our reference. Otherwise we keep the first row.'))
  ];
}
function incidenceGuide(){
  const t=s.t,y=focus(),near=O.filter(o=>incident(y,o.id)).map(o=>o.id);
  const a=types.filter(k=>k!==t),[v,e,f]=C();
  const triangle=guidePage('Where is the chamber in the graph?',
    para('Consider the chamber '+triple(C())+'. Each of its three pairs is incident, so its nodes form a triangle.'),
    guideTriangle(s.c),
    para('Conversely, adjacent nodes have different colours. A triangle must therefore contain one node of each type, and its three sides give the three incidences. Even the outer triangle represents a chamber.'));
  const neighbours=guidePage('Which nodes are adjacent to '+tag(y)+'?',
    para('The node for '+obj(y)+' has '+near.length+' neighbours. They represent exactly the elements incident with this '+noun[t]+'.'),
    ...a.map(k=>strip(near.filter(i=>O[i].t===k))),
    para('For example, the vertex '+obj(v)+' lies on '+obj(f)+'. Their nodes are joined directly, even though we can also go from one to the other via '+obj(e)+'.'));
  if(!s.partNo)return [
    guidePage('What does a node represent?',
      para(['Find the vertex '+obj(v)+' on the cube. It becomes a red node. The edge '+obj(e)+' through it becomes a blue node, and the other endpoint becomes another red node.',
        'Find '+obj(e)+' on the cube. The whole edge becomes one blue node. Its two endpoints become two separate red nodes.',
        'Find the face '+obj(f)+' on the cube. It becomes one green node. On its boundary, '+obj(e)+' gives a blue node and its endpoints give two red nodes.'][t]),
      strip([O[e].vs[0],e,O[e].vs[1]]),
      para('The same rule applies to every element. We get 8 red nodes, 12 blue nodes and 6 green nodes, giving 26 in all.')),
    triangle,
    guidePage('How many chambers are there?',
      para('Start with '+obj(e)+'. Choose either of its two endpoints and either of the two faces containing it. These choices give four chambers containing this edge.'),
      eq('12 × 2 × 2 = 48'),
      para('Each chamber contains just one edge of the cube. Counting this way gives every chamber exactly once.'))
  ];
  return [s.showChamber?triangle:neighbours,s.showChamber?neighbours:triangle,
    guidePage('Which incidences must we recover?',
      para('Count each pair of types separately. Each edge has two endpoints and lies in two faces. Each face has four vertices.'),
      '<table><thead><tr><th>Types</th><th>Incident pairs</th></tr></thead><tbody><tr><td>Vertex and edge</td><td>12 × 2 = 24</td></tr><tr><td>Edge and face</td><td>12 × 2 = 24</td></tr><tr><td>Vertex and face</td><td>6 × 4 = 24</td></tr></tbody></table>',
      para('The 72 pairs give the edges of the incidence graph. Our aim is to recover all of them using the symmetry group.'))];
}
function cosetGuide(){
  const t=s.t,x=B()[t],y=focus(),g=symmetry(s.c),H=stabilizer(t);
  const h=s.partNo===1&&g!==0&&H.includes(g)?g:H.find(i=>i!==0),other=product(g,h);
  if(s.partNo===0)return [
    guidePage('How can we match two chambers?',
      chamberRows('Target',C()),
      para('Choose a path of edges to the target vertex. For each edge, take a face containing it. A quarter-turn about the line through the centres of this face and its opposite takes the vertex along the edge.'),
      para('A turn of '+math('2π/3')+' about the body diagonal through that vertex cycles the three edges there. Once the edge matches, a reflection in the plane through the edge and the cube’s centre exchanges its two faces if needed.'),
      btn('exampleLeg 0','Animate this construction','primary whole')),
    guidePage('Could two symmetries give the same image?',
      para('Suppose two automorphisms give the same image. Following one by the inverse of the other fixes the base chamber '+triple(B())+'. What else would it fix?'),
      para('At '+obj(B()[0])+', the chosen edge is fixed. So are the other edge of the chosen face at that vertex and the only remaining edge. The three neighbouring vertices are therefore fixed.'),
      para('Each pair of neighbours has just one other common neighbour. This fixes three more vertices, leaving only one. All eight vertices are fixed, so every edge and face is fixed too. The two automorphisms coincide.')),
    guidePage('What follows for incident pairs?',
      para('Exactly one symmetry takes the base chamber to each chamber. This is <b>strict transitivity on chambers</b>. With 48 chambers, we have 48 automorphisms.'),
      para('Now take two incident pairs of the same types. Complete each pair to a chamber. A symmetry sending the first chamber to the second sends the first pair to the second as well.'),
      para('This is the <b>incidence transitivity</b> we will use to reconstruct the graph.'))
  ];
  if(s.partNo===1)return [
    guidePage('Which symmetries fix '+tag(x)+'?',
      para('Compare these two chambers. The symmetry '+math(sgn(h))+' changes the chamber while keeping the '+noun[t]+' '+obj(x)+' fixed.'),
      comparison(h,true),
      para(['The edges and faces through the vertex may still move.','The edge is preserved as a whole. A symmetry fixing it may exchange its endpoints.','The face is preserved as a whole. Its corners may move.'][t])),
    guidePage('Why do these symmetries form a subgroup?',
      para('The identity fixes '+obj(x)+'. Two symmetries that fix it still fix it when composed, and undoing either symmetry also fixes it.'),
      eq('H = '+stabName(x)+' = '+tagSet(H)),
      para('This subgroup is the <b>stabilizer</b> of '+obj(x)+'. Each of its '+H.length+' elements takes the base chamber to a chamber containing '+obj(x)+'.')),
    guidePage('How do we reach a different '+noun[t]+'?',
      para('Suppose a symmetry '+math('a')+' takes '+obj(x)+' to another '+noun[t]+'. First apply any element of '+math('H')+', then apply '+math('a')+'. Where does '+obj(x)+' end up?'),
      eq('(ah)('+tag(x)+') = a('+tag(x)+') &nbsp; for every h ∈ H'),
      para('The first move leaves '+obj(x)+' in place. All these products therefore give the same target. On the next slide we check that they give every symmetry with this target.'))
  ];
  return [
    guidePage('Which symmetries represent '+tag(y)+'?',
      para('We keep track of the image of the base '+noun[t]+' '+obj(x)+'. For example, '+math(sgn(g))+' and '+math(sgn(other))+' both send it to '+obj(y)+'. Compare the two image chambers.'),
      '<div class="mapping">'+[g,other].map(j=>'<span class="mapping-label">Image under '+math(sgn(j))+'</span>'+Q[image(j)].a.map(i=>obj(i,true)).join('')).join('')+'</div>',
      para('They agree on '+obj(x)+', even though the other entries need not agree. We collect all such symmetries in '+math('C('+tag(y)+')')+'.')),
    guidePage('How do we obtain the whole coset?',
      para('Write '+math('a = '+sgn(g))+' and '+math('H = '+stabName(x))+'. Read products from right to left. First apply '+math('h ∈ H')+', then '+math('a')+'. This still sends '+obj(x)+' to '+obj(y)+'.'),
      para('Conversely, suppose '+math('g')+' also sends '+obj(x)+' to '+obj(y)+'. Applying '+math('a<sup>−1</sup>')+' afterwards takes us back to '+obj(x)+'. Thus '+math('a<sup>−1</sup>g ∈ H')+', so '+math('g = a(a<sup>−1</sup>g) ∈ aH')+'.'),
      eq('C('+tag(y)+') = {g ∈ G ∣ g('+tag(x)+') = '+tag(y)+'} = aH'),
      eq('aH = '+tagSet(coset(y)))),
    guidePage('How many distinct cosets do we get?',
      para('The target alone determines the coset. Choosing another representative gives the same set. Different targets of the same type give disjoint sets. Every target occurs because we can reach every chamber.'),
      '<table><thead><tr><th>Type</th><th>Cosets</th><th>Size of each</th></tr></thead><tbody><tr><td>Vertex</td><td>8</td><td>6</td></tr><tr><td>Edge</td><td>12</td><td>4</td></tr><tr><td>Face</td><td>6</td><td>8</td></tr></tbody></table>',
      para('We can now label all 26 nodes by their typed cosets. If we apply a symmetry '+math('t')+', the node '+math('aH')+' becomes '+math('taH')+', just as its element becomes '+math('t(a('+tag(x)+'))')+'.'))
  ];
}
function intersectionGuide(){
  const ids=chosen(),good=matches(),pair=ids.length===2,valid=incidentSet(ids);
  const groupName=s.rot?'rotation':'symmetry';
  const display=()=>'<div class="guide-lists">'+ids.map(i=>'<div class="guide-set">'+obj(i,true)+'<div>'+
    coset(i).map(g=>'<span'+(good.includes(g)?' class="shared"':'')+'>'+sgn(g)+'</span>').join('')+'</div></div>').join('')+'</div>';
  if(!pair){
    const pairs=[[0,1],[0,2],[1,2]].map(ab=>ab.map(i=>ids[i]));
    const missing=pairs.find(ab=>!transport(ab).length);
    return [
      guidePage('Do the three elements form a chamber?',
        para('First check the three pairs in '+triple(ids)+'. We are using '+(s.rot?'the 24 rotations':'all 48 symmetries')+'.'),
        ...pairs.map(ab=>eq(intersectionName(ab)+' = '+tagSet(transport(ab)))),
        para(missing?'The cosets for '+obj(missing[0])+' and '+obj(missing[1])+' are disjoint. These two elements are not incident, so the triple cannot be a chamber.':'Each pair has a common '+groupName+'. The three elements are pairwise incident and therefore form a chamber.')),
      guidePage('Can we match all three elements at once?',
        para('Now ask for one '+groupName+' sending the base chamber '+triple(B())+' to '+triple(ids)+'. It must occur in all three cosets.'),
        eq(intersectionName(ids)+' = '+tagSet(good)),
        para(!valid?'A disjoint pair already rules this out.':good.length?'The same '+groupName+' '+math(sgn(good[0]))+' matches all three entries.': 'Each side of this triangle requires a different rotation. The unique symmetry taking the base chamber to this one reverses orientation.')),
      guidePage('Which information does the graph need?',
        para('The graph records incident pairs. To see why rotations suffice, complete a given target pair to a chamber in each of the two possible ways. The two symmetries taking the base chamber to these completions differ by a reflection, so exactly one is a rotation.'),
        para('There are 24 rotations and each takes the base chamber to a different chamber. The 48 chambers therefore split into two orbits of 24. The graph still contains every triangle.'))
    ];
  }
  const [a,d]=ids,[u,v]=s.types.map(t=>B()[t]);
  const fromIntersection=guidePage('What does a common '+groupName+' tell us?',
    para('Suppose '+math('g')+' belongs to both cosets. Then it satisfies both conditions at once.'),
    eq('g('+tag(u)+') = '+tag(a)+' &nbsp; and &nbsp; g('+tag(v)+') = '+tag(d)),
    para('The base elements '+obj(u)+' and '+obj(v)+' are incident. Since a symmetry preserves incidence, their images must also be incident.'),
    para(good.length?'Here '+math(sgn(good.includes(s.g)?s.g:good[0]))+' gives such a '+groupName+'.':'Our two targets are not incident. No '+groupName+' can therefore satisfy both conditions.'));
  const fromIncidence=guidePage('Why does every incident pair occur?',
    para('Suppose the two target elements are incident. The base pair has the same two types. By <b>incidence transitivity</b>, a single '+groupName+' sends the base pair to the target pair.'),
    para('It belongs to both cosets, so their intersection is nonempty. This argument works for each pair of types.'),
    box(para('We can now recover the incidence graph. Replace each element by its typed coset and join two nodes of different types exactly when the cosets intersect.'),true));
  const read=guidePage('Which '+(s.rot?'rotations':'symmetries')+' occur in both lists?',
    para('The first list contains the '+(s.rot?'rotations':'symmetries')+' that send '+obj(u)+' to '+obj(a)+'. The second contains those that send '+obj(v)+' to '+obj(d)+'. Look for the same entry in both.'),
    display(),eq(intersectionName(ids)+' = '+tagSet(good)),
    para(good.length?'The common '+(good.length===1?'entry is':'entries are')+' marked in gold.':'There is no common entry. Although each target can be reached separately, they cannot be reached together.'));
  if(s.partNo===2&&!s.expanded)return [fromIntersection,fromIncidence,
    guidePage('What have we reconstructed?',
      para('Each node of the original graph has a unique coset of its type. We have checked both directions, so this correspondence preserves every adjacency and every nonadjacency. The geometries are <b>isomorphic</b>.'),
      para('Switch between <b>Cube elements</b> and <b>Cosets</b>. Only the names of the nodes change.'),
      para('Incidence transitivity is enough for this reconstruction. The optional example asks a separate question. Can the group also send one entire chamber to another?'))];
  return [read,fromIntersection,fromIncidence];
}
function chamberGuide(){
  const t=s.cut<0?0:s.cut,c=s.c,y=C()[t],x=B()[t],n=partAt(c,t).length;
  if(!s.partNo){
    const next=moves[c][0];
    return [
      guidePage('What does a chamber node represent?',
        para('Start with the three nodes '+triple(C())+' in the incidence graph. Their triangle represents one chamber.'),
        guideTriangle(c),
        para('In the chamber graph this entire triangle gives a <b>single node</b>. We do the same for all 48 chambers.')),
      guidePage('When do we join two chambers?',
        strip(C()),strip(Q[next].a),
        para('These two chambers share their edge and face. Only the vertex changes, so their nodes are joined by a red edge.'),
        para('Changing only the edge gives a blue adjacency. Changing only the face gives a green one. These three adjacency relations define the chamber system.')),
      guidePage('What does the number on a node mean?',
        comparison(symmetry(c),true),
        para('By strict transitivity there is a unique symmetry taking the first chamber to the second. Its number, '+(symmetry(c)+1)+', labels the selected node.'),
        para('Try a move and compare the two chamber labels. The number changes, but two of the three elements stay the same.'))
    ];
  }
  return [
    guidePage('How can we keep '+tag(y)+' fixed?',
      para('Start at chamber '+(symmetry(c)+1)+', which contains '+triple(C())+'. Only a '+colors[t]+' move can change the '+noun[t]+'.'),
      para('Remove the '+colors[t]+' edges. Each remaining path starting here stays among chambers containing '+obj(y)+'. Can we reach all of them?')),
    guidePage('Which chambers remain connected?',
      guideCycle(c,t),
      para(['Three edges meet at '+obj(y)+', each in two faces. Alternately changing the face and the edge visits all six chambers around this vertex.',
        'There are two endpoints and two faces at '+obj(y)+'. Changing the vertex and face in turn visits all four combinations.',
        'Each of the four edges of '+obj(y)+' has two endpoints. Changing the vertex and edge in turn takes us through all eight chambers around the face.'][t]),
      para('The whole connected component therefore represents one '+noun[t]+'. There are '+parts[t].length+' such components, each with '+n+' chambers.')),
    guidePage('How do the cosets reappear?',
      para('A chamber '+math('gC₀')+' contains '+obj(y)+' exactly when '+math('g')+' sends '+obj(x)+' to '+obj(y)+'. Reading the numbers on this cycle as symmetries gives'),
      eq('C('+tag(y)+') = '+tagSet(coset(y))),
      para('Two components of different types share a node exactly when their elements occur in a common chamber. This is the coset intersection criterion again.'),
      note('The argument uses the connectivity of the chambers through each object. In a general geometry, flag transitivity alone does not ensure this connectivity.'))
  ];
}
function stabilizerGuide(){
  const t=s.cut,x=B()[t],[i,j]=types.filter(k=>k!==t);
  const H=math(stabName(x)),rij=gen(i)+', '+gen(j);
  const word=s.history.length?s.history.map(gen).join(' '):'1';
  const cycle=guidePage('What do the chambers on this cycle share?',
    guideCycle(s.b,t),
    para('Every chamber on the cycle contains '+obj(x)+'. A symmetry carrying one of them to another must fix '+obj(x)+', since it is the '+noun[t]+' in both chambers.'),
    para('Conversely, a symmetry fixing '+obj(x)+' sends the base chamber to a chamber on this cycle. Its labels therefore give precisely '+H+'.'));
  const two=guidePage('Which two moves stay on the cycle?',
    para('From the base chamber we may change the '+noun[i]+' or the '+noun[j]+'. Each choice leaves '+obj(x)+' fixed.'),
    strip(B()),
    ...[i,j].map(k=>eq(gen(k)+' = '+sgn(symmetry(moves[s.b][k]))+' &nbsp; &nbsp; '+tag(B()[k])+' → '+tag(Q[moves[s.b][k]].a[k]))),
    para('Each reflection exchanges the base chamber with its neighbour. Applying it twice brings us back. By strict transitivity its square is the identity. These reflections are <b>involutions</b>.'));
  const path=guidePage('How do we read a path as a product?',
    para('At the base chamber '+math('C₀')+' the '+colors[i]+' move takes us to '+math(gen(i)+'C₀')+'. Apply '+math('g')+' to both ends of this edge. The new edge has the same colour.'),
    eq('gC₀ &nbsp; → &nbsp; g('+gen(i)+'C₀) = (g'+gen(i)+')C₀'),
    para('We therefore append the next generator on the <b>right</b>. The same argument applies to the other colour.'),
    box(para('The selected node is '+(symmetry(s.c)+1)+'. '+(s.history.length?'The path from the base gives the product below.':'We are at the base chamber, so the empty path gives the identity.'))+eq(word+' = '+sgn(symmetry(s.c)))));
  const generation=guidePage('Why do these reflections generate the stabilizer?',
    para('Both reflections fix '+obj(x)+', so every product of them belongs to '+H+'.'),
    para('Now take any '+math('h ∈ '+stabName(x))+'. Its image chamber '+math('hC₀')+' contains '+obj(x)+'. The cycle connects it to the base chamber by moves of the other two colours. Their product '+math('w')+' reaches that same chamber.'),
    eq('wC₀ = hC₀ &nbsp; ⇒ &nbsp; w = h'),
    para('The implication uses uniqueness. Every element of the stabilizer is therefore a product of the two reflections.'),
    eq(stabName(x)+' = ⟨'+rij+'⟩'),
    note('For another '+noun[t]+' '+math('y = g('+tag(x)+')')+', write '+math('H = '+stabName(x))+'. The chambers through '+math('y')+' have labels in '+math('gH')+'. The symmetries fixing '+math('y')+' form '+math('gHg<sup>−1</sup>')+'.'));
  if(!s.partNo)return [cycle,two,path];
  if(s.partNo===1)return [path,cycle,generation];
  return [
    guidePage('Where do we use thinness?',
      para('Keep two elements of the base chamber '+triple(B())+' fixed. There are exactly two ways to complete the pair to a chamber. This is <b>thinness</b>.'),
      para('A type-preserving automorphism fixing the base chamber must also fix its unique neighbour of each colour. The same argument applies at every chamber it fixes.')),
    guidePage('Where do we use connectivity?',
      para('The entire chamber graph is connected. Starting at the base chamber, the preceding argument fixes every chamber, hence every element. Only the identity can do this.'),
      para('This proves uniqueness. Existence comes from matching the vertex, edge and face of two chambers in turn. Together these give strict transitivity.'),
      para('We also need a more specific fact. The chambers containing '+obj(x)+' are connected even after we remove the '+colors[t]+' edges. We saw this by tracing the cycle.')),
    generation
  ];
}
const guides=[cubeGuide,incidenceGuide,cosetGuide,intersectionGuide,chamberGuide,stabilizerGuide];
function guide(index=0){
  const pages=guides[s.step](),[title,body]=pages[index];
  const topic=s.expanded?(s.lab?'Individual cosets':'Chamber orbits'):titles[s.step];
  const progress='<div class="lesson-title"><span class="kicker">'+topic+' &nbsp; / &nbsp; '+(index+1)+' of '+pages.length+'</span>'+
    '<span class="guide-meter" aria-hidden="true">'+pages.map((_,i)=>'<i'+(i<=index?' class="filled"':'')+'></i>').join('')+'</span></div>';
  const before=btn('guide '+Math.max(0,index-1),'Previous','',index===0?'disabled':'');
  const after=index+1===pages.length?btn('finishGuide','Back to lesson','primary'):btn('guide '+(index+1),'Next '+icon('next'),'primary');
  modal(title,'<div class="step-guide">'+progress+body+row(before,after)+'</div>');
  $('modalHeading').focus({preventScroll:true});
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
  if(['guide','inspect','matrix'].includes(action))pauseMotion();
  if(action==='exampleLeg'||action==='repeatLeg'){showLeg(i,action==='repeatLeg');return}
  if(action==='guide'){guide(value===undefined?0:i);return}
  if(action==='finishGuide'){$('dialog').close();return}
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
$('info').onclick=$('theory').onclick=()=>act('guide');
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
  }else if(k==='?'&&s.step>=0)act('guide');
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
  if($('dialog').open&&(n!==s.step||p!==s.partNo||optional!==s.expanded))$('dialog').close();
  if(n!==s.step||p!==s.partNo)step(n,false,p);
  if(optional!==s.expanded)showOrbits(optional,false);
}
window.addEventListener('hashchange',readHash);
readHash();update(true);
})();
