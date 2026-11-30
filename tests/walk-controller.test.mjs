import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createWalk} from '../lib/campus/walk-controller.ts';
import {createPerson} from '../lib/campus/characters.ts';
import {basketballCourt,basketballStair,campusSpawn,localPoint} from '../lib/campus/campus-layout.mjs';
const windowTarget=new EventTarget(),documentTarget=new EventTarget();
globalThis.window=windowTarget;globalThis.document=documentTarget;document.hidden=false;
T.TextureLoader.prototype.load=function(){return new T.Texture();};
function setup(){const canvas=new EventTarget();canvas.focus=()=>{};canvas.setPointerCapture=()=>{};let state;const interactions=[];const scene=new T.Scene();const walk=createWalk(scene,canvas,{onState:s=>state=s,onInteract:id=>interactions.push(id)});walk.setCurve(0);walk.setActive(true);return{walk,scene,canvas,get state(){return state;},interactions};}
const key=(type,code)=>{const e=new Event(type,{cancelable:true});e.code=code;window.dispatchEvent(e);};
test('walking input pauses for overlays and clears on blur',()=>{
 const c=setup();assert.equal(c.state.yaw,campusSpawn.yaw);key('keydown','KeyW');c.walk.update(.5);assert.ok(c.state.z<campusSpawn.z);c.walk.setPaused(true);const z=c.state.z;c.walk.update(.5);assert.equal(c.state.z,z);c.walk.setPaused(false);c.walk.update(.5);assert.equal(c.state.z,z);
 key('keydown','KeyW');window.dispatchEvent(new Event('blur'));c.walk.update(.5);assert.equal(c.state.z,z);c.walk.dispose();
});
test('entrance interaction collects each stamp once and preserves progress between modes',()=>{
 const c=setup();c.walk.goTo('gate');c.walk.interact();c.walk.interact();assert.deepEqual(c.state.visited,['gate']);assert.deepEqual(c.interactions,['gate','gate']);c.walk.setActive(false);c.walk.setActive(true);assert.deepEqual(c.state.visited,['gate']);c.walk.dispose();
});
test('the student climbs to the court, plays five shots, and descends to the same entrance',()=>{
 const c=setup();c.walk.startBasketball();assert.equal(c.state.game.phase,'off');
 c.walk.goTo('court');const courtEntrance={x:c.state.x,z:c.state.z,yaw:c.state.yaw};
 c.walk.interact();assert.equal(c.state.game.phase,'ascending');assert.ok(c.state.visited.includes('court'));
 assert.deepEqual({x:c.state.x,z:c.state.z,yaw:c.state.yaw},courtEntrance);
 c.walk.update(.8);assert.ok(c.state.y>0&&c.state.y<basketballCourt.y);
 const onStair=localPoint(c.state,basketballCourt);
 assert.ok(Math.abs(onStair.x-basketballStair.x)<1e-6);
 assert.ok(onStair.z>basketballStair.bottomZ&&onStair.z<basketballStair.topZ);
 c.walk.update(7);assert.equal(c.state.game.phase,'aim');
 assert.deepEqual({x:c.state.x,z:c.state.z,yaw:c.state.yaw,y:c.state.y},{x:basketballCourt.x,z:basketballCourt.z,yaw:basketballCourt.yaw,y:basketballCourt.y});
 assert.ok(c.walk.camera.position.y>basketballCourt.y);
 for(let i=0;i<5;i++){c.walk.charge(true);c.walk.update(.65/.55);c.walk.charge(false);c.walk.update(1.2);c.walk.update(1);}
 assert.equal(c.state.game.phase,'results');assert.equal(c.state.game.attempts,5);assert.equal(c.state.game.score,5);
 c.walk.startBasketball();assert.equal(c.state.game.phase,'aim');assert.equal(c.state.game.score,0);assert.equal(c.state.game.attempts,0);
 c.walk.leaveBasketball();assert.equal(c.state.game.phase,'descending');assert.equal(c.state.y,basketballCourt.y);
 c.walk.update(7);assert.equal(c.state.game.phase,'off');assert.equal(c.state.y,0);assert.deepEqual({x:c.state.x,z:c.state.z,yaw:c.state.yaw},courtEntrance);
 c.walk.charge(true);c.walk.update(1);assert.equal(c.state.game.phase,'off');c.walk.dispose();
});
test('Escape reverses a climb already in progress',()=>{
 const c=setup();c.walk.goTo('court');const entrance={x:c.state.x,z:c.state.z};
 c.walk.interact();c.walk.update(.8);const {x,y,z}=c.state;
 assert.ok(y>0&&y<basketballCourt.y);
 key('keydown','Escape');assert.equal(c.state.game.phase,'descending');assert.deepEqual({x:c.state.x,y:c.state.y,z:c.state.z},{x,y,z});
 c.walk.update(.2);assert.ok(c.state.y<y);
 c.walk.update(1);assert.equal(c.state.game.phase,'off');assert.deepEqual({x:c.state.x,z:c.state.z},entrance);c.walk.dispose();
});
test('uniformed students and teachers have finite animated geometry',()=>{
 for(const kind of ['boy','girl','teacher']){const p=createPerson(kind,1,new T.Texture());const before=new T.Box3().setFromObject(p.root);p.animate(1,true);p.root.updateMatrixWorld(true);const after=new T.Box3().setFromObject(p.root);assert.ok(after.max.y>2);assert.ok(after.max.y<3);assert.ok([after.min.x,after.min.y,after.min.z,after.max.x,after.max.y,after.max.z].every(Number.isFinite));assert.ok(before.max.y>0);}
});
