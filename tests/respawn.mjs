import assert from 'node:assert/strict';
import { CollisionWorld, HERO_RADIUS } from '../dist/js/gameplay/collision.js';
import { RespawnHistory, RESPAWN_RULES as R, respawnSpotSafe, findSafeStart } from '../dist/js/gameplay/respawn.js';
const world=new CollisionWorld(-50,50);
const pose=(x,z,facing=0,cameraYaw=.3,zoom=1)=>({x,y:.024,z,facing,cameraYaw,zoom});
const start=pose(0,37,Math.PI,0,1),history=new RespawnHistory(start);
const isSafe=p=>respawnSpotSafe(world,p);
for(let i=1;i<=240;i++){
 const time=i/4;history.record(time,pose(time/2-15,20,time/10,time/15,1.2),true);
}
assert.equal(history.choose(29.99,isSafe).kind,'start');
assert.equal(history.choose(29.99,isSafe).pose.x,start.x);
const exact=history.choose(50,isSafe);assert.equal(exact.kind,'history');assert.equal(exact.pose.time,20);assert.equal(exact.rewindSeconds,30);assert.equal(exact.pose.facing,2);assert.equal(exact.pose.cameraYaw,20/15);assert.equal(exact.pose.zoom,1.2);
assert.equal(history.choose(50.125,isSafe).pose.time,20,'ties prefer earlier position');
assert.equal(history.choose(50.18,isSafe).pose.time,20.25,'nearest quarter-second sample');
const stored=history.samples.find(p=>p.time===20);assert(Object.isFrozen(stored));
// A now-obstructed location is rejected even though it was valid when recorded.
world.addCircle(stored.x,stored.z,1.4,'new obstacle','test');
const detour=history.choose(50,isSafe);assert(detour);assert(isSafe(detour.pose));assert.notEqual(detour.pose.time,20);assert(detour.rewindSeconds>=25);
world.removeTag('test');
// Reject all historical spots near either the current or planned troll.
const enemies=[{x:stored.x,z:stored.z},{x:stored.x+5,z:stored.z}];
const enemySafe=p=>respawnSpotSafe(world,p,enemies);
const safeReturn=history.choose(50,enemySafe);assert(safeReturn);assert(enemySafe(safeReturn.pose));assert(enemies.every(g=>Math.hypot(g.x-safeReturn.pose.x,g.z-safeReturn.pose.z)>=R.trollClearance));
assert(!respawnSpotSafe(world,pose(49.5,0)));assert(!respawnSpotSafe(world,pose(0,0),[{x:1,z:1}]));
// Missing/unsafe samples never select one from the moments just before death.
const sparse=new RespawnHistory(start);sparse.record(10,pose(-10,10),false);sparse.record(35,pose(10,10),true);assert.equal(sparse.choose(45,isSafe).kind,'start');
world.addCircle(start.x,start.z,1.2,'spawn blockage','spawn');
assert.equal(sparse.choose(15,isSafe),null);
const fallback=findSafeStart(world,start,isSafe);assert(fallback&&isSafe(fallback));assert(Math.hypot(fallback.x-start.x,fallback.z-start.z)<5);assert.equal(fallback.facing,start.facing);
world.removeTag('spawn');
const busy=new RespawnHistory(start);for(let i=1;i<=120*60;i++){const t=i/60;busy.record(t,pose(t%20,20),true)}
assert(busy.samples.length<=Math.ceil(R.retentionSeconds/R.sampleInterval)+1);assert(busy.samples[0].time>=120-R.retentionSeconds-1e-6);assert.equal(busy.start.z,start.z);assert.equal(busy.choose(120,isSafe).pose.time,90);
busy.reset(start);assert.equal(busy.samples.length,1);assert.equal(busy.lastSampleTime,0);
const blockedWorld=new CollisionWorld(-3,3);blockedWorld.addBox(0,0,4,4);
assert.equal(findSafeStart(blockedWorld,pose(0,0),p=>respawnSpotSafe(blockedWorld,p)),null);
console.log('PASS rolling quarter-second history, exact strike-time selection, orientation/camera snapshots, early fallback, revalidated solids and guardian clearance, bounded memory, blocked-spawn fallback and restart.');
