import assert from 'node:assert/strict';
import { GameOverSequence, GAME_OVER_DELAY } from '../dist/js/core/game-over.js';
assert.equal(GAME_OVER_DELAY,4);
for(const fps of [15,30,60,120,240]){
 const result=new GameOverSequence();
 assert.equal(result.phase,'idle');assert.equal(result.advance(10),false);
 assert(result.begin());assert.equal(result.phase,'waiting');assert.equal(result.seconds,4);assert.equal(result.fraction,1);
 for(let i=0;i<fps*4-1;i++)assert(!result.advance(1/fps),'countdown cannot finish prematurely');
 assert.equal(result.seconds,1);assert(!result.begin(),'repeated terminal event must not restart countdown');
 assert(result.advance(1/fps),'exactly one completion at four seconds');
 assert.equal(result.phase,'complete');assert.equal(result.remaining,0);assert.equal(result.fraction,0);
 assert(!result.advance(100));assert(!result.begin());
 result.reset();assert.equal(result.phase,'idle');assert.equal(result.remaining,0);assert(!result.advance(100));
 assert(result.begin());assert.equal(result.seconds,4);
 result.advance(1.5);assert.equal(result.seconds,3);result.reset();assert(!result.advance(100),'manual exit cancels old result clock');
}
const result=new GameOverSequence();result.begin();assert(!result.advance(-5));assert(!result.advance(NaN));assert(!result.advance(Infinity));assert.equal(result.remaining,4);
console.log('PASS four-second independent result clock, frame-rate independence, no duplicate transition, invalid dt, reset and cancellation.');
