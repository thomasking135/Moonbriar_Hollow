import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { SoftwareRenderer } from '../dist/js/rendering/software-renderer.js';
import { createHeroModel } from '../dist/assets/models/characters/hero-model.js';
import { createTroll } from '../dist/assets/models/characters/troll-model.js';
import { HeroAnimator } from '../dist/js/animation/character-animation.js';
import { menuCinematicPose, sampleIntroFrame } from '../dist/js/ui/intro.js';
import { facingAngle } from '../dist/js/gameplay/movement.js';

const scene=new THREE.Scene(),hero=createHeroModel(scene),troll=createTroll(scene);
const animator=new HeroAnimator(hero);
assert(hero.scarfTail&&hero.lanternLight.isPointLight);
animator.update({dt:.1,speed:4});
const pose=hero.scarfTail.rotation.toArray().slice(0,3);
assert(pose.some(n=>Math.abs(n)>1e-5),'cloth follows the interpolated locomotion pose');
animator.reset();assert(hero.scarfTail.rotation.toArray().slice(0,3).every(n=>Math.abs(n)<1e-8));
for(const rig of [hero,troll]){
 const visual=rig.visual;let count=0;visual.traverse(o=>{if(o.isMesh){assert(o.userData.hollowHero||o.userData.hollowActor);count++}});assert(count>20);
}
for(const ratio of [.462,.75,1.46,1.78,2.16]){
 const {position,target}=menuCinematicPose(ratio),camera=new THREE.PerspectiveCamera(51,ratio,.2,190);
 camera.position.fromArray(position);camera.lookAt(new THREE.Vector3(...target));camera.updateMatrixWorld(true);
 const lower=new THREE.Vector3(0,0,37).project(camera),upper=new THREE.Vector3(0,3.4,37).project(camera);
 assert(lower.y>-.89&&upper.y<.92&&Math.abs(upper.x)<.85,'whole portrait visible');
 const yaw=facingAngle(position[0],position[2]-37)-.22,front=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const eye=new THREE.Vector3(position[0],0,position[2]-37).normalize();assert(front.dot(eye)>.95,'face points toward menu lens');
 const last=sampleIntroFrame(15,ratio);assert.deepEqual(last.position.toArray(),position);assert.deepEqual(last.focus.toArray(),target);
}
// The bounded fallback patch must show the nearest character face, let nearer
// scenery occlude it, retain distant scenery behind it, and leave background transparent.
const createImageData=(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)});
globalThis.document={createElement:()=>({width:1,height:1,style:{},getContext:()=>({drawImage(){},createImageData,putImageData(){}})})};
const renderer=new SoftwareRenderer();
const face=(depth,rgb,hero=true,points=[[10,10],[50,10],[10,50]])=>({A:[...points[0],depth],B:[...points[1],depth],C:[...points[2],depth],rgb,hero,alpha:1,wireframe:false});
let patch=renderer.composeHeroPatch([face(4,[255,0,0]),face(2,[0,255,0]),face(6,[0,0,255],false)],64,64);
const pixel=(x,y)=>Array.from(renderer.heroBitmap.data.slice(((y-patch.y)*renderer.heroBitmap.width+x-patch.x)*4,((y-patch.y)*renderer.heroBitmap.width+x-patch.x)*4+4));
assert.deepEqual(pixel(20,20),[0,255,0,255]);assert.equal(pixel(45,45)[3],0);
patch=renderer.composeHeroPatch([face(4,[255,0,0]),face(2,[0,255,0]),face(1,[0,0,255],false,[[10,10],[30,10],[10,30]])],64,64);
assert.equal(pixel(15,15)[3],0,'opaque foreground blocks the character');
assert.deepEqual(pixel(32,15),[0,255,0,255],'unblocked character stays visible');
patch=renderer.composeHeroPatch([face(2,[1,2,3],true,[[0,0],[1600,0],[0,1600]])],1600,1600);
assert(patch.sw*patch.sh<152000,'crop has a fixed bounded raster budget');
assert(fs.existsSync('dist/assets/moonbriar-crest.svg'));
for(const f of ['dist/index.html','dist/character.html'])assert(fs.readFileSync(f,'utf8').includes('moonbriar-crest.svg'));
const style=fs.readFileSync('dist/css/style.css','utf8');
for(const tone of ['guide','danger','reward','discovery'])assert(style.includes('data-tone="'+tone+'"'));
console.log('PASS: original shared character and troll meshes, secondary scarf motion/reset, portrait framing at five ratios, exact intro/menu alignment, bounded actor depth and opaque occlusion, crest and message tones.');
