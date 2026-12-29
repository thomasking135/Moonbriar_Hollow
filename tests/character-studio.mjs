import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import {CharacterStudio, StudioOrbit, StudioPointers,heroMeshStats} from '../dist/js/ui/character-studio.js';
import {createHeroModel,loadHeroAsset} from '../dist/assets/models/characters/hero-model.js';
import {ANIMATION_TIMING} from '../dist/js/animation/character-animation.js';
import {SoftwareRenderer} from '../dist/js/rendering/software-renderer.js';
const s=new CharacterStudio({reducedMotion:true}),gameHero=createHeroModel(new THREE.Scene());
assert.equal(s.running,false);assert.deepEqual(heroMeshStats(gameHero.visual),s.stats);assert.deepEqual(s.stats,{meshes:36,triangles:1680});
const summarize=rig=>{const results=[];rig.visual.traverse(o=>{if(o.isMesh)results.push([o.geometry.attributes.position.count,o.material.color.getHex(),...o.position.toArray(),...o.scale.toArray(),o.rotation.x,o.rotation.y,o.rotation.z])});return results};
assert.deepEqual(summarize(s.hero),summarize(gameHero),'identical geometry, dimensions and palette');
assert.equal(await loadHeroAsset(s.hero,{},null),false);
for(const a of [.45,.75,1,1.5,2.6]){
 for(let i=0;i<12;i++){
  s.selectView('full');s.orbit.rotate(i*Math.PI/6);s.updateCamera(a);
  const b=new THREE.Box3().setFromObject(s.hero.visual);
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
   const p=new THREE.Vector3(x,y,z).project(s.camera);assert(Math.abs(p.x)<1.02&&Math.abs(p.y)<1.02, 'default model fits '+a+' '+p.toArray())
  }
 }
}
const orbit=new StudioOrbit(),pointers=new StudioPointers(orbit);orbit.reset('front');orbit.rotate(Math.PI*2);assert(Math.abs(Math.sin(orbit.angle))<1e-10);
assert(pointers.down(1,10,10));pointers.move(1,50,30);assert(orbit.angle>.4&&orbit.pitch>.15);
assert(pointers.down(2,150,30));assert(!pointers.down(3,200,30));pointers.move(2,250,30);assert.equal(orbit.zoom,2);pointers.move(2,75,30);assert.equal(orbit.zoom,.70);
pointers.up(1);const a=orbit.angle;pointers.move(2,90,30);assert.notEqual(a,orbit.angle);pointers.clear();assert.equal(pointers.move(2,100,40),false);
orbit.magnify(20);assert.equal(orbit.zoom,3.1);orbit.magnify(.00001);assert.equal(orbit.zoom,.70);
s.selectView('face');s.updateCamera(1);let target=new THREE.Box3().setFromObject(s.hero.head).getCenter(new THREE.Vector3()).project(s.camera);assert(Math.abs(target.x)<1e-6&&Math.abs(target.y)<1e-6);
s.selectView('sword');s.updateCamera(1);target=new THREE.Box3().setFromObject(s.hero.sword).getCenter(new THREE.Vector3()).project(s.camera);assert(Math.abs(target.x)<1e-6&&Math.abs(target.y)<1e-6);
s.selectMotion('walk');for(let i=0;i<22;i++)s.advance(1/60);assert.equal(s.animator.state,'walk');assert(Math.abs(s.hero.legs[0].rotation.x)>.1);assert.equal(gameHero.legs[0].rotation.x,0);
s.toggleMotion();const paused=s.hero.legs[0].rotation.x;s.advance(.1);assert.equal(s.hero.legs[0].rotation.x,paused);
s.selectMotion('attack');for(let i=0;i<18;i++)s.advance(1/60);assert.equal(s.animator.state,'attack');assert(Math.abs(s.hero.arms[0].rotation.x)>.2);const swing=s.swing;for(let i=0;i<Math.ceil((ANIMATION_TIMING.attack+.65-.3)*60)+1;i++)s.advance(1/60);assert.equal(s.swing,-swing);
s.selectMotion('idle');for(let i=0;i<20;i++)s.advance(1/60);assert.equal(s.animator.state,'idle');
const colors=s.materials.map(m=>m.color.getHex());s.setWireframe(true);assert(s.materials.every(m=>m.wireframe));assert(s.materials.some((m,i)=>m.color.getHex()!==colors[i]));s.setWireframe(false);assert.deepEqual(s.materials.map(m=>m.color.getHex()),colors);
assert(s.materials.every(m=>!m.wireframe));
// Near red triangle occludes a farther blue triangle regardless of input order.
const fake={ctx:{createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),putImageData(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){}}};
const tri=(q,rgb)=>({A:[1,1,q],B:[6,1,q],C:[1,6,q],alpha:1,rgb,color:'',wireframe:false});
SoftwareRenderer.prototype.paintDepth.call(fake,[tri(1,[255,0,0]),tri(2,[0,0,255])],0,8,8);
assert.deepEqual([...fake.bitmap.data.slice((2*8+2)*4,(2*8+2)*4+4)],[255,0,0,255]);
const html=fs.readFileSync('dist/character.html','utf8');assert.match(html,/id="viewport" tabindex="0"/);assert.match(html,/data-view="face"/);assert.match(html,/data-motion="attack"/);assert.match(fs.readFileSync('dist/index.html','utf8'),/href=".\/character.html"/);assert.match(fs.readFileSync('dist/js/core/game.js','utf8'),/const hero=createHeroModel\(scene/);
console.log('PASS: shared exact geometry/materials, 36 parts/1680 triangles, portrait/landscape orbit framing, face/sword targeting, 360° orbit and two-pointer pinch, zoom bounds, walk and alternating attack/pause, wireframe restoration, software depth order and game link.');
