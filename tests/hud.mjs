globalThis.sessionStorage={getItem:key=>key==='moonbriar-intro-seen-v1'?'yes':null,setItem(){}};
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {HERO_RADIUS,TROLL_RADIUS} from '../dist/js/gameplay/collision.js';

// Actual game module, native button handlers and UI state with a DOM/canvas
// stub. Viewport/media-query defaults remain independent of gameplay.
const nodes=new Map(),handlers=new Map();
let coarse=false;
function element(){return {hidden:false,inert:false,disabled:false,textContent:'',innerHTML:'',style:{},attributes:new Map(),classes:new Set(),classList:{add(k){this.owner.classes.add(k)},remove(k){this.owner.classes.delete(k)}},setAttribute(k,v){this.attributes.set(k,v)},addEventListener(){},appendChild(){},getContext(k){return k==='2d'?{fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},closePath(){}}:null},getBoundingClientRect(){return{left:0,top:0,width:116,height:116}},setPointerCapture(){},focus(){document.activeElement=this},blur(){document.activeElement=null}}}
function make(){const el=element();el.classList.owner=el;return el}
globalThis.document={activeElement:null,hidden:false,createElement:make,createElementNS:make,getElementById(id){if(!nodes.has(id))nodes.set(id,make());return nodes.get(id)}};
globalThis.window={addEventListener(k,v){handlers.set(k,v)},matchMedia(q){return{matches:q==='(pointer: coarse)'&&coarse}}};
globalThis.innerWidth=1200;globalThis.innerHeight=800;globalThis.devicePixelRatio=1;
globalThis.requestAnimationFrame=()=>{};globalThis.fetch=async()=>({ok:true,json:async()=>({})});
const temp=path.resolve('dist/js/core/.qa-hud.mjs');
fs.writeFileSync(temp,fs.readFileSync('dist/js/core/game.js','utf8')+'\nexport {mode,start,hero,troll,chests,found,lives,coins,placeActor,safe,updateGame,tickSimulation,loseLife,openChest,mainMenu,mapPreference,attackTime,visuals,completion};\n');
const get=id=>nodes.get(id);
const resize=(w,h)=>{globalThis.innerWidth=w;globalThis.innerHeight=h;handlers.get('resize')()};
const html=fs.readFileSync('dist/index.html','utf8');
assert.match(html,/id="alert" role="status" aria-live="polite" aria-atomic="true"/);
assert.match(html,/id="mapToggle"[^>]*aria-controls="mapPanel"[^>]*aria-expanded="false"/);
assert.match(html,/id="pauseMenu"[^>]*role="dialog"[^>]*aria-modal="true"/);
assert.match(html,/id="treasures" role="img"/);
try{
 const g=await import(pathToFileURL(temp).href);
 assert(get('hud').hidden);
 g.start();assert(!get('hud').hidden);assert(!get('mapPanel').hidden);assert.equal(get('mapToggle').attributes.get('aria-expanded'),'true');
 assert.equal(get('hearts').attributes.get('aria-label'),'3 of 3 lives remaining');assert.equal((get('hearts').innerHTML.match(/♥/g)||[]).length,3);
 assert.equal(get('lifeLabel').textContent,'LIVES');assert.equal(get('treasureCount').textContent,'0/3');assert.equal((get('treasures').innerHTML.match(/chest-slot/g)||[]).length,3);assert.equal(get('questText').textContent,'Lantern Glade');assert(get('enemyHealth').hidden);
 resize(390,844);assert(get('mapPanel').hidden,'mobile default collapses');assert.equal(get('mapToggle').attributes.get('aria-expanded'),'false');resize(740,390);assert(get('mapPanel').hidden,'short landscape default collapses');
 resize(1200,800);coarse=true;resize(1200,800);assert(get('mapPanel').hidden,'coarse pointer default collapses');coarse=false;resize(1200,800);assert(!get('mapPanel').hidden);
 // Explicit map choice stays sticky during screen-size changes and pause.
 get('mapToggle').onclick();assert(get('mapPanel').hidden);assert.equal(g.mapPreference,false);
 resize(390,844);get('mapToggle').onclick();assert(!get('mapPanel').hidden);assert.equal(get('mapToggle').attributes.get('aria-expanded'),'true');
 get('pause').onclick();assert.equal(g.mode,'paused');assert(!get('pauseMenu').hidden);assert.equal(document.activeElement,get('resume'));assert(get('hud').inert);assert(get('mapPanel').hidden);
 get('pauseSound').onclick();assert.equal(get('menuSound').attributes.get('aria-pressed'),'false');assert.equal(get('sound').attributes.get('aria-pressed'),'false');assert.equal(get('pauseSound').textContent,'Sound: Off');
 get('resume').onclick();assert.equal(g.mode,'playing');assert(!get('hud').inert);assert(!get('mapPanel').hidden);
 const key=handlers.get('keydown');let prevented=false;key({key:' ',target:{closest:()=>true},preventDefault(){prevented=true}});assert(!prevented);assert.equal(g.attackTime,0,'Space on a focused HUD button must not attack');
 key({key:'Escape',preventDefault(){}});assert.equal(g.mode,'paused');key({key:'Escape',preventDefault(){}});assert.equal(g.mode,'playing');
 // Actual nearby chest changes both the icon state and numeric progress.
 const c=g.chests[0];let approach;
 for(let a=0;a<Math.PI*2;a+=.2){const x=c.x+Math.cos(a)*2.7,z=c.z+Math.sin(a)*2.7;if(!g.safe(x,z,HERO_RADIUS))continue;g.placeActor(g.hero.actor,x,z,HERO_RADIUS);g.updateGame(.016,0);if(!get('prompt').hidden){approach={x,z};break}}
 assert(approach);assert.match(get('promptText').textContent,/Western Ruins/);assert(get('alert').classes.has('show'));assert.match(get('alert').textContent,/Treasure chest discovered/);
 get('prompt').onclick();assert.equal(g.found,1);assert.equal(get('treasureCount').textContent,'1/3');assert.equal((get('treasures').innerHTML.match(/chest-slot found/g)||[]).length,1);assert.equal(get('treasures').attributes.get('aria-label'),'1 of 3 treasure chests collected');assert.equal(get('coins').textContent,'◉ 25');assert(get('prompt').hidden);assert.match(get('alert').textContent,/chest collected/);
 g.visuals(4,4);assert(!get('alert').classes.has('show'));assert.equal(get('alert').textContent,'');
 // Real damage and reset preserve the HUD's three slots and protection cue.
 assert(g.loseLife());assert.equal(get('hearts').attributes.get('aria-label'),'2 of 3 lives remaining');assert.equal((get('hearts').innerHTML.match(/♥/g)||[]).length,2);assert.equal((get('hearts').innerHTML.match(/♡/g)||[]).length,1);assert.equal(get('lifeLabel').textContent,'PROTECTED');assert(get('lifeBox').classes.has('protected'));
 for(let i=0;i<35;i++)g.updateGame(1/60,0);
 assert.equal(get('treasureCount').textContent,'1/3');assert.equal(g.coins,25);
 // Encounter-only guardian readout has its own numeric accessible health.
 g.start('first');g.placeActor(g.hero.actor,g.troll.home.x,g.troll.home.z+5,HERO_RADIUS);g.updateGame(.016,0);assert(!get('enemyHealth').hidden);assert.equal(get('enemyHealthValue').textContent,'3/3');
 g.mainMenu();assert(get('hud').hidden);assert(get('mapPanel').hidden);assert(get('prompt').hidden);
 g.start();assert.equal(get('hearts').attributes.get('aria-label'),'3 of 3 lives remaining');assert.equal(get('treasureCount').textContent,'0/3');assert.equal((get('treasures').innerHTML.match(/chest-slot found/g)||[]).length,0);
 console.log('PASS: compact HUD labels/slots, responsive map defaults and sticky toggle, pause focus/inert state, HUD keyboard safety, synchronized pause sound, actual chest progress and prompt, alert expiry, life loss/protection, enemy readout and full reset.');
}finally{fs.unlinkSync(temp)}
