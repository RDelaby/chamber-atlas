/*
 * Exact permutation and surface calculations for Chamber Atlas.
 * Vertices and colours are zero-based. compose(p,q) applies q first.
 * No chamber enumeration is needed, even for alternating and symmetric groups.
 */
(function (root) {
  'use strict';
  const MAX_VERTICES = 32;
  const identity = n => Array.from({length:n}, (_,i) => i);
  const compose = (p,q) => Array.from(q, j => p[j]);
  const inverse = p => {
    const q = new Array(p.length);
    for (let i=0; i<p.length; i++) q[p[i]]=i;
    return q;
  };

  function generators(n, edges) {
    if (!Number.isInteger(n) || n<1 || n>MAX_VERTICES)
      throw new RangeError('Choose between 1 and '+MAX_VERTICES+' vertices.');
    const g = [identity(n),identity(n),identity(n)];
    for (const [u,v,c] of edges) {
      if (![u,v,c].every(Number.isInteger) || u<0 || v<0 || u>=n || v>=n || c<0 || c>2)
        throw new RangeError('Check the vertices and colour of each edge.');
      if (u===v) throw new Error('An edge must have two distinct ends.');
      if (g[c][u]!==u || g[c][v]!==v)
        throw new Error('Two edges meeting at a vertex must have different colours.');
      g[c][u]=v;
      g[c][v]=u;
    }
    return g;
  }

  // Deterministic Schreier–Sims, with base 0,...,n-1. Level i fixes the
  // earlier points. rep[v] maps i to v. The extra byte at index n records
  // the parity of the length of the word for a permutation. This is equivalent
  // to lifting every original generator by the same additional transposition.
  function groupInfo(gs) {
    if (!gs.length) return {order:1n,orientable:true,chain:[]};
    const n=gs[0].length;
    if (n>96) throw new RangeError('The permutation degree is too large for this explorer.');
    const id=Uint8Array.from(identity(n+1));
    id[n]=0;
    let oddIdentity=false;
    const levels=Array.from({length:n},(_,i)=>{
      const rep=new Array(n), inv=new Array(n);
      rep[i]=inv[i]=id;
      return {points:[i], rep, inv, generators:[], cursor:[]};
    });

    // Grow the orbit if the step s from u reaches a previously unseen v.
    // Previously chosen representatives stay fixed, so old checks remain valid.
    function extend(L,s,u) {
      const v=s[u];
      if (L.rep[v]) return;
      const t=L.rep[u], a=new Uint8Array(n+1), b=new Uint8Array(n+1);
      for (let k=0;k<n;k++) {
        a[k]=s[t[k]];
        b[a[k]]=k;
      }
      a[n]=b[n]=s[n]^t[n];
      L.rep[v]=a; L.inv[v]=b; L.points.push(v);
    }

    function insert(s,j) {
      if (j===n) {
        if (s[n]) oddIdentity=true;
        return;
      }
      // A strong generator fixing 0,...,j-1 belongs at every level <= j.
      for (let i=0;i<=j;i++) {
        const L=levels[i], m=L.points.length;
        L.generators.push(s);
        L.cursor.push(0);
        // Only the new generator needs testing at old points. From every
        // new point continue with all generators until the orbit is closed.
        for (let k=0;k<m && L.points.length<n-i;k++) extend(L,s,L.points[k]);
        for (let k=m;k<L.points.length && L.points.length<n-i;k++)
          for (const g of L.generators) extend(L,g,L.points[k]);
      }
    }

    for (const p of gs) {
      if (p.length!==n || new Set(p).size!==n ||
          p.some(x=>!Number.isInteger(x) || x<0 || x>=n))
        throw new Error('Each generator must permute the same set of points.');
      const s=new Uint8Array(n+1);
      s.set(p); s[n]=1;
      let j=0;
      while (j<n && s[j]===j) j++;
      insert(s,j);
    }

    // Check each Schreier generator rep[s(u)]^(-1) s rep[u] once.
    // Sift down the already built transversals. A failure at j supplies
    // a new generator strictly enlarging the orbit of j. Recheck deeper
    // levels first. There are at most n(n-1)/2 such enlargements.
    const x=new Uint8Array(n+1);
    let i=n-1;
    outer: while (i>=0) {
      const L=levels[i];
      for (let h=0;h<L.generators.length;h++) {
        const s=L.generators[h];
        while (L.cursor[h]<L.points.length) {
          const u=L.points[L.cursor[h]++], t=L.rep[u], b=L.inv[s[u]];
          x[n]=b[n]^s[n]^t[n];
          for (let k=i+1;k<n;k++) x[k]=b[s[t[k]]];
          for (let j=i+1;j<n;j++) {
            if (x[j]===j) continue;
            const r=levels[j].inv[x[j]];
            if (!r) {
              const residual=x.slice();
              for (let k=0;k<j;k++) residual[k]=k;
              insert(residual,j);
              i=j;
              continue outer;
            }
            x[n]^=r[n];
            for (let k=j+1;k<n;k++) x[k]=r[x[k]];
          }
          if (x[n]) oddIdentity=true;
        }
      }
      i--;
    }
    // A surviving odd word for the identity is exactly an odd closed
    // gallery. Otherwise every Schreier relation respects word parity.
    let order=1n;
    for (const L of levels) order*=BigInt(L.points.length);
    const chain=levels.map(L=>{
      const points=L.points.sort((a,b)=>a-b);
      const digits=new Int16Array(n).fill(-1);
      points.forEach((v,j)=>digits[v]=j);
      return {digits, reps:points.map(v=>L.rep[v].slice(0,n)), inv:points.map(v=>L.inv[v].slice(0,n))};
    });
    return {order,orientable:!oddIdentity,chain};
  }

  // Sifting gives a unique product of representatives. The orbit sizes
  // are mixed radices, in base order. The identity has all digits zero.
  function rank(chain,w) {
    const n=chain.length;
    if (w.length!==n) throw new RangeError('Wrong permutation degree.');
    const x=Array.from(w);
    let idx=0n;
    for (let i=0;i<n;i++) {
      const L=chain[i], d=L.digits[x[i]];
      if (d===undefined || d<0) throw new RangeError('Permutation outside this group.');
      idx=idx*BigInt(L.reps.length)+BigInt(d);
      if (d) {
        const h=L.inv[d];
        for (let j=i+1;j<n;j++) x[j]=h[x[j]];
      }
    }
    return idx;
  }

  function unrank(chain,index) {
    let code=BigInt(index);
    if (code<0n) throw new RangeError('Negative chamber index.');
    const n=chain.length;
    const x=identity(n);
    for (let i=n-1;i>=0 && code>0n;i--) {
      const L=chain[i], radix=BigInt(L.reps.length);
      const d=Number(code%radix);
      code/=radix;
      if (d) {
        const h=L.reps[d];
        for (let j=i;j<n;j++) x[j]=h[x[j]];
      }
    }
    if (code) throw new RangeError('Chamber index too large.');
    return x;
  }

  function componentSizes(g, omit) {
    const n=g[0].length, seen=new Uint8Array(n), sizes=[];
    for (let start=0;start<n;start++) {
      if (seen[start]) continue;
      const queue=[start];
      seen[start]=1;
      for (let j=0;j<queue.length;j++) {
        for (let c=0;c<3;c++) {
          if (c===omit) continue;
          const v=g[c][queue[j]];
          if (!seen[v]) { seen[v]=1; queue.push(v); }
        }
      }
      sizes.push(queue.length);
    }
    return sizes.sort((a,b)=>b-a);
  }

  const gcd = (a,b) => {while (b) [a,b]=[b,a%b];return a;};
  const lcm = (a,b) => a/gcd(a,b)*b;

  // Surface of the coloured Cayley chamber graph. It always has one
  // triangle per element. Checking whether it also recovers the *coset*
  // geometry (especially for paths) is a separate question.
  function analyse(n,edges) {
    const g=generators(n,edges);
    if (edges.length!==n-1 || componentSizes(g,-1).length!==1)
      throw new Error('Join every vertex into one connected tree without cycles.');
    if (g.some(p=>p.every((x,j)=>x===j)))
      throw new Error('Use all three colours to build a rank-three chamber system.');
    // On a two-colour path with d vertices, the two alternating matchings
    // multiply to a d-cycle. The index i always means “omit colour i”.
    const paths=[0,1,2].map(i=>componentSizes(g,i));
    const pairOrders=paths.map(sizes=>sizes.reduce(lcm,1));
    const {order,orientable,chain}=groupInfo(g);
    const objects=pairOrders.map(m=>order/(2n*BigInt(m)));
    const chi=objects[0]+objects[1]+objects[2]-order/2n;
    const genus=orientable ? (2n-chi)/2n : 2n-chi;
    return {order,pairOrders,orientable,chi,genus,objects,generators:g,paths,chain};
  }

  const api=Object.freeze({
    MAX_VERTICES, identity, compose, inverse, generators, groupInfo,
    groupOrder:gs=>groupInfo(gs).order, analyse, rank, unrank
  });
  root.TreeMath=api;
  if (typeof module!=='undefined' && module.exports) module.exports=api;
})(globalThis);
/*
 * Rank-three cosets of properly coloured trees.
 * Inputs are vertex count n and triples [u, v, colour], all zero-based.
 * A panel missing one type has four completions in the 'ip' case
 * (only for the split colour). In the 'flag' case all panels have four.
 * The Cayley surface is then different from the coset flag complex.
 */
const TreePath = (() => {
  function gcd(a, b) {
    while (b !== 0n) [a, b] = [b, a % b];
    return a;
  }

  function check(n, edges) {
    if (!Number.isInteger(n) || n < 4 || !Array.isArray(edges) || edges.length !== n - 1) {
      throw new Error('Use a tree with all three colours.');
    }
    const graph = Array.from({length: n}, () => []);
    const used = new Uint8Array(n);
    let colours = 0;
    for (const [u, v, c] of edges) {
      if (!Number.isInteger(u) || !Number.isInteger(v) || u < 0 || v < 0 ||
          u >= n || v >= n || u === v || !Number.isInteger(c) || c < 0 || c > 2) {
        throw new Error('Invalid edge or colour.');
      }
      const bit = 1 << c;
      if ((used[u] | used[v]) & bit) throw new Error('Incident edges must have different colours.');
      used[u] |= bit;
      used[v] |= bit;
      colours |= bit;
      graph[u].push([v, c]);
      graph[v].push([u, c]);
    }
    if (colours !== 7) throw new Error('Use all three colours.');
    const seen = new Set([0]);
    for (const u of seen) for (const [v] of graph[u]) seen.add(v);
    if (seen.size !== n) throw new Error('The tree must be connected.');

    // A branch forces all compatible edge labellings to be uniform.
    if (graph.some(row => row.length === 3)) {
      return {kind: 'regular', isPath: false, word: [], split: [], d: []};
    }

    // Read the path from either end. Reversal preserves the split colours
    // and may swap the two LCM lists, which does not affect their gcd.
    const parity = [0, 0, 0], word = [];
    let prev = -1, u = graph.findIndex(row => row.length === 1);
    for (;;) {
      const edge = graph[u].find(([v]) => v !== prev);
      if (!edge) break;
      const [v, c] = edge;
      parity[c] |= 1 << (word.length & 1);
      word.push(c);
      prev = u;
      u = v;
    }
    const types = [0, 1, 2];
    const split = types.filter(c => parity[c] === 3);
    const d = types.map(missing => {
      const a = (missing + 1) % 3;
      const lists = [1n, 1n];
      for (let i = 0; i < word.length;) {
        if (word[i] === missing) { i++; continue; }
        let j = i + 1;
        while (j < word.length && word[j] !== missing) j++;
        // Starting at an even index selects the first colour of the run.
        // At an odd index, select its partner, even for an isolated edge.
        const k = Number(word[i] !== a) ^ (i & 1);
        const m = BigInt(j - i + 1); // vertices, not edges
        lists[k] = (lists[k] / gcd(lists[k], m)) * m;
        i = j;
      }
      const g = gcd(lists[0], lists[1]);
      return g <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(g) : g.toString();
    });
    const irregular = split.length > 0 && d.every(g => g === 1);
    const kind = !irregular ? 'regular' : split.length === 1 ? 'ip' : 'flag';
    return {kind, isPath: true, word, split, d};
  }
  return {check};
})();
// Vertex, colour and chamber indices start at zero internally.
const Chambers = (() => {
  const {identity, compose:mul,rank,unrank}=TreeMath, types=[0,1,2];
  const power=(r,t)=>{
    let a=identity(r.length);
    for(;t;t>>=1,r=mul(r,r))if(t&1)a=mul(a,r);
    return a
  };
  // Lexicographically first image w R^k. After minimising one position
  // only powers differing by the length of its cycle can still be used.
  function minRotation(w,r){
    for(let i=0;i<r.length;i++)if(r[i]!==i){
      let j=i,d=0,best=0,x=w[i];
      do{if(w[j]<x){x=w[j];best=d}d++;j=r[j]}while(j!==i);
      if(best)w=mul(w,power(r,best));
      r=power(r,d)
    }
    return w
  }
  function analyse(n,edges){
    const test=TreePath.check(n,edges), data=TreeMath.analyse(n,edges);
    const partial=types.map(()=>identity(n));
    if(test.kind!=='regular'){
      const adj=Array.from({length:n},()=>[]);
      for(let [x,y,c] of edges){adj[x].push([y,c]);adj[y].push([x,c])}
      let prev=-1,x=adj.findIndex(a=>a.length===1);
      for(let k=0;k<n-1;k++){
        const [y,c]=adj[x].find(([v])=>v!==prev);
        if(k%2===0){partial[c][x]=y;partial[c][y]=x}
        prev=x;x=y
      }
    }
    const count=data.order*(test.kind==='flag'?2n:1n);
    const sizes=types.map(i=>test.kind==='flag'||(test.kind==='ip'&&test.split[0]===i)?4:2);
    const V=data.objects.reduce((a,b)=>a+b), E=sizes.reduce((a,s)=>a+count/BigInt(s),0n);
    return {...data,n,partial,count,sizes,V,E,test,regular:test.kind==='regular'}
  }
  class System{
    constructor(data){
      Object.assign(this,data);
      this.rot=types.map(i=>mul(this.generators[(i+1)%3],this.generators[(i+2)%3]));
      this.names=types.map(()=>new Map());
      this.indexed=this.regular&&this.count<=12000n;
      this.pieces=types.map(()=>null);
      this.records=new Map()
    }
    tokens(id){
      let v=unrank(this.chain,id%this.order);
      return id>=this.order ? mul(v,this.partial[0]) : v
    }
    number(v,b){
      return b?this.order+rank(this.chain,mul(v,this.partial[0])):rank(this.chain,v)
    }
    // A thick panel adds two more neighbours. For a two-orbit path,
    // a token display v in the second orbit stands for g=v s_0, where
    // s_i swaps the odd-position edges of colour i. Its i-panel has
    // common representative v s_i, its type i object is v s_j G_i (j!=i).
    neighbours(id,v=this.tokens(id)){
      const orbit=id>=this.order;
      return types.map(i=>{
        const r=this.generators[i], a=[this.number(mul(v,r),orbit)];
        if(this.sizes[i]===4){
          let u=mul(v,this.partial[i]),b=this.test.kind==='flag'&&!orbit;
          a.push(this.number(u,b),this.number(mul(u,r),b))
        }
        return a
      })
    }
    // In a small regular system index the disjoint two-colour cycles once.
    partition(i){
      if(this.pieces[i])return this.pieces[i];
      const rings=[],of=new Int32Array(Number(this.count)).fill(-1);
      for(let j=0;j<of.length;j++){
        if(of[j]!==-1)continue;
        let x=BigInt(j),v=this.tokens(x),ring=[];
        for(let k=0;k<2*this.pairOrders[i];k++){
          of[Number(x)]=rings.length;
          ring.push(x);
          v=mul(v,this.generators[(i+1+k%2)%3]);
          x=rank(this.chain,v)
        }
        rings.push(ring)
      }
      return this.pieces[i]={rings,of}
    }
    // The dihedral coset w G_i consists of the two rotation orbits.
    // Use its exact least word as key even when |G| is enormous.
    canonical(w,i){
      const r=this.rot[i],s=this.generators[(i+1)%3];
      const x=minRotation(w,r),y=minRotation(mul(w,s),r);
      for(let k=0;k<w.length;k++)if(x[k]!==y[k])return x[k]<y[k]?x:y;
      return x
    }
    object(id,i,v=this.tokens(id)){
      if(this.indexed)return this.partition(i).of[Number(id)]+1;
      const w=id>=this.order?mul(v,this.partial[(i+1)%3]):v;
      const key=this.canonical(w,i).join(','),bank=this.names[i];
      if(!bank.has(key))bank.set(key,bank.size+1);
      return bank.get(key)
    }
    flag(id){
      if(this.records.has(id))return this.records.get(id);
      const v=this.tokens(id);
      const f={id,v,labels:types.map(i=>this.object(id,i,v)),next:this.neighbours(id,v)};
      if(this.records.size>=1500)this.records.clear();
      this.records.set(id,f);return f
    }
    ring(id,i){
      const size=2*this.pairOrders[i];
      if(size<=12&&this.indexed)return this.partition(i).rings[this.partition(i).of[Number(id)]];
      let v=this.tokens(id),row=[];
      if(size<=12)v=this.canonical(v,i);
      else for(let j=0;j<2;j++)v=mul(v,this.generators[(i+2-j)%3]);
      for(let j=0;j<(size<=12?size:5);j++){
        row.push(rank(this.chain,v));v=mul(v,this.generators[(i+1+j%2)%3])
      }
      return row
    }
  }
  return {analyse,System}
})();
if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope){
  self.onmessage=({data:{n,edges}})=>{
    try{self.postMessage({result:Chambers.analyse(n,edges)})}
    catch(e){self.postMessage({error:e.message})}
  }
}
