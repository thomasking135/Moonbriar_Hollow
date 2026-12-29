import assert from 'node:assert/strict';
import { resetTrollHealth,applyTrollHit,TROLL_COMBAT_RULES } from '../dist/js/gameplay/troll-combat.js';
const enemy={};resetTrollHealth(enemy);assert.equal(enemy.hp,3);
assert.equal(applyTrollHit(enemy,1).health,2);assert.equal(applyTrollHit(enemy,1),null);assert.equal(applyTrollHit(enemy,0),null);
assert.equal(applyTrollHit(enemy,2).health,1);const final=applyTrollHit(enemy,3);assert(final.defeated);assert.equal(final.reward,15);assert.equal(enemy.hp,0);assert.equal(enemy.alive,false);assert.equal(applyTrollHit(enemy,4),null);
const rules={...TROLL_COMBAT_RULES,maxHealth:7,swordDamage:2,defeatReward:31};resetTrollHealth(enemy,rules);assert.equal(enemy.maxHp,7);assert.equal(enemy.hp,7);assert(enemy.alive);
for(let i=1;i<4;i++){const hit=applyTrollHit(enemy,i,rules);assert.equal(hit.health,7-i*2);assert(!hit.defeated);assert.equal(hit.reward,0);assert.equal(applyTrollHit(enemy,i,rules),null)}
const last=applyTrollHit(enemy,4,rules);assert.equal(last.damage,1);assert.equal(last.health,0);assert.equal(last.reward,31);assert.equal(applyTrollHit(enemy,5,rules),null);
resetTrollHealth(enemy);assert.equal(enemy.hp,3);assert.equal(enemy.lastHitSwing,-1);assert(enemy.alive);
console.log('PASS adjustable health/damage/reward, once per swing, no stale events, clamped zero, one defeat reward, reset.');
