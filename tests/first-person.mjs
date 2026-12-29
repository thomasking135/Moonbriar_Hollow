globalThis.localStorage={map:new Map(),getItem(k){return this.map.get(k)??null},setItem(k,v){this.map.set(k,v)}};
globalThis.sessionStorage={getItem:key=>key==='moonbriar-intro-seen-v1'?'yes':null,setItem(){}};
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import * as THREE from 'three';
import {FirstPersonSword,firstPersonCamera,viewWeaponPose,lookDelta,FIRST_PERSON_EYE,FIRST_PERSON_FOV,FIRST_PERSON_NEAR,MAX_PITCH} from '../dist/js/camera/first-person.js';
import {createHeroModel} from '../dist/assets/models/characters/hero-model.js';
import {SWORD_TIMING,sweepAngle,SWORD_RULES} from '../dist/js/gameplay/sword-combat.js';
import {HERO_RADIUS,TROLL_RADIUS} from '../dist/js/gameplay/collision.js';
import {RespawnHistory} from '../dist/js/gameplay/respawn.js';
const original=createHeroModel(new THREE.Scene()),camera=new THREE.PerspectiveCamera(51,1.5,.2,190);
const weapon=new FirstPersonSword(camera,original.sword,original.head.children[0].material,original.arms[0].children[0].material);
original.actor.updateMatrixWorld(true);
const eye=original.head.children[3].getWorldPosition(new THREE.Vector3());
assert(Math.abs(eye.y-FIRST_PERSON_EYE)<1e-8,'camera is at actual eye height');
const pos=new THREE.Vector3(4,.65,5);firstPersonCamera(camera,pos,Math.PI/2,.35);assert.equal(camera.position.y,pos.y+FIRST_PERSON_EYE);assert.equal(camera.near,FIRST_PERSON_NEAR);assert.equal(camera.fov,FIRST_PERSON_FOV);
assert(camera.getWorldDirection(new THREE.Vector3()).x<-.9);assert(camera.getWorldDirection(new THREE.Vector3()).y>.3);
assert.equal(lookDelta(100,1000,0,0).pitch,-MAX_PITCH);assert.equal(lookDelta(-100,-1000,0,0).pitch,MAX_PITCH);
for(const aspect of [.38,.46,.65,1,1.77,2.2]){
 for(const direction of [-1,1])for(let frame=0;frame<=58;frame++){
  const age=frame*.01,left=Math.max(0,SWORD_TIMING.attack-age);
  const pose=viewWeaponPose(aspect,left,direction,0,0,true);
  if(age>=SWORD_TIMING.hitStart&&age<=SWORD_TIMING.hitEnd)assert(Math.abs(pose.bearing-sweepAngle(age,direction)/SWORD_RULES.halfArc)<1e-8);
  weapon.update(true,aspect,left,direction,0,0,true);weapon.scene.updateMatrixWorld(true);weapon.camera.updateMatrixWorld(true);
  weapon.sword.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let n=0;n<a.count;n++){
   const q=new THREE.Vector3().fromBufferAttribute(a,n).applyMatrix4(o.matrixWorld).project(weapon.camera);
   assert(Math.abs(q.x)<.96&&Math.abs(q.y)<.96&&q.z>-1&&q.z<1,'sword stays inside the view at all sampled strike phases');
  }})
 }
}
assert.equal(weapon.root.parent,weapon.scene);assert.notEqual(weapon.sword,original.sword);
assert.deepEqual(viewWeaponPose(1,0,1,7,10,true),viewWeaponPose(1,0,1,7,20,true),'reduced motion disables sway');
let calls=[];const fakeRenderer={autoClear:true,clearDepth(){calls.push('depth')},render(s,c){calls.push([s,c,this.autoClear])}};weapon.render(fakeRenderer);assert.equal(calls[0],'depth');assert.equal(calls[1][0],weapon.scene);assert.equal(calls[1][2],false);assert.equal(fakeRenderer.autoClear,true);
calls=[];weapon.render({isSoftware:true,render(s,c,options){calls.push(options)}},false);assert.equal(calls.length,0);
weapon.render({isSoftware:true,render(s,c,options){calls.push(options)}},true);assert.deepEqual(calls,[{overlay:true}]);
weapon.update(false,1,0,1);weapon.render(fakeRenderer);assert.equal(calls.length,1);
const snapshot={x:1,y:0,z:2,facing:.5,cameraYaw:.5,cameraPitch:-.37,zoom:1},history=new RespawnHistory(snapshot);history.record(5,snapshot,true,{force:true});assert.equal(history.choose(35,()=>true).pose.cameraPitch,-.37);

// Integration uses the actual game, not a parallel simulation.
const nodes=new Map(),handlers=new Map(),docHandlers=new Map();
function element(){return {hidden:false,inert:false,textContent:'',innerHTML:'',style:{},attributes:new Map(),listeners:new Map(),classList:{add(){},remove(){}},setAttribute(k,v){this.attributes.set(k,v)},addEventListener(k,v){this.listeners.set(k,v)},appendChild(){},focus(){document.activeElement=this},blur(){document.activeElement=null},getContext(k){return k==='2d'?{fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},closePath(){}}:null},getBoundingClientRect(){return{left:0,top:0,width:116,height:116}},setPointerCapture(){},requestPointerLock(){document.pointerLockElement=this;docHandlers.get('pointerlockchange')()}}}
globalThis.document={activeElement:null,hidden:false,createElement:element,createElementNS:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},addEventListener(k,v){docHandlers.set(k,v)},exitPointerLock(){this.pointerLockElement=null;docHandlers.get('pointerlockchange')()}};
globalThis.window={addEventListener(k,v){handlers.set(k,v)}};
globalThis.innerWidth=1200;globalThis.innerHeight=800;globalThis.devicePixelRatio=1;globalThis.requestAnimationFrame=()=>{};globalThis.fetch=async()=>({ok:true,json:async()=>({})});
const temp=path.resolve('dist/js/core/.qa-first-person.mjs');fs.writeFileSync(temp,fs.readFileSync('dist/js/core/game.js','utf8')+'\nexport {start,hero,troll,mode,perspective,camera,firstPersonSword,canvas,tickSimulation,pitch,pitchTarget,yaw,yawTarget,mouseLocked,swingId,attackTime,attackSwing,lives,coins,found,loseLife,placeActor,updateCamera,mainMenu,chests,collisionWorld,respawnHistory,openChest};');
const key=(k,type='keydown')=>handlers.get(type)({key:k,repeat:false,preventDefault(){}});
try{
 const g=await import(pathToFileURL(temp).href),get=id=>nodes.get(id);
 get('menuCameraSettings').onclick();assert(!get('cameraSettings').hidden);assert(get('menu').inert);
 get('mouseSensitivity').listeners.get('input')({target:{value:'170'}});get('touchSensitivity').listeners.get('input')({target:{value:'60'}});
 assert.equal(get('mouseSensitivityValue').textContent,'170%');assert.equal(get('touchSensitivityValue').textContent,'60%');key('escape');assert(get('cameraSettings').hidden);assert(!get('menu').inert);assert.equal(document.activeElement,get('menuCameraSettings'));
 get('menuCameraSettings').onclick();assert.equal(get('mouseSensitivity').value,'170');get('cameraSettingsReset').onclick();assert.equal(get('mouseSensitivity').value,'100');get('cameraSettingsClose').onclick();
 get('simulation').onclick();assert.equal(g.mode,'playing');assert.equal(g.perspective,'first');assert(!get('mouseLook').hidden);assert.equal(g.lives,3);
 get('mouseLook').focus();get('mouseLook').onclick();assert.equal(document.activeElement,null);assert(g.mouseLocked);assert.equal(get('mouseLook').attributes.get('aria-pressed'),'true');
 docHandlers.get('mousemove')({movementX:100,movementY:-70});assert(g.yawTarget<-.3&&g.pitchTarget>.2);
 g.tickSimulation(.25);g.updateCamera(.016,1);assert(g.pitch>.15);assert(g.camera.getWorldDirection(new THREE.Vector3()).y>.1);
 const swing=g.swingId;g.canvas.listeners.get('pointerdown')({button:0,pointerId:3,preventDefault(){}});assert.equal(g.swingId,swing+1);
 document.exitPointerLock();assert(!g.mouseLocked);assert.equal(g.mode,'paused');assert(get('mouseLook').hidden);
 get('pauseCameraSettings').onclick();assert(!get('cameraSettings').hidden);assert(get('pauseMenu').inert);key('escape');assert.equal(g.mode,'paused');assert(!get('pauseMenu').inert);assert.equal(document.activeElement,get('pauseCameraSettings'));
 get('resume').onclick();assert.equal(g.mode,'playing');assert.equal(g.perspective,'first');
 key('r');g.tickSimulation(.5);g.tickSimulation(.5);g.tickSimulation(.2);assert(Math.abs(g.pitch)<.003);
 key('i');g.tickSimulation(.3);key('i','keyup');assert(g.pitch>.1);
 // Native input fallback and first-person collision use the actual game world.
 get('mapToggle').focus();const canvasEvt={pointerType:'mouse',button:0,pointerId:4,clientX:100,clientY:100,preventDefault(){}};
 g.canvas.listeners.get('pointerdown')(canvasEvt);assert.equal(document.activeElement,null);
 g.canvas.listeners.get('pointermove')({...canvasEvt,clientX:160,clientY:140});g.canvas.listeners.get('pointerup')(canvasEvt);assert(g.yawTarget<g.yaw);
 g.tickSimulation(.5);
 const before=g.hero.actor.position.clone();key('w');g.tickSimulation(.35);key('w','keyup');assert(g.hero.actor.position.distanceTo(before)>1);assert(g.collisionWorld.safe(g.hero.actor.position.x,g.hero.actor.position.z,HERO_RADIUS));
 // The same chest claim and injury persist in first person.
 const c=g.chests[0];let collected=false;
 for(let a=0;a<Math.PI*2&&!collected;a+=.2){const x=c.x+Math.cos(a)*2.8,z=c.z+Math.sin(a)*2.8;if(!g.collisionWorld.safe(x,z,HERO_RADIUS))continue;g.placeActor(g.hero.actor,x,z,HERO_RADIUS);collected=g.openChest()}
 assert(collected);assert.equal(g.found,1);assert.equal(g.coins,25);assert(!g.openChest());assert(g.loseLife());g.tickSimulation(.5);g.tickSimulation(.1);g.updateCamera(.016,2);assert.equal(g.lives,2);assert.equal(g.found,1);assert.equal(g.coins,25);assert.equal(g.perspective,'first');assert.equal(g.camera.position.y,g.hero.actor.position.y+FIRST_PERSON_EYE);
 g.mainMenu();assert.equal(g.camera.near,.2);get('start').onclick();assert.equal(g.perspective,'third');assert.equal(g.lives,3);assert(!g.firstPersonSword.root.visible);assert(get('mouseLook').hidden);
 console.log('PASS: exact eye height, camera orientation, 116 strike samples × six aspect ratios, matching strike bearings, no view clipping, two-pass WebGL/Canvas rendering contracts, reduced motion, pitch snapshots, pointer capture/exit and click attack, keyboard pitch, safe drag/movement, treasure and retained rewards on life loss, fresh third-person return.');
}finally{fs.unlinkSync(temp)}
