globalThis.sessionStorage={getItem:key=>key==='moonbriar-intro-seen-v1'?'yes':null,setItem(){}};
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {PointerChannels,joystickVector,usesTouchLayout} from '../dist/js/ui/input-controls.js';
import {HERO_RADIUS} from '../dist/js/gameplay/collision.js';
import {WALK_SPEED,RUN_SPEED} from '../dist/js/gameplay/movement.js';

assert.equal(usesTouchLayout(1366,768),false);
for(const [w,h] of [[320,700],[390,844],[844,390],[932,430],[760,1200]])assert(usesTouchLayout(w,h));
assert(usesTouchLayout(1366,768,q=>({matches:q==='(any-pointer: coarse)'})));
assert.deepEqual(joystickVector({left:100,top:50,width:100,height:100},150,100),{x:0,y:0,dx:0,dy:0});
const diag=joystickVector({left:100,top:50,width:100,height:100},250,200);
assert(Math.abs(Math.hypot(diag.x,diag.y)-1)<1e-12);
const nodes=new Map(),handlers=new Map(),docHandlers=new Map(),mediaHandlers=new Map();
let coarse=false,touchCapable=false;
function element(){
 const captured=new Set(),listeners=new Map(),attrs=new Map(),classes=new Set();
 return {captured,listeners,attrs,classes,hidden:false,disabled:false,inert:false,textContent:'',innerHTML:'',style:{},
  classList:{add(k){classes.add(k)},remove(k){classes.delete(k)}},setAttribute(k,v){attrs.set(k,v)},
  addEventListener(k,cb){listeners.set(k,cb)},appendChild(){},focus(){document.activeElement=this},blur(){document.activeElement=null},
  getContext(k){return k==='2d'?{fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},closePath(){}}:null},
  getBoundingClientRect(){return{left:100,top:50,width:100,height:100}},
  setPointerCapture(id){captured.add(id)},hasPointerCapture(id){return captured.has(id)},releasePointerCapture(id){captured.delete(id)}
 };
}
globalThis.document={activeElement:null,hidden:false,createElement:element,createElementNS:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},addEventListener(k,cb){docHandlers.set(k,cb)}};
globalThis.window={addEventListener(k,cb){handlers.set(k,cb)},matchMedia(q){return{matches:q==='(pointer: coarse)'&&coarse||q==='(any-pointer: coarse)'&&touchCapable,addEventListener(k,cb){mediaHandlers.set(q,cb)}}}};
globalThis.innerWidth=390;globalThis.innerHeight=844;globalThis.devicePixelRatio=1;globalThis.requestAnimationFrame=()=>{};globalThis.fetch=async()=>({ok:true,json:async()=>({})});
const temp=path.resolve('dist/js/core/.qa-input-controls.mjs');
fs.writeFileSync(temp,fs.readFileSync('dist/js/core/game.js','utf8')+'\nexport {start,tickSimulation,mode,hero,keys,joy,attackTime,attackSwing,swingId,runToggle,drag,canvas,pointerChannels,chests,found,coins,placeActor,safe,completion,loseLife,yawTarget,mainMenu};\n');
const get=id=>nodes.get(id);
function event(el,kind,id,extra={}){
 let prevented=false;
 const e={pointerId:id,pointerType:'touch',isPrimary:id===1,button:0,clientX:150,clientY:66,preventDefault(){prevented=true},...extra};
 const fn=el.listeners.get(kind);assert(fn,kind+' listener missing');fn(e);return prevented;
}
function key(type,k,extra={}){
 let prevented=false;handlers.get(type)({key:k,repeat:false,preventDefault(){prevented=true},...extra});return prevented;
}
function resize(w,h){globalThis.innerWidth=w;globalThis.innerHeight=h;handlers.get('resize')()}
function step(g,s){for(let i=0;i<Math.round(s*60);i++)g.tickSimulation(1/60)}
const close=(a,b,t=1e-5)=>assert(Math.abs(a-b)<t,`${a} != ${b}`);
try{
 const g=await import(pathToFileURL(temp).href);
 const joy=get('joystick'),attack=get('attack'),open=get('openChest'),pause=get('pause'),run=get('run');
 for(const perspective of ['third','first']){
  g.start(perspective);assert(open.disabled);assert.equal(get('app').attrs.get('data-mode'),'playing');assert.equal(get('app').attrs.get('data-touch-layout'),'true');
  const p=g.hero.actor.position.clone();
  assert(event(joy,'pointerdown',1));assert(joy.hasPointerCapture(1));close(g.joy.y,-1);
  step(g,.1);close(g.hero.actor.position.distanceTo(p),WALK_SPEED*.1);
  // A second, non-primary touch cannot steal the joystick or cancel its axis.
  event(joy,'pointerdown',2,{clientX:184,clientY:100});
  event(joy,'pointermove',2,{clientX:184,clientY:100});event(joy,'pointerup',2);close(g.joy.x,0);close(g.joy.y,-1);
  const before=g.hero.actor.position.clone(),oldSwing=g.attackSwing;
  assert(event(attack,'pointerdown',2));assert(attack.hasPointerCapture(2));assert.equal(g.attackSwing,-oldSwing);assert(g.attackTime>0);
  assert(g.pointerChannels.owns('move',{pointerId:1}));assert(g.pointerChannels.owns('button:attack',{pointerId:2}));
  step(g,.2);close(g.hero.actor.position.distanceTo(before),WALK_SPEED*.45*.2);
  event(attack,'pointerup',2);assert(!attack.hasPointerCapture(2));assert(joy.hasPointerCapture(1));close(g.joy.y,-1);
  // Compatibility click cannot trigger a second swing even after cooldown.
  const swingId=g.swingId;step(g,.65);attack.onclick({detail:1});assert.equal(g.swingId,swingId);
  const p2=g.hero.actor.position.clone();step(g,.1);assert(g.hero.actor.position.distanceTo(p2)>.5);
  event(attack,'pointerdown',3);assert.equal(g.swingId,swingId+1);
  event(joy,'lostpointercapture',1);assert.equal(g.joy.y,0);assert(g.pointerChannels.owns('button:attack',{pointerId:3}));
  event(attack,'pointercancel',3);assert.equal(g.pointerChannels.active.size,0);
  const stop=g.hero.actor.position.clone();step(g,.1);close(g.hero.actor.position.distanceTo(stop),0);
 }
 // Separate look and movement channels; canceling look leaves the joystick held.
 g.start();event(joy,'pointerdown',1);event(g.canvas,'pointerdown',2,{clientX:240,clientY:190});
 event(g.canvas,'pointermove',2,{clientX:270,clientY:190});assert(g.yawTarget<-.2);
 event(g.canvas,'pointercancel',2);assert.equal(g.drag,null);close(g.joy.y,-1);
 event(run,'pointerdown',3);event(run,'pointerup',3);run.onclick({detail:1});assert(g.runToggle);
 const p=g.hero.actor.position.clone();step(g,.2);assert(g.hero.actor.position.distanceTo(p)>RUN_SPEED*.15);
 // Pause's third touch clears every capture and held input; late events cannot restart motion.
 event(attack,'pointerdown',4);assert(event(pause,'pointerdown',5));assert.equal(g.mode,'paused');assert.equal(g.pointerChannels.active.size,0);assert.equal(g.joy.y,0);assert(!g.runToggle);
 assert(!joy.hasPointerCapture(1));event(joy,'pointermove',1);event(attack,'pointerup',4);assert.equal(g.joy.y,0);
 get('resume').onclick();const paused=g.hero.actor.position.clone();step(g,.2);close(g.hero.actor.position.distanceTo(paused),0);
 // Screen rotation and pointer media changes clear stale coordinates.
 event(joy,'pointerdown',6);resize(390,790);assert(joy.hasPointerCapture(6));assert.equal(g.joy.y,-1);
 // Window fallback covers a release outside the original target and leaves
 // an independently held attack pointer untouched.
 event(attack,'pointerdown',10);handlers.get('pointerup')({pointerId:6});assert.equal(g.joy.y,0);assert(!joy.hasPointerCapture(6));assert(g.pointerChannels.owns('button:attack',{pointerId:10}));handlers.get('pointercancel')({pointerId:10});assert.equal(g.pointerChannels.active.size,0);
 event(joy,'pointerdown',6);resize(844,390);assert.equal(g.joy.y,0);assert(!joy.hasPointerCapture(6));
 event(joy,'pointermove',6);assert.equal(g.joy.y,0);event(joy,'pointerdown',7);assert.equal(g.joy.y,-1);
 event(joy,'pointercancel',7);resize(1366,768);assert(!get('mapPanel').hidden);assert.equal(get('app').attrs.get('data-touch-layout'),'false');
 // Even when a browser fires orientationchange before changing dimensions, release all active inputs.
 event(joy,'pointerdown',11);handlers.get('orientationchange')();assert.equal(g.joy.y,0);assert(!joy.hasPointerCapture(11));
 touchCapable=true;for(const cb of mediaHandlers.values())cb();assert(get('mapPanel').hidden);assert.equal(get('app').attrs.get('data-touch-layout'),'true');
 // Keyboard movement and space are concurrent. Key repeat never emits extra swings.
 g.start();assert(key('keydown','ArrowUp'));assert(key('keydown',' '));const s=g.swingId;
 step(g,.8);assert(key('keydown',' ',{repeat:true}));assert.equal(g.swingId,s);
 key('keyup',' ');key('keydown',' ');assert.equal(g.swingId,s+1);assert(g.keys.has('arrowup'));
 key('keyup','ArrowUp');assert(!g.keys.size);assert(key('keydown','d'));assert(!key('keydown','w',{ctrlKey:true}));assert(!g.keys.has('w'));key('keyup','d');
 key('keydown','Escape');assert.equal(g.mode,'paused');key('keydown','Escape');assert.equal(g.mode,'playing');
 // A real chest can be collected on the second thumb while moving.
 for(const perspective of ['third','first']){
 g.start(perspective);const c=g.chests[0];
 let approached=false;
 for(let a=0;a<Math.PI*2;a+=.2){const x=c.x+Math.cos(a)*2.8,z=c.z+Math.sin(a)*2.8;if(!g.safe(x,z,HERO_RADIUS))continue;g.placeActor(g.hero.actor,x,z,HERO_RADIUS);step(g,1/60);if(!open.disabled){approached=true;break}}
 assert(approached);
 const startPos=g.hero.actor.position.clone(),dx=startPos.x-c.x,dz=startPos.z-c.z,len=Math.hypot(dx,dz);
 event(joy,'pointerdown',1,{clientX:150+34*dx/len,clientY:100+34*dz/len});
 event(open,'pointerdown',2);assert(c.open);assert.equal(g.found,1);assert.equal(g.coins,25);assert(open.disabled);assert(g.pointerChannels.owns('move',{pointerId:1}));
 assert(!g.pointerChannels.owns('button:openChest',{pointerId:2}),'disabled button releases its capture');
 event(open,'pointerup',2);open.onclick({detail:1});assert.equal(g.coins,25);step(g,.12);assert(g.hero.actor.position.distanceTo(startPos)>.5);
 event(joy,'pointerup',1);assert.equal(g.joy.y,0);
 }
 // Browser gesture suppression is play-only. Blur/visibility and damage release all.
 let prevented=false;get('app').listeners.get('contextmenu')({preventDefault(){prevented=true}});assert(prevented);prevented=false;get('app').listeners.get('touchmove')({cancelable:true,preventDefault(){prevented=true}});assert(prevented);
 prevented=false;get('app').listeners.get('touchmove')({cancelable:false,preventDefault(){prevented=true}});assert(!prevented);
 event(joy,'pointerdown',8);assert(g.loseLife());assert.equal(g.joy.y,0);assert.equal(g.pointerChannels.active.size,0);
 g.start();event(joy,'pointerdown',9);document.hidden=true;docHandlers.get('visibilitychange')();assert.equal(g.mode,'paused');assert.equal(g.pointerChannels.active.size,0);document.hidden=false;
 g.mainMenu();prevented=false;get('app').listeners.get('contextmenu')({preventDefault(){prevented=true}});assert(!prevented);get('app').listeners.get('touchmove')({cancelable:true,preventDefault(){prevented=true}});assert(!prevented);
 assert.equal(get('app').attrs.get('data-mode'),'menu');
 // Channel primitive: independent ownership, wrong-button rejection and idempotent clear.
 const channels=new PointerChannels(),e=element();assert(!channels.claim('move',e,{pointerId:1,button:2}));assert(channels.claim('move',e,{pointerId:1,button:0}));assert(!channels.claim('attack',e,{pointerId:1,button:0}));assert(!channels.release('move',{pointerId:2}));channels.clear();channels.clear();assert.equal(channels.active.size,0);
 console.log('PASS: two-thumb movement/attack and collection in both cameras, independent look/joystick, one action per press, stable disabled Open, synchronous pause, lost/cancelled captures, orientation/coarse layout, stable browser-chrome resize, global release fallback, play-only scroll suppression, key aliases/repeat/shortcuts, respawn and visibility cleanup.');
}finally{fs.unlinkSync(temp)}
