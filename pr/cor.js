/*
 * Exact correlations on the objects of a small rank-three incidence system.
 * A correlation permutes types globally, and preserves incidence in both
 * directions. No assumption of thinness, flag transitivity or faithfulness
 * of the input group on those objects is needed here.
 *
 * counts = [n0,n1,n2]; edges = pairs of global, zero-based object numbers,
 * grouped by type. Images in gens and types are zero-based. aut counts
 * type-preserving permutations only. A null result means the budget was
 * exhausted. Partial orders are never returned.
 */
(function (root) {
  'use strict';
  const MAX_OBJECTS=820, MAX_MS=2000, STOP={};
  const permutations=[[0,1,2],[0,2,1],[1,0,2],[2,1,0],[1,2,0],[2,0,1]];

  function solve(counts,edges,options={}) {
    if(!Array.isArray(counts)||counts.length!==3||
       !counts.every(c=>Number.isSafeInteger(c)&&c>0)||!Array.isArray(edges))
      throw new TypeError('Expected three positive type sizes and a list of incident pairs.');
    const n=counts[0]+counts[1]+counts[2];
    const maxObjects=Number.isFinite(options.maxObjects)?Math.min(MAX_OBJECTS,options.maxObjects):MAX_OBJECTS;
    const maxMs=Number.isFinite(options.maxMs)?Math.min(MAX_MS,options.maxMs):MAX_MS;
    if(n>maxObjects || edges.length>n*n || maxMs<=0)return null;
    const now=root.performance ? ()=>root.performance.now() : Date.now;
    const deadline=now()+maxMs;
    let budget=90000000;
    function spend(k) {
      budget-=k;
      if(budget<0 || now()>deadline)throw STOP;
    }
    try {
      const type=Array.from({length:n},(_,i)=>i<counts[0]?0:i<counts[0]+counts[1]?1:2);
      const adj=Array.from({length:n},()=>new Uint8Array(n));
      for(const [a,b] of edges) {
        if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=n||b>=n)
          throw new RangeError('Incident pair outside the object set.');
        if(a===b)continue; // Reflexive incidences are implicit.
        if(type[a]===type[b])throw new RangeError('Distinct objects of one type cannot be incident.');
        adj[a][b]=adj[b][a]=1;
      }

      // Collapse equal neighbourhoods within a type. Each class contributes
      // an independent symmetric group; quotient isomorphisms must preserve
      // class size and lift by matching the members in their original order.
      const twins=new Map();
      for(let a=0;a<n;a++) {
        const key=type[a]+'|'+adj[a].join('');
        if(!twins.has(key))twins.set(key,[]);
        twins.get(key).push(a);
      }
      const classes=Array.from(twins.values()), m=classes.length;
      const neighbours=classes.map(([a])=>{
        const row=[];
        for(let i=0;i<m;i++)if(adj[a][classes[i][0]])row.push(i);
        return row;
      });
      const arcCount=neighbours.reduce((sum,row)=>sum+row.length,0);
      const bins=[new Map(),new Map(),new Map()];
      let kernel=1n;
      classes.forEach((c,i)=>{
        const bin=bins[type[c[0]]];
        if(!bin.has(c.length))bin.set(c.length,[]);
        bin.get(c.length).push(i);
        for(let j=2;j<=c.length;j++)kernel*=BigInt(j);
      });
      const index=Array.from({length:n},(_,i)=>i);
      const gens=[], quotientGens=[];
      for(const c of classes)if(c.length>1) {
        const p=index.slice();
        p[c[0]]=c[1];p[c[1]]=c[0];gens.push(p);
        if(c.length>2) {
          const cycle=index.slice();
          c.forEach((x,i)=>cycle[x]=c[(i+1)%c.length]);
          gens.push(cycle);
        }
      }
      function add(g) {
        if((gens.length+1)*n>1000000)throw STOP;
        quotientGens.push(g);
        const lift=new Array(n);
        classes.forEach((c,i)=>c.forEach((x,j)=>lift[x]=classes[g[i]][j]));
        gens.push(lift);
      }

      // Each cell is a pair [source,target]. Refine both sides together by
      // neighbour counts into each splitter. The largest new part may be
      // omitted from the queue: its count is the parent's minus the others.
      const l=new Uint16Array(m),r=new Uint16Array(m);
      const leftCell=new Uint16Array(m),rightCell=new Uint16Array(m);
      const touched=new Uint8Array(m);
      function record(j,part) {
        for(const x of part[0])leftCell[x]=j;
        for(const x of part[1])rightCell[x]=j;
      }
      function refine(cells,work) {
        spend(3*m);
        for(let j=0;j<cells.length;j++)record(j,cells[j]);
        for(let pos=0;pos<work.length;pos++) {
          // A discrete bijection is checked explicitly in witness().
          if(cells.length===m)break;
          const [a,b]=work[pos];
          const affected=[];
          l.fill(0);r.fill(0);touched.fill(0);
          let cost=m;
          for(const x of a) {
            cost+=neighbours[x].length;
            for(const y of neighbours[x]) {
              l[y]++;
              const j=leftCell[y];
              if(!touched[j]) {touched[j]=1;affected.push(j);}
            }
          }
          for(const x of b) {
            cost+=neighbours[x].length;
            for(const y of neighbours[x]) {
              r[y]++;
              const j=rightCell[y];
              if(!touched[j]) {touched[j]=1;affected.push(j);}
            }
          }
          spend(cost);
          // Unaffected cells have neighbour counts zero on both sides.
          for(const j of affected) {
            const [u,v]=cells[j];
            budget-=2*u.length;
            if(u.length===1) {
              if(l[u[0]]!==r[v[0]])return null;
              continue;
            }
            const first=l[u[0]];
            let i=1;
            while(i<u.length&&l[u[i]]===first)i++;
            if(i===u.length) {
              for(const x of v)if(r[x]!==first)return null;
              continue;
            }
            const parts=new Map();
            for(const x of u) {
              if(!parts.has(l[x]))parts.set(l[x],[[],[]]);
              parts.get(l[x])[0].push(x);
            }
            for(const x of v) {
              const part=parts.get(r[x]);
              if(!part)return null;
              part[1].push(x);
            }
            let largest=null;
            for(const part of parts.values()) {
              if(part[0].length!==part[1].length)return null;
              if(!largest || part[0].length>largest[0].length)largest=part;
            }
            // Members of the largest class keep their previous cell index.
            cells[j]=largest;
            for(const part of parts.values())if(part!==largest) {
              record(cells.length,part);
              cells.push(part);work.push(part);
            }
          }
        }
        return cells;
      }
      function initial(sigma) {
        const cells=[];
        for(let t=0;t<3;t++) {
          if(counts[t]!==counts[sigma[t]])return null;
          for(const [size,u] of bins[t]) {
            const v=bins[sigma[t]].get(size);
            if(!v||v.length!==u.length)return null;
            cells.push([u,v]);
          }
        }
        return refine(cells,cells.slice());
      }
      function pivot(cells) {
        let j=-1, size=m+1;
        for(let i=0;i<cells.length;i++) {
          const k=cells[i][0].length;
          if(k>1 && k<size) {size=k;j=i;if(size===2)break;}
        }
        return j;
      }
      function branch(cells,j,y) {
        const [u,v]=cells[j], fixed=[[u[0]],[y]];
        const copy=cells.slice();
        copy[j]=[u.slice(1),v.filter(x=>x!==y)];
        copy.push(fixed);
        return refine(copy,[fixed]);
      }
      // Individualisation and refinement with complete backtracking. An
      // arbitrary within-cell pairing often works immediately. In all cases
      // an explicit edge check certifies the bijection before we use it.
      function witness(cells) {
        if(!cells)return null;
        spend(m+arcCount);
        const g=new Array(m);
        for(const [a,b] of cells)for(let k=0;k<a.length;k++)g[a[k]]=b[k];
        for(let i=0;i<m;i++)for(const j of neighbours[i]) {
          if(adj[classes[g[i]][0]][classes[g[j]][0]])continue;
          const p=pivot(cells);
          if(p<0)return null;
          for(const y of cells[p][1]) {
            const found=witness(branch(cells,p,y));
            if(found)return found;
          }
          return null;
        }
        return g;
      }
      function orbit(x,mark) {
        const queue=[x];mark[x]=1;
        for(let i=0;i<queue.length;i++) {
          spend(quotientGens.length+1);
          for(const g of quotientGens) {
            const y=g[queue[i]];
            if(!mark[y]) {mark[y]=1;queue.push(y);}
          }
        }
        return queue.length;
      }

      // First generate the entire point stabiliser, then add representatives
      // until every possible image of x is proved reachable or impossible.
      // No successful images outside the known orbit can then remain.
      function stabiliser(cells) {
        const p=pivot(cells);
        if(p<0)return 1n;
        const cell=cells[p][0], x=cell[0];
        const child=stabiliser(branch(cells,p,x));
        const reached=new Uint8Array(m), excluded=new Uint8Array(m);
        let size=orbit(x,reached);
        for(const y of cell) {
          if(reached[y]||excluded[y])continue;
          const g=witness(branch(cells,p,y));
          if(g) {
            add(g);
            reached.fill(0);size=orbit(x,reached);
          } else orbit(y,excluded);
        }
        return child*BigInt(size);
      }
      const aut=kernel*stabiliser(initial(permutations[0]));
      const types=[permutations[0].slice()];
      for(const sigma of permutations.slice(1)) {
        const g=witness(initial(sigma));
        if(g) {types.push(sigma.slice());add(g);}
      }
      spend(1);
      return {order:aut*BigInt(types.length),aut,types,gens};
    } catch(e) {
      if(e===STOP)return null;
      throw e;
    }
  }
  // solve() always includes a complete generating set of the type kernel
  // before adding the lifts of the nonidentity type permutations. In a
  // coset system all flags extend to chambers and the three identity cosets
  // have local numbers zero. Their orbit therefore tests flag transitivity.
  function flagTransitive(counts,gens,chamberCount) {
    const limit=Number(chamberCount);
    if(!Number.isSafeInteger(limit)||limit<1||limit>100000||
       !Array.isArray(counts)||counts.length!==3||!counts.every(c=>Number.isSafeInteger(c)&&c>0)||
       !Array.isArray(gens))return null;
    const [u,v,w]=counts,n=u+v+w;
    if(n>MAX_OBJECTS||u*v*w<limit||n*gens.length>1000000)return null;
    if(limit===1)return true;
    const now=root.performance ? ()=>root.performance.now() : Date.now;
    const deadline=now()+300;
    const kernel=gens.filter(g=>g[0]<u&&g[u]>=u&&g[u]<u+v&&g[u+v]>=u+v);
    // Twin permutations can be numerous. Skip the generators that fix
    // this chamber and use each other one at its first moved object.
    const moving=Array.from({length:n},(_,i)=>kernel.filter(g=>g[i]!==i));
    const seen=new Uint32Array(Math.ceil(u*v*w/32)),queue=new Uint32Array(limit);
    let tail=1,work=0;
    seen[0]=1;
    for(let i=0;i<tail;i++) {
      work+=kernel.length;
      if(work>4000000||((i&31)===0&&now()>deadline))return null;
      const z=queue[i],a=Math.floor(z/(v*w)),b=u+Math.floor(z/w)%v,c=u+v+z%w;
      for(let j=0;j<3;j++)for(const g of moving[j===0?a:j===1?b:c]) {
        if((j>0&&g[a]!==a)||(j===2&&g[b]!==b))continue;
        const out=(g[a]*v+g[b]-u)*w+g[c]-u-v;
        const cell=out>>>5,bit=1<<(out&31);
        if(seen[cell]&bit)continue;
        seen[cell]|=bit;
        queue[tail++]=out;
        if(tail===limit)return true;
      }
    }
    return false;
  }
  root.PRCor=Object.freeze({solve,flagTransitive,MAX_OBJECTS,MAX_MS});
  if(typeof module!=='undefined'&&module.exports)module.exports=root.PRCor;
})(globalThis);
