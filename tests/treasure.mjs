import assert from 'node:assert/strict';
import {TREASURES,CLEARINGS} from '../dist/js/world/level-layout.js';
import {TREASURE_RULES as R, resetTreasure, revealTreasures, nearestTreasure, claimTreasure, advanceTreasure, treasurePose} from '../dist/js/gameplay/treasure.js';
const chests=TREASURES.map(d=>resetTreasure({...d}));
assert.equal(chests.length,3);assert.equal(new Set(chests.map(c=>c.id)).size,3);
assert(chests.every(c=>c.reward===25&&CLEARINGS.some(a=>a.name===c.name&&Math.hypot(c.x-a.x,c.z-a.z)<a.r)));
for(let i=0;i<chests.length;i++)for(let j=i+1;j<chests.length;j++)assert(Math.hypot(chests[i].x-chests[j].x,chests[i].z-chests[j].z)>30,'places encourage different areas of exploration');
assert(!nearestTreasure(chests,{x:0,y:0,z:37}));revealTreasures(chests,{x:0,z:37});assert(chests.every(c=>!c.seen));
let score=0;
for(const c of chests){
 const p={x:c.x,y:0,z:c.z+2.8};revealTreasures(chests,p);assert(c.seen);assert.equal(nearestTreasure(chests,p),c);
 assert.equal(nearestTreasure(chests,{...p,z:c.z+R.interactionRange+.01}),null);
 assert.equal(nearestTreasure(chests,{...p,y:2}),null);
 assert.equal(nearestTreasure(chests,p,()=>true),null);
 const claim=claimTreasure(c);assert.equal(claim.reward,25);score+=claim.reward;assert(c.open&&c.discovered);
 assert.equal(claimTreasure(c),null);assert.equal(nearestTreasure(chests,p),null);
 assert(!advanceTreasure(c,.01));let events=0,last=0;
 for(let i=0;i<120;i++){if(advanceTreasure(c,1/60))events++;const pose=treasurePose(c.progress);assert(pose.lidAngle>=last);last=pose.lidAngle;assert(pose.lootScale>0)}
 assert.equal(events,1);assert.equal(c.progress,1);assert.equal(treasurePose(1).lootVisible,false);assert.equal(treasurePose(1).lidAngle,R.lidAngle);
}
assert.equal(score,75);assert.equal(treasurePose(0).lidAngle,0);
for(const c of chests){resetTreasure(c);assert(!c.open&&!c.seen&&!c.discovered&&!c.released&&c.progress===0)}
console.log('PASS: exactly three distinct chest locations; proximity reveals, range/height and obstruction, idempotent claims, single release event, monotonic upward lid animation, empty opened chests, clean reset.');
