/* Run with node tests/moves.cjs. The viewers supply the real button handlers,
   geometry, projection and depth buffer. Stub only the browser and the clock. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

function viewer(page) {
  const html = fs.readFileSync(path.join(__dirname, '..', page, 'index.html'), 'utf8');
  const js = html.split('<script>').pop().split('</script>')[0];
  const elements = new Map(), listeners = {};
  const ctx = new Proxy({
    createImageData: (w,h) => ({data: new Uint8ClampedArray(w*h*4)}),
    measureText: () => ({width: 8})
  }, {get: (o,k) => o[k] ?? (() => {})});
  class Element {
    style = {setProperty() {}};
    classList = {toggle() {}};
    clientWidth = 480;
    clientHeight = 360;
    dataset = {};
    value = '1';
    addEventListener() {}
    setAttribute(k,v) {this[k]=v}
    getContext() {return ctx}
    querySelector() {return new Element()}
    querySelectorAll() {return []}
    append(e) {if(e.id) elements.set(e.id,e)}
    click() {this.onclick({target:this})}
  }
  const document = {
    getElementById(id) {
      if(!elements.has(id))elements.set(id,new Element());
      return elements.get(id);
    },
    createElement: () => new Element(),
    addEventListener() {},
    fonts:{ready:{then() {}}}
  };
  const location = {hash:'#sphere',protocol:'https:'};
  const window = {location,addEventListener(k,f) {listeners[k]=f}};
  let clock = 1000;
  const end = js.lastIndexOf('})();');
  assert(end>0);
  const api = `return {
    models, el, screen, visit, frame, setZoom,
    get active(){return active}, get view(){return [camera,zoom,pan]},
    get transit(){return transit},
    selectModel(i){${page==='comb'?'reset()':page==='maps'?'surface(i)':'reset(i)'}},
    ${page==='maps'?`play, movePoint, project,
      endTour(){time=29.99;remaining=1;el('both').checked=true;play(true)},
      get paused(){return !playing}, get time(){return time}, get model(){return d}`:''}
  };})();`;
  const run = Function('performance','document','window','location','ResizeObserver',
    'requestAnimationFrame','matchMedia','return '+js.slice(0,end).trimStart()+api);
  const m = run({now:()=>clock},document,window,location,class{observe(){}},()=>1,()=>({matches:false}));
  m.step = (ms=1100) => m.frame(clock+=ms);
  m.key = key => listeners.keydown({key,target:{matches:()=>false},preventDefault(){}});
  m.move = k => m.el('move'+k).click();
  m.advance = ms => {clock+=ms};
  m.bead = () => {
    const {edge,reverse,start,duration}=m.transit;
    const t=(clock-start)/duration;
    return edge.dual(reverse?1-t:t).p;
  };
  return m;
}
function near(a,b) {assert(Math.hypot(...a.map((x,i)=>x-b[i]))<1e-6)}
let count=0;
for(const page of ['comb','explore','maps']) {
  const m=viewer(page);
  for(const [i,d] of m.models.entries()) {
    m.selectModel(i);
    m.step();
    const positions=d.faces.map(f=>f.p.slice()), startView=structuredClone(m.view);
    for(const f of d.faces)for(let k=0;k<3;k++) {
      m.visit(f,false);m.advance(1000);
      m.move(k);
      const g=m.active, edge=f.e[k], w=f.w.slice();
      d.sw.forEach((s,j)=>{
        if(s && j%3===k){const [a,b]=s;[w[a],w[b]]=[w[b],w[a]]}
      });
      assert.deepEqual(g.w,w);
      assert(g.e[k]===edge && m.transit.edge===edge);
      for(let j=0;j<3;j++)assert.equal(f.a[j]===g.a[j],j!==k);
      near(m.bead(),f.p);
      near(edge.dual(m.transit.reverse?0:1).p,g.p);
      if(page==='maps'&&d.torus){
        near(m.movePoint(edge,+m.transit.reverse,true).p,m.project(f.q,true).p);
        near(m.movePoint(edge,+!m.transit.reverse,true).p,m.project(g.q,true).p);
      }
      m.advance(175);
      const at=m.bead();
      m.key(String(k+1));
      assert(m.active===f);
      near(m.bead(),at);
      if(page==='comb') {
        near(f.p,positions[f.id]);near(g.p,positions[g.id]);
        assert.deepEqual(m.view,startView);
      }
      count++;
    }
  }
  if(page==='comb'){
    // Both sequences previously remapped the destination to chamber 1.
    const d=m.models[0];
    for(const [a,b,no] of [[1,3,73],[3,2,72]]){
      m.key('r');m.step();
      const p=d.faces.map(f=>f.p.slice()),startView=structuredClone(m.view);
      m.key(String(a));m.step();m.move(b-1);m.step(210);m.step();
      assert.equal(m.active.no,no);
      assert.deepEqual(m.view,startView);
      assert.deepEqual(d.faces.map(f=>f.p),p);
      assert.equal(m.el('reveal').hidden,false);
      m.el('reveal').click();m.step();
      assert(m.screen(m.active).vis);
      assert.equal(m.view[1],startView[1]);
      const afterFind=structuredClone(m.view);
      for(const id of ['all','pair','surface']) {
        m.el(id).click();m.step();
        m.move(2);m.step();m.move(2);m.step();
        assert.equal(m.active.no,no);
      }
      assert.deepEqual(m.view,afterFind);
      assert.deepEqual(d.faces.map(f=>f.p),p);
    }
    // Rotate a phone while looking at the cut diagram at high zoom.
    const plot=m.el('plot');
    m.key('r');plot.clientWidth=595;plot.clientHeight=325;m.setZoom(2.4);m.step();
    m.el('pair').click();plot.clientWidth=325;plot.clientHeight=595;
    m.move(0);m.step();m.el('surface').click();m.step();
    const {x,y}=m.screen(m.active);
    assert(m.active.no===2 && m.view[1]===2.4 && x>0 && x<325 && y>0 && y<595);
  }
  if(page==='maps'){
    m.selectModel(0);m.step();
    m.endTour();m.move(2);const f=m.active;m.step(80);
    assert(m.paused && m.model===m.models[0] && m.active===f);
    assert.equal(m.time,29.99);
  }
}
assert.equal(count,816);
console.log(count+' directed moves, rapid reversals, hidden chambers, view changes and tour pause passed.');
