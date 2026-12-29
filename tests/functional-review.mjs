/* Actual game module with browser input and UI stubs; no browser rendering.
   --probe reports current observed behaviour without asserting the new contract. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {HERO_RADIUS,TROLL_RADIUS,SKIN} from '../dist/js/gameplay/collision.js';
import {WALK_SPEED,RUN_SPEED,ArrowRun,ARROW_RUN_SECONDS} from '../dist/js/gameplay/movement.js';
import {TREASURE_RULES} from '../dist/js/gameplay/treasure.js';
import {planTrollRoute} from '../dist/js/gameplay/troll-ai.js';
const probe=process.argv.includes('--probe');
globalThis.sessionStorage={getItem:()=> 'yes',setItem(){}};
const nodes=new Map(),handlers=new Map(),docHandlers=new Map();
function element(){
 const listeners=new Map(),attrs=new Map(),capture=new Set();
 return {listeners,attrs,hidden:false,disabled:false,inert:false,textContent:'',innerHTML:'',style:{},classList:{add(){},remove(){}},setAttribute(k,v){attrs.set(k,v)},addEventListener(k,v){listeners.set(k,v)},appendChild(){},focus(){document.activeElement=this},blur(){document.activeElement=null},getContext(k){return k==='2d'?{fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},closePath(){}}:null},getBoundingClientRect(){return{left:100,top:100,width:100,height:100}},setPointerCapture(id){capture.add(id)},hasPointerCapture(id){return capture.has(id)},releasePointerCapture(id){capture.delete(id)}};
}
globalThis.document={activeElement:null,hidden:false,createElement:element,createElementNS:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},addEventListener(k,v){docHandlers.set(k,v)}};
globalThis.window={addEventListener(k,v){handlers.set(k,v)}};
globalThis.innerWidth=1200;globalThis.innerHeight=800;globalThis.devicePixelRatio=1;globalThis.requestAnimationFrame=()=>{};globalThis.fetch=async()=>({ok:true,json:async()=>({})});
const modulePath=path.resolve('dist/js/core/.qa-functional-review.mjs');
fs.writeFileSync(modulePath,fs.readFileSync('dist/js/core/game.js','utf8')+'\nexport {start,tickSimulation,hero,troll,chests,placeActor,collisionWorld,safe,found,coins,lives,mode,heroAnimator,trollAI,attackCD,attack,attackTime,move,keys,joy,setMode,loseLife,openChest,completion,elapsed,sfx,mainMenu,damageTime,invincible,respawnHistory,updateCamera,camera,cameraBlockers,followRig,spawn};\n');
function key(kind,k,repeat=false){handlers.get(kind)({key:k,repeat,preventDefault(){}})}
const press=k=>key('keydown',k),release=k=>key('keyup',k);
const close=(a,b,t=1e-5)=>assert(Math.abs(a-b)<t,`${a} != ${b}`);
const directions=[['ArrowUp',0,-1],['ArrowDown',0,1],['ArrowLeft',-1,0],['ArrowRight',1,0]];
try{
 const g=await import(pathToFileURL(modulePath).href),get=id=>nodes.get(id),events=[];
 g.sfx.play=kind=>{events.push(kind);return true};
 const frames=n=>{for(let i=0;i<n;i++)g.tickSimulation(1/60)};
 function approach(c){
  // Deterministically select a clear cardinal side of the real chest footprint,
  // then drive the actual keyboard handlers into it, not a scripted claim.
  for(const [k,dx,dz] of directions){
   const x=c.x-dx*3.05,z=c.z-dz*3.05;
   if(!g.safe(x,z,HERO_RADIUS))continue;
   const h=g.collisionWorld.hit(x,z,dx*3.05,dz*3.05,HERO_RADIUS);
   if(h?.shape===c.collider)return{k,dx,dz,x,z};
  }
  throw Error('No valid approach for '+c.name);
 }
 function positionFor(c){const a=approach(c);assert(g.placeActor(g.hero.actor,a.x,a.z,HERO_RADIUS));return a}
 if(probe){
  g.start();const c=g.chests[0],a=positionFor(c);press(a.k);frames(30);release(a.k);
  console.log('PROBE collision-driven chest: open='+c.open+', found='+g.found+', coins='+g.coins);
  g.start();press('ArrowUp');frames(150);g.placeActor(g.hero.actor,g.spawn.x,g.spawn.z,HERO_RADIUS);
  const p=g.hero.actor.position.clone();frames(1);release('ArrowUp');console.log('PROBE held arrow 2.5s: measured speed='+ (g.hero.actor.position.distanceTo(p)*60).toFixed(2));
  g.start();press('ArrowUp');g.setMode('paused');g.setMode('playing');const q=g.hero.actor.position.clone();key('keydown','ArrowUp',true);frames(10);console.log('PROBE stale OS repeat after pause: distance='+g.hero.actor.position.distanceTo(q).toFixed(3));
 }else{
  // Verify literal threshold, independent arrows, and no opposite-key boost.
  assert.equal(ARROW_RUN_SECONDS,2.5);
  for(const hz of [15,30,60,120,240]){
   const r=new ArrowRun(),held=new Set(['arrowup']);
   for(let i=0;i<Math.ceil(2.5*hz)-1;i++)assert(!r.advance(held,1/hz));
   assert(r.advance(held,1/hz),'run begins within one simulation interval');
   r.release('arrowup');assert(!r.advance(held,1/hz),'key-up resets without needing an intervening frame');
   held.add('arrowdown');held.add('d');
   for(let i=0;i<hz*3;i++)assert(!r.advance(held,1/hz),'opposite arrows cannot boost unrelated movement');
  }
  for(const view of ['third','first'])for(const [name] of directions){
   g.start(view);press(name);frames(148);
   assert(g.placeActor(g.hero.actor,g.spawn.x,g.spawn.z,HERO_RADIUS));
   let p=g.hero.actor.position.clone();frames(1);close(g.hero.actor.position.distanceTo(p)*60,WALK_SPEED);
   assert(g.placeActor(g.hero.actor,g.spawn.x,g.spawn.z,HERO_RADIUS));
   p=g.hero.actor.position.clone();frames(1);close(g.hero.actor.position.distanceTo(p)*60,RUN_SPEED);
   assert.equal(g.heroAnimator.state,'run');
   key('keydown',name,true);p=g.hero.actor.position.clone();frames(1);close(g.hero.actor.position.distanceTo(p)*60,RUN_SPEED);
   release(name);press(name);assert(g.placeActor(g.hero.actor,g.spawn.x,g.spawn.z,HERO_RADIUS));
   p=g.hero.actor.position.clone();frames(1);close(g.hero.actor.position.distanceTo(p)*60,WALK_SPEED);release(name);
  }
  // Verify different physical arrows aren't summed and WASD-only stays walking.
  g.start();press('ArrowUp');frames(90);release('ArrowUp');press('ArrowRight');frames(60);g.placeActor(g.hero.actor,g.spawn.x,g.spawn.z,HERO_RADIUS);
  let p=g.hero.actor.position.clone();frames(1);close(g.hero.actor.position.distanceTo(p)*60,WALK_SPEED);release('ArrowRight');
  g.start();press('w');frames(150);g.placeActor(g.hero.actor,g.spawn.x,g.spawn.z,HERO_RADIUS);p=g.hero.actor.position.clone();frames(1);close(g.hero.actor.position.distanceTo(p)*60,WALK_SPEED);release('w');

  // Reproduce the earlier browser repeat bug: pause clears the hold and
  // autorepeat cannot restore motion/run without a new non-repeated keydown.
  g.start();press('ArrowUp');frames(149);g.setMode('paused');g.setMode('playing');
  p=g.hero.actor.position.clone();key('keydown','ArrowUp',true);frames(10);close(g.hero.actor.position.distanceTo(p),0);
  release('ArrowUp');press('ArrowUp');g.placeActor(g.hero.actor,g.spawn.x,g.spawn.z,HERO_RADIUS);
  p=g.hero.actor.position.clone();frames(1);close(g.hero.actor.position.distanceTo(p)*60,WALK_SPEED);
  handlers.get('blur')();assert.equal(g.mode,'paused');g.setMode('playing');p=g.hero.actor.position.clone();key('keydown','ArrowUp',true);frames(10);close(g.hero.actor.position.distanceTo(p),0);
  release('ArrowUp');press('ArrowUp');frames(149);assert(g.loseLife());frames(35);
  p=g.hero.actor.position.clone();key('keydown','ArrowUp',true);frames(10);close(g.hero.actor.position.distanceTo(p),0);
  release('ArrowUp');press('ArrowUp');p=g.hero.actor.position.clone();frames(1);close(g.hero.actor.position.distanceTo(p)*60,WALK_SPEED);release('ArrowUp');
  console.log('PASS: four arrow hold thresholds in both views (149 walk/150 run frames); release/repress, per-key timing, repeated keydown, opposite keys, WASD, pause, blur and respawn cleanup.');

  // A lower-profile wall in front of the chest prevents the body's actual
  // swept collision and blocks legacy interaction, even close to its centre.
  g.start();let c=g.chests[0],a=positionFor(c);
  const wall=g.collisionWorld.addBox(c.x-a.dx*1.3,c.z-a.dz*1.3,a.dx?.035:2,a.dz?.035:2,0,'review wall','qa-contact-wall');
  assert(g.safe(a.x,a.z,HERO_RADIUS));press(a.k);frames(38);release(a.k);assert(!c.open);assert.equal(g.coins,0);assert(!g.openChest());
  assert(g.collisionWorld.hit(g.hero.actor.position.x,g.hero.actor.position.z,a.dx,a.dz,HERO_RADIUS)?.shape===wall);
  g.collisionWorld.removeTag('qa-contact-wall');
  // Stationary proximity does not auto collect; a real swept body impact does.
  for(const view of ['third','first']){
   g.start(view);events.length=0;
   for(let i=0;i<g.chests.length;i++){
    c=g.chests[i];a=positionFor(c);frames(1);assert(!c.open);assert.equal(g.found,i);
    const beforeEvents=events.length;press(a.k);let count=0;
    while(!c.open&&count++<45){frames(1);assert(g.safe(g.hero.actor.position.x,g.hero.actor.position.z,HERO_RADIUS))}
    assert(c.open,'swept body contact must open '+c.name+' without F/Open');
    assert.equal(c.progress,1);assert.equal(c.lid.rotation.x,TREASURE_RULES.lidAngle);assert(c.released&&c.effect.active&&c.effect.played);assert.equal(c.effect.age,0);
    assert.equal(g.found,i+1);assert.equal(g.coins,25*(i+1));assert.equal(get('treasureCount').textContent,(i+1)+'/3');assert.equal(get('coins').attrs.get('aria-label'),25*(i+1)+' coins');
    assert.equal(events.slice(beforeEvents).filter(e=>e==='open').length,1);assert.equal(events.slice(beforeEvents).filter(e=>e==='reward').length,1);
    assert.match(get('alert').textContent,/chest collected/);
    // Body remains collision-safe and cannot collect again even on repeated
    // contact, F, mobile Open or a pause/resume.
    const score=g.coins;frames(20);release(a.k);assert(!g.openChest());assert.equal(g.coins,score);assert(!g.safe(c.x,c.z,HERO_RADIUS));
    if(i===0){
     const age=c.effect.age;g.setMode('paused');frames(30);assert.equal(c.effect.age,age);g.setMode('playing');
     assert(g.loseLife());frames(35);assert.equal(g.lives,2);assert(c.open);assert.equal(g.coins,score);assert(!g.openChest());
    }
   }
   assert.equal(g.completion.phase,'rewards');assert.equal(g.trollAI.state,'disabled');assert.equal(g.completion.result.coins,75);assert(!g.loseLife());
   for(let i=0;i<250&&g.mode==='playing';i++)frames(1);
   assert.equal(g.mode,'won');assert.equal(get('resultTitle').textContent,'Level One Complete');assert.equal(g.coins,75);assert(g.chests.every(c=>c.open&&!c.effect.active&&c.effect.played));
   g.start(view);assert.equal(g.lives,3);assert.equal(g.found,0);assert.equal(g.coins,0);assert(g.chests.every(c=>!c.open&&c.progress===0&&!c.effect.played));
  }
  console.log('PASS: six actual keyboard/body chest impacts (three per viewing mode), obstacle gating, no proximity trigger, instant full lid and coin effect, immediate HUD, one reward, collider remains solid, pause freezes coins, respawn retains treasure, completion and replay reset.');
  // Exercise the actual Pointer Events joystick as well as arrow keys.
  for(const view of ['third','first']){
   g.start(view);const c=g.chests[0],a=positionFor(c),joystick=get('joystick');
   const touch={pointerId:1,pointerType:'touch',isPrimary:true,button:0,clientX:150+a.dx*49,clientY:150+a.dz*49,preventDefault(){}};
   joystick.listeners.get('pointerdown')(touch);
   for(let i=0;i<50&&!c.open;i++)frames(1);
   joystick.listeners.get('pointerup')(touch);assert(c.open&&c.progress===1&&c.effect.active);assert.equal(g.coins,25);
  }
  console.log('PASS: two real touch-pointer joystick contact collections, across both views, without tapping Open.');

  // Continuous navigation from the real spawn; the path planner only gives
  // joystick directions. It never relocates actors or edits reward/health.
  g.start('third');let walked=0,framesUsed=0;
  function drive(goal,collect=null){
   let stalled=0;
   for(let i=0;i<2300;i++){
    if(collect?.open)return;
    const p=g.hero.actor.position,dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);
    if(d<.018)return;
    const mag=.12+.88*Math.min(1,d*60/WALK_SPEED);
    g.joy.x=dx/d*mag;g.joy.y=dz/d*mag;
    const prev=p.clone();frames(1);framesUsed++;const travelled=g.hero.actor.position.distanceTo(prev);
    walked+=travelled;assert(g.safe(g.hero.actor.position.x,g.hero.actor.position.z,HERO_RADIUS));assert.equal(g.lives,3,'continuous navigation must not lose a life');
    if(travelled<.001)stalled++;else stalled=0;
    if(stalled>40)throw Error('continuous route blocked at '+p.x.toFixed(2)+','+p.z.toFixed(2));
   }
   throw Error('route exceeded per-waypoint budget');
  }
  // West, north-west, then north-east. The guardian remains active until
  // the third contact. The steering agent uses level collision geometry,
  // not any state manipulation or direct calls to collectChest().
  for(const c of [g.chests[0],g.chests[2],g.chests[1]]){
   const a=approach(c),goal={x:a.x,z:a.z};const route=planTrollRoute(g.collisionWorld,g.hero.actor.position,goal,{radius:HERO_RADIUS+.04,maxExpanded:14000});
   assert(route?.length,'clear route to '+c.name);
   for(const waypoint of route)drive(waypoint,c);
   if(!c.open)drive(c,c);assert(c.open);
   if(g.found<3)drive(goal); // back away from the solid chest before the next route
  }
  g.joy.x=g.joy.y=0;
  assert.equal(g.found,3);assert.equal(g.coins,75);
  for(let i=0;i<250&&g.mode==='playing';i++)frames(1);
  assert.equal(g.mode,'won');
  console.log('PASS: continuous non-teleport traversal spawn → all 3 chest impacts → victory; '+walked.toFixed(1)+' units, '+framesUsed+' steering frames, '+g.lives+' lives, '+g.coins+' coins.');

 }
 // Difficulty probe: valid stationary close-range sword strikes, as soon as cooldown
 // allows. This uses the real combat/AI clocks in the generated world.
 g.start();g.placeActor(g.hero.actor,g.troll.actor.position.x-2.35,g.troll.actor.position.z,HERO_RADIUS,{x:g.troll.actor.position.x,z:g.troll.actor.position.z,r:TROLL_RADIUS});g.hero.actor.rotation.y=-Math.PI/2;
 let swings=0;while(g.troll.alive&&swings<6){
  g.attack();swings++;frames(40);
 }
 console.log('BALANCE PROBE: swings='+swings+', trollHP='+g.troll.hp+', lives='+g.lives+', elapsed='+g.elapsed.toFixed(2));
}finally{fs.unlinkSync(modulePath)}
