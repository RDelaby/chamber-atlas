(()=>{
'use strict';
const {objects:O,flags:Q,links,incident,moves,product,inverse,components}=Cube;
const {tag,paint,view,aimAt}=CubeDrawing;
const $=id=>document.getElementById(id);
const types=[0,1,2],noun=['vertex','edge','face'],cap=['Vertex','Edge','Face'],plural=['vertices','edges','faces'];
const letters=['v','e','f'],sym=['x','e','F'],colors=['red','blue','green'];
const sets=types.map(t=>O.filter(o=>o.t===t).map(o=>o.id));
const parts=types.map(components);
const titles=['Cube','Incidence','Cosets','Intersections','Chambers','Stabilizers'];
const paths=['cube','incidence','cosets','intersections','chambers','stabilizers'];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
const btn=(action,text,cls='',attrs='')=>'<button data-do="'+action+'" class="'+cls+'" '+attrs+'>'+text+'</button>';
const press=v=>'aria-pressed="'+!!v+'"';
const tabs=(action,items,current)=>'<div class="tabs">'+items.map(([id,text])=>btn(action+' '+id,text,'',press(id===current))).join('')+'</div>';
const sgn=n=>'<i>g</i><sub>'+(n+1)+'</sub>';
const gen=t=>'<i>r</i><sub>'+(t+1)+'</sub>';
const sub=t=>'<i>H</i><sub>'+sym[t]+'</sub>';
const math=v=>'<span class="math">'+v+'</span>';
const eq=v=>'<div class="eq">'+v+'</div>';
const obj=(i,chip=false)=>'<span class="'+(chip?'chip':'paint')+' '+letters[O[i].t]+'">'+O[i].name[0]+'<sub>'+O[i].number+'</sub></span>';
const fullName=i=>cap[O[i].t]+' '+tag(i);
const triple=a=>a.map(i=>obj(i)).join(' · ');
const seq=ids=>'{'+ids.map(sgn).join(', ')+'}';
const row=(a,b)=>'<div class="row">'+a+b+'</div>';
const block=(title,body)=>'<div class="block">'+(title?'<h3>'+title+'</h3>':'')+body+'</div>';
const para=(v,cls='')=>'<p class="'+cls+'">'+v+'</p>';
const note=v=>para(v,'small');
const box=(v,on=false)=>'<div class="callout'+(on?' gold':'')+'">'+v+'</div>';
const textbtn=(a,t)=>btn(a,t,'textbutton');
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function initial(){
  return {step:0,partNo:0,expanded:false,cosetGraph:false,b:0,c:0,t:0,types:[0,1],pick:Q[0].a.slice(),rot:false,cut:-1,g:0,part:[],
    flat:false,linksOn:false,labels:false,local:false,history:[]};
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
  ['Nodes','Links'],
  ['Symmetries','Stabilizer','Left coset'],
  ['Test a pair','All links'],
  ['Chamber graph','Components'],
  ['Involutions','Walk','Proof']
];
function step(n,hash=true,p=0){
  stop();
  const previous=s.step,oldUnit=s.partNo;
  if(previous===n&&p===oldUnit&&hash){update();return}
  s.step=n;s.partNo=p;s.expanded=false;s.local=false;s.cut=-1;s.history=[];
  s.rot=false;s.linksOn=n>=3||n===1&&p===1;s.labels=n>0&&n<4;
  s.cosetGraph=n===3&&p===1;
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
    if(p===0||previous!==5)s.c=s.b;
    if(previous!==5&&s.t!==0)s.t=0;
    s.cut=s.t;
    if(!partAt(s.b,s.cut).includes(s.c))s.c=s.b;
    s.history=shortWord(s.c);
  }
  if(n!==3)s.g=symmetry(s.c);
  const targetHash='#'+paths[n]+(p?'/'+(p+1):'');
  if(hash&&location.hash!==targetHash)location.hash=targetHash;
  let flat=n>=3||n===2&&p===2;
  if(n===4&&p===0)flat=false;
  if(n===1&&p===1)flat=true;
  s.flat=flat;
  if((n>=4)!==(previous>=4))blend=Number(flat);
  update(true);
  setDrawing(s.flat);
  if(!s.flat)reveal(false);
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
    const hints=['A vertex is a corner. Three edges meet at this one.','An edge joins two vertices. Here its endpoints are '+O[i].vs.slice(0,2).map(j=>obj(j)).join(' and ')+'.','A face is a square bounded by four edges. Its corners are '+O[i].vs.map(j=>obj(j)).join(', ')+'.'];
    return head('Explore the cube','Drag the cube to turn it. Select a corner, an edge or a face. These are the three types of objects in our geometry.')+
      '<div class="typecards">'+types.map(k=>btn('type '+k,'<i class="dot"></i><strong>'+sets[k].length+' '+plural[k]+'</strong>',letters[k],press(k===t))).join('')+'</div>'+
      box('<div class="row"><h3>'+cap[t]+' '+obj(i)+'</h3>'+btn('object '+sets[t][(sets[t].indexOf(i)+1)%sets[t].length],'Next '+noun[t]+' →','textbutton')+'</div>'+para(hints[t]))+
      block('When are two objects incident?',para('When one lies on the other. A corner lies on an edge, an edge lies on a face, and a corner can also lie on a face.'));
  }
  return head('Pick a chamber','A vertex on an edge, together with a face containing that edge, gives three pairwise incident objects. This triple is a <b>chamber</b>. Follow the gold triangle.')+
    block('Choose its three objects',choose(types,C())+
    note('The other menus adjust to keep all three incident. Try changing just one object using the buttons.')+moveButtons())+
    block('Choose a reference',para('Use one chamber as the starting point for all comparisons. We call it the <b>base chamber</b> and write it as '+math('(x, e, F)')+'.')+
    row('<b>Base chamber</b>',triple(B()))+
    btn('base',s.c===s.b?'This is the base chamber':'Use this chamber as the base','whole',s.c===s.b?'disabled':''));
}
function incidenceLesson(){
  const i=focus(),t=s.t,near=O.filter(o=>incident(i,o.id));
  const others=types.filter(k=>k!==t);
  if(!s.partNo)return head('One node per object','Keep each vertex in place. Put a blue node at the midpoint of each edge and a green node at the centre of each face.')+
    block('Follow the colours',objectTabs(t)+choose([t],C())+
    para('The node '+obj(i)+' represents the entire '+noun[t]+'. Turn the cube to find the nodes on the back.'))+
    box('<h3>8 + 12 + 6 = 26 nodes</h3>'+para('The cube has eight corners, but the incidence graph needs a node for every object of every type.'));
  return head('Connect incident objects','Join two nodes when the corresponding objects are incident. Even a vertex and a face get a direct link. Each chamber becomes a triangle.')+
    block('Inspect a neighbourhood',objectTabs(t)+choose([t],C())+
    row('<b>'+obj(i)+' has '+near.length+' neighbours</b>',textbtn('local',s.local?'Show all links':'Isolate its links'))+
    others.map(k=>'<div class="chips">'+near.filter(o=>o.t===k).map(o=>objectBtn(o.id,'near',C().includes(o.id))).join('')+'</div>').join('')+
    note('Pick a neighbour. The two outlined neighbours complete the gold chamber.'))+
    box('<h3>72 links</h3>'+para('There are 24 vertex–edge, 24 vertex–face and 24 edge–face pairs. The outer triangle counts as a chamber too.'))+
    btn('view',s.flat?'See the links on the cube':'Flatten the graph','whole');
}
function cosetLesson(){
  const t=s.t,x=B()[t],y=focus(),H=stabilizer(t),Y=coset(y),g=symmetry(s.c);
  const next=sets[t][(sets[t].indexOf(y)+1)%sets[t].length];
  if(s.partNo===0)return head('Move the whole chamber','A symmetry carries the cube onto itself. It moves the three objects together and preserves incidence. We call the full group of 48 symmetries '+math('G')+'.')+
    block('Follow one symmetry',row('<b>Base</b>',triple(B()))+row('<b>Image under '+math(sgn(g))+'</b>',triple(C()))+
      '<div class="actions">'+btn('origin','Identity')+btn('neighbour 0','Reflection')+btn('sym '+product(symmetry(moves[s.b][0]),symmetry(moves[s.b][1])),'Rotation')+'</div>'+
      note('The labels show where each object went. Dragging only changes your viewpoint.')+
      btn('inspect '+g,'Compare base and image','whole'))+
    box('<h3>One symmetry per chamber</h3>'+para('Each of the 12 edges has two endpoints and two faces. This gives 48 chambers. Exactly one symmetry carries the base chamber to each of them.')+
    textbtn('proof48','Why exactly one?'));
  if(s.partNo===1)return head('What stays fixed?','Keep the base '+noun[t]+' '+obj(x)+' in place. All symmetries doing this form a subgroup of '+math('G')+', called its <b>stabilizer</b>.')+
    block('Choose the object to fix',objectTabs(t)+row('Base chamber',triple(B()))+eq(sub(t)+' = Stab<sub>G</sub>('+tag(x)+')'))+
    block(H.length+' symmetries fix '+obj(x),list(H,'sym',g,letters[t])+
      note('Choose a symmetry above. The other objects may change, but '+obj(x)+' stays in the image.')+
      box(row(math(sgn(g))+' sends',triple(B()))+row('to',triple(C()))+textbtn('inspect '+g,'Inspect '+sgn(g)))+
      note('Fixing an edge or face means preserving it as a whole. Its vertices may move.'));
  return head('A whole coset for one object','Choose a target '+noun[t]+'. We want <b>all</b> symmetries carrying '+obj(x)+' there. Start with one such symmetry '+math(sgn(g))+'.')+
    '<div class="stack" style="margin-top:14px">'+objectTabs(t)+
    '<div class="selects"><div>'+note('Base '+noun[t])+'<div style="margin-top:4px">'+obj(x,true)+'</div></div>'+selector(t,y,'Target '+noun[t])+'</div></div>'+
    block('Multiply the stabilizer on the left',
      row(math(sub(t))+' fixes '+obj(x),textbtn('object '+next,'Try '+tag(next)+' →'))+
      list(H,'inspect',null)+
      row('<span>'+math(sgn(g)+sub(t))+' sends '+obj(x)+' to '+obj(y)+'</span>',textbtn('inspect '+g,'See '+sgn(g)))+
      list(H.map(h=>product(g,h)),'sym',g,letters[t])+
      note('Each lower entry is '+math(sgn(g))+' times the entry above. Pick another lower entry as representative. The same set of '+Y.length+' symmetries reappears.'))+
    box('<h3>This set is a left coset</h3>'+eq('C('+tag(y)+') = '+sgn(g)+sub(t))+
      para('First fix '+obj(x)+', then apply '+math(sgn(g))+'. Every symmetry sending '+obj(x)+' to '+obj(y)+' arises this way.')+textbtn('proof','Why does this give all of them?'))+
    textbtn('matrix','Find this coset among all 48 symmetries');
}
function intersections(){
  const ids=chosen(),good=matches(),[a,d]=ids;
  const formula=ids.map(i=>'C('+tag(i)+')').join(' ∩ ')+' = '+(good.length?seq(good):'∅');
  const filter=t=>'<div class="stack">'+row('<b>Coset of '+obj(s.pick[t])+'</b>',note('From '+obj(B()[t])))+
    '<div class="indexes '+letters[t]+'">'+coset(s.pick[t]).map(g=>btn('sym '+g,sgn(g),(good.includes(g)?'current ':'')+(s.g===g?'picked':''),'title="'+idLabel(g)+'" aria-label="'+idLabel(g)+'"')).join('')+'</div></div>';
  if(!s.partNo)return head('Do the cosets meet?','A symmetry in both cosets sends the base pair to the chosen pair in one go. Look for an entry marked in gold in both rows.')+
    '<div class="stack" style="margin-top:14px">'+tabs('pair',[['01','Vertex · edge'],['02','Vertex · face'],['12','Edge · face']],s.types.join(''))+
    choose(s.types,s.pick)+'<div class="actions">'+btn('example yes','Incident pair')+btn('example no','Disjoint pair')+'</div></div>'+
    block('',s.types.map(filter).join(''))+
    box('<h3>'+(good.length?'Incident · two common symmetries':'Not incident · no common symmetry')+'</h3>'+eq(formula)+
      para(good.length?math(sgn(s.g))+' sends '+obj(B()[s.types[0]])+' to '+obj(a)+' and '+obj(B()[s.types[1]])+' to '+obj(d)+'. The original pair was incident, so its image is too.':'No symmetry sends the incident base pair to this pair. If these objects were incident, transitivity on incident pairs would give one.')+
      (good.length?textbtn('inspect '+s.g,'See both images together'):''),
      good.length>0);
  const total=s.reconstructed.length,miss=links.filter(([i,j])=>!s.reconstructed.some(([a,b])=>a===i&&b===j)).length;
  return head('Rebuild every link','Replace each object by its left coset. Now join two cosets of different types precisely when their intersection is nonempty. This gives the <b>coset geometry</b>.')+
    block('Compare the two constructions',tabs('rebuild',[[0,'Objects'],[1,'Cosets']],+s.cosetGraph)+
      note(s.cosetGraph?'These links are computed using only overlapping sets of symmetries. Choose a link to see its intersection.':'These links come from containment on the original cube. Pick a pair or switch to cosets.')+
      box('<h3>'+total+' links · '+(miss+total-(links.length-miss))+' differences</h3>'+eq(formula)+
      para('Transitivity on incident pairs gives the reverse implication. Every incident pair is the image of its base pair under one symmetry, so its two cosets meet.'))+
      textbtn('proof','Read the proof in both directions'))+
    block('Is flag transitivity necessary?',para('It suffices, but pair transitivity for each pair of types already recovers incidence. The 24 rotations show the difference.')+btn('expand','Compare rotations and all symmetries','whole'));
}
function testLesson(){
  if(!s.expanded)return intersections();
  const ids=chosen(),good=matches(),tripleTest=ids.length===3,ok=incidentSet(ids),g=good.length?s.g:null;
  const formula=ids.map(i=>'C('+tag(i)+')').join(' ∩ ')+' = '+(good.length?seq(good):'∅');
  const words=ids.map(i=>obj(B()[O[i].t])+' → '+obj(i)).join(', &nbsp; ');
  const verdict=!ok?'No common symmetry':tripleTest?(good.length?'One common symmetry':'A chamber with no common rotation'):'Incident · '+good.length+' common '+(s.rot?'rotation':'symmetries');
  const expl=!ok?'At least one pair is nonincident. A symmetry preserves incidence, so none can meet all the conditions.':
    !good.length?'All three pairs are incident. Each pair has a rotation, but the three rotations differ. Turn on all symmetries to find the missing witness.':
    'For example, '+math(sgn(g))+' sends '+words+'.';
  const inequalities=tripleTest&&ok&&s.rot?'<div class="chips">'+[[0,1],[0,2],[1,2]].map(a=>{
    const pair=a.map(t=>s.pick[t]),h=transport(pair)[0];
    return btn('inspect '+h,tag(pair[0])+' · '+tag(pair[1])+' → '+sgn(h),'','title="Inspect symmetry '+(h+1)+'"');
  }).join(''):'';
  return textbtn('collapse','← Back to the graph')+head('Are rotations enough?','Compare the 24 rotations with all 48 symmetries. Each pair of objects in a chamber is reachable by a rotation. Does one rotation work for <b>all three</b>?')+
    '<div class="stack" style="margin-top:14px">'+
    tabs('pair',[['01','v · e'],['02','v · F'],['12','e · F'],['012','All three']],s.types.join(''))+
    choose(s.types,s.pick)+
    '<div class="actions">'+btn('example yes','Incident pair')+btn('example no','Disjoint pair')+btn('example triple','Try rotations')+'</div>'+
    tabs('group',[[0,'All 48 symmetries'],[1,'24 rotations']],Number(s.rot))+
    box('<h3>'+verdict+'</h3>'+eq(formula)+para(expl,'result')+inequalities+
      (good.length?row(textbtn('inspect '+g,'Inspect '+sgn(g)),good.length>1?textbtn('sym '+good.find(h=>h!==g),'Other witness'):''):'')+
      (tripleTest&&ok?textbtn('other','Change just the vertex'):''),
      good.length>0)+grid()+
    note('Red, blue and green mark membership in the selected cosets. Gold marks their intersection. Select a number to inspect its three images.')+
    note(s.rot?'Faded entries reverse orientation. Rotations still reach every incident pair, but only 24 of the 48 chambers.':tripleTest?'A chamber determines all three images. Strict transitivity gives exactly one symmetry sending the base chamber to it.':'Each incident pair belongs to two chambers. Each gives a different symmetry in the intersection.')+
    textbtn('proof','Why does this recover every incidence?')+'</div>';
}
function cycleOrder(){
  const start=s.step===5?s.b:image(Math.min(...s.part.map(symmetry)));
  return walkFrom(start,s.cut);
}
function walkTools(){
  const order=cycleOrder();
  return list(order.map(symmetry),'chamber',symmetry(s.c),letters[s.cut])+
    '<div class="actions">'+btn('walk',icon(timer?'pause':'play')+(timer?'Pause walk':reduce?'Take one step':'Walk the cycle'))+
    btn('origin',s.step===5?'Return to base':'Lowest number')+'</div>';
}
function chamberLesson(){
  if(!s.partNo)return head('One node per chamber','Return to the full group. Each chamber is the image of the base chamber under exactly one symmetry. We label its node by that symmetry’s number.')+
    block('Chamber '+(symmetry(s.c)+1)+' &nbsp; · &nbsp; '+triple(C()),
      para('Join chambers that differ in just one object. Give each link the colour of the object that changes.')+moveButtons()+
      note('Try a move. Watch the triple above and follow the matching link.'))+
    box('<h3>48 chambers, 48 symmetries</h3>'+para('The action is <b>strictly transitive on chambers</b>. Symmetry '+math(sgn(symmetry(s.c)))+' is the unique one sending '+triple(B())+' to '+triple(C())+'.')+
      textbtn('inspect '+symmetry(s.c),'Compare the two chambers'))+
    btn('view',s.flat?'See the chambers on the cube':'Flatten the chamber graph','whole');
  const t=s.cut,o=t<0?null:C()[t],cycle=t<0?[]:s.part;
  const word=t<0?'':(['hexagon','square','octagon'][t]);
  return head('Recover the objects','Make each of the 48 chambers a node. Join chambers that differ in just one object. The link colour records <b>which type changes</b>.')+
    block('Chamber '+(symmetry(s.c)+1)+' &nbsp; · &nbsp; '+triple(C()),
      moveButtons()+note('Each number names the unique symmetry taking the base chamber here. A move crosses one side of the gold triangle.'))+
    block('Remove one colour',
      tabs('cut',[[-1,'Keep all'],[0,'Red'],[1,'Blue'],[2,'Green']],t)+
      (t<0?box('<h3>Try removing red</h3>'+para('Red is the only move that changes the vertex. Which chambers can you still reach?')):
      box('<h3>The '+word+' for '+obj(o)+'</h3>'+para('Removing '+colors[t]+' links leaves <b>'+parts[t].length+' components of '+cycle.length+' chambers</b>. Each component represents one '+noun[t]+'. The highlighted one contains precisely the chambers through '+obj(o)+'.'),true)+
      walkTools()+note('Select another component in the graph or choose another '+noun[t]+'. Compare it with the same chambers on the cube.')+
      choose([t],C())+btn('view',s.flat?'See these chambers on the cube':'Show the components','whole')))+
    block('Back to incidence',para('Two objects of different types are incident exactly when their sets of chambers overlap. In this example those sets are the same cosets we found earlier.'));
}
function stabLesson(){
  const t=s.cut,base=B(),x=base[t],n=s.part.length;
  const others=types.filter(k=>k!==t),[i,j]=others;
  const w=s.history.length?s.history.map(gen).join(' '):'1';
  const lines=others.map(k=>{
    const f=moves[s.b][k],fixed=base.filter((_,l)=>l!==k);
    return '<div class="row">'+math(gen(k)+' = '+sgn(symmetry(f)))+'<span>'+obj(base[k])+' → '+obj(Q[f].a[k])+'</span><span class="small">fixes '+fixed.map(i=>obj(i)).join(', ')+'</span></div>';
  }).join('');
  if(s.partNo===0)return head('Two special involutions','A move from the base chamber determines a unique symmetry. Which two moves leave the base '+noun[t]+' '+obj(x)+' fixed?')+
    block('Fix a base object',objectTabs(t)+row('Base chamber',triple(base))+box(lines))+
    block('Try each symmetry from the base', '<div class="actions moves">'+others.map(k=>btn('neighbour '+k,'Show '+math(gen(k)),letters[k])).join('')+'</div>'+
      row(textbtn('origin','Return to base'),triple(C()))+
      para('Each symmetry fixes the other two objects and exchanges the two possible completions. Applying it twice fixes the base chamber. Only the identity does that, so each symmetry is an <b>involution</b>.'));
  if(s.partNo===2)return conclusion(t,i,j);
  return head('Generate the stabilizer','Fix the base '+noun[t]+' '+obj(x)+'. From the base chamber '+triple(base)+', only two moves keep '+obj(x)+' fixed.')+
    '<div class="stack" style="margin-top:14px">'+objectTabs(t)+box(lines+note('Each symmetry exchanges the base chamber with its neighbour. Applying it twice fixes the chamber, so it is an involution.'))+'</div>'+
    block('Walk with the two generators',
      '<div class="actions moves">'+others.map(k=>btn('move '+k,'Append '+math(gen(k))+' · '+noun[k],letters[k])).join('')+'</div>'+
      eq(w+' = '+sgn(symmetry(s.c)))+
      para('Current chamber &nbsp; '+triple(C()),'small')+
      walkTools()+
      note('The numbers are all '+n+' elements of the stabilizer. A move appends its generator on the right. Try alternating the two buttons.'))+
    box(para('The whole cycle has '+n+' chambers. Can you reach all of them using just these generators?'),true);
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
  const t=s.t;
  if(!s.step&&!s.partNo)return fullName(focus());
  if(s.step===3){
    const n=matches().length;
    const name=s.rot?(n===1?'rotation':'rotations'):(n===1?'symmetry':'symmetries');
    return chosen().map(tag).join(' and ')+'. '+n+' common '+name+'.';
  }
  const i=symmetry(s.c)+1;
  return 'Chamber '+i+', '+C().map(tag).join(', ')+'. '+(s.cut>=0?'Fixed '+tag(C()[s.cut])+'.':s.step===2?coset(focus()).length+' symmetries send '+tag(B()[t])+' to '+tag(focus())+'.':'');
}
function update(scroll=false){
  if(s.step===3)s.reconstructed=rebuild();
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
  controls();draw();
}
function controls(){
  const dual=s.step>=4;
  $('solid').setAttribute('aria-pressed',String(!s.flat));$('flat').setAttribute('aria-pressed',String(s.flat));
  $('figure').classList.toggle('flat',s.flat);$('scene').classList.toggle('isflat',s.flat);
  const first=s.step===0&&!s.partNo;
  $('flat').parentElement.hidden=s.step===0||s.step===1&&!s.partNo;
  $('camera').hidden=s.flat;
  $('layers').hidden=first;
  $('in').hidden=$('out').hidden=$('find').hidden=first;
  const layer=(act,name,pressed)=>btn(act,'<span class="tick">'+icon('check')+'</span>'+name,'',press(pressed));
  $('layers').innerHTML=s.flat?'':(s.step===0||s.step===1&&!s.partNo?'':layer('links',dual?'Triangles':'Incidences',s.linksOn))+layer('labels',dual?'Numbers':'Labels',s.labels);
  $('legend').classList.toggle('dual',dual);
  $('legend').innerHTML=types.map(t=>'<span class="'+letters[t]+(s.cut===t?' removed':'')+'"><i></i>'+(dual?'Change '+noun[t]:[8,12,6][t]+' '+plural[t])+'</span>').join('');
  const outside=s.flat&&!dual&&C().includes(6)&&C().includes(25)&&C().includes(14);
  $('cue').innerHTML=first?icon('drag')+'Drag to rotate · Pick an object':s.flat?(dual?'Select a chamber · Keys 1–3 move':outside?'This chamber is the outer triangle.':'Select a node or a link · 26 nodes and 72 links'):
      icon('drag')+'Drag to rotate · F to find';
  if(s.step===3&&!s.flat&&!incidentSet(chosen()))$('cue').textContent='Use Flat graph to see both targets';
  $('hover').hidden=true;
}
function draw(){
  $('figure').innerHTML=paint(s,cam,blend);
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
  draw();
  if(anim||spin)request();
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
function reveal(force=false){
  if(s.flat)return;
  const v=view(...cam);
  let frame=s.c;
  if(s.step===3&&!objectsAgree(Q[frame],chosen())){
    // Nonincident targets can be on opposite sides of the cube.
    frame=closest([s.pick[s.types[0]]]);
  }
  if(!force){
    const objectOnly=(s.step===0||s.step===1)&&s.partNo===0;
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
function modal(title,body){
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
    ()=>section('Objects, flags and chambers',
      'The cube has three types of objects. A vertex is incident with each edge ending there and with each face containing it. An edge is incident with the two faces that contain it.',
      'A <b>flag</b> consists of pairwise incident objects. A <b>chamber</b> is a maximal flag, here one vertex, one edge and one face. In the next diagram the gold triangle records those three choices.')+
      section('Fix a reference chamber',
      'Write '+math('C₀ = (x, e, F)')+' for your base chamber '+triple(base)+'. A symmetry acts on all three objects at once. For example, a reflection can exchange the endpoints of the edge while preserving that edge and its face as sets.',
      'We use <b>all 48 type-preserving symmetries</b>. Fixing an edge or face means preserving the whole object. Its individual vertices can move.')+
      section('Why exactly 48?',
      'Centre the cube at the origin with vertices (±1, ±1, ±1). A symmetry permutes the three coordinate axes and chooses a sign on each. There are 6 × 8 = 48 choices. For the standard base '+triple(Q[0].a)+', the target vertex determines the signs. The direction of the target edge and the normal to the target face determine two of the axis images, so the third is forced.',
      'A unique symmetry therefore takes the standard chamber to each chamber. For any other base, compose with the inverse of the symmetry taking the standard chamber to that base. This is called a <b>strictly transitive</b> or <b>regular</b> action on chambers.'),
    ()=>section('A graph of objects',
      'Keep the colours as type labels. Make one node for every object and one undirected link for every incident pair of different types. To recover the geometry, read the types from the colours and the incidences from the links.',
      '<table><thead><tr><th>Types</th><th>Count</th></tr></thead><tbody><tr><td>Vertex and edge</td><td>12 edges × 2 ends</td></tr><tr><td>Edge and face</td><td>12 edges × 2 faces</td></tr><tr><td>Vertex and face</td><td>6 faces × 4 corners</td></tr></tbody></table>',
      'The red–green links record that a vertex lies on a face. They matter even though a path via a blue edge also connects some of these nodes.')+
      section('Where are the chambers?',
      'A mutually incident triple is exactly a triangle of the incidence graph. The cube surface is partitioned into 48 such triangles. The planar drawing opens the sphere at one triangle. That chamber is the region outside the surrounding three links.',
      'The chamber graph reverses the roles. Its nodes are triangles. Two triangles are joined when they share a side, and the colour of the link tells you which object changed.'),
    ()=>section('Start from one object',
      'Let '+math('x')+' temporarily stand for a base object of any type. For your '+noun[t]+', take '+math('x')+' = '+obj(x)+' and '+math('y')+' = '+obj(y)+'. Let '+math('H = Stab<sub>G</sub>(x)')+'. Choose one symmetry '+math('g')+' with '+math('g(x) = y')+'.')+
      section('Why a left coset?',
      'We compose from right to left. Every '+math('h ∈ H')+' fixes '+math('x')+', so '+math('(gh)(x) = g(h(x)) = y')+'. Conversely, if '+math('a(x) = y')+', then '+math('g<sup>−1</sup>a')+' fixes '+math('x')+'. Hence '+math('a ∈ gH')+'. We have proved',
      eq('{ a ∈ G ∣ a(x) = y } = gH.'),
      'This set depends only on the target. Replacing '+math('g')+' by another representative '+math('gh')+' gives the same set. The stabilizer itself is the coset of the base object.')+
      section('Repeat for all three types',
      'For this cube the stabilizers have orders 6, 4 and 8. Their left cosets partition the 48 symmetries in three ways, into 8 vertices, 12 edges and 6 faces. Each target occurs because the action is transitive on its type.',
      'For each type, the map '+math('gH ↦ g(x)')+' is bijective. Under a symmetry '+math('a')+', the coset becomes '+math('agH')+' and the object becomes '+math('a(g(x))')+'. Thus the correspondence also respects the action.'),
    ()=>section('Reconstruct the geometry',
      'Fix an incident base triple '+math('(x,e,F)')+'. Form three families of <b>typed left cosets</b> of their stabilizers. Declare two cosets of different types incident if they have a common group element.',
      'For a vertex '+math('y = g(x)')+' and an edge '+math('e′ = h(e)')+', the test is',
      eq('gH<sub>x</sub> ∩ hH<sub>e</sub> ≠ ∅.'))+
      section('Both directions matter',
      '<b>A common symmetry implies incidence.</b> Any member of the intersection simultaneously sends '+math('x')+' to '+math('y')+' and '+math('e')+' to '+math('e′')+'. Since '+math('x')+' lies on '+math('e')+', a symmetry sends it to a vertex on the image edge.',
      '<b>Incidence implies a common symmetry.</b> Suppose '+math('y')+' lies on '+math('e′')+'. Transitivity on incident vertex–edge pairs gives one symmetry sending the base pair to this pair. It belongs to both cosets. The identical argument applies to the two other pairs of types.')+
      section('What transitivity is needed?',
      'We need transitivity on objects of each type and on incident pairs of each fixed pair of types. Flag transitivity means any two flags of the same types can be carried to each other, so it suffices. Transitivity on each type alone does not guarantee that an incident pair can be reached simultaneously.',
      'The 24 rotations still reach every incident pair. Each pair has two completions, whose unique symmetries have opposite orientations. Exactly one is a rotation. The graph remains the same, although the rotations have two chamber orbits. Three cosets may then meet pairwise without sharing a single rotation.'),
    ()=>section('Chambers containing one object',
      'Identify a chamber with the unique symmetry '+math('g')+' sending '+math('C₀')+' to it. The chambers containing '+obj(y)+' are exactly the symmetries sending '+obj(x)+' to '+obj(y)+'. This is the same left coset as before.',
      'Delete all links of type '+(t+1)+'. Every surviving path fixes the '+noun[t]+'. Conversely, you can get between any two chambers containing that '+noun[t]+' using only the two remaining moves. On the cube they form a single cycle.')+
      section('Three partitions of the same graph',
      '<table><thead><tr><th>Remove</th><th>Components</th><th>Object</th></tr></thead><tbody><tr><td>Red</td><td>8 hexagons</td><td>Vertex</td></tr><tr><td>Blue</td><td>12 squares</td><td>Edge</td></tr><tr><td>Green</td><td>6 octagons</td><td>Face</td></tr></tbody></table>',
      'Components from two different partitions intersect exactly when the corresponding objects occur together in a chamber, which is exactly incidence.')+
      section('Beyond the cube',
      'This component argument requires that the chambers through an object be connected by moves preserving it. In general, flag transitivity by itself does not give that connectivity. Also, if the chamber stabilizer is nontrivial, chambers are cosets of that stabilizer instead of individual symmetries.'),
    ()=>section('Why strict transitivity on chambers?',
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
  const mini=(c,pre)=>'<svg viewBox="0 0 800 680" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
    paint({...s,c,step:0,partNo:1,flat:false,linksOn:false,labels:false},[...aimAt(c),1],0,pre)+'</svg>';
  const xyz=O[f.a[0]].p.map((sign,i)=>(sign<0?'−':'')+'XYZ'[f.axes.indexOf(i)]).join(', ');
  const required=s.step===3?chosen():[];
  const table=types.map(t=>'<tr><td>'+obj(B()[t])+'</td><td>→</td><td>'+obj(a[t])+'</td>'+
    (required.length?'<td>'+(s.types.includes(t)?obj(s.pick[t])+(a[t]===s.pick[t]?' ✓':' ✕'):'—')+'</td>':'')+'</tr>').join('');
  modal('Symmetry '+(g+1)+(g===0?' · Identity':f.det>0?' · Rotation':' · Reverses orientation'),
   '<div class="diagramrow"><div>'+mini(s.b,'ref-')+'Base chamber</div><div>'+mini(image(g),'img-')+'Image chamber</div></div>'+
   note('Each view is turned towards its marked triangle. Compare the labels to follow the symmetry.')+
   '<table><thead><tr><th>Base</th><th></th><th>Image</th>'+(required.length?'<th>Target</th>':'')+'</tr></thead><tbody>'+table+'</tbody></table>'+
   section('The actual transformation',eq(sgn(g)+'(X, Y, Z) = ('+xyz+')'),
    'Take the centre as the origin and use vertices (±1, ±1, ±1). This symmetry sends '+obj(0)+' at (1, 1, 1) to '+obj(f.a[0])+' at ('+O[f.a[0]].p.join(', ')+').')+
   (s.step===3?'':btn('take '+g,'Select this image chamber','primary whole')));
}
function act(cmd){
  const [action,value]=cmd.split(' '),i=Number(value);
  if(action==='step'){step(i);return}
  if(action==='jump'){step(s.step,true,i);return}
  if(action==='walk'){setSpin(false);walk();return}
  const playing=!!timer;
  stop();
  if(playing)update();
  if(action==='proof'){proof();return}
  if(action==='proof48'){proof(0);return}
  if(action==='inspect'){inspect(i);return}
  if(action==='view'){setDrawing(!s.flat);reveal(false);return}
  if(action==='labels'||action==='links'){
    if(action==='links')s.linksOn=!s.linksOn;else s.labels=!s.labels;
    controls();draw();return
  }
  if(action==='local')s.local=!s.local;
  if(action==='neighbour')selectChamber(moves[s.b][i]);
  if(action==='rebuild')s.cosetGraph=!!i;
  if(action==='expand'){
    s.expanded=true;s.rot=true;s.types=types.slice();s.pick=Q[moves[s.b][0]].a.slice();syncTest();
    update(true);return;
  }
  if(action==='collapse'){
    s.expanded=false;s.rot=false;s.types=[0,1];s.pick=C().slice();syncTest();update(true);return;
  }
  if(action==='matrix'){modal('The 48 symmetries',para('Colour marks the selected coset. Each number is one symmetry. Choose a number to see where it sends the base object.')+grid());return}

  if(action==='base'){s.b=s.c;s.g=0}
  if(action==='near')s.c=closest([focus(),i]);
  if(action==='object')changeObject(i);
  if(action==='type'){
    s.t=i;
    if(s.step===2&&s.partNo===1)s.c=s.b;
    if(s.step===5){s.c=s.b;s.cut=i;s.history=[]}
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
  if(action==='move')move(i);
  if(action==='sym'){
    if($('dialog').open)$('dialog').close();
    if(s.step===3&&!matches().includes(i)){inspect(i);return}
    s.g=i;s.c=image(i);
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
    s.pick=Q[moves[closest(chosen())][0]].a.slice();syncTest();
  }
  if(action==='cut'){s.cut=i;if(i>=0)s.t=i}
  if(action==='chamber')selectChamber(image(i));
  if(action==='origin')selectChamber(s.step===5||s.cut===-1?s.b:image(Math.min(...s.part.map(symmetry))));
  if(s.step!==3)s.g=symmetry(s.c);
  update();reveal(false);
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
$('prev').onclick=()=>s.partNo?step(s.step,true,s.partNo-1):step(s.step-1,true,stages[s.step-1].length-1);
$('restart').onclick=()=>{
  stop();s=initial();cam=[34,24,1];blend=0;anim=null;
  location.hash='cube';update(true);
};
$('flat').onclick=()=>{if(!s.flat)act('view')};
$('solid').onclick=()=>{if(s.flat)act('view')};
$('find').onclick=()=>{stop();update();reveal(true)};
$('home').onclick=()=>{stop();update();tween([34,24,1])};
$('spin').onclick=()=>{pauseWalk();update();setSpin(!spin)};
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
    if(s.step<2)return fullName(i);
    if(s.step===3&&s.cosetGraph)return 'C('+tag(i)+') = {'+coset(i).map(n=>n+1).join(', ')+'}';
    return fullName(i)+' · '+coset(i).length+' '+(s.step===3&&s.rot?'rotations':'symmetries');
  }
  if(key==='link')return v.split('-').map(n=>tag(+n)).join(' and ')+' are incident';
  return 'Chamber '+(symmetry(i)+1)+' · '+Q[i].a.map(tag).join(' · ');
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
    $('hover').hidden=!cmd||spin||!!anim||e.pointerType==='touch';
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
function readHash(){
  const [chapter,unit]=location.hash.slice(1).split('/');
  const n=Math.max(0,paths.indexOf(chapter)),p=clamp(parseInt(unit,10)||1,1,stages[n].length)-1;
  if(n!==s.step||p!==s.partNo)step(n,false,p);
}
window.addEventListener('hashchange',readHash);
readHash();update(true);
})();
