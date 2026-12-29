import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HeroAnimator, ANIMATION_TIMING as T, actionPose, strikeWindow, namedClips} from '../dist/js/animation/character-animation.js';
import {WALK_SPEED,RUN_SPEED} from '../dist/js/gameplay/movement.js';
function rig(){
 const actor=new THREE.Group(),visual=new THREE.Group(),torso=new THREE.Group(),head=new THREE.Group(),arms=[new THREE.Group(),new THREE.Group()],legs=[new THREE.Group(),new THREE.Group()],sword=new THREE.Group(),lantern=new THREE.Group();
 actor.add(visual);visual.add(torso,...legs);torso.add(head,...arms);arms[0].add(sword);arms[1].add(lantern);sword.rotation.set(.3,0,-.85);actor.position.set(3,0,4);
 return {actor,visual,torso,head,arms,legs,sword,lantern};
}
const r=rig(),anim=new HeroAnimator(r),dt=1/60,scale=r.torso.scale.clone(),origin=r.actor.position.clone();
for(let i=0;i<90;i++)anim.update({dt});
assert.equal(anim.state,'idle');assert(Math.abs(r.head.rotation.y)>.01);
for(let i=0;i<45;i++)anim.update({dt,speed:WALK_SPEED});
assert.equal(anim.state,'walk');assert(Math.abs(r.legs[0].rotation.x)>.1);
assert(Math.abs(r.legs[0].rotation.x+r.legs[1].rotation.x)<1e-8);
const walkWeight=anim.weight;
for(let i=0;i<60;i++)anim.update({dt,speed:RUN_SPEED,running:true});
assert.equal(anim.state,'run');assert(anim.run>.99);assert(anim.weight>=walkWeight);
for(let i=0;i<60;i++)anim.update({dt,speed:0,running:true});
assert.equal(anim.state,'idle');assert(anim.weight<.001);
const stopped=anim.phase;anim.update({dt,speed:0,running:true});assert.equal(anim.phase,stopped);
for(const direction of [1,-1]){
 anim.update({dt,action:'attack',age:.02,swing:direction});
 assert.equal(anim.state,'attack');
 anim.update({dt,action:'attack',age:T.hitStart,swing:direction});
 const begin=new THREE.Vector3(0,-1,0).applyQuaternion(r.sword.getWorldQuaternion(new THREE.Quaternion()));
 anim.update({dt,action:'attack',age:T.hitEnd,swing:direction});
 const end=new THREE.Vector3(0,-1,0).applyQuaternion(r.sword.getWorldQuaternion(new THREE.Quaternion()));
 assert(begin.x*direction<-.7&&end.x*direction>.7,'the blade visibly crosses the front from side to side');assert(begin.z<-.35&&end.z<-.35,'blade faces ahead at both ends of arc');
 anim.update({dt,action:'attack',age:T.attack,swing:direction});
 assert(Math.abs(r.torso.rotation.y)<.1);
 anim.update({dt});
}
assert(!strikeWindow(0,.1));assert(strikeWindow(.18,.2));assert(strikeWindow(.2,.35));assert(!strikeWindow(.37,.45));
anim.update({dt,action:'damage',age:.105});assert.equal(anim.state,'damage');assert(r.torso.rotation.x>.25);
anim.update({dt,action:'damage',age:T.damage});anim.update({dt,action:'victory',age:.66});
assert.equal(anim.state,'victory');assert(r.visual.position.y>.35);assert(r.arms[0].rotation.x>2);
anim.update({dt,action:'victory',age:T.victory});assert(r.arms[0].rotation.x>2);assert(Math.abs(r.visual.position.y)<.001);
for(const action of ['attack','damage','victory'])for(let t=0;t<T[action];t+=dt)for(const v of Object.values(actionPose(action,t)))assert(v.every(Number.isFinite));
const before=anim.current;anim.interpolate(.25);anim.restore();assert.equal(r.arms[0].rotation.x,before.swordArm[0]);
assert(r.actor.position.equals(origin));assert(r.torso.scale.equals(scale));anim.reset();
assert.equal(anim.state,'idle');assert.equal(r.sword.rotation.x,.3);assert.equal(r.sword.rotation.z,-.85);assert.equal(r.arms[0].rotation.x,0);
assert.equal(namedClips([{name:'idle'}]),null);assert(namedClips(['Idle','Walk','Run','Slash','Hurt','Celebrate'].map(name=>({name}))));
console.log('PASS: six states, independent rigid joints, alternating gait and sword swings, distance-driven gait, hit window, recoil, victory jump/hold, interpolated pose and reset, named import clips.');
