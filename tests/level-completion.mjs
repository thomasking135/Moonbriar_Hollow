import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LevelCompletion } from '../dist/js/core/level-completion.js';
import { VictoryEffects } from '../dist/js/rendering/victory-effects.js';
import { victorySound } from '../dist/assets/audio/sfx/reward-sound.js';

const c=new LevelCompletion(),chests=[0,1,2].map(id=>({id,open:false})),stats={coins:75,lives:2,elapsed:94.75};
for(let i=0;i<2;i++){chests[i].open=true;assert(!c.collect(chests,stats));assert.equal(c.advance(4,true),null);assert.equal(c.phase,'collecting')}
assert(!c.collect([chests[0],chests[0],chests[1]],stats),'requires three distinct chests');
chests[2].open=true;assert(c.collect(chests,stats));assert.equal(c.phase,'rewards');assert(c.achieved);assert(Object.isFrozen(c.result));assert(!c.collect(chests,{...stats,coins:150}));assert.equal(c.result.coins,75);
assert.equal(c.advance(100,false),null,'must wait for rewards');assert.equal(c.advance(1,true),'begin');assert.equal(c.remaining,2.25);assert(c.celebrating);
for(let i=0;i<134;i++)assert.equal(c.advance(1/60,true),null);
assert.equal(c.advance(1/60,true),'finish');assert.equal(c.phase,'complete');assert.equal(c.remaining,0);assert.equal(c.advance(3,true),null);
c.reset();assert.equal(c.phase,'collecting');assert.equal(c.result,null);assert(!c.achieved);
assert(c.collect(chests,stats),'a new adventure may complete again');
c.reset();
for(const reducedMotion of [false,true]){
 const scene=new THREE.Scene(),f=new VictoryEffects(scene,{reducedMotion}),position=new THREE.Vector3(2,.28,-5);
 assert(!f.root.visible);f.start(position);assert(f.root.visible);assert(f.root.position.equals(position));assert.equal(f.motes.length,reducedMotion?12:40);
 f.sample(.7);assert(f.motes.some(m=>m.mesh.visible));assert(f.ring.visible);
 f.sample(2.25);assert(f.motes.every(m=>!m.mesh.visible));assert(!f.ring.visible);
 f.reset();assert(!f.root.visible);f.start(position);f.sample(.5);assert(f.motes.some(m=>m.mesh.visible));f.reset();
}
const starts=[],stops=[],disconnects=[];
const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){}});
const ctx={currentTime:1,sampleRate:16000,destination:{},
 createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)}},
 createBufferSource(){return {connect(){},start(t){starts.push(['rush',t])},stop(t){stops.push(t)}}},
 createBiquadFilter(){return {frequency:param(),Q:{},connect(){}}},
 createGain(){return {gain:param(),connect(){},disconnect(){disconnects.push(1)}}},
 createOscillator(){return {frequency:param(),connect(){},start(t){starts.push(['bell',t])},stop(t){stops.push(t)}}}
};
const stop=victorySound(ctx);assert.equal(starts.length,6);assert.equal(starts[0][0],'rush');assert(starts.slice(1).every(s=>s[0]==='bell'&&s[1]===1.28));stop();assert.equal(disconnects.length,6);stop();assert.equal(disconnects.length,6);
console.log('PASS: three distinct claims, immutable final score, delayed one-shot completion, reusable celebration effects, reduced motion, and cancelable celebration sound.');
