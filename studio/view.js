'use strict';
const $=id=>document.getElementById(id), types=[0,1,2], letter='ABC', css='abc';
const ink='#152d48',gold='#ffcc4c',col=['#cf3c34','#1b64cc','#008464'];
const pretty=x=>x.toLocaleString('en-US'), label=(f,i)=>letter[i]+f.labels[i];
const ringFill=['#caebf5','#d7d4fa','#bcead9','#fbdac5','#d4e5ff','#fad6e3','#e5dcfa','#fce8b9'];
const svg=(box,inner)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" role="group" aria-label="Select a chamber">'+inner+'</svg>';
function surfaceName(s){
 if(s.orientable)return s.genus===0n?'Sphere':s.genus===1n?'Torus':'Genus '+pretty(s.genus);
 return s.genus===1n?'Projective plane':s.genus===2n?'Klein bottle':pretty(s.genus)+' crosscaps'
}
function surfaceCaption(s){
 if(!s.regular)return 'Coset flag complex';
 return s.orientable?'Orientable surface':'Non-orientable surface'
}
function flagName(f){return 'Chamber '+(f.id+1n)+' · '+types.map(i=>label(f,i)).join(' · ')}
function marker(p,r,bg,stroke,t,size,color,weight=1.5){
 return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+bg+'" stroke="'+stroke+'" stroke-width="'+weight+'"/>'+
 (t?'<text x="'+p[0]+'" y="'+(p[1]+size*.34)+'" fill="'+color+'" text-anchor="middle" font-size="'+size+'">'+t+'</text>':'')
}
function line(p,q,stroke,sw){
 return '<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linecap="round"/>'
}
function sector(f,pts,fill,mini){
 return '<g data-go="'+f.id+'" role="button" tabindex="0" aria-label="'+flagName(f)+'"><title>'+flagName(f)+'</title><polygon points="'+pts.join(' ')+'" fill="'+fill+'" stroke="#597590" stroke-width="'+(mini?1.2:1.55)+'" stroke-linejoin="round"/></g>'
}
function bead(f,p,r,size,chosen){
 const num=String(f.id+1n),text=num.length>6?'':num;
 const radius=text?r:Math.max(6,r*.52),fs=Math.min(size,r*2.7/Math.max(2,text.length));
 return '<g data-go="'+f.id+'"><title>'+flagName(f)+'</title>'+marker(p,radius,chosen?gold:ink,chosen?ink:'white',text,fs,chosen?ink:'white',chosen?2.45:1.7)+'</g>'
}
// Draw an object link. Each radial edge joins the centre to the object
// unchanged by the corresponding move. Cut copies retain their true IDs.
function flower(s,id,i,row,mini=false,fill='#dcebf8'){
 const closed=row.length===2*s.pairOrders[i],n=row.length;
 const step=2*Math.PI/(closed?n:9),start=closed?-Math.PI/2:-Math.PI/2-2*step;
 const pos=(k,r)=>[Math.cos(start+k*step)*r,Math.sin(start+k*step)*r];
 const R=mini?94:142,d=R*Math.cos(step/2),rad=mini?R*.65:d*.62, outR=mini?0:d+72;
 let mesh='',links='',dots='',objs='';
 const link=(x,y,j)=>line(x,y,'white',6.5)+line(x,y,col[j],3.7);
 for(let j=0;j<n;j++){
   const f=s.flag(row[j]),p=pos(j-.5,R),q=pos(j+.5,R),a=pos(j,rad),t=(i+1+j%2)%3;
   const node=(i+2-j%2)%3,txt=label(f,node);
   if(!mini){
     let g=s.flag(f.next[i][0]),b=pos(j,d+29),z=pos(j,outR);
     mesh+=sector(g,[p,q,z],g.id===id?gold:'#f0f5fb',false);
     links+=link(a,b,i);
     dots+=bead(g,b,15,14,g.id===id);
     objs+=marker(z,5.4,col[i],'white','',0,'white');
     const ball=(pt,k,name)=>marker(pt,17,col[k],'white',name,Math.min(15,48/name.length),'white',2.2);
     objs+=ball(q,node,txt);
     if(!closed&&j===0)objs+=ball(p,t,label(f,t));
     if(j<n-1||closed)links+=link(a,pos(j+1,rad),t)
   }
   mesh+=sector(f,[[0,0],p,q],f.id===id?gold:fill,mini);
   dots+=bead(f,a,mini?Math.min(15,149/n):18,mini?14.5:15.5,f.id===id)
 }
 const cname=label(s.flag(row[0]),i);
 objs+=marker([0,0],mini?17:21,col[i],'white',cname,Math.min(mini?14:18,(mini?48:61)/cname.length),'white',2);
 return mesh+'<g pointer-events="none">'+links+'</g>'+dots+'<g pointer-events="none">'+objs+'</g>'
}
function localView(s,id,i){
 const n=2*s.pairOrders[i],row=s.ring(id,i),side= n===4?182:n===6?208:221;
 let box=n>12?'-235 -228 470 296':[-side,-side,2*side,2*side].join(' ');
 return svg(box,flower(s,id,i,row))
}
function gridView(s,id,i,offset,columns,rows){
 const pieces=s.partition(i).rings,shown=pieces.slice(offset,offset+columns*rows);
 let out='';
 for(let k=0;k<shown.length;k++){
   let x=102+204*(k%columns),y=102+204*Math.floor(k/columns);
   out+='<g transform="translate('+x+' '+y+')">'+flower(s,id,i,shown[k],true,ringFill[(offset+k)%8])+'</g>';
 }
 return svg('0 0 '+(columns*204)+' '+204*Math.ceil(shown.length/columns),out)
}
function neighbourButton(id){
 return '<button data-go="'+id+'" title="Visit chamber '+(id+1n)+'">'+(id+1n)+'</button>'
}
function panelView(s,id){
 const f=s.flag(id);
 return '<div class="panels"><h3>Other chambers on each panel</h3>'+types.map(i=>{
   let fixed=types.filter(j=>j!==i).map(j=>label(f,j)).join(' and ');
   return '<div class="panelrow '+css[i]+'"><p>Fix <b>'+fixed+'</b> · Change '+letter[i]+'</p>'+f.next[i].map(neighbourButton).join('')+'</div>'
 }).join('')+'</div>'
}
function tableView(s,id,offset,rows){
 let body='';
 for(let x=offset;x<offset+BigInt(rows)&&x<s.count;x++){
   const f=s.flag(x);
   body+='<tr class="'+(x===id?'live':'')+'"><td>'+neighbourButton(x)+'</td>'+types.map(i=>'<td class="'+css[i]+'">'+f.next[i].map(neighbourButton).join('')+'</td>').join('')+'</tr>'
 }
 return '<table class="'+(s.regular?'':'thick ')+(s.count>99999n?'long':'')+'"><thead><tr><th>Chamber</th>'+types.map(i=>'<th class="'+css[i]+'">Change '+letter[i]+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>'
}
function mathNotes(s){
 const t=s.test;
 let h='<h3>From swaps to chambers</h3><p>Each generator ρᵢ swaps the ends of every edge of colour i simultaneously. A stabiliser chain gives the order of the generated permutation group by multiplying its successive orbit lengths.</p>';
 h+='<p class="resultLine">|G| = '+s.chain.map(l=>l.reps.length).filter(x=>x>1).join(' × ')+' = '+pretty(s.order)+'</p>';
 if(!t.isPath)h+='<p>This tree has a vertex of degree three. Its coset geometry is a regular hypertope. Each group element corresponds to exactly one chamber.</p>';
 else {
  h+='<h3>Path test</h3><p>Reading from one end gives <b>'+t.word.map(c=>c+1).join('')+'</b>. A colour is split if it occurs in both odd and even positions. '+(t.split.length?'The split colours are {'+t.split.map(x=>x+1).join(', ')+'}.':'There are no split colours.')+'</p>';
  h+='<p>For each pair of colours, keep just those edges. Put each nontrivial path component into one of two lists according to the colour in odd positions of the original path. For a single even-position edge use the other colour. Take the least common multiple of the vertex counts in each list, using 1 for an empty list. Let d be the gcd of these two numbers.</p>';
  h+='<p class="resultLine">d₁₂ = '+t.d[2]+'　 d₁₃ = '+t.d[1]+'　 d₂₃ = '+t.d[0]+'</p>';
  h+='<p>The geometry is a regular hypertope precisely when there are no split colours or at least one d exceeds 1. This path '+(s.regular?'passes':'fails')+' the test.</p>'
 }
 h+='<h3>Count the objects</h3><p>Delete colour i. On each remaining path, the product of the other two generators is a cycle on its vertices. Its global order m is the least common multiple of the path sizes. The cosets of the dihedral subgroup of order 2m give |G| / (2m) objects of this type.</p>';
 h+='<table><thead><tr><th>Type</th><th>Path sizes</th><th>m</th><th>Objects</th></tr></thead><tbody>'+types.map(i=>'<tr><th class="'+css[i]+'">'+letter[i]+'</th><td>'+s.paths[i].join(', ')+'</td><td>'+s.pairOrders[i]+'</td><td>'+pretty(s.objects[i])+'</td></tr>').join('')+'</tbody></table>';
 if(!s.regular){
   h+='<h3>Why there is no surface</h3><p>'+(t.kind==='ip'?'The intersection property fails. The natural group is transitive on chambers, but a panel missing '+letter[t.split[0]]+' has four completions.':'The intersection property holds, but the natural group has two chamber orbits of size |G|. Every panel has four completions. The orbit number distinguishes the two kinds of flags, even when the displayed tokens agree.')+'</p><p>The flag complex has '+pretty(s.count)+' chambers. It cannot be a closed surface because at least one edge belongs to four triangles.</p>';
   h+='<p>If we keep only the generator moves on G, gluing one triangle per permutation gives a different surface. Its Euler characteristic is '+pretty(s.chi)+' ('+surfaceName(s).toLowerCase()+'). This is the Cayley construction, separate from the full coset complex shown here.</p>'
 }else{
   h+='<h3>Identify the surface</h3><p>Each chamber is a triangle. Two triangles meet along every edge, and the link of each vertex is a cycle. Thus V is the object count, F = |G| and E = 3F / 2.</p>';
   h+='<p class="resultLine">χ = V − E + F = '+pretty(s.V)+' − '+pretty(s.E)+' + '+pretty(s.count)+' = '+pretty(s.chi)+'</p>';
   h+='<p>Orientability is equivalent to bipartiteness of the chamber graph. The group calculation tracks the parity of the number of moves in a word. '+(s.orientable?'Every word for the identity has even length, so parity gives a consistent two-colouring.':'An odd-length word fixes the starting chamber. This odd closed walk prevents a consistent two-colouring.')+'</p>';
   h+='<p class="resultLine">'+(s.orientable?'Genus g = (2 − χ) / 2 = ':'Crosscaps k = 2 − χ = ')+pretty(s.genus)+'</p>'
 }
 return h
}
