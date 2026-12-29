import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CameraSystem,DEFAULT_CAMERA_PREFERENCES,cameraPreferences,loadCameraPreferences,saveCameraPreferences,pointerLook,advanceLook} from '../dist/js/camera/camera-system.js';
import {CameraBlockers,cameraPadding,angleDelta} from '../dist/js/gameplay/movement.js';
const close=(a,b,t=1e-8)=>assert(Math.abs(a-b)<t,`${a} differs from ${b}`);
const storage=new Map(),store={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
assert.deepEqual(loadCameraPreferences(store),DEFAULT_CAMERA_PREFERENCES);
assert.deepEqual(saveCameraPreferences(store,{mouse:174,touch:2}),{mouse:170,touch:50});
assert.deepEqual(loadCameraPreferences(store),{mouse:170,touch:50});
assert.deepEqual(cameraPreferences({mouse:'oops',touch:300}),{mouse:100,touch:200});
assert.deepEqual(loadCameraPreferences({getItem(){throw Error('blocked')}}),DEFAULT_CAMERA_PREFERENCES);
const origin={yaw:0,pitch:0};
for(const mode of ['first','third'])for(const pointer of ['mouse','touch'])for(const locked of [false,true]){
 const normal=pointerLook(40,-20,origin,{mode,pointer,locked}),fast=pointerLook(40,-20,origin,{mode,pointer,locked,preferences:{mouse:200,touch:200}});
 close(fast.yaw,2*normal.yaw);close(fast.pitch,2*normal.pitch);
 const slow=pointerLook(40,-20,origin,{mode,pointer,locked,preferences:{mouse:50,touch:50}});close(slow.yaw,normal.yaw/2);
}
const bounded=pointerLook(100000,-100000,origin,{mode:'first'});assert(Math.abs(bounded.yaw)<=1.65&&bounded.pitch<=.86);
for(const fps of [30,60,120,240]){
 let look=origin;for(let i=0;i<fps;i++){const next=advanceLook(look,{yaw:1.5,pitch:.8},1/fps);assert(Math.abs(angleDelta(look.yaw,next.yaw))<=5.8/fps+1e-8);assert(Math.abs(next.pitch-look.pitch)<=3.3/fps+1e-8);look=next}
 close(look.yaw,1.5,.003);close(look.pitch,.8,.003);
}
const blockers=new CameraBlockers(),camera=new THREE.PerspectiveCamera(51,2.3,.2,190),system=new CameraSystem(camera,blockers);
const matrix=new THREE.Matrix4().compose(new THREE.Vector3(0,5,5),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),.6),new THREE.Vector3(1.8,10,1.8));
blockers.addGeometry(new THREE.BoxGeometry(1,1,1),matrix,'tree');
const actor=new THREE.Vector3(0,0,0),torso=new THREE.Vector3(0,1.45,0);
assert(blockers.clearance(torso,new THREE.Vector3(0,5,10),.4)<.7);
assert(!blockers.isSafe(new THREE.Vector3(0,5,5),.4));
for(const aspect of [.4,1,2.3,3]){
 camera.aspect=aspect;
 for(let i=0;i<180;i++){
  system.update({mode:'third',position:actor,yaw:i*.075,zoom:i%2?.72:1.35,dt:1/60,snap:i===0});
  assert(blockers.isSafe(camera.position,Math.max(.33,cameraPadding(.2,51,aspect))));
  assert(blockers.clearance(torso,camera.position,.33)>.99);
 }
 system.update({mode:'first',position:actor,yaw:.5,pitch:.3,dt:1/60});
 close(camera.position.y,2.61);close(camera.rotation.z,0);close(camera.fov,68);assert(blockers.isSafe(camera.position,cameraPadding(.1,68,aspect)));
}
let delivered=null;system.setPresentationAdapter({update(frame){delivered=frame;frame.origin.x=100}});
system.update({mode:'first',position:actor,yaw:1,pitch:.2,dt:.016});assert.equal(delivered.yaw,1);assert.equal(actor.x,0,'XR adapter receives a copied actor origin');system.setPresentationAdapter(null);
system.update({mode:'third',position:actor,yaw:0,dt:.016});assert.equal(camera.fov,51);
console.log('PASS: persisted/clamped sensitivity, distinct mouse and touch rates in both modes, bounded look at 30–240 Hz, rotated solid swept camera volume, 720 portrait/wide orbit frames, steady eye height, presentation adapter isolation.');
