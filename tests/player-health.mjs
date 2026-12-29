import assert from 'node:assert/strict';
import {PLAYER_HEALTH_RULES as rules,newPlayerHealth,resolvePlayerDamage,tickProtection,heartSlots} from '../dist/js/gameplay/player-health.js';
const reaction=.52;
let health=newPlayerHealth();
assert.deepEqual(heartSlots(health.lives),[true,true,true]);
let hit=resolvePlayerDamage(health,{impactId:1,reactionDuration:reaction});
assert(hit.accepted);assert.equal(hit.lives,2);assert.equal(hit.damageTime,reaction);
assert.equal(hit.invincible,reaction+rules.respawnProtection);
assert.deepEqual(heartSlots(hit.lives),[true,true,false]);
health=hit;
for(let i=0;i<120;i++){const duplicate=resolvePlayerDamage(health,{impactId:1,reactionDuration:reaction});assert(!duplicate.accepted);assert.equal(duplicate.lives,2)}
// A separate club impact during immunity is consumed, not delayed until later.
hit=resolvePlayerDamage(health,{impactId:2,reactionDuration:reaction});assert(!hit.accepted);assert.equal(hit.lastImpact,2);assert.equal(hit.lives,2);
health={...hit,damageTime:0,invincible:rules.respawnProtection};
for(let i=0;i<156;i++)health.invincible=tickProtection(health.invincible,1/60);
assert.equal(health.invincible,0);
assert(!resolvePlayerDamage(health,{impactId:1,reactionDuration:reaction}).accepted);
assert(!resolvePlayerDamage(health,{impactId:2,reactionDuration:reaction}).accepted);
assert(!resolvePlayerDamage(health,{impactId:3,active:false,reactionDuration:reaction}).accepted);
hit=resolvePlayerDamage(health,{impactId:3,reactionDuration:reaction});assert(hit.accepted);assert.equal(hit.lives,1);assert.deepEqual(heartSlots(hit.lives),[true,false,false]);
health={...hit,damageTime:0,invincible:0};hit=resolvePlayerDamage(health,{impactId:4,reactionDuration:reaction});assert(hit.accepted);assert.equal(hit.lives,0);assert.deepEqual(heartSlots(hit.lives),[false,false,false]);
assert(!resolvePlayerDamage({...hit,damageTime:0,invincible:0},{impactId:5}).accepted);
assert.equal(resolvePlayerDamage({...hit,damageTime:0,invincible:0},{impactId:5}).lives,0);
assert.deepEqual(newPlayerHealth(),{lives:3,invincible:0,damageTime:0,lastImpact:-1});
for(const hz of [15,30,60,120,240]){let protection=rules.respawnProtection;for(let i=0;i<Math.round(hz*rules.respawnProtection);i++)protection=tickProtection(protection,1/hz);assert.equal(protection,0)}
console.log('PASS three heart slots, immediate one-life reduction, protection duration, duplicate and immune impact tokens, completed/paused immunity, zero clamp, replay reset and frame-independent timer.');
