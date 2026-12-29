import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {Soundtrack,crossfadeLoop,prepareLoop,MUSIC_LEVELS,TRACK_URL} from '../dist/js/audio/soundtrack.js';

const file=fs.readFileSync(TRACK_URL);
assert.equal(file.length,4192556);
assert.equal(crypto.createHash('sha256').update(file).digest('hex'),'b70367b22716594f0577ec1181dca0f8a7fac74e7438b3d1119d98f9506993bd','exact user-supplied MP3 bytes');

function makeBuffer(channels,n,rate){
 const samples=Array.from({length:channels},()=>new Float32Array(n));
 return {numberOfChannels:channels,length:n,sampleRate:rate,getChannelData:i=>samples[i]};
}
const long=makeBuffer(1,1000,10);long.getChannelData(0).fill(.5);long.getChannelData(0)[7]=.25;
const prepared=prepareLoop({createBuffer(){throw Error('long track must not duplicate PCM')}},long);
assert.equal(prepared.buffer,long);assert.equal(prepared.start,.8);assert.equal(long.getChannelData(0)[999],.25);
class FakeContext{
 constructor({deny=false}={}){
  Object.assign(this,{state:'suspended',currentTime:0,destination:{},resumeCalls:0,suspendCalls:0,sourceCount:0,deny,events:new Map(),ramps:[],starts:0});
 }
 createBuffer(c,n,r){return makeBuffer(c,n,r)}
 createGain(){
  const ctx=this;
  return {gain:{value:0,cancelAndHoldAtTime(){},linearRampToValueAtTime(value,time){this.value=value;ctx.ramps.push({value,time})}},connect(){}}
 }
 addEventListener(name,fn){this.events.set(name,fn)}
 resume(){this.resumeCalls++;if(this.deny)return Promise.reject(new Error('Autoplay denied'));this.state='running';this.events.get('statechange')?.();return Promise.resolve()}
 suspend(){this.suspendCalls++;this.state='suspended';this.events.get('statechange')?.();return Promise.resolve()}
 close(){this.state='closed';return Promise.resolve()}
 createBufferSource(){
  this.sourceCount++;const ctx=this;return {connect(){},start(){ctx.starts++},stop(){}};
 }
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const ctx=new FakeContext(),buffer=makeBuffer(2,100,10);
for(let c=0;c<2;c++)for(let i=0;i<100;i++)buffer.getChannelData(c)[i]=c*100+i;
const loop=crossfadeLoop(ctx,buffer,.8);
assert.equal(loop.length,92);assert.equal(loop.numberOfChannels,2);
for(let c=0;c<2;c++){const result=loop.getChannelData(c),source=buffer.getChannelData(c);assert.equal(result[0],source[8]);assert.equal(result[84],source[92]);assert.equal(result[91],source[7]);assert.equal(result[0]-result[91],1);assert.equal(source[0],c*100)}
let contexts=0,loads=0;const statuses=[];
const player=new Soundtrack({createContext:()=>{contexts++;return ctx},load:async()=>{loads++;return buffer},onState:s=>statuses.push(s)});
assert.equal(player.status,'locked');assert.equal(contexts,0);assert.equal(loads,0);
player.setMode('playing');assert.equal(contexts,0,'game state alone must not unlock autoplay');
player.setMode('menu');player.activate();assert.equal(ctx.resumeCalls,1,'resume is requested synchronously during gesture');assert.equal(contexts,1);
await flush();assert.equal(loads,1);assert.equal(player.status,'playing');assert.equal(ctx.sourceCount,1);assert.equal(ctx.starts,1);assert(player.source.loop);assert.equal(player.source.buffer.length,92);assert.equal(ctx.ramps.at(-1).value,MUSIC_LEVELS.menu);
for(const mode of ['playing','paused','playing','victory','won','lost','menu','viewer']){
 player.setMode(mode);assert.equal(ctx.ramps.at(-1).value,MUSIC_LEVELS[mode]);assert(ctx.ramps.at(-1).time>=ctx.currentTime+.5);assert.equal(ctx.sourceCount,1,'transitions keep a single uninterrupted playhead');
}
player.setEnabled(false);assert.equal(player.status,'off');assert.equal(ctx.ramps.at(-1).value,0);
player.setEnabled(true);player.activate();await flush();assert.equal(player.status,'playing');assert.equal(ctx.starts,1);
player.setEnabled(false);await new Promise(r=>setTimeout(r,240));assert.equal(ctx.state,'suspended');assert.equal(ctx.ramps.at(-1).value,0);
player.setMode('playing');assert.equal(ctx.ramps.at(-1).value,0);
player.setEnabled(true);player.activate();await flush();assert.equal(ctx.state,'running');assert.equal(ctx.sourceCount,1);assert.equal(ctx.ramps.at(-1).value,MUSIC_LEVELS.playing);
player.setVisible(false);assert.equal(player.status,'hidden');assert.equal(ctx.state,'suspended');assert.equal(ctx.ramps.at(-1).value,0);
player.setMode('paused');player.setVisible(true);await flush();assert.equal(player.status,'playing');assert.equal(ctx.ramps.at(-1).value,MUSIC_LEVELS.paused);assert.equal(ctx.starts,1);
assert(statuses.includes('starting')&&statuses.includes('playing')&&statuses.includes('off')&&statuses.includes('hidden'));
player.dispose();
// Autoplay denial is not a fatal asset error; retry on another explicit gesture.
const blocked=new FakeContext({deny:true});
const retry=new Soundtrack({createContext:()=>blocked,load:async()=>buffer});
retry.activate();await flush();assert.equal(retry.status,'locked');assert.equal(blocked.starts,0);blocked.deny=false;
retry.activate();await flush();assert.equal(retry.status,'playing');assert.equal(blocked.starts,1);retry.dispose();
// Muting during decode cannot start music when the load completes.
const delayed=new FakeContext();let resolveBuffer;
const loading=new Soundtrack({createContext:()=>delayed,load:()=>new Promise(r=>resolveBuffer=r)});
loading.activate();loading.setEnabled(false);resolveBuffer(buffer);await flush();
assert.equal(loading.status,'off');assert.equal(delayed.starts,0);loading.setEnabled(true);loading.activate();await flush();assert.equal(delayed.starts,1);loading.dispose();
// Missing/corrupt soundtrack is graceful and does not retry on every press.
const bad=new FakeContext();let failedLoads=0;const unavailable=new Soundtrack({createContext:()=>bad,load:async()=>{failedLoads++;throw Error('missing')}});
unavailable.activate();await flush();assert.equal(unavailable.status,'unavailable');unavailable.activate();assert.equal(failedLoads,1);unavailable.dispose();
const mute=new Soundtrack({enabled:false,createContext:()=>{throw Error('must not create context')}});
mute.activate();assert.equal(mute.status,'off');
console.log('PASS: exact supplied MP3, stereo crossfaded loop, gesture-only playback, autoplay denial/retry, single continuous source across game states, volume ramps, mute/suspend/resume, hidden-tab silence, missing-track fallback and load race.');
