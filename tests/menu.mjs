globalThis.sessionStorage={getItem:key=>key==='moonbriar-intro-seen-v1'?'yes':null,setItem(){}};
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import * as THREE from 'three';
import {FIRST_PERSON_EYE,FIRST_PERSON_FOV,MAX_PITCH,clampPitch} from '../dist/js/camera/first-person.js';
import {HERO_RADIUS,TROLL_RADIUS} from '../dist/js/gameplay/collision.js';
const html=fs.readFileSync('dist/index.html','utf8');
for(const id of ['start','simulation','how','viewCharacter','menuSound'])assert.match(html,new RegExp('id="'+id+'"'));
assert(!html.includes('maximum-scale=1'));
const nodes=new Map(),handlers=new Map(),stored=new Map();
function element(){return {hidden:false,inert:false,textContent:'',innerHTML:'',style:{},attributes:new Map(),listeners:new Map(),classList:{add(){},remove(){}},setAttribute(k,v){this.attributes.set(k,v)},addEventListener(k,v){this.listeners.set(k,v)},appendChild(){},focus(){document.activeElement=this},blur(){document.activeElement=null},getContext(k){return k==='2d'?{fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},closePath(){}}:null},getBoundingClientRect(){return{left:0,top:0,width:116,height:116}},setPointerCapture(){}}}
globalThis.document={activeElement:null,hidden:false,createElement:element,createElementNS:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}};
globalThis.window={addEventListener(k,v){handlers.set(k,v)}};
globalThis.innerWidth=1200;globalThis.innerHeight=800;globalThis.devicePixelRatio=1;
globalThis.localStorage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)};
globalThis.requestAnimationFrame=()=>{};globalThis.fetch=async()=>({ok:true,json:async()=>({})});
const temp=path.resolve('dist/js/core/.qa-menu.mjs');
fs.writeFileSync(temp,fs.readFileSync('dist/js/core/game.js','utf8')+'\nexport {mode,perspective,hero,troll,camera,gallery,firstPersonSword,soundOn,updateCamera,updateGame,tickSimulation,start,placeActor,attack,attackTime,attackSwing,loseLife,lives,found,coins,completion,respawnHistory,zoom,yaw,pitch,mainMenu};\n');
const key=(k,type='keydown')=>handlers.get(type)({key:k,repeat:false,preventDefault(){}});
try{
 const g=await import(pathToFileURL(temp).href);
 const get=id=>nodes.get(id);
 assert.equal(g.mode,'menu');assert(!get('menu').hidden);assert(get('characterViewer').hidden);assert(get('firstPersonHUD').hidden);
 get('how').onclick();assert(!get('help').hidden);assert(get('menu').inert);assert.equal(document.activeElement,get('helpTitle'));
 key('Escape');assert(get('help').hidden);assert(!get('menu').inert);assert.equal(document.activeElement,get('how'));
 get('menuSound').onclick();assert.equal(g.soundOn,false);assert.equal(get('menuSoundLabel').textContent,'Sound: Off');assert.equal(get('sound').attributes.get('aria-pressed'),'false');assert.equal(stored.get('moonbriar-sound'),'off');
 get('viewCharacter').onclick();assert.equal(g.mode,'viewer');assert(!get('characterViewer').hidden);assert(get('menu').hidden);
 assert(g.gallery.mount.children.length);const clone=g.gallery.mount.children[0].children[0];assert.notEqual(clone,g.hero.visual);const angle=g.gallery.angle;
 get('rotateRight').onclick();assert(g.gallery.angle>angle);get('rotateLeft').onclick();assert(Math.abs(g.gallery.angle-angle)<1e-9);
 get('zoomIn').onclick();assert(g.gallery.distance<1);get('zoomOut').onclick();assert(Math.abs(g.gallery.distance-1)<1e-9);
 key('ArrowLeft');assert(g.gallery.angle<angle);get('resetView').onclick();assert.equal(g.gallery.distance,1);assert.equal(g.gallery.angle,angle);
 // Framing: all character vertices fit on common portrait/landscape screens.
 for(const aspect of [.45,.65,1,1.5,2.2]){
  g.gallery.update(aspect);g.gallery.scene.updateMatrixWorld(true);g.gallery.camera.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(g.gallery.mount);
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
   const p=new THREE.Vector3(x,y,z).project(g.gallery.camera);assert(Math.abs(p.x)<1.05&&Math.abs(p.y)<.86,'character fits in viewport: '+aspect+' '+p.toArray());
  }
 }
 key('Escape');assert.equal(g.mode,'menu');assert.equal(document.activeElement,get('viewCharacter'));
 get('simulation').onclick();assert.equal(g.mode,'playing');assert.equal(g.perspective,'first');assert.equal(g.camera.fov,FIRST_PERSON_FOV);assert.equal(g.camera.position.y,g.hero.actor.position.y+FIRST_PERSON_EYE);assert(!get('firstPersonHUD').hidden);assert(g.firstPersonSword.root.visible);
 let forward=g.camera.getWorldDirection(new THREE.Vector3());assert(forward.z<-.999);
 let p=g.hero.actor.position.clone();key('d');g.tickSimulation(.2);key('d','keyup');assert(g.hero.actor.position.x>p.x+1);assert(Math.abs(g.hero.actor.rotation.y)<.001,'strafe preserves viewing direction');
 key('e');g.tickSimulation(.3);key('e','keyup');g.updateCamera(.016,1);assert(g.yaw>.15);assert(Math.abs(g.hero.actor.rotation.y-g.yaw)<.001);
 forward=g.camera.getWorldDirection(new THREE.Vector3());assert(forward.x<-.1);p=g.hero.actor.position.clone();key('w');g.tickSimulation(.2);key('w','keyup');assert(g.hero.actor.position.x<p.x-.2&&g.hero.actor.position.z<p.z-.5);
 assert.equal(clampPitch(10),MAX_PITCH);assert.equal(clampPitch(-10),-MAX_PITCH);
 g.attack();assert(g.attackTime>0);assert(Math.abs(g.hero.actor.rotation.y-g.yaw)<.001);const firstSwing=g.attackSwing;g.tickSimulation(.25);g.updateCamera(.016,1);assert(g.firstPersonSword.root.visible);g.tickSimulation(.5);g.attack();assert.equal(g.attackSwing,-firstSwing);
 get('sound').onclick();assert.equal(g.soundOn,true);assert.equal(get('menuSound').attributes.get('aria-pressed'),'true');assert.equal(stored.get('moonbriar-sound'),'on');
 get('pause').onclick();assert.equal(g.mode,'paused');assert(get('firstPersonHUD').hidden);get('restart').onclick();assert.equal(g.perspective,'first');assert.equal(g.lives,3);
 // Real first-person sword hit uses the same directional hit rules.
 g.placeActor(g.troll.actor,g.troll.home.x,g.troll.home.z,TROLL_RADIUS);g.troll.stun=2;
 g.placeActor(g.hero.actor,g.troll.home.x,g.troll.home.z+2.75,HERO_RADIUS);g.attack();g.tickSimulation(.35);assert.equal(g.troll.hp,2,'first person attack hits actual guardian in view');
 assert(g.loseLife());g.tickSimulation(.4);g.tickSimulation(.3);assert.equal(g.lives,2);assert.equal(g.perspective,'first');
 g.mainMenu();assert.equal(g.mode,'menu');assert.notEqual(g.camera.fov,FIRST_PERSON_FOV);assert(get('firstPersonHUD').hidden);
 get('start').onclick();assert.equal(g.perspective,'third');assert.equal(g.camera.fov,51);assert.equal(g.lives,3);assert.equal(g.found,0);assert.equal(g.coins,0);assert(!g.firstPersonSword.root.visible);
 console.log('PASS: five menu actions, accessible help/return, shared stored sound, interactive same-model viewer and framing, first-person eye height, camera-relative strafe and turn, directional sword hit, pause/restart and fresh third-person return.');
}finally{fs.unlinkSync(temp)}
