import assert from 'node:assert/strict';
import { CollisionWorld,TROLL_RADIUS,HERO_RADIUS } from '../dist/js/gameplay/collision.js';
import { GuardianAI,TrollNavigator,TROLL_AI_RULES as R,planTrollRoute,trollCanAttack,advanceAttack } from '../dist/js/gameplay/troll-ai.js';
import { TROLL_TIMING } from '../dist/js/animation/troll-animation.js';
import { WALK_SPEED } from '../dist/js/gameplay/movement.js';
const w=new CollisionWorld(-30,30), p=(x,z)=>({x,y:.024,z});
const ai=new GuardianAI(w,p(0,0),[[4,0],[0,4]]);
const tick=(position,target,dt=.1,locked=false)=>ai.update({position,target,dt,locked});
assert(R.chaseSpeed<WALK_SPEED);assert(R.attackCooldown>TROLL_TIMING.attack);assert(R.attackCooldown>=1.5);
assert.equal(tick(p(0,0),p(20,0)).state,'patrol');
const alert=tick(p(0,0),p(19,0));assert(alert.notice);assert.equal(alert.state,'alert');assert.equal(alert.direction,null);assert.equal(alert.mayAttack,false);assert.equal(alert.face.x,19);
for(let i=0;i<3;i++)assert.equal(tick(p(0,0),p(19,0)).state,'alert');
const chase=tick(p(0,0),p(19,0));assert.equal(chase.state,'chase');assert(chase.direction.x>0);assert(chase.mayAttack);
assert.equal(tick(p(0,0),p(22,0)).state,'chase'); // hysteresis
assert.equal(tick(p(3,0),p(8,0),.1,true).direction,null);
const retreat=tick(p(4,0),p(29,0));assert.equal(retreat.state,'return');assert(retreat.direction.x<0);
assert.equal(tick(p(.1,0),p(29,0)).state,'patrol');
ai.reset();tick(p(0,0),p(3,0),.6);assert.equal(tick(p(29,0),p(28,0)).state,'return');
ai.disable();assert.equal(tick(p(0,0),p(3,0)).mayAttack,false);
ai.reset();assert.equal(ai.state,'patrol');
// A wide wall blocks direct movement and both melee swings, but the guardian
// can find a valid way around its end. All waypoints and edges use the same
// swept body radius as gameplay.
w.addBox(0,0,.35,6,0,'wall');
const start=p(-6,0),goal=p(6,0),path=planTrollRoute(w,start,goal,{combat:true});
assert(path?.length>=2);let before=start;
for(const point of path){assert(w.safe(point.x,point.z,TROLL_RADIUS));assert(!w.hit(before.x,before.z,point.x-before.x,point.z-before.z,TROLL_RADIUS));before=point}
assert(Math.hypot(before.x-goal.x,before.z-goal.z)<=R.attackStart+.001);
const nav=new TrollNavigator(w);let pos=start;
for(let i=0;i<1200;i++){
 const dir=nav.direction(1/60,pos,goal,true);
 if(dir){const len=Math.hypot(dir.x,dir.z),speed=Math.min(R.chaseSpeed/60,len);const next=w.slide(pos.x,pos.z,dir.x/len*speed,dir.z/len*speed,TROLL_RADIUS,{x:goal.x,z:goal.z,r:HERO_RADIUS},pos);assert(w.safe(next.x,next.z,TROLL_RADIUS));pos=p(next.x,next.z)}
 if(Math.hypot(pos.x-goal.x,pos.z-goal.z)<=R.attackStart)break;
}
assert(Math.hypot(pos.x-goal.x,pos.z-goal.z)<=R.attackStart+.01,'actual swept motion reaches melee range around wall');
const sealed=new CollisionWorld(-10,10);sealed.addBox(0,0,.4,10);assert.equal(planTrollRoute(sealed,p(-5,0),p(5,0),{combat:true}),null);assert.equal(planTrollRoute(w,start,goal,{combat:true,maxExpanded:1}),null);
const open=new CollisionWorld(-30,30);assert(trollCanAttack(open,p(0,0),p(0,-2.5),0));assert(!trollCanAttack(open,p(0,0),p(0,2.5),0));assert(!trollCanAttack(open,p(0,0),p(0,-3),0,{impact:true}));assert(!trollCanAttack(w,p(-1.25,0),p(1.25,0),-Math.PI/2,{impact:true}));assert(!trollCanAttack(open,p(0,0),{x:0,y:2,z:-2.5},0,{impact:true}));
for(const step of [.016,.1,.31,.6,.9]){let remaining=TROLL_TIMING.attack,impacts=0;while(remaining>0){const r=advanceAttack(remaining,step,TROLL_TIMING.attack,TROLL_TIMING.impact);remaining=r.remaining;impacts+=Number(r.impact)}assert.equal(impacts,1)}
console.log('PASS guardian AI: alert, chase, leash, return, patrol, disable/reset, swept detour, unreachable route, directional/obstructed club, one impact.');
