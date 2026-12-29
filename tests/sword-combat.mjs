import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SWORD_TIMING as T,SWORD_RULES as R,swordContact,sweepAngle,strikeWindow} from '../dist/js/gameplay/sword-combat.js';
import {SwordEffects} from '../dist/js/rendering/sword-effects.js';
import {CollisionWorld} from '../dist/js/gameplay/collision.js';
const origin={x:0,y:0,z:0},point=(a,d)=>({x:Math.sin(a)*d,y:0,z:-Math.cos(a)*d});
const hit=(target,previousAge=T.hitStart,currentAge=T.hitEnd,direction=1,extra={})=>swordContact({origin,target,facing:0,previousAge,currentAge,direction,...extra});
for(const sign of [1,-1]){
 assert.equal(sweepAngle(T.hitStart,sign),-R.halfArc*sign);assert.equal(sweepAngle(T.hitEnd,sign),R.halfArc*sign);
 for(const angle of [-1,0,1])assert(hit(point(angle,2.4),T.hitStart,T.hitEnd,sign));
 assert(hit(point(-sign,2.4),.19,.21,sign));assert(!hit(point(sign,2.4),.19,.21,sign));
 assert(hit(point(sign,2.4),.33,.36,sign));assert(!hit(point(-sign,2.4),.33,.36,sign));
}
assert(!strikeWindow(0,.18));assert(strikeWindow(.18,.20));assert(!strikeWindow(.37,.55));assert(!strikeWindow(.34,.28));
assert(!hit(point(0,2.4),.02,.18));assert(!hit(point(0,2.4),.37,.5));
assert(hit(point(0,3)));assert(!hit(point(0,3.01)));assert(!hit(point(Math.PI,2.2)));assert(!hit(point(Math.PI/2,2.2)));assert(!hit({...point(0,2.4),y:2}));
assert(hit({x:2.4,y:0,z:0},.19,.36,1,{facing:-Math.PI/2}));
const world=new CollisionWorld(-10,10);world.addBox(0,-1.2,.3,.1,0,'wall');const blocked=(...args)=>!!world.hit(...args);
assert(!hit(point(0,2.4),.19,.36,1,{blocked}));assert(hit(point(0,2.4)));assert(hit(point(0,2.4),.17,.39,-1),'a skipped frame still sweeps the complete active interval');
const scene=new THREE.Scene(),hero=new THREE.Group();scene.add(hero);const fx=new SwordEffects(scene,hero);
fx.swing(.10,1);assert(!fx.group.visible);fx.swing(.23,1);assert(fx.group.visible);assert(fx.segments.some(s=>s.mesh.visible));assert(fx.segments.every(s=>!s.mesh.visible||s.b<=sweepAngle(.23,1)+.15));
fx.swing(.23,-1);assert(fx.segments.every(s=>!s.mesh.visible||s.b>=sweepAngle(.23,-1)-.15));fx.swing(.58,1);assert(!fx.group.visible);
fx.hit(origin,point(0,2.4));assert(fx.impact.visible);fx.update(.29);assert(!fx.impact.visible);fx.reset();
console.log('PASS: reversible timed sweep, range, frontal direction, vertical tolerance, hard obstruction, skipped steps, reusable strike trail and impact marker.');
