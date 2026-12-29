import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { SFX,SFX_RATE,SFX_MIX,synthesizeEffect,EffectsMixer,gaitFootfall,groundSound } from '../dist/assets/audio/sfx/sfx.js';
import { MUSIC_LEVELS } from '../dist/js/audio/soundtrack.js';

const required=['step-grass','step-trail','step-wood','swing','hit','enemy-hurt','enemy-defeat','open','reward','hurt','gameover','victory'];
const fingerprints=new Set();
let count=0,pcmBytes=0;
for(const kind of Object.keys(SFX)){
 const def=SFX[kind];
 for(let variant=0;variant<def.variants;variant++){
  const a=synthesizeEffect(kind,variant);assert.equal(a,synthesizeEffect(kind,variant),'cache stable');
  assert.equal(a.length,Math.ceil(def.duration*SFX_RATE));
  assert.equal(a[0],0);assert.equal(Math.abs(a.at(-1)),0);let peak=0,power=0;
  for(const x of a){assert(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));power+=x*x}
  const rms=Math.sqrt(power/a.length);
  assert(peak>.90&&peak<.93,'peak-normalized: '+kind);assert(rms>.035&&rms<.5,'not silent or overly dense '+kind+' '+rms);
  const fingerprint=crypto.createHash('sha256').update(Buffer.from(a.buffer)).digest('hex');
  assert(!fingerprints.has(fingerprint),'distinct sound/variation');fingerprints.add(fingerprint);count++;pcmBytes+=a.byteLength;
 }
}
for(const kind of required)assert(SFX[kind]);
assert(pcmBytes<1_500_000,'all cached PCM stays small');
assert.equal(groundSound({bridge:true,trail:true}),'step-wood');
assert.equal(groundSound({trail:true}),'step-trail');
assert.equal(groundSound({}),'step-grass');
assert(!gaitFootfall(1,1,0));assert(!gaitFootfall(3,3.2,0));assert(!gaitFootfall(3,3.2,.1,true));
assert(gaitFootfall(3,3.2,.1));assert(gaitFootfall(6.2,.05,.11));assert(!gaitFootfall(.1,.4,.12));
assert(SFX_MIX.peakBudget*SFX_MIX.master+Math.max(...Object.values(MUSIC_LEVELS))<1,'conservative combined gain headroom');

class FakeContext{
 constructor(denied=false){Object.assign(this,{state:'suspended',currentTime:0,destination:{},denied,resumes:0,suspends:0,starts:0,stops:0,bufferCount:0,gains:[]});}
 resume(){this.resumes++;if(this.denied)return Promise.reject(Error('blocked'));this.state='running';return Promise.resolve()}
 suspend(){this.suspends++;this.state='suspended';return Promise.resolve()}
 close(){this.state='closed';return Promise.resolve()}
 createDynamicsCompressor(){return {threshold:{},knee:{},ratio:{},attack:{},release:{},connect(){}}}
 createGain(){const g={gain:{value:0},connect(){},disconnect(){this.disconnected=true}};this.gains.push(g);return g;}
 createBuffer(ch,n,rate){this.bufferCount++;assert.equal(ch,1);assert.equal(rate,SFX_RATE);const a=new Float32Array(n);return {getChannelData:()=>a}}
 createBufferSource(){const ctx=this;return {connect(){},disconnect(){},start(){ctx.starts++},stop(){ctx.stops++}}}
}
const ctx=new FakeContext(),m=new EffectsMixer({createContext:()=>ctx});
assert.equal(m.context,null);m.setMode('playing');assert(!m.play('hit'),'no context before a real gesture');
m.activate();assert.equal(ctx.resumes,1);assert.equal(m.bus.gain.value,SFX_MIX.master);assert(m.limiter);assert.equal(m.limiter.ratio.value,4);
assert(m.play('step-grass'));assert(!m.play('step-wood'),'rapid steps share a throttle');
ctx.currentTime=.13;assert(m.play('step-grass'));
assert.equal(ctx.bufferCount,2,'footsteps vary');ctx.currentTime=.26;assert(m.play('step-grass'));assert.equal(ctx.bufferCount,3);
ctx.currentTime=.40;assert(m.play('step-grass'));assert.equal(ctx.bufferCount,3,'reuses a cached audio buffer');
assert(m.play('swing'));assert(m.play('open'));assert(m.play('hit'),'high-priority hit displaces quiet effects');
assert(m.voices.some(v=>v.kind==='hit'));
assert(!m.play('hit'),'duplicate immediate sound is throttled');
assert(m.voices.reduce((sum,v)=>sum+v.level,0)<=SFX_MIX.peakBudget+1e-9);
assert(m.voices.length<=SFX_MIX.maxVoices);
assert(m.play('enemy-hurt'));assert(m.voices.some(v=>v.kind==='hit')&&m.voices.some(v=>v.kind==='enemy-hurt'),'strike and enemy reaction both audible');
ctx.currentTime=.55;assert(m.play('hurt'),'life loss has priority over footsteps or attack swish');
for(let i=0;i<1000;i++){
 ctx.currentTime+=.009;
 m.play(Object.keys(SFX)[i%Object.keys(SFX).length]);
 assert(m.voices.length<=SFX_MIX.maxVoices);
 assert(m.voices.reduce((sum,v)=>sum+v.level,0)<=SFX_MIX.peakBudget+1e-8);
}
m.setMode('paused');assert.equal(m.voices.length,0);assert(!m.play('hit'));
m.setMode('playing');assert(m.play('reward'));m.setEnabled(false);assert.equal(m.voices.length,0);assert(!m.play('reward'));assert.equal(ctx.state,'suspended');
m.setEnabled(true);assert(!m.play('hit'),'enable alone does not unlock');m.activate();assert(m.play('hit'));
m.setVisible(false);assert.equal(m.voices.length,0);assert(!m.play('hit'));m.setVisible(true);assert(ctx.state==='running');
m.setMode('lost');assert(m.play('gameover'));assert(!m.play('gameover'),'game over is throttled too');assert(!m.play('step-grass'));assert(!m.play('hit'));
m.setMode('menu');assert(!m.play('start'));assert.equal(m.voices.length,0);m.setMode('playing');assert(m.play('victory'));m.reset();assert.equal(m.voices.length,0);assert(m.play('victory'),'replay resets deduplication');m.dispose();
const blocked=new FakeContext(true),retry=new EffectsMixer({createContext:()=>blocked});retry.setMode('playing');retry.activate();await Promise.resolve();assert(!retry.play('reward'));blocked.denied=false;retry.activate();await Promise.resolve();assert(retry.play('reward'));
const disabled=new EffectsMixer({enabled:false,createContext:()=>{throw Error('must never open')}});disabled.activate();assert.equal(disabled.context,null);assert(!disabled.play('hit'));
const unavailable=new EffectsMixer({createContext:()=>{throw Error('no Web Audio')}});unavailable.setMode('playing');unavailable.activate();assert(!unavailable.play('hit'));
console.log('PASS: '+count+' unique original waveform variations ('+Math.round(pcmBytes/1024)+' KiB PCM), finite bounded non-silent samples, surface/gait timing, lazy gesture unlock, cache, priority voice stealing, peak/voice caps, throttle, mute, pause, visibility, victory/loss cleanup and denied/unavailable audio fallback.');
