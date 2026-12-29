import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WALK_SPEED, SIM_STEP, FixedStepClock, PoseHistory, CameraBlockers, FollowCamera, inputAxes, cameraRelative, keyName, smoothAngle, angleDelta, facingAngle } from '../dist/js/gameplay/movement.js';
const close=(a,b,t=1e-6)=>assert(Math.abs(a-b)<t,`${a} differs from ${b}`);
for(const [a,b,x,z] of [['w','arrowup',0,-1],['s','arrowdown',0,1],['a','arrowleft',-1,0],['d','arrowright',1,0]]){
 for(const k of [a,b]){const axes=inputAxes(new Set([k]));assert.deepEqual(axes,{x,z,amount:1})}
 assert.deepEqual(inputAxes(new Set([a,b])),{x,z,amount:1});
}
assert.deepEqual(inputAxes(new Set(['w','s','a','d'])),{x:0,z:0,amount:0});
const diagonal=inputAxes(new Set(['w','d']));close(Math.hypot(diagonal.x,diagonal.z),1);
assert.equal(inputAxes(new Set(),{x:.05,y:.03}).amount,0);
assert(inputAxes(new Set(),{x:0,y:.55}).amount>.4&&inputAxes(new Set(),{x:0,y:.55}).amount<.6);
close(cameraRelative(inputAxes(new Set(['w'])),Math.PI/2).x,-1);
close(cameraRelative(inputAxes(new Set(['d'])),Math.PI/2).z,-1);
assert.equal(keyName({key:'W'}),'w');assert.equal(keyName({key:'ArrowUp'}),'arrowup');assert.equal(keyName({key:'',code:'KeyD'}),'d');
for(const fps of [5,12,20,30,60,120,144,240]){
 const clock=new FixedStepClock();let distance=0,angle=Math.PI;
 for(let i=0;i<fps*2;i++)clock.advance(1/fps,dt=>{distance+=WALK_SPEED*dt;angle=smoothAngle(angle,0,14,dt)});
 close(distance,WALK_SPEED*2);close(angle,0);assert.equal(clock.steps,120);
}
const slow=new FixedStepClock();assert.equal(slow.advance(10,()=>{}).steps,30,'long inactive period is capped to half a second');
slow.advance(SIM_STEP*.4,()=>{});slow.reset();assert.equal(slow.accumulator,0);
close(Math.abs(angleDelta(Math.PI-.1,-Math.PI+.1)),.2);close(facingAngle(0,-1),0);
const actor=new THREE.Object3D(),poses=new PoseHistory(actor);
actor.position.set(2,0,1);actor.rotation.y=Math.PI-.1;poses.capture();actor.position.x=2.1;actor.rotation.y=-Math.PI+.1;
poses.apply(.5);close(actor.position.x,2.05);close(Math.abs(actor.rotation.y),Math.PI);poses.restore();close(actor.position.x,2.1);close(actor.rotation.y,-Math.PI+.1);
poses.capture();actor.position.set(25,0,25);actor.userData.poseRevision=1;poses.apply(.25);close(actor.position.x,25);poses.restore();
const blockers=new CameraBlockers(),player=new THREE.Vector3(0,0,0),torso=new THREE.Vector3(0,1.45,0);
const rig=new FollowCamera(blockers);
const initial=rig.reset(player,0,1,1.5).position.clone();
assert(initial.z>12&&initial.y>10);assert.equal(rig.zoom,1);
const next=rig.update(new THREE.Vector3(2,0,0),0,1,1.5,.016,{x:6.8,z:0});
assert(next.target.x>0&&next.target.x<2, 'focus follows without a jump');
for(let i=0;i<120;i++)rig.update(new THREE.Vector3(2,0,0),0,.8,1.5,1/60);
close(rig.zoom,.8,1e-4);close(rig.focus.x,2,1e-4);
const portrait=rig.reset(player,0,1,.6).position.clone();assert(portrait.z>initial.z);
blockers.addBox(new THREE.Box3(new THREE.Vector3(-1,0,4),new THREE.Vector3(1,7,6)),'tree');
assert(blockers.clearance(torso,initial)<.95);
let result=rig.reset(player,0,1,1.5);assert(result.position.y>initial.y,'camera lifts to see past tree');
assert(blockers.clearance(torso,result.position)>.99,'camera stays in front of obstacle');
blockers.removeTag('tree');for(let i=0;i<120;i++)rig.update(player,0,1,1.5,1/60);
close(rig.position.z,initial.z,.002);close(rig.position.y,initial.y,.002);
result=rig.reset(new THREE.Vector3(35,.024,-30),Math.PI/2,1,1.5);
close(result.target.x,35);close(result.target.z,-30);assert(result.position.x>35);
console.log('PASS: all keyboard directions and aliases, deadzone, diagonal normalization, camera-relative axes, 5–240 Hz timing, lag cap, shortest turns, render interpolation, portrait camera, obstacle-aware lift and easing, respawn reset.');
