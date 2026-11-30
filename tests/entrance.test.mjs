import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {building} from '../lib/campus/primitives.ts';
import {places} from '../lib/campus/data.ts';
import {batchMeshes} from '../lib/campus/batch-meshes.ts';

const gate=()=>building(places.find(place=>place.id==='gate'));

test('Gate A keeps the guard booth on the K side and the Hall-side drive open',()=>{
 const root=gate();root.updateMatrixWorld(true);
 const leftRoof=new T.Raycaster(new T.Vector3(-8.6,5,-2),new T.Vector3(0,-1,0),0,4);
 assert.ok(leftRoof.intersectObject(root,true).length>0,'guard booth is left when entering from the street');
 const rightRoof=new T.Raycaster(new T.Vector3(8.6,5,-2),new T.Vector3(0,-1,0),0,4);
 assert.equal(rightRoof.intersectObject(root,true).length,0,'no invented booth obstructs the Hall side');
 assert.ok(new T.Box3().setFromObject(root).max.y<3.4,'the elevated connector belongs to K/Hall, not an isolated gate porch');
});

test('entrance preserves a broad unobstructed walk-through after facade batching',()=>{
 const root=gate();batchMeshes(root);root.updateMatrixWorld(true);
 for(const x of [-1.4,0,1.4]){
  const ray=new T.Raycaster(new T.Vector3(x,1.2,4),new T.Vector3(0,0,-1),0,15);
  assert.equal(ray.intersectObject(root,true).length,0,'walk-through remains clear at x='+x);
 }
 const bounds=new T.Box3().setFromObject(root);
 assert.ok(bounds.min.x>=-16&&bounds.max.x<=14,'gate stays within its frontage allocation');
 assert.ok(bounds.min.z>=-12&&bounds.max.z<=4,'gate fits the entrance apron');
});
