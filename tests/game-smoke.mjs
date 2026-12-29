globalThis.sessionStorage={getItem:key=>key==='moonbriar-intro-seen-v1'?'yes':null,setItem(){}};
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import { HERO_RADIUS,TROLL_RADIUS,groundHeight } from '../dist/js/gameplay/collision.js';
import { CLEARINGS, ROUTES, TREASURES, ARENA } from '../dist/js/world/level-layout.js';
// Exercise the actual game module with a tiny DOM/canvas stub. No render loop or network.
const nodes=new Map();
function element(){return {hidden:false,textContent:'',innerHTML:'',style:{},attributes:new Map(),classList:{add(){},remove(){}},setAttribute(name,value){this.attributes.set(name,value)},addEventListener(){},appendChild(){},getContext(type){return type==='2d'?{fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},closePath(){}}:null},getBoundingClientRect(){return{left:0,top:0,width:116,height:116}},setPointerCapture(){}}}
globalThis.document={createElement:element,createElementNS:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}};
const audioEvents=[];
const param=()=>({value:0,setValueAtTime(){},cancelScheduledValues(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
class MockAudioContext{
 constructor(){this.currentTime=0;this.sampleRate=16000;this.destination={};this.state='suspended'}
 resume(){this.state='running';return Promise.resolve()}
 suspend(){this.state='suspended';return Promise.resolve()}
 createBuffer(ch,n){const data=new Float32Array(n);return{getChannelData:()=>data}}
 createBufferSource(){return{connect(){},start(){},stop(){},disconnect(){}}}
 createBiquadFilter(){return{frequency:param(),Q:param(),connect(){}}}
 createGain(){return{gain:param(),connect(){}}}
 createOscillator(){return{frequency:param(),connect(){},start(){},stop(){}}}
}
globalThis.window={addEventListener(){},AudioContext:MockAudioContext};globalThis.innerWidth=1200;globalThis.innerHeight=800;globalThis.devicePixelRatio=1;globalThis.requestAnimationFrame=()=>{};globalThis.fetch=async()=>({ok:true,json:async()=>({})});
const temp=path.resolve('dist/js/core/.qa-game.mjs');
const src=fs.readFileSync('dist/js/core/game.js','utf8')+'\nexport { safe, move, spawn, chestDefs, chests, troll, hero, currentLocation, visitedLocations, start, updateGame, openChest, setMode, loseLife, attack, mode, lives, found, coins, attackTime, collisionWorld, placeActor, heroAnimator, damageTime, winDelay, attackSwing, attackCD, swordEffects, trollAnimator, trollAI, trollStrikeId, lastImpact, protectionRing, completion, victoryEffects, elapsed, tickSimulation, respawnHistory, pendingRespawn, gameOver, yaw, keys, joy, invincible, runToggle, zoom, reset, end, sfx };\n';
fs.writeFileSync(temp,src);
try{
 const g=await import(pathToFileURL(temp).href);
 // Verify game event triggers separately from the real-time mixer; simulation
 // advances without waiting for the audio context wall clock in this test.
 const play=g.sfx.play.bind(g.sfx);g.sfx.play=kind=>{audioEvents.push(kind);return play(kind)};
 // Flood fill the exact generated collision layout, including the water and bridges.
 const step=.5,start=[0,37],queue=[start],seen=new Set([start.join(',')]);
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx*step,b=z+dz*step,key=a+','+b;if(!seen.has(key)&&g.safe(a,b,HERO_RADIUS)&&!g.collisionWorld.hit(x,z,a-x,b-z,HERO_RADIUS)){seen.add(key);queue.push([a,b])}}}
 assert(g.safe(18,-3,HERO_RADIUS),'bridge is walkable');assert(!g.safe(0,-3,HERO_RADIUS),'river cannot be crossed away from a bridge');
 for(const c of g.chestDefs){assert(queue.some(([x,z])=>Math.hypot(x-c.x,z-c.z)<3.1),'reachable chest: '+c.name)}
 // All clearings and the full main/side trail network are demonstrably reachable.
 for(const area of CLEARINGS)assert(queue.some(([x,z])=>Math.hypot(x-area.x,z-area.z)<(area.kind==='secret'?2.5:3.1)), 'reachable clearing: '+area.name);
 for(const route of ROUTES)for(const [x,z] of route.points)assert(queue.some(([a,b])=>Math.hypot(a-x,b-z)<2.25),'walkable route: '+route.id+' near '+x.toFixed(1)+','+z.toFixed(1));
 for(const side of [-1,1])for(const pos of [[side*49.1,0],[0,side*49.1],[side*70,side*70]])assert(!g.safe(...pos,HERO_RADIUS),'world boundary blocks outside position');
 const counts=Object.create(null);
 for(const o of g.collisionWorld.shapes){counts[o.kind]=(counts[o.kind]||0)+1;
  const x=(o.minX+o.maxX)/2,z=(o.minZ+o.maxZ)/2;assert(!g.safe(x,z,HERO_RADIUS),'solid footprint: '+o.kind);
 }
 for(const kind of ['trunk','root','rock','treasure chest','bridge post','bridge rail','boundary','waymarker','well rim','obelisk','ruin pillar','crystal','shrine stone','large mushroom','river'])assert(counts[kind]>0,'registered '+kind);
 g.start();assert.equal(g.mode,'playing');assert.equal(g.lives,3);assert.equal(g.found,0);
 for(const bx of [-18,18]){
  g.placeActor(g.hero.actor,bx,5,HERO_RADIUS);
  for(let j=0;j<20;j++){g.move(g.hero.actor,0,-.8,HERO_RADIUS);const p=g.hero.actor.position;assert(g.safe(p.x,p.z,HERO_RADIUS));assert.equal(p.y,groundHeight(p.x,p.z))}
  assert(g.hero.actor.position.z<-9,'actual bridge is crossable');
  g.placeActor(g.hero.actor,bx,-3,HERO_RADIUS);g.move(g.hero.actor,10,0,HERO_RADIUS);
  assert(g.hero.actor.position.x<bx+3.1-HERO_RADIUS,'bridge rail blocks movement');assert.equal(g.hero.actor.position.y,.28);
 }
 // Sweep towards every chest from each accessible cardinal side, and check solid opened bases below.
 for(const c of g.chests){for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const x=c.x+dx*3,z=c.z+dz*3;if(!g.safe(x,z,HERO_RADIUS))continue;
  g.placeActor(g.hero.actor,x,z,HERO_RADIUS);g.move(g.hero.actor,-dx*3,-dz*3,HERO_RADIUS);
  const p=g.hero.actor.position;assert(Math.hypot(p.x-c.x,p.z-c.z)>1.2,'chest blocks approach');assert(g.safe(p.x,p.z,HERO_RADIUS));
 }}
 // Fuzz actual movement against the generated, seeded world; include large frame spikes.
 let n=8123;const random=()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296};
 for(let i=0;i<4000;i++){
  if(i%40===0){const point=queue[Math.floor(random()*queue.length)];g.placeActor(g.hero.actor,...point,HERO_RADIUS)}
  const a=random()*Math.PI*2,d=i%7===0?25:random()*1.5;
  g.move(g.hero.actor,Math.cos(a)*d,Math.sin(a)*d,HERO_RADIUS);
  const p=g.hero.actor.position;assert(g.safe(p.x,p.z,HERO_RADIUS),'fuzz sweep remains outside solids');assert.equal(p.y,groundHeight(p.x,p.z));
 }
 // Grounding corrects invalid vertical positions without costing lives.
 g.hero.actor.position.y=-100;g.move(g.hero.actor,0,0,HERO_RADIUS);assert.equal(g.hero.actor.position.y,groundHeight(g.hero.actor.position.x,g.hero.actor.position.z));
 console.log('Collision volumes:',counts);
 g.start();
 const secret=CLEARINGS.find(c=>c.name==='Fern Hollow');assert(!g.visitedLocations.has(secret.name));const secretPoint=queue.find(([x,z])=>Math.hypot(x-secret.x,z-secret.z)<2.5);assert(secretPoint);g.placeActor(g.hero.actor,...secretPoint,HERO_RADIUS);g.updateGame(.016,0);assert(g.visitedLocations.has(secret.name));assert.equal(g.currentLocation,secret.name);
 g.placeActor(g.hero.actor,47,37,HERO_RADIUS);g.move(g.hero.actor,10,0,HERO_RADIUS);assert(g.hero.actor.position.x<=ARENA.max-HERO_RADIUS,'large movement cannot tunnel through boundary');
 g.start();assert.equal(g.chests.length,3);assert(g.chests.every(c=>!c.seen&&!c.open&&!c.discovered));assert(!g.openChest(),'cannot open a distant chest');
 const c0=g.chests[0],approach0=queue.find(([x,z])=>Math.hypot(x-c0.x,z-c0.z)<3.0);
 g.placeActor(g.hero.actor,...approach0,HERO_RADIUS);g.updateGame(.016,0);
 assert(c0.seen&&c0.discovered&&!c0.open);assert.match(nodes.get('alert').textContent,/Treasure chest discovered/);assert(!nodes.get('prompt').hidden);
 // A cached prompt cannot grant rewards once the player has moved away.
 g.placeActor(g.hero.actor,g.spawn.x,g.spawn.z,HERO_RADIUS);assert(!g.openChest());assert.equal(g.coins,0);
 g.placeActor(g.hero.actor,...approach0,HERO_RADIUS);g.updateGame(.016,0);
 const p0=g.hero.actor.position;
 g.collisionWorld.addCircle((p0.x+c0.x)/2,(p0.z+c0.z)/2,.13,'test obstruction','chest-test');
 assert(!g.openChest(),'a solid object blocks interaction');assert.equal(g.coins,0);
 g.collisionWorld.removeTag('chest-test');const rewardAudioBefore=audioEvents.length;assert(g.openChest());assert(c0.open);assert.equal(g.coins,25);assert.equal(g.found,1);assert.equal(nodes.get('treasureCount').textContent,'1/3');assert.equal(nodes.get('coins').textContent,'◉ 25');assert.deepEqual(audioEvents.slice(rewardAudioBefore),['open'],'only the latch and hinge play at claim');
 assert(!g.openChest(),'cannot collect the same chest twice');assert.equal(g.coins,25);assert.match(nodes.get('alert').textContent,/Western Ruins chest collected/);
 assert(nodes.get('prompt').hidden);assert(nodes.get('openChest').disabled);
 g.updateGame(.15,0);assert(c0.lid.rotation.x>0&&c0.lid.rotation.x<1.58,'hinge lifts instead of opening downward');assert(c0.loot.visible,'treasure appears inside opening chest');assert(!c0.effect.active,'coins wait until lid has lifted');g.updateGame(.17,0);assert(c0.effect.active&&c0.effect.played,'pooled coins begin as lid opens');assert.equal(audioEvents.slice(rewardAudioBefore).filter(v=>v==='reward').length,1,'one reward cascade is triggered at release');
 for(let i=0;i<50;i++)g.updateGame(1/60,0);
 assert(c0.released&&c0.progress===1);assert(Math.abs(c0.lid.rotation.x-1.58)<1e-6);assert(!c0.loot.visible,'collected chest remains empty');assert.equal(audioEvents.slice(rewardAudioBefore).filter(v=>v==='reward').length,1,'no second reward sound');
 g.loseLife();for(let i=0;i<40;i++)g.updateGame(1/60,0);assert.equal(g.found,1);assert.equal(g.coins,25);assert(c0.open,'collection persists across safe respawn');assert(!c0.effect.active,'coins disappear on completion even through damage');
 g.start();assert(g.chests.every(c=>!c.open&&!c.seen&&c.progress===0&&c.lid.rotation.x===0&&!c.effect.played),'new game resets every chest');
 // Position the hero near each chest for a deterministic test of interaction, scoring, and win.
 for(const c of g.chests){const approach=queue.find(([x,z])=>Math.hypot(x-c.x,z-c.z)<3.0);assert(approach);g.placeActor(g.hero.actor,...approach,HERO_RADIUS);g.updateGame(.016,0);assert(g.openChest());assert(c.open);assert(!g.safe(c.x,c.z,HERO_RADIUS),'open chest remains solid');assert(!g.openChest());}
 assert.equal(g.found,3);assert.equal(g.coins,75);assert.equal(nodes.get('treasureCount').textContent,'3/3');
 assert.equal(g.completion.phase,'rewards');assert.equal(g.completion.result.coins,75);const achievedTime=g.elapsed;
 // Even a committed attack from a living troll cannot damage the hero after the final claim.
 const hp=g.hero.actor.position;g.placeActor(g.troll.actor,hp.x+2.2,hp.z,TROLL_RADIUS,{x:hp.x,z:hp.z,r:HERO_RADIUS});
 g.troll.attack=.4;g.troll.cooldown=0;const livesAtWin=g.lives;g.loseLife();assert.equal(g.lives,livesAtWin);
 g.updateGame(.1,0);assert.equal(g.mode,'playing');assert.notEqual(g.heroAnimator.state,'victory');assert.equal(g.winDelay,0);
 for(let i=0;i<22&&g.winDelay===0;i++)g.updateGame(.1,0);
 assert.equal(g.heroAnimator.state,'victory');assert.equal(g.completion.phase,'celebrating');assert(g.victoryEffects.root.visible);
 assert(!nodes.get('victoryBanner').hidden);assert(nodes.get('controls').hidden);assert(g.chests.every(c=>!c.effect.active&&c.effect.played));
 const finalPos=g.hero.actor.position.clone(),delay=g.winDelay,audioAtVictory=audioEvents.length;
 assert.deepEqual(audioEvents.slice(-1),['victory'],'one celebration sound');
 g.setMode('paused');g.tickSimulation(.5);assert.equal(g.winDelay,delay);assert(nodes.get('victoryBanner').hidden);
 g.setMode('playing');assert(!nodes.get('victoryBanner').hidden);assert(nodes.get('controls').hidden);
 for(let i=0;i<28;i++)if(g.mode==='playing')g.updateGame(.1,0);
 assert.equal(g.mode,'won');assert.equal(g.completion.phase,'complete');assert.equal(g.elapsed,achievedTime);assert.equal(g.lives,livesAtWin);
 assert.equal(g.hero.actor.position.distanceTo(finalPos),0);assert(g.chests.every(c=>c.progress===1&&c.open&&!c.loot.visible));assert(!g.openChest());
 assert.equal(nodes.get('resultTitle').textContent,'Level One Complete');assert(!nodes.get('result').hidden);
 assert.equal(nodes.get('resultTreasures').textContent,'3/3');assert.equal(nodes.get('resultCoins').textContent,'75');assert(!nodes.get('resultStats').hidden);assert.equal(nodes.get('again').textContent,'Replay level');assert(nodes.get('victoryBanner').hidden);assert(!g.victoryEffects.root.visible);
 g.updateGame(10,0);g.end(true);assert.equal(audioEvents.length,audioAtVictory,'completion audio cannot replay');g.loseLife();g.attack();assert.equal(g.lives,livesAtWin);assert.equal(g.attackTime,0);
 function assertFresh(mode){
  assert.equal(g.mode,mode);assert.equal(g.completion.phase,'collecting');assert.equal(g.completion.result,null);assert.equal(g.lives,3);assert.equal(g.coins,0);assert.equal(g.found,0);assert.equal(g.elapsed,0);assert.equal(g.winDelay,0);assert.equal(g.invincible,0);assert.equal(g.attackCD,0);assert.equal(g.damageTime,0);assert.equal(g.attackTime,0);
  assert.equal(g.keys.size,0);assert.equal(g.joy.x,0);assert.equal(g.runToggle,false);assert.equal(g.zoom,1);assert.equal(g.respawnHistory.samples.length,1);assert.equal(g.pendingRespawn,null);assert.equal(g.gameOver.phase,'idle');assert.equal(g.gameOver.remaining,0);
  assert.equal(g.troll.hp,3);assert(g.troll.alive&&g.troll.actor.visible);assert.equal(g.trollAnimator.state,'idle');assert.equal(g.troll.defeatAge,0);assert.equal(g.troll.attack,0);assert.equal(g.troll.cooldown,0);assert.equal(g.troll.actor.position.x,g.troll.home.x);assert.equal(g.troll.actor.position.z,g.troll.home.z);assert.equal(g.trollAI.state,'patrol');assert.equal(g.hero.actor.position.x,g.spawn.x);assert.equal(g.hero.actor.position.z,g.spawn.z);
  assert(g.chests.every(c=>!c.open&&!c.seen&&!c.discovered&&!c.effect.active&&!c.effect.played&&c.progress===0&&c.lid.rotation.x===0));
  assert.equal(nodes.get('treasureCount').textContent,'0/3');assert(nodes.get('result').hidden);assert(nodes.get('resultStats').hidden);assert(nodes.get('autoReturn').hidden);assert(!nodes.get('again').hidden);assert(nodes.get('victoryBanner').hidden);assert(!g.victoryEffects.root.visible);
 }
 nodes.get('again').onclick();assertFresh('playing');
 // Finish a second adventure and exercise the actual Main Menu and Start buttons.
 for(const c of g.chests){const approach=queue.find(([x,z])=>Math.hypot(x-c.x,z-c.z)<3.0);g.placeActor(g.hero.actor,...approach,HERO_RADIUS);g.updateGame(.016,0);assert(g.openChest());}
 for(let i=0;i<55&&g.mode==='playing';i++)g.updateGame(.1,0);
 assert.equal(g.mode,'won');assert.equal(g.coins,75);nodes.get('back').onclick();assertFresh('menu');nodes.get('start').onclick();assertFresh('playing');

 // Lose the final life through an actual club impact, with prior collection
 // and enemy damage. The game-over screen must freeze the run until its
 // independent four-second clock returns to the menu and resets all state.
 g.start();const defeatChestPoint=queue.find(([x,z])=>Math.hypot(x-c0.x,z-c0.z)<3.0);
 g.placeActor(g.hero.actor,...defeatChestPoint,HERO_RADIUS);assert(g.openChest());g.troll.hp=2;
 const hurtPos=g.hero.actor.position.clone();assert(g.loseLife());assert.equal(g.lives,2);g.updateGame(.1,0);assert.equal(g.heroAnimator.state,'damage');assert.equal(g.hero.actor.position.distanceTo(hurtPos),0);assert(!g.loseLife());assert.equal(g.lives,2);
 for(let i=0;i<34;i++)g.updateGame(.1,0);
 assert(g.loseLife());assert.equal(g.lives,1);for(let i=0;i<34;i++)g.updateGame(.1,0);
 g.placeActor(g.troll.actor,g.troll.home.x,g.troll.home.z,TROLL_RADIUS);g.troll.actor.rotation.y=Math.PI;g.troll.attack=g.troll.stun=g.troll.cooldown=0;g.trollAI.reset();
 g.placeActor(g.hero.actor,g.troll.home.x-2.35,g.troll.home.z,HERO_RADIUS,{x:g.troll.home.x,z:g.troll.home.z,r:TROLL_RADIUS});g.hero.actor.rotation.y=-Math.PI/2;
 for(let i=0;i<120&&g.mode==='playing';i++)g.updateGame(1/60,0);
 assert.equal(g.mode,'lost');assert.equal(g.lives,0);assert.equal(g.gameOver.remaining,4);
 assert.equal(nodes.get('resultTitle').textContent,'Game Over');assert(!nodes.get('result').hidden);assert(!nodes.get('autoReturn').hidden);assert.equal(nodes.get('returnCountdown').textContent,'Returning to the main menu in 4s');assert(nodes.get('again').hidden);assert(nodes.get('controls').hidden);assert(nodes.get('desktopHint').hidden);
 assert.equal(g.trollAI.state,'disabled');assert.equal(g.troll.attack,0);assert.equal(g.attackTime,0);assert.equal(g.pendingRespawn,null);assert.equal(g.damageTime,0);assert.equal(g.keys.size,0);
 const deathHero=g.hero.actor.position.clone(),deathTroll=g.troll.actor.position.clone(),deathTime=g.elapsed,deathAudio=audioEvents.length;assert.equal(audioEvents.at(-1),'gameover','one terminal loss cue');
 g.attack();assert(!g.openChest());assert(!g.loseLife());g.end(false);nodes.get('pause').onclick();nodes.get('again').onclick();nodes.get('run').onclick();
 g.updateGame(10,0);assert.equal(g.mode,'lost');assert.equal(g.gameOver.remaining,4);
 for(let i=0;i<7;i++){g.tickSimulation(.5);assert.equal(g.mode,'lost');assert(g.hero.actor.position.equals(deathHero));assert(g.troll.actor.position.equals(deathTroll));assert.equal(g.elapsed,deathTime);assert.equal(g.lives,0);assert.equal(g.coins,25);assert.equal(g.found,1);assert(c0.open);assert.equal(g.troll.hp,2);assert.equal(audioEvents.length,deathAudio)}
 assert.equal(nodes.get('returnCountdown').textContent,'Returning to the main menu in 1s');g.tickSimulation(.49);assert.equal(g.mode,'lost');g.tickSimulation(.01);assertFresh('menu');
 nodes.get('start').onclick();assertFresh('playing');g.tickSimulation(.5);assert.equal(g.mode,'playing','no stale automatic return can interrupt a new game');
 // Manual Return to Main Menu also cancels the terminal timer.
 g.end(false,'No safe respawn point is available.');assert.equal(g.mode,'lost');nodes.get('back').onclick();assertFresh('menu');nodes.get('start').onclick();assertFresh('playing');
 // The actual guardian idles, patrols its clearing, reacts to an approaching hero,
 // and uses its existing timed melee hit, with no movement through colliders.
 g.start();const home=g.troll.actor.position.clone();g.tickSimulation(.2);assert.equal(g.trollAnimator.state,'idle');
 for(let i=0;i<6;i++)g.tickSimulation(.4);
 assert.equal(g.trollAnimator.state,'walking');assert(g.troll.actor.position.distanceTo(home)>.8);
 assert(g.safe(g.troll.actor.position.x,g.troll.actor.position.z,TROLL_RADIUS));
 g.start();g.placeActor(g.hero.actor,g.troll.home.x,g.troll.home.z+9,HERO_RADIUS);
 const beforeChase=g.troll.actor.position.distanceTo(g.hero.actor.position);g.tickSimulation(.25);assert.equal(g.trollAI.state,'alert');assert.equal(g.trollAnimator.state,'idle');assert.equal(g.troll.actor.position.distanceTo(g.hero.actor.position),beforeChase);
 g.tickSimulation(.25);g.tickSimulation(.15);
 assert.equal(g.trollAnimator.state,'chasing');assert(g.troll.actor.position.distanceTo(g.hero.actor.position)<beforeChase);
 g.start();g.placeActor(g.hero.actor,g.troll.home.x-2.35,g.troll.home.z,HERO_RADIUS,{x:g.troll.home.x,z:g.troll.home.z,r:TROLL_RADIUS});
 g.tickSimulation(.2);assert.equal(g.trollAI.state,'alert');assert.equal(g.troll.attack,0);assert.equal(g.lives,3);
 g.tickSimulation(.25);g.tickSimulation(.08);assert.equal(g.trollAnimator.state,'attacking');assert.equal(g.lives,3);
 g.tickSimulation(.32);assert.equal(g.lives,2,'the telegraphed club attack does damage at its impact');
 const firstImpact=g.trollStrikeId;assert.equal(g.lastImpact,firstImpact);
 assert.equal(nodes.get('hearts').attributes.get('aria-label'),'2 of 3 lives remaining');
 assert.equal((nodes.get('hearts').innerHTML.match(/♥/g)||[]).length,2);
 assert.equal((nodes.get('hearts').innerHTML.match(/♡/g)||[]).length,1);
 assert.equal(nodes.get('lifeLabel').textContent,'PROTECTED');assert(g.protectionRing.visible);assert(g.hero.actor.visible);
 const protectedTime=g.invincible;g.setMode('paused');g.updateGame(5,0);assert.equal(g.invincible,protectedTime);assert.equal(g.loseLife(firstImpact),false);g.setMode('playing');
 // Duplicate contacts cannot cause a second loss. Respawn then deliberately
 // re-enter the troll's reach while immune to exercise a second real attack.
 for(let i=0;i<35;i++)g.updateGame(1/60,0);
 g.placeActor(g.hero.actor,g.troll.home.x-2.35,g.troll.home.z,HERO_RADIUS,{x:g.troll.home.x,z:g.troll.home.z,r:TROLL_RADIUS});
 for(let i=0;i<120;i++)g.updateGame(1/60,0);
 assert.equal(g.lives,2,'another valid club swing during immunity costs no life');assert(g.lastImpact>firstImpact);assert(g.invincible>0);
 const immuneImpact=g.lastImpact;while(g.invincible>0)g.updateGame(1/60,0);
 assert.equal(nodes.get('lifeLabel').textContent,'LIVES');assert(!g.protectionRing.visible);assert(g.hero.actor.visible);
 assert.equal(g.loseLife(immuneImpact),false,'immune swing cannot be replayed once protection has expired');
 for(let i=0;i<120&&g.lives===2;i++)g.updateGame(1/60,0);
 assert.equal(g.lives,1,'a later distinct valid strike removes one life');
 assert.equal(nodes.get('hearts').attributes.get('aria-label'),'1 of 3 lives remaining');
 assert.equal((nodes.get('hearts').innerHTML.match(/♡/g)||[]).length,2);
 g.start();assert.equal(nodes.get('hearts').attributes.get('aria-label'),'3 of 3 lives remaining');assert.equal(nodes.get('lifeLabel').textContent,'LIVES');assert(!g.protectionRing.visible);
 // Insert a thin solid barrier during a committed wind-up, then verify the
 // same impact becomes a miss; physical contact/range alone is insufficient.
 g.placeActor(g.hero.actor,g.troll.home.x-2.35,g.troll.home.z,HERO_RADIUS,{x:g.troll.home.x,z:g.troll.home.z,r:TROLL_RADIUS});
 g.tickSimulation(.45);g.tickSimulation(.08);assert(g.troll.attack>0);
 const x=g.hero.actor.position.x+HERO_RADIUS+.075,z=g.hero.actor.position.z;
 g.collisionWorld.addBox(x,z,.025,1.5,0,'test barrier','health-test');
 g.tickSimulation(.35);assert.equal(g.lives,3,'club blocked by obstacle cannot remove life');
 g.collisionWorld.removeTag('health-test');
 // Use 36 actual seconds of game simulation and a real guardian strike.
 // The 30-second-old position precedes collecting a chest; its reward must
 // remain authoritative, and facing/camera orientation must be restored.
 g.start();
 const oldSpot=queue.find(([x,z])=>Math.hypot(x+7,z-18)<2.5&&g.safe(x,z,HERO_RADIUS+.10));
 assert(oldSpot);g.placeActor(g.hero.actor,...oldSpot,HERO_RADIUS);g.hero.actor.rotation.y=1.27;
 g.keys.add('e');for(let i=0;i<4;i++)g.updateGame(.25,0);g.keys.delete('e');
 for(let i=0;i<28;i++)g.updateGame(.25,0);
 assert(Math.abs(g.elapsed-8)<1e-6);
 const historyBeforeClaim=g.respawnHistory.samples.find(p=>Math.abs(p.time-6)<.01);
 assert(historyBeforeClaim&&historyBeforeClaim.safeAtRecord);
 const treasureSpot=queue.find(([x,z])=>Math.hypot(x-c0.x,z-c0.z)<3.0&&g.safe(x,z,HERO_RADIUS+.10));
 g.placeActor(g.hero.actor,...treasureSpot,HERO_RADIUS);assert(g.openChest());assert.equal(g.coins,25);assert.equal(g.found,1);
 for(let i=0;i<112;i++)g.updateGame(.25,0);
 assert(Math.abs(g.elapsed-36)<1e-6);g.troll.hp=2;
 g.placeActor(g.troll.actor,g.troll.home.x,g.troll.home.z,TROLL_RADIUS);g.troll.actor.rotation.y=Math.PI;g.troll.attack=g.troll.stun=g.troll.cooldown=0;g.trollAI.reset();
 g.placeActor(g.hero.actor,g.troll.home.x-2.35,g.troll.home.z,HERO_RADIUS,{x:g.troll.home.x,z:g.troll.home.z,r:TROLL_RADIUS});
 g.hero.actor.rotation.y=-Math.PI/2;
 for(let i=0;i<120&&g.lives===3;i++)g.updateGame(1/60,0);
 assert.equal(g.lives,2);assert(g.pendingRespawn);const strikeTime=g.pendingRespawn.hitTime;
 assert(Math.abs(strikeTime-g.elapsed)<1e-6);
 const expected=g.respawnHistory.samples.filter(p=>p.safeAtRecord&&Math.abs(p.time-(strikeTime-30))<=.25).sort((a,b)=>Math.abs(a.time-(strikeTime-30))-Math.abs(b.time-(strikeTime-30))||a.time-b.time)[0];
 assert(expected&&Math.hypot(expected.x-oldSpot[0],expected.z-oldSpot[1])<.001);
 const countBeforePause=g.respawnHistory.samples.length;
 g.setMode('paused');g.updateGame(10,0);assert.equal(g.pendingRespawn.hitTime,strikeTime);assert.equal(g.respawnHistory.samples.length,countBeforePause);g.setMode('playing');
 for(let i=0;i<36;i++)g.updateGame(1/60,0);
 assert.equal(g.pendingRespawn,null);
 assert(Math.hypot(g.hero.actor.position.x-expected.x,g.hero.actor.position.z-expected.z)<.001,'rewind reaches historical position');
 assert(Math.abs(g.hero.actor.rotation.y-expected.facing)<1e-6);assert(Math.abs(g.yaw-expected.cameraYaw)<1e-6);
 assert(g.elapsed>strikeTime,'elapsed time does not rewind');assert(g.safe(g.hero.actor.position.x,g.hero.actor.position.z,HERO_RADIUS+.10));
 assert(g.hero.actor.position.distanceTo(g.troll.actor.position)>=6);assert.equal(g.lives,2);assert.equal(g.troll.hp,2);assert.equal(g.coins,25);assert.equal(g.found,1);assert(c0.open);
 g.placeActor(g.hero.actor,...treasureSpot,HERO_RADIUS);assert(!g.openChest());assert.equal(g.coins,25,'rewind cannot duplicate rewards');
 // Early hit: exactly the original starting pose, not the recent history.
 g.start();g.placeActor(g.hero.actor,...oldSpot,HERO_RADIUS);g.hero.actor.rotation.y=1.9;for(let i=0;i<16;i++)g.updateGame(.25,0);assert(g.loseLife());for(let i=0;i<36;i++)g.updateGame(1/60,0);
 assert.equal(g.hero.actor.position.x,g.spawn.x);assert.equal(g.hero.actor.position.z,g.spawn.z);assert.equal(g.hero.actor.rotation.y,Math.PI);assert.equal(g.lives,2);
 // If an added environmental collider blocks the original spawn, choose a
 // nearby genuinely clear position instead of materializing inside the prop.
 g.start();g.placeActor(g.hero.actor,...oldSpot,HERO_RADIUS);assert(g.loseLife());
 g.collisionWorld.addCircle(g.spawn.x,g.spawn.z,1.4,'test spawn block','respawn-test');
 for(let i=0;i<36;i++)g.updateGame(1/60,0);
 assert.equal(g.lives,2);assert(g.safe(g.hero.actor.position.x,g.hero.actor.position.z,HERO_RADIUS+.10));assert(g.hero.actor.position.distanceTo(g.troll.actor.position)>=6);assert(Math.hypot(g.hero.actor.position.x-g.spawn.x,g.hero.actor.position.z-g.spawn.z)>2.3);
 g.collisionWorld.removeTag('respawn-test');
 g.start();g.placeActor(g.hero.actor,g.troll.actor.position.x-2.35,g.troll.actor.position.z,HERO_RADIUS,{x:g.troll.actor.position.x,z:g.troll.actor.position.z,r:TROLL_RADIUS});g.hero.actor.rotation.y=-Math.PI/2;
 for(let i=0;i<3;i++){
  const audioBefore=audioEvents.length;g.attack();assert.equal(g.attackSwing,i%2?-1:1);g.updateGame(.04,0);assert.equal(audioEvents.length,audioBefore,'no early swish or impact');assert.equal(g.troll.hp,3-i,'wind-up cannot damage');
  const remaining=g.attackTime,dir=g.attackSwing;g.attack();assert.equal(g.attackTime,remaining,'cooldown prevents a second attack');assert.equal(g.attackSwing,dir,'cooldown does not alternate the next attack');
  g.updateGame(.23,0);assert.equal(g.troll.hp,2-i,'strike window hits exactly once');if(i<2){assert.equal(nodes.get('enemyHealthValue').textContent,(2-i)+'/3');assert.equal(nodes.get('enemyHealth').hidden,false)}else assert.equal(nodes.get('enemyHealth').hidden,true);assert.equal(g.trollAnimator.state,i===2?'defeated':'damage');assert(g.swordEffects.impact.visible,'valid hit produces impact marker');assert.deepEqual(audioEvents.slice(audioBefore),['swing','hit',i===2?'enemy-defeat':'enemy-hurt'],'swish, impact and enemy response only when hit');
  for(let j=0;j<5;j++)g.updateGame(.1,0);assert.equal(g.troll.hp,2-i,'one hit per swing')
 }
 assert.equal(g.troll.alive,false,'three sword strikes defeat troll');assert.equal(g.trollAI.state,'disabled');assert.equal(g.troll.attack,0);assert.equal(g.coins,15);assert(g.troll.actor.visible,'defeat animates before disappearing');assert.equal(g.trollAnimator.state,'defeated');const deadPos=g.troll.actor.position.clone();for(let i=0;i<6;i++)g.tickSimulation(.2);assert(!g.troll.actor.visible);assert(g.troll.actor.position.equals(deadPos));assert.equal(g.coins,15);
 for(const [dx,dz,facing,wall] of [[0,-4,0,false],[0,2.5,0,false],[2.5,0,0,false],[0,-2.5,0,true]]){
  g.start();g.placeActor(g.hero.actor,0,37,HERO_RADIUS);g.placeActor(g.troll.actor,dx,37+dz,TROLL_RADIUS);g.hero.actor.rotation.y=facing;g.troll.stun=2;
  if(wall)g.collisionWorld.addBox(0,35.75,.25,.085,0,'test wall','sword-test');
  const audioBefore=audioEvents.length;g.attack();for(let i=0;i<40;i++)g.updateGame(1/60,i/60);assert.deepEqual(audioEvents.slice(audioBefore),['swing'],'miss only plays the swish');
  assert.equal(g.troll.hp,3,'invalid attack must not damage the troll');assert(!g.swordEffects.impact.visible,'miss must not emit impact');
  if(wall)g.collisionWorld.removeTag('sword-test');
 }
 console.log('PASS: all treasures, 10 clearings including 2 secret locations, all 13 routes reachable; solid props, both bridges, 4000 swept movements, terrain grounding and boundary collision; discovery; chest activation/scoring/victory; terminal three-life game over, frozen actors, four-second auto return and full reset; valid club hits, immediate heart changes, paused protection, protected hit and expired token, blocked strike; actual historical rewind, orientation, early spawn and persistent rewards; three sword strikes defeat troll; '+queue.length+' reachable grid cells.');
}finally{fs.unlinkSync(temp)}
