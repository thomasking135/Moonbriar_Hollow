import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import * as THREE from 'three';
import {INTRO_SECONDS,INTRO_SHOTS,INTRO_SEEN_KEY,IntroTimeline,shouldAutoIntro,rememberIntro,sampleIntroFrame,menuCinematicPose} from '../dist/js/ui/intro.js';
const html=fs.readFileSync('dist/index.html','utf8');
for(const id of ['cinematicIntro','introTitle','skipIntro','replayIntro','introSound','introProgress'])assert.match(html,new RegExp('id="'+id+'"'));
assert.match(html,/<button [^>]*id="skipIntro"/);
assert.equal(INTRO_SECONDS,15);assert.equal(INTRO_SHOTS[0].start,0);assert.equal(INTRO_SHOTS.at(-1).end,15);
for(let i=1;i<INTRO_SHOTS.length;i++)assert.equal(INTRO_SHOTS[i-1].end,INTRO_SHOTS[i].start);
const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
assert(shouldAutoIntro({storage}));assert(!shouldAutoIntro({storage,reducedMotion:true}));
rememberIntro(storage);assert.equal(store.get(INTRO_SEEN_KEY),'yes');assert(!shouldAutoIntro({storage}));store.clear();
assert(shouldAutoIntro({storage:{getItem(){throw Error('private mode')}}}));
for(const fps of [10,24,30,60,120,240]){
 const p=new IntroTimeline();p.start();assert.equal(p.phase,'playing');
 assert(!p.advance(20,{visible:false}));assert.equal(p.elapsed,0);
 assert(!p.advance(NaN));assert(!p.advance(-2));
 for(let i=0;i<15*fps-1;i++)assert.equal(p.advance(1/fps),false);
 assert(p.advance(1/fps));assert.equal(p.elapsed,15);assert.equal(p.phase,'done');assert.equal(p.progress,1);
 assert(!p.advance(1));assert(!p.skip());p.start();assert(p.skip());assert.equal(p.elapsed,15);
}
for(const ratio of [.43,.75,1.2,1.77,2.17]){
 const last=sampleIntroFrame(15,ratio),menu=menuCinematicPose(ratio);
 assert.deepEqual(last.position.toArray(),menu.position);assert.deepEqual(last.focus.toArray(),menu.target);assert.equal(last.fov,51);
 for(const s of INTRO_SHOTS){const f=sampleIntroFrame((s.start+s.end)/2,ratio);assert.equal(f.id,s.id);assert(f.fade<=.001);assert(f.fov>=40&&f.fov<=76);assert(f.position.distanceTo(f.focus)>3)}
 for(const s of INTRO_SHOTS.slice(1)){assert(sampleIntroFrame(s.start,ratio).fade>.99);assert(sampleIntroFrame(s.start-.000001,ratio).fade>.99)}
}
assert(sampleIntroFrame(13,1.77).title>.99);assert.equal(sampleIntroFrame(15,1.77).title,0);
assert(sampleIntroFrame(3.8).heroAttack!==null);assert(sampleIntroFrame(10.2).guardianAttack!==null);
// Test the real world, camera, UI transition and animation integration, rather
// than testing the timeline in isolation.
const nodes=new Map(),handlers=new Map(),documentHandlers=new Map();
function element(){return {hidden:false,inert:false,textContent:'',innerHTML:'',style:{},attrs:new Map(),classList:{add(){},remove(){}},setAttribute(k,v){this.attrs.set(k,v)},addEventListener(){},appendChild(){},focus(){document.activeElement=this},blur(){document.activeElement=null},getContext(k){return k==='2d'?{fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},closePath(){}}:null},getBoundingClientRect(){return{left:0,top:0,width:116,height:116}},setPointerCapture(){}}}
globalThis.document={activeElement:null,hidden:false,createElement:element,createElementNS:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},addEventListener(k,v){documentHandlers.set(k,v)}};
globalThis.window={addEventListener(k,v){handlers.set(k,v)}};
globalThis.innerWidth=1280;globalThis.innerHeight=720;globalThis.devicePixelRatio=1;
globalThis.sessionStorage=storage;
globalThis.localStorage={getItem:()=> 'off',setItem(){}};
globalThis.requestAnimationFrame=()=>{};globalThis.fetch=async()=>({ok:true,json:async()=>({})});
const file=path.resolve('dist/js/core/.qa-intro.mjs');
fs.writeFileSync(file,fs.readFileSync('dist/js/core/game.js','utf8')+'\nexport { mode,cinematic,cinematicFrame,cinematicAnchors,beginIntro,finishIntro,sampleCinematic,tickSimulation,updateCamera,visuals,camera,cameraBlockers,hero,heroAnimator,troll,trollAnimator,found,lives,coins,chests,elapsed,attackTime,keys,mainMenu,start,openChest,loseLife,attack };\n');
try{
 const g=await import(pathToFileURL(file).href),get=id=>nodes.get(id);
 assert.equal(g.mode,'intro');assert(!get('cinematicIntro').hidden);assert(get('menu').hidden);assert(get('hud').hidden);assert.equal(document.activeElement,get('skipIntro'));assert.equal(g.cinematic.elapsed,0);
 const checkFresh=()=>{assert.equal(g.lives,3);assert.equal(g.found,0);assert.equal(g.coins,0);assert.equal(g.elapsed,0);assert.equal(g.attackTime,0);assert(g.chests.every(c=>!c.open&&!c.seen&&!c.discovered));assert.equal(g.troll.hp,3);assert.equal(g.keys.size,0)};
 checkFresh();g.start();assert.equal(g.mode,'intro','concealed play action cannot interrupt');
 g.attack();assert(!g.openChest());assert(!g.loseLife());checkFresh();
 const key=(k)=>handlers.get('keydown')({key:k,repeat:false,preventDefault(){}});
 key('w');key(' ');key('f');checkFresh();
 document.hidden=true;documentHandlers.get('visibilitychange')();g.tickSimulation(25);assert.equal(g.cinematic.elapsed,0);document.hidden=false;documentHandlers.get('visibilitychange')();
 // Sample every shot on three viewport orientations against the generated
 // actual camera blocker world. Check projected subject center and top/base.
 let lowest=1,closest=Infinity,shotSamples=0;
 for(const aspect of [1.777,.462,2.16]){
  g.camera.aspect=aspect;
  for(const shot of INTRO_SHOTS){
   for(const u of [.2,.5,.8]){
    g.cinematic.elapsed=shot.start+(shot.end-shot.start)*u;g.sampleCinematic(.016);g.updateCamera(.016,g.cinematic.elapsed);g.visuals(.016,g.cinematic.elapsed);g.camera.updateMatrixWorld(true);
    const frame=g.cinematicFrame,clear=g.cameraBlockers.clearance(frame.focus,g.camera.position);lowest=Math.min(lowest,clear);closest=Math.min(closest,g.camera.position.distanceTo(frame.focus));shotSamples++;
    assert(frame.position.toArray().every(Number.isFinite));
    if(shot.id!=='title')assert(clear>.98,'clear camera ray '+shot.id+' '+aspect+' '+clear);
    const obj=shot.chest!==undefined?g.chests[shot.chest].root:shot.id==='guardian'?g.troll.actor:shot.id==='forest'?g.hero.actor:null;
    if(obj&&!(shot.id==='forest'&&u===.2)){
     const center=obj.position.clone();center.y+=shot.id==='guardian'?2.15:shot.chest!==undefined?.7:1.55;
     const p=center.project(g.camera);assert(Math.abs(p.x)<.90&&Math.abs(p.y)<.84,'subject center in shot: '+shot.id+' '+aspect+' '+p.toArray());assert(p.z<1&&p.z>-1);
    }
    if(shot.chest!==undefined){assert(g.chests[shot.chest].glow.visible);assert(!g.chests[shot.chest].ring.visible);checkFresh()}
   }
  }
 }
 console.log('Camera samples:',shotSamples,'minimum clearance',lowest.toFixed(3),'nearest focus distance',closest.toFixed(2));
 g.camera.aspect=1.777;g.cinematic.elapsed=0;g.sampleCinematic(0);g.tickSimulation(3.8);assert.equal(g.heroAnimator.state,'attack');g.tickSimulation(6.4);assert.equal(g.trollAnimator.state,'attacking');checkFresh();
 g.tickSimulation(2.5);assert.equal(g.mode,'intro');assert.equal(g.cinematicFrame.id,'title');assert(Number(get('introTitle').style.opacity)>.8);g.tickSimulation(2.29);assert.equal(g.mode,'intro');g.tickSimulation(.01);assert.equal(g.mode,'menu');assert(get('cinematicIntro').hidden);assert(!get('menu').hidden);assert.equal(document.activeElement,get('start'));assert.equal(store.get(INTRO_SEEN_KEY),'yes');checkFresh();
 assert.deepEqual(g.camera.position.toArray(),menuCinematicPose(g.camera.aspect).position);
 assert(!g.finishIntro({skipped:true}));get('replayIntro').onclick();assert.equal(g.mode,'intro');g.tickSimulation(3);get('skipIntro').onclick();assert.equal(g.mode,'menu');checkFresh();
 get('replayIntro').onclick();assert.equal(g.mode,'intro');key('Escape');assert.equal(g.mode,'menu');checkFresh();
 g.start('third');assert.equal(g.mode,'playing');checkFresh();g.mainMenu();assert.equal(g.mode,'menu');assert(get('cinematicIntro').hidden);checkFresh();
 console.log('PASS: exact 15-second timeline at six frame rates, cinematic cuts and gold title timing, live 3D shot framing, visible-only clock, session preference/replay, instant button/Escape skip, no gameplay or reward mutation, clean menu camera and replay reset.');
}finally{fs.unlinkSync(file)}
