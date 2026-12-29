// Reproducible deterministic scene workload and CPU projection benchmark.
// Canvas drawing is stubbed; these timings are NOT real browser/GPU FPS.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
globalThis.sessionStorage={getItem:()=> 'yes',setItem(){}};
const nodes=new Map(),handlers=new Map(),docHandlers=new Map();
function element(){
 const listeners=new Map(),attrs=new Map(),capture=new Set();
 return {listeners,attrs,hidden:false,disabled:false,inert:false,textContent:'',innerHTML:'',style:{},classList:{add(){},remove(){}},setAttribute(k,v){attrs.set(k,v)},addEventListener(k,v){listeners.set(k,v)},appendChild(){},focus(){document.activeElement=this},blur(){document.activeElement=null},getContext(k){return k==='2d'?{fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},closePath(){},createRadialGradient(){return{addColorStop(){}}}}:null},getBoundingClientRect(){return{left:100,top:100,width:100,height:100}},setPointerCapture(id){capture.add(id)},hasPointerCapture(id){return capture.has(id)},releasePointerCapture(id){capture.delete(id)}};
}
globalThis.document={activeElement:null,hidden:false,createElement:element,createElementNS:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},addEventListener(k,v){docHandlers.set(k,v)}};
globalThis.window={addEventListener(k,v){handlers.set(k,v)}};
const mobile=process.argv.includes("--mobile");
globalThis.innerWidth=mobile?390:1200;globalThis.innerHeight=mobile?844:800;globalThis.devicePixelRatio=1;globalThis.requestAnimationFrame=()=>{};globalThis.fetch=async()=>({ok:true,json:async()=>({})});

const modulePath=path.resolve('dist/js/core/.qa-performance-review.mjs');
fs.writeFileSync(modulePath,fs.readFileSync('dist/js/core/game.js','utf8')+'\nexport {scene,camera,renderer,start,updateCamera,collisionWorld,hero,troll,spawn};\n');
try{
 const t0=performance.now();
 const g=await import(pathToFileURL(modulePath).href);
 const startup=performance.now()-t0;
 const triangles=o=>(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
 let total=0,tiles=0,instances=0,batches=0,models=0,tileInstances=0,paletteColors=new Set();
 g.scene.traverse(o=>{if(o.isMesh){total+=triangles(o);if(o.isInstancedMesh){batches++;instances+=o.count;if(o.userData.groundLayer===-4){tiles+=triangles(o);tileInstances+=o.count;if(o.instanceColor){const c=new THREE.Color();for(let i=0;i<o.count;i++)paletteColors.add(c.fromBufferAttribute(o.instanceColor,i).getHex())}else paletteColors.add(o.material.color.getHex())}}else models++}});
 const heroParts={meshes:0,triangles:0};g.hero.actor.traverse(o=>{if(o.isMesh){heroParts.meshes++;heroParts.triangles+=triangles(o)}});
 const views=[];
 for(const [name,pos,target] of [
  ['third',null,null],['first',null,null],['forest',[-18,7,18],[7,2,-5]],['far glade',[21,5,-23],[10,1,-40]]
 ]){
  g.start(name==='first'?'first':'third');g.updateCamera(0,0);
  if(pos){g.camera.position.set(...pos);g.camera.lookAt(...target)}
  g.scene.updateMatrixWorld(true);g.camera.updateMatrixWorld(true);
  const f=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(g.camera.projectionMatrix,g.camera.matrixWorldInverse));
  let visibleTriangles=0,draws=0;
  g.scene.traverseVisible(o=>{if(o.isMesh&&(!o.frustumCulled||f.intersectsObject(o))){visibleTriangles+=triangles(o);draws++}});
  const samples=[];for(let i=0;i<10;i++){g.renderer.last=-Infinity;const now=performance.now();g.renderer.render(g.scene,g.camera);if(i>=3)samples.push(performance.now()-now)}
  samples.sort((a,b)=>a-b);
  views.push({name,visibleTriangles,draws,projectionMs:+samples[3].toFixed(2),painted:g.renderer.info.render.triangles});
 }
 const result={viewport:mobile?"390x844":"1200x800",startupMs:+startup.toFixed(1),total,tiles,tileInstances,paletteColors:[...paletteColors].sort((a,b)=>a-b),instances,batches,models,heroParts,colliders:g.collisionWorld.shapes.length,views};
 console.log(JSON.stringify(result,null,2));
 if(!process.argv.includes('--baseline')){
  assert.equal(tileInstances,2300,'same number of grass tiles');
  assert.deepEqual([...paletteColors].sort((a,b)=>a-b),[3695438,3958865,4090196,4287058,4353621,6124376,6387548,6519133,6716255],'original nine grass colours');
  assert.equal(tiles,4600,'2300 terrain tiles use two triangles each');
  assert.equal(g.collisionWorld.shapes.length,627,'collision count unchanged');
  assert.equal(heroParts.triangles,1848,'hero meshes unchanged');
  assert.equal(total,102044,'scene geometry budget');
  assert(views.every(v=>v.painted>0));assert(views.every(v=>v.visibleTriangles<total));
  assert(heroParts.meshes>20);
 }
}finally{fs.rmSync(modulePath,{force:true})}
