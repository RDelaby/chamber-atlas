/* Views of the calculation. All numbers used as labels come from a
 * validated matching or the exact coset calculation. */
(function(root){
'use strict';
const $=id=>document.getElementById(id),T=[0,1,2],css=['a','b','c'];
const ink='#1c2a4d',col=['#c6322d','#1b60bd','#007658'],sub=n=>String(n).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]);
const fmt=n=>n==null?'—':n.toLocaleString('en-US'),glue=a=>a.map(x=>x+1).join(', ');
const H=i=>'H'+sub(i+1),total=d=>d.objects.reduce((x,y)=>x+y);
const bool=v=>v==null?'Unresolved':v?'Yes':'No',typeNames={1:'1',2:'C₂',3:'C₃',6:'S₃'};
const permutations=[[0,1,2],[1,0,2],[0,2,1],[2,1,0],[1,2,0],[2,0,1]];
const kind=p=>p.every((x,j)=>x===j)?'Identity':p.some((x,j)=>x===j)?'Duality':'Triality';
const setName=v=>'{'+glue(v)+'}';
const text=(x,y,t,size=17,fill=ink,w=700)=>'<text x="'+x+'" y="'+(y+.335*size)+'" font-size="'+size+'" fill="'+fill+'" font-weight="'+w+'" text-anchor="middle">'+t+'</text>';
const dot=([x,y],r,c,stroke='white',w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const seg=(p,q,c,w,extra='')=>'<path d="M'+p+'L'+q+'" stroke="'+c+'" stroke-width="'+w+'" '+extra+'/>';
const pill=(i,txt)=>'<span class="pill '+css[i]+'">'+txt+'</span>';
const svg=(vb,title,children)=>'<svg viewBox="'+vb+'" role="group" aria-label="'+title+'">'+children+'</svg>';
const button=(id,label)=>'<button class="link" data-info="'+id+'">'+label+'</button>';
const row=(label,value)=>'<div class="detail"><span>'+label+'</span><b>'+value+'</b></div>';
const table=(cols,rows)=>'<table><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
function cycles(p,gap=false){
 const seen=new Set(),out=[];
 for(let i=0;i<p.length;i++)if(!seen.has(i)){
  const t=[];
  for(let j=i;!seen.has(j);j=p[j]){seen.add(j);t.push(j+1)}
  if(t.length>1)out.push('('+t.join(gap?',':' ')+')')
 }
 return out.join(gap?'':' ')||(gap?'()':'id')
}
function gapInput(gs){
 return 'r := ['+gs.map(g=>cycles(g,true)).join(', ')+'];;\nG := Group(r);;\nSize(G);\nStructureDescription(G);\nH := List([1..3], i -> Group(r{Difference([1..3], [i])}));;\nList(H, Size);'
}
function surface(t){
 if(!t)return '';
 if(!t.orientable)return 'Non-orientable · '+fmt(t.genus)+(t.genus===1?' crosscap':' crosscaps');
 return t.genus===0?'Sphere':t.genus===1?'Torus':'Orientable · genus '+fmt(t.genus)
}
function diagram(d,c){
 const visible=d.res.filter(r=>!(r.g===2&&r.di===2&&r.dj===2));
 const triangle=visible.length===3;
 let pos=[[86,84],[270,84],[454,84]],h='';
 if(triangle)pos=[[89,171],[270,33],[451,171]];
 else if(visible.length===2){
  const mid=T.find(i=>!visible.some(r=>r.i===i));[pos[mid],pos[1]]=[pos[1],pos[mid]]
 }else if(visible.length===1){
  const i=visible[0].i;[pos[i],pos[2]]=[pos[2],pos[i]]
 }
 for(const r of visible){
  const [a,b]=pos[r.j][0]<pos[r.k][0]?[r.j,r.k]:[r.k,r.j];
  const p=pos[a],q=pos[b],x=(p[0]+q[0])/2,y=(p[1]+q[1])/2;
  const [l,u]=a===r.j?[r.di,r.dj]:[r.dj,r.di];
  const label=r.g===l&&r.g===u&&r.g!=null?String(r.g):[l??'∞',r.g??'–',u??'∞'].join(' · ');
  const width=Math.max(40,11.3*label.length+8);
  h+=seg(p,q,'#273b60',2.8)+'<g transform="translate('+x+' '+y+')"><rect x="'+(-width/2)+'" y="-16" width="'+width+'" height="32" fill="#f3f7ff" stroke="#bfd0eb" rx="9"/>'+text(0,0,label,18)+'</g>'
 }
 for(const i of T){
  let [x,y]=pos[i];
  h+='<g data-res="'+i+'" role="button" tabindex="0" aria-label="Inspect the residue at type '+(i+1)+'">'+
    '<title>Residue at type '+(i+1)+'</title>'+dot(pos[i],25,col[i],'white',3)+text(x,y,i+1,22,'white')+
    text(x,y+43,'s = '+(d.panels[i]-1),16,ink,600)+text(x,y+65,'n = '+fmt(d.objects[i]),17,ink)+'</g>'
 }
 return '<div class="row cap"><h3>'+((d.ft||c?.autFT)&&d.firm&&d.rc?'Buekenhout diagram':'Residue parameters')+'</h3>'+button('labels','Read the labels')+'</div>'+
 '<div class="picture">'+svg('0 0 540 '+(triangle?253:198),'Diagram of the three types',h)+'</div>'+
   '<p class="small">'+(!d.firm?'Some panels have a single completion. ':!d.ft?c?.autFT?'Autᵢ is flag-transitive. G has '+d.orbits+' chamber orbits. ':'The action of G fails flag-transitivity. The labels use actual coset residues. ':'')+
 'Choose a node to open its residue. <b>s</b> is the panel size minus one. <b>n</b> counts objects of that type.'+
 (visible.length<3?' Digon edges are omitted.':'')+'</p>'
}
function residue(d,i){
 const r=d.res[i],n=r.l+r.r,adj=Array.from({length:n},()=>[]);
 for(const [a,b] of r.edges){adj[a].push(b);adj[b].push(a)}
 const cycle=adj.every(l=>l.length===2)&&r.connected;
 const pt=[];
 let h='';
 if(cycle){
  let prev=-1,x=0;
  for(let k=0;k<n;k++){
   let t=-Math.PI/2+k*Math.PI*2/n;
   pt[x]=[270+147*Math.cos(t),130+110*Math.sin(t)];
   [prev,x]=[x,adj[x].find(y=>y!==prev)]
  }
 }else{
  for(const [start,count,y] of [[0,r.l,40],[r.l,r.r,220]]){
   for(let z=0;z<count;z++)pt[start+z]=[count===1?270:45+450*z/(count-1),y]
  }
 }
 const radius=cycle?Math.min(14,290/n):Math.min(14,194/Math.max(r.l,r.r));
 for(const [id,[a,b]] of r.edges.entries()){
  const out=r.orbit[id]!==0;
  h+=seg(pt[a],pt[b],out?'#b06900':'#526792',cycle?3:r.edges.length>100?1.1:2.2,out?'stroke-dasharray="6 4"':'')
 }
 if(cycle)h+=text(270,117,'C'+sub(n),28)+text(270,146,n+' chambers',16,'#40537a');
 for(let x=0;x<n;x++){
  const t=x<r.l?r.j:r.k,no=1+(x<r.l?x:x-r.l);
  h+='<g><title>Type '+(t+1)+' · local object '+no+'</title>'+dot(pt[x],radius,col[t],'white',radius>7?2:1)+(radius>=10?text(...pt[x],no,13,'white'):'')+'</g>'
 }
 return '<div class="row cap"><h3>Fix type</h3><div class="fix">'+T.map(j=>'<button class="'+css[j]+'" data-res="'+j+'" aria-pressed="'+(j===i)+'">'+(j+1)+'</button>').join('')+'</div></div>'+
 '<div class="picture">'+svg('0 0 540 260','Rank-two incidence graph at type '+(i+1),h)+'</div>'+
 '<div class="row under">'+pill(r.j,'Type '+(r.j+1)+' · '+r.l)+pill(r.k,'Type '+(r.k+1)+' · '+r.r)+'<span>'+r.edges.length+(r.edges.length===1?' chamber':' chambers')+'</span></div>'+
 '<p class="small">Each edge represents a chamber at the fixed object. '+(r.edges.length>r.base?(r.edges.length-r.base)+' dashed edges lie outside the base G-orbit. ':'')+'Gonality '+(r.g??'absent (no cycle)')+' · diameters '+(r.di??'∞')+' and '+(r.dj??'∞')+'.</p>'
}
function group(d){
 let a=d.action;
 return '<div class="row cap"><h3>G = ⟨ρ₁, ρ₂, ρ₃⟩</h3>'+button('gap','GAP input')+'</div>'+
 '<p class="small">'+d.group.reason+'</p>'+
 table(['Pair','Product order','Subgroup order','Objects'],T.map(i=>{
  const j=(i+1)%3,k=(i+2)%3;
  return ['ρ'+sub(j+1)+'ρ'+sub(k+1),d.pairs[i],'|'+H(i)+'| = '+d.sizes[i],fmt(d.objects[i])]
 }))+
 row('Base chamber stabiliser |B|',d.borel)+row('Kernel on objects |K|',d.kernel)+row('Faithful image |G/K|',fmt(d.order/d.kernel))+
 '<div class="row cap"><h3>Action on vertices</h3>'+button('primitive','How it works')+'</div>'+
 '<p class="small">'+(a.primitive?'Transitive and primitive.':a.transitive?'Invariant partition of the vertices':'Orbits of the generated group')+
 (a.primitive?'':'<br><b>'+(a.blocks||a.orbits).map(setName).join(' · ')+'</b>')+'</p>'+
 (a.primitive?'':'<div class="row"><button class="link" data-blocks="1">Colour '+(a.transitive?'blocks':'orbits')+'</button><button class="link" data-blocks="0">Clear colours</button></div>')
}
function symmetry(d,c){
 if(!c)return '<p class="small">Computing type permutations and the full correlation group…</p>';
 const p=typeNames[c.types.length],mark=c.exact?'':'≥ ';
 const reason=c.reason==='size'?'This system exceeds the '+PRMath.OBJ_LIMIT+'-object search limit.':'The full search reached its work or time limit.';
 return '<div class="row cap"><h3>Correlation group</h3>'+button('cor','Method')+'</div>'+
 (c.exact?'':'<div class="warning">'+reason+' The values below are certified lower bounds. Other symmetries remain unresolved.</div>')+
 row('Type-preserving |Autᵢ|',mark+fmt(c.aut))+row('All correlations |Cor|',mark+fmt(c.order))+
 row(c.exact?'Action on types':'Certified type subgroup',p)+
 row('Flag-transitive under Autᵢ',bool(c.autFT))+
 (c.regular?'<p class="formula">Cor ≅ '+(d.kernel===1?(d.group.identified?d.group.name:'G'):'(G/K)')+(p==='1'?'':' ⋊ '+p)+'</p>':'')+
 '<div class="typegrid">'+permutations.map((pi,t)=>{
  const found=c.types.some(x=>x.join()===pi.join());
  return '<button class="perm '+(found?'allowed':'')+'" data-perm="'+t+'" title="Inspect type permutation"><span>'+cycles(pi)+'</span><b>'+kind(pi)+'</b><span>'+(found?'✓':c.exact?'×':'?')+'</span></button>'
 }).join('')+'</div>'+
 '<p class="small">'+(c.regular?'Select a type permutation to inspect the test. Each accepted permutation has a unique lift fixing the base chamber.':'The table records the action on types. A cyclic permutation of the types need not have an order-three lift in a general extension.')+'</p>'+
 (c.gens?'<p class="small">The JSON export contains '+c.gens.length+' generating permutations on '+fmt(total(d))+' objects.</p>':'')
}
function create({modal,showBlocks,play,read}){
 let d=null,c=null,tab='diagram',centre=0,partial=null,problem='';
 function clear(){d=null;c=null;partial=null;problem='';$('output').hidden=true;$('panel').replaceChildren()}
 function wait(title,info){
  $('waiting').hidden=false;$('output').hidden=true;$('waitTitle').textContent=title;$('missing').textContent=info;$('retry').hidden=true
 }
 function fail(m){
  if(!d){wait('Analysis stopped',m);$('retry').hidden=false;return}
  problem=m;
  if(partial)c={types:partial,order:d.order/d.kernel*partial.length,aut:d.order/d.kernel,exact:false,autFT:d.ft?true:null};
  refresh()
 }
 function display(data){
  d=data;
  $('waiting').hidden=true;$('output').hidden=false;
  $('surfaceKind').textContent='Rank 3 · '+(d.top?surface(d.top):d.firm?'Firm coset geometry':'Coset geometry');
  $('verdict').textContent=d.hyper?'Regular hypertope':d.thin?'Disconnected residue':'Not a hypertope';
  $('stats').innerHTML=[[d.order,'Group order'],[d.chambers,'Chambers'],[total(d),'Objects'],[d.orbits,'Chamber orbits']].map(([n,k])=>'<div><b>'+fmt(n)+'</b><span>'+k+'</span></div>').join('');
  $('stats').classList.toggle('largeCount',d.order>=10000000||d.chambers>=10000000);
  $('checks').innerHTML=[['ip','Intersection property',d.ip],['ft','Flag-transitive under G',d.ft],['primitive','Primitive action',d.action.primitive],['thin','Thin',d.thin]].map(([k,label,ok])=>
    '<button data-info="'+k+'" class="check '+(ok?'yes':'no')+'"><i>'+(ok?'✓':'×')+'</i><span>'+label+'</span><b>'+(k==='primitive'&&!d.action.transitive?'Intransitive':bool(ok))+'</b></button>').join('');
  $('diagNote').innerHTML=''+(d.hyper&&d.kernel>1?'The faithful quotient is regular. The kernel has order '+d.kernel+'.':!d.thin?'Chambers per panel · '+d.panels.join(' / ')+'.':'All rank-two residues are connected.')+' '+button('thin','Details');
  $('gName').innerHTML='<small>Group</small><b>'+d.group.name+'</b>';
  refresh()
 }
 function finish(data){c=data;refresh()}
 function refresh(){
  $('corName').innerHTML='<small>|Cor|</small><b>'+(c?(c.exact?'':'≥ ')+fmt(c.order):problem?'Unresolved':'Checking…')+'</b>';
  $('export').disabled=!c&&!problem;
  render()
 }
 function render(){
  if(!d)return;
  for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
  $('panel').innerHTML=tab==='diagram'?diagram(d,c):tab==='group'?group(d):tab==='residue'?residue(d,centre):
   problem&&!c?'<p class="warning">'+problem+'</p>':symmetry(d,c)
 }
 const formula=t=>'<p class="resultLine">'+t+'</p>';
 function details(k){
  if(!d)return;
  if(k==='ip'){
   const w=d.witness,J=m=>T.filter(i=>(m>>i)&1).map(i=>'ρ'+sub(i+1)).join(', ')||'id';
   modal('Intersection property',formula(d.ip?'All standard subgroup intersections agree.':'A subgroup intersection is too large.')+
   '<p>For subsets I and J of the three generator indices, the subgroups must satisfy G<sub>I</sub> ∩ G<sub>J</sub> = G<sub>I ∩ J</sub>. The test uses all subsets, including singletons.</p>'+
   table(['Subgroups','Intersection order','Expected'],T.map(i=>[H((i+1)%3)+' ∩ '+H((i+2)%3),d.crossings[i],2]))+
   (w?'<h3>Witness</h3><p>The permutation <b>'+cycles(w.element)+'</b> belongs to both ⟨'+J(w.a)+'⟩ and ⟨'+J(w.b)+'⟩, but lies outside ⟨'+J(w.a&w.b)+'⟩. The two words below give the same permutation.</p>'+words(w.words):'')+
   '<p>Hᵢ omits generator i. The intersection property tests this generating triple. The geometry is checked separately for thinness and residual connectedness.</p>')
  }else if(k==='ft'){
   const w=d.res[0].obstruction;
   modal('Flag-transitivity under G',formula(fmt(d.baseSize)+' of '+fmt(d.chambers)+' chambers in the base orbit')+
   '<p>The base chamber has stabiliser B = H₁ ∩ H₂ ∩ H₃ of order '+d.borel+'. Its orbit has size |G| / |B|. Counting all incidences in a residue gives the true chamber count.</p>'+
   '<p>There '+(d.orbits===1?'is one orbit':'are '+d.orbits+' orbits')+' under G. Each incident pair already has a common representative. Flag-transitivity therefore reduces to chamber-transitivity.</p>'+
   (w?'<h3>A chamber outside the base orbit</h3><p>Consider H₁, xH₂ and yH₃. They intersect pairwise. The three intersections contain x, y and z, respectively.</p>'+table(['Element','Permutation'],[['x',cycles(w.x)],['y',cycles(w.y)],['z',cycles(w.z)]])+'<p>The triple intersection is empty. No single group element sends the base chamber to this one. Open the type 1 residue to see the extra edges.</p>':'')+
   '<p>The full type-preserving group can be larger. See <b>Correlations</b> for its separate test.</p>')
  }else if(k==='primitive'){
   const a=d.action,parts=a.blocks||a.orbits;
   modal('Primitivity on the drawn vertices',formula(a.primitive?'Primitive':a.transitive?'Imprimitive':'Intransitive')+
   '<p>Primitivity requires transitivity. For a transitive action we join vertex 1 to each other vertex in turn and close the resulting equivalence relation under every generator. A proper, nontrivial partition witnesses imprimitivity.</p>'+
   (a.primitive?'<p>Every such identification merged all '+d.n+' vertices into one class.</p>':'<h3>'+(a.transitive?'Invariant blocks':'Vertex orbits')+'</h3><p>'+parts.map(setName).join(' · ')+'</p><button class="dark" data-blocks="1">Show on graph</button>')+
   '<p>This test concerns the given permutation representation. Changing representation can change the answer while leaving the geometry unchanged.</p>')
  }else if(k==='thin'){
   modal('Panels and residues',formula(d.hyper?'Thin and residually connected':!d.thin?'Thinness fails':'Residual connectivity fails')+
    '<p>A panel is a pair of incident objects of different types. Thinness requires exactly two chambers at each panel. Firmness requires at least two.</p>'+
    table(['Missing type','Panels','Chambers per panel'],T.map(i=>[i+1,fmt(d.chambers/d.panels[i]),d.panels[i]]))+
    '<p>Firm · '+bool(d.firm)+'<br>Residually connected · '+bool(d.rc)+'. The generators connect the full incidence graph. The three rank-two residues are checked by graph traversal.</p>'+
    (d.hyper?'<p>Each generator takes the base chamber to its unique neighbour of that type. Connectivity makes the action transitive, and a type-preserving symmetry fixing a chamber fixes every neighbour. Thus G/K acts regularly, with kernel K of order '+d.kernel+'.</p><h3>'+surface(d.top)+'</h3><p>Euler characteristic χ = '+fmt(total(d))+' − '+fmt(3*d.chambers/2)+' + '+fmt(d.chambers)+' = '+fmt(d.top.chi)+'. An odd closed gallery reverses orientation. The computation tests word parity modulo the kernel.</p>':''))
  }else if(k==='labels'){
   modal('Reading the diagram','<p>At type i the number <b>n</b> is the index of Hᵢ. The order <b>s</b> is the number of chambers on a panel missing i, minus one.</p><p>For each pair read the edge from left to right as <b>dᵢⱼ · gᵢⱼ · dⱼᵢ</b>. The two diameters are the maximum distances from an object on each side of the rank-two residue. The gonality is half its girth. A dash means there is no cycle.</p>'+
    table(['Types i, j','dᵢⱼ','gᵢⱼ','dⱼᵢ','ord(ρᵢρⱼ)'],d.res.map((r,i)=>[glue([r.j,r.k]),r.di??'∞',r.g??'–',r.dj??'∞',d.pairs[i]]))+
    '<p>Equal labels are printed once. A triple of twos is a generalised digon, so the edge is omitted. We label this a Buekenhout diagram for firm, residually connected geometries with verified flag-transitivity under G or Autᵢ. The generator product orders need not give the true gonality.</p>')
  }else if(k==='gap'){
   const code=gapInput(d.gs);
   modal('GAP input','<p>These are the involutions on the original positions. GAP omits isolated fixed points in the cycle notation.</p><textarea readonly id="gap" rows="8" aria-label="GAP commands"></textarea><p>StructureDescription may take time for large groups.</p>');
   $('gap').value=code;$('gap').select()
  }else if(k==='cor'){
   modal('Computing correlations','<p>Autᵢ is the type-preserving automorphism group. Cor allows a global permutation of types. Its order is |Autᵢ| times the size of its image in S₃.</p>'+
    (d.hyper?'<p>Here Autᵢ ≅ G/K, where K is the kernel on objects. For each permutation π of types, form the group generated by the pairs (ρᵢ, ρ<sub>π(i)</sub>) and K × K on two copies of the vertex set. Its order equals |G|·|K| exactly when the assignment induces an automorphism of G/K.</p><p>Each successful assignment fixes the base chamber and permutes its three neighbours. This gives a splitting, so the displayed semidirect product specifies the action as well as the factors.</p>':
     '<p>We use the full typed incidence graph, allowing all six type permutations. Refinement and backtracking find its type-preserving stabilisers and lifts. This includes correlations unrelated to a symmetry of the original drawing. The export gives the permutations on objects when solved.</p><p>If the object or work limit is exceeded, we give only the order of the subgroup from the action of G/K and verified permutations of its generators. Other correlations can exist.</p>')+
    '<p>Orders and type images refer to the coset geometry. A correlation need not be visible on the input vertices.</p>')
  }
 }
 function words(a){return '<div class="words">'+a.map((w,i)=>'<button class="border" data-play="'+w+'"><span>▶ '+(i+1)+'</span><code>'+w+'</code></button>').join('')+'</div>'}
 function inspect(i){
  if(!c)return;
  const pi=permutations[i],ok=c.types.some(t=>t.join()===pi.join());
  const pair=!ok&&d.hyper&&d.kernel===1?PRMath.counterword(d,pi):null;
  modal(kind(pi)+' · '+cycles(pi),formula(ok?'Realised by a correlation':c.exact?'No such correlation':'Unresolved')+
   table(['Type','Image'],T.map(j=>[pill(j,j+1),pill(pi[j],pi[j]+1)]))+
   (pair?'<p>The first word restores all the labels. Relabelling each move produces the second word, which fails to return. Play either sequence on the graph.</p>'+words(pair):
    (d.hyper?'<p>The assignment '+T.map(j=>'ρ'+sub(j+1)+' ↦ ρ'+sub(pi[j]+1)).join(', ')+(ok?' respects every relation in the faithful quotient.':' fails to preserve the relations in the faithful quotient.')+'</p>':'<p>The action on types is checked on the objects of the geometry.</p>')))
 }
 function exportFile(){
  if(!d)return;
  const obj={schema:'Chamber Atlas PR 1',indexing:'Vertices, types, arrays and graph endpoints are zero-based. Words use 1, 2, 3. Permutations are images in order.',drawing:read(),geometry:d,correlations:c,warning:problem||null};
  const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(obj,(_,v)=>typeof v==='bigint'?v.toString():v)],{type:'application/json'}));
  link.href=url;link.download='pr-graph-'+d.n+'-vertices.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 function handle(event){
  const b=event.target.closest('[data-info],[data-tab],[data-res],[data-page],[data-blocks],[data-play],[data-perm]');
  if(!b||!d)return;
  const a=b.dataset;
  if(a.info)details(a.info);
  else if(a.blocks)showBlocks(+a.blocks?d.action.blocks||d.action.orbits:null);
  else if(a.play)play(a.play);
  else if(a.perm!==undefined)inspect(+a.perm);
  else{
   if(a.res!==undefined){centre=+a.res;tab='residue'}else tab=a.tab||a.page;
   render()
  }
 }
 $('output').onclick=handle;$('content').onclick=handle;$('export').onclick=exportFile;
 $('panel').onkeydown=e=>{if(e.target.tagName==='g'&&['Enter',' '].includes(e.key)){e.preventDefault();handle(e)}};
 return {clear,wait,fail,display,finish,lower:induced=>{partial=induced}}
}
root.PRReport={create,gapInput};
})(globalThis);
