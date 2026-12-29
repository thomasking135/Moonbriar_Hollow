globalThis.sessionStorage={getItem:key=>key==='moonbriar-intro-seen-v1'?'yes':null,setItem(){}};
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {WALK_SPEED,RUN_SPEED,cameraPadding} from '../dist/js/gameplay/movement.js';
import {HERO_RADIUS,groundHeight} from '../dist/js/gameplay/collision.js';
import {CLEARINGS,trailClearance} from '../dist/js/world/level-layout.js';
import * as THREE from 'three';
const nodes=new Map(),handlers=new Map(),docHandlers=new Map();
function element(){const listeners=new Map();return {listeners,hidden:false,textContent:'',innerHTML:'',style:{},classList:{add(){},remove(){}},setAttribute(){},addEventListener(type,cb){listeners.set(type,cb)},appendChild(){},getContext(type){return type==='2d'?{fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},closePath(){}}:null},getBoundingClientRect(){return{left:0,top:0,width:116,height:116}},setPointerCapture(){}}}
globalThis.document={hidden:false,addEventListener(k,cb){docHandlers.set(k,cb)},createElement:element,createElementNS:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}};
globalThis.window={addEventListener(type,cb){handlers.set(type,cb)}};globalThis.innerWidth=1200;globalThis.innerHeight=800;globalThis.devicePixelRatio=1;globalThis.requestAnimationFrame=()=>{};globalThis.fetch=async()=>({ok:true,json:async()=>({})});
const file=path.resolve('dist/js/core/.qa-movement.mjs'),src=fs.readFileSync('dist/js/core/game.js','utf8')+'\nexport { start, tickSimulation, updateCamera, camera, hero, keys, joy, mode, setMode, cameraBlockers, followRig, placeActor, safe, yaw, yawTarget, heroAnimator, attackTime, attackSwing, swordEffects, chests, coins, found, winDelay, sfx };\n';
fs.writeFileSync(file,src);
function key(type,k,repeat=false){let prevented=false;handlers.get(type)({key:k,repeat,preventDefault(){prevented=true}});return prevented}
const close=(a,b,t=1e-6)=>assert(Math.abs(a-b)<t,`${a} differs from ${b}`);
try{
 const g=await import(pathToFileURL(file).href);
 const events=[];g.sfx.play=kind=>{events.push(kind);return true};
 const stepEvents=()=>events.filter(kind=>kind.startsWith('step-'));
 const advance=(n=60)=>{for(let i=0;i<n;i++)g.tickSimulation(1/60)};
 g.start();events.length=0;advance();assert.equal(stepEvents().length,0,'idle silent');
 key('keydown','w');advance(60);key('keyup','w');assert(stepEvents().length>=3&&stepEvents().length<=4,'walk gait drives footsteps');assert(stepEvents().every(v=>v==='step-trail'),'trail footsteps match the path');
 const walkSteps=stepEvents().length;advance(40);assert.equal(stepEvents().length,walkSteps,'no footsteps after release');
 g.start();events.length=0;key('keydown','w');key('keydown','Shift');advance(60);key('keyup','w');key('keyup','Shift');assert(stepEvents().length>walkSteps,'running cadence faster than walking');
 g.start();assert(g.placeActor(g.hero.actor,-18,0,HERO_RADIUS));events.length=0;key('keydown','w');advance(50);key('keyup','w');assert(stepEvents().length>=2&&stepEvents().every(v=>v==='step-wood'),'bridge steps use wooden sound');
 let grass=null;
 for(let x=-45;x<45&&!grass;x+=1)for(let z=4;z<45;z+=1){if([0,1,2,3,4].every(d=>g.safe(x,z-d,HERO_RADIUS)&&trailClearance(x,z-d)>1)){grass=[x,z];break}}
 assert(grass,'reachable forest floor sample');g.start();assert(g.placeActor(g.hero.actor,...grass,HERO_RADIUS));events.length=0;key('keydown','w');advance(30);key('keyup','w');assert(stepEvents().length>=1&&stepEvents().every(v=>v==='step-grass'),'woodland floor rustle');
 g.start();events.length=0;g.setMode('paused');advance(60);assert.equal(stepEvents().length,0,'paused simulation emits no footsteps');
 g.start();events.length=0;key('keydown','s');advance(180);const blocked=g.hero.actor.position.clone();events.length=0;advance(60);key('keyup','s');assert(g.hero.actor.position.distanceTo(blocked)<.01);assert.equal(stepEvents().length,0,'holding movement against a wall does not emit steps');
 console.log('PASS: actual walk/run cadence; trail, bridge and grass footsteps; silence when idle, paused, released or blocked.');

 for(const [a,b,dx,dz] of [['w','ArrowUp',0,-1],['s','ArrowDown',0,1],['a','ArrowLeft',-1,0],['d','ArrowRight',1,0]]){
  for(const k of [a,b]){g.start();const p=g.hero.actor.position.clone();assert(key('keydown',k));for(let i=0;i<18;i++)g.tickSimulation(1/60);key('keyup',k);
   close(g.hero.actor.position.x,p.x+dx*WALK_SPEED*.3);close(g.hero.actor.position.z,p.z+dz*WALK_SPEED*.3);
   const facing=new THREE.Vector3(-Math.sin(g.hero.actor.rotation.y),0,-Math.cos(g.hero.actor.rotation.y));assert(facing.dot(new THREE.Vector3(dx,0,dz))>.998,'character faces its actual travel');
   const end=g.hero.actor.position.clone();g.tickSimulation(.3);assert(g.hero.actor.position.distanceTo(end)<1e-7,'release stops instantly');
  }
 }
 for(const frames of [3,6,9,18,36,72]){
  g.start();const start=g.hero.actor.position.clone();key('keydown','w');key('keydown','d');
  for(let i=0;i<frames;i++)g.tickSimulation(.3/frames);
  key('keyup','w');key('keyup','d');
  close(g.hero.actor.position.distanceTo(start),WALK_SPEED*.3,1e-5);assert(g.safe(g.hero.actor.position.x,g.hero.actor.position.z,HERO_RADIUS));
  close(g.hero.actor.position.y,groundHeight(g.hero.actor.position.x,g.hero.actor.position.z));
 }
 for(const frames of [3,18,72]){g.start();const p=g.hero.actor.position.clone();key('keydown','Shift');key('keydown','w');for(let i=0;i<frames;i++)g.tickSimulation(.3/frames);close(g.hero.actor.position.distanceTo(p),RUN_SPEED*.3,1e-5);assert.equal(g.heroAnimator.state,'run');key('keyup','Shift');g.tickSimulation(1/60);assert.equal(g.heroAnimator.state,'walk');key('keyup','w');g.tickSimulation(.1);assert.equal(g.heroAnimator.state,'idle')}
 g.start();key('keydown','w');key('keydown','s');const stopped=g.hero.actor.position.clone();g.tickSimulation(.2);assert(g.hero.actor.position.distanceTo(stopped)<1e-7,'opposite keys cancel');
 key('keyup','w');key('keyup','s');
 // Real touch listeners use the same analog input, including cancellation.
 const joy=nodes.get('joystick').listeners,touch={pointerId:3,clientX:58,clientY:19,preventDefault(){}};
 nodes.get('run').onclick();joy.get('pointerdown')(touch);g.tickSimulation(.2);assert(g.hero.actor.position.z<stopped.z-1.8);assert.equal(g.heroAnimator.state,'run');nodes.get('run').onclick();
 joy.get('pointercancel')(touch);const released=g.hero.actor.position.clone();g.tickSimulation(.2);assert(g.hero.actor.position.distanceTo(released)<1e-7);
 g.start();assert(key('keydown',' '));assert(g.attackTime>.5);const first=g.attackSwing;key('keydown',' ',true);assert.equal(g.attackSwing,first);g.tickSimulation(.25);assert(g.swordEffects.group.visible,'keyboard activates visible sword trail');g.tickSimulation(.45);nodes.get('attack').listeners.get('pointerdown')({preventDefault(){}});assert.equal(g.attackSwing,-first,'touch next swing alternates');key('keyup',' ');
 g.start();
 for(let i=0;i<3;i++){
  const c=g.chests[i];let foundApproach=false;
  for(const [dx,dz] of [[0,2.8],[0,-2.8],[2.8,0],[-2.8,0]]){
   if(!g.safe(c.x+dx,c.z+dz,HERO_RADIUS))continue;
   g.placeActor(g.hero.actor,c.x+dx,c.z+dz,HERO_RADIUS);
   g.tickSimulation(1/60);if(!nodes.get('prompt').hidden){foundApproach=true;break}
  }
  assert(foundApproach,'each chest exposes contextual prompt from a reachable position');
  const startPos=g.hero.actor.position.clone();
  const moveOptions=[['a',-1,0],['d',1,0],['w',0,-1],['s',0,1]];
  const away=moveOptions.filter(([k,dx,dz])=>g.safe(startPos.x+dx*.75,startPos.z+dz*.75,HERO_RADIUS)).sort((a,b)=>((b[1]-a[1])*(startPos.x-c.x)+(b[2]-a[2])*(startPos.z-c.z)));
  assert(away.length);const movementKey=away[0][0];key('keydown',movementKey);
  if(i===0){assert(key('keydown','f'));key('keyup','f')}
  else if(i===1)nodes.get('openChest').onclick();
  else nodes.get('prompt').onclick();
  assert(c.open);assert.equal(g.found,i+1);assert.equal(g.coins,25*(i+1));assert.equal(nodes.get('treasureCount').textContent,(i+1)+'/3');
  assert(g.keys.has(movementKey),'collection must not clear held movement');
  g.tickSimulation(.10);assert(g.hero.actor.position.distanceTo(startPos)>.45,'movement remains responsive as lid opens');
  key('keyup',movementKey);g.tickSimulation(.22);assert(c.effect.active,'reward effect starts during gameplay');
  assert.equal(g.winDelay,0,'final animation is not a movement lock');
  if(i===0){const progress=c.progress,age=c.effect.age;g.setMode('paused');g.tickSimulation(.4);assert.equal(c.progress,progress,'pause freezes lid');assert.equal(c.effect.age,age,'pause freezes coins');g.setMode('playing');g.tickSimulation(.2);assert(c.progress>progress&&c.effect.age>age)}
  nodes.get('openChest').onclick();assert.equal(g.coins,25*(i+1));
 }
 g.start();key('keydown','q');g.tickSimulation(.4);key('keyup','q');assert(g.yaw<-.3);
 key('keydown','r');assert(Math.abs(Math.sin(g.yawTarget-g.hero.actor.rotation.y))<1e-7);
 key('keydown','w');handlers.get('blur')();assert.equal(g.mode,'paused');assert.equal(g.keys.size,0);
 g.setMode('playing');const paused=g.hero.actor.position.clone();g.tickSimulation(.2);assert(g.hero.actor.position.distanceTo(paused)<1e-7);
 // Check camera reset and visibility at each actual forest location, in portrait and landscape.
 let shortest=Infinity;
 for(const area of CLEARINGS)for(const aspect of [1.5,.6]){
  g.camera.aspect=aspect;assert(g.placeActor(g.hero.actor,area.x,area.z,HERO_RADIUS));g.updateCamera(.016,1);
  const hero=g.hero.actor.position,torso=new THREE.Vector3(hero.x,hero.y+1.45,hero.z);
  assert(g.followRig.focus.distanceTo(torso)<.001,'camera snaps to teleported focus');
  const distance=g.camera.position.distanceTo(torso);shortest=Math.min(shortest,distance);
  assert(distance>3,'camera retains a useful view');
  assert(g.cameraBlockers.clearance(torso,g.camera.position)>.99,'camera does not look through solid bounds');
 }
 // Exercise obstructed camera positions around solid trunks across the full forest.
 let sampleCount=0,seed=9872;const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<350;i++){
  const x=rng()*94-47,z=rng()*94-47;if(!g.safe(x,z,HERO_RADIUS))continue;
  const player=new THREE.Vector3(x,groundHeight(x,z),z),torso=player.clone().add(new THREE.Vector3(0,1.45,0)),angle=rng()*Math.PI*2;
  const result=g.followRig.reset(player,angle,1,.6+rng());
  assert(g.cameraBlockers.clearance(torso,result.position)>.99);assert(result.position.distanceTo(torso)>3);assert(g.cameraBlockers.isSafe(result.position,.33),'full camera near-plane clearance');assert(g.cameraBlockers.isSafe(player.clone().add(new THREE.Vector3(0,2.61,0)),cameraPadding(.1,68,2.2)),'first-person eye and near-plane clearance');sampleCount++;
  // Rapid orbit plus forward focus at varying frame lengths.
  for(let j=0;j<8;j++){
   const v=g.followRig.update(player,angle+j*.32,.72,.8,1/30,{x:0,z:0});assert(g.cameraBlockers.clearance(torso,v.position)>.99,'camera remains unobstructed while orbiting');assert(v.position.distanceTo(torso)>2.0);assert(g.cameraBlockers.isSafe(v.position,.33),'camera volume clear through orbit');
  }
 }
 assert(sampleCount>100);
 console.log('PASS: '+sampleCount+' sampled forest camera positions and orbit transitions.');
 console.log('PASS: real key handlers, equal diagonal speed at 10–240 FPS, releases, touch input, recenter, blur cleanup, camera framing in both orientations; shortest tested boom '+shortest.toFixed(2)+' world units.');
}finally{fs.unlinkSync(file)}
