// One dedicated worker per version. Editing the input cancels the old job.
'use strict';
importScripts('../studio/math.js?v=29435d53df','geometry.js?v=1','groups.js?v=1','cor.js?v=1');
self.onmessage=({data:{n,edges}})=>{
 try{
  const result=PRMath.analyse(n,edges);
  try{result.group=PRGroups.describe(result.gs,BigInt(result.order),result.action)}
  catch{result.group={name:'Permutation group',identified:false,reason:'The generators below specify G exactly.'}}
  self.postMessage({result});
  const induced=PRMath.lifts(result);
  if(!result.hyper)self.postMessage({induced});
  self.postMessage({cor:PRMath.correlations(result,induced)})
 }catch(e){self.postMessage({error:e.message})}
};
