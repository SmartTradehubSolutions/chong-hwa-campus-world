import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {building} from '../lib/campus/primitives.ts';
import {places} from '../lib/campus/data.ts';
import {batchMeshes} from '../lib/campus/batch-meshes.ts';

const gate=()=>building(places.find(place=>place.id==='gate'));

test('main entrance includes a high covered pedestrian approach beside the vehicle opening',()=>{
 const root=gate();root.updateMatrixWorld(true);
 const roofRay=new T.Raycaster(new T.Vector3(8,4,-6),new T.Vector3(0,1,0),0,4);
 assert.ok(roofRay.intersectObject(root,true).length>0,'hall-side entrance canopy is visible above a pedestrian');
 const facadeRay=new T.Raycaster(new T.Vector3(13,1.3,-7),new T.Vector3(-1,0,0),0,3);
 assert.ok(facadeRay.intersectObject(root,true).length>0,'the covered entrance has a brick return wall');
});

test('entrance preserves a broad unobstructed walk-through after facade batching',()=>{
 const root=gate();batchMeshes(root);root.updateMatrixWorld(true);
 for(const x of [-1.4,0,1.4]){
  const ray=new T.Raycaster(new T.Vector3(x,1.2,4),new T.Vector3(0,0,-1),0,15);
  assert.equal(ray.intersectObject(root,true).length,0,'walk-through remains clear at x='+x);
 }
 const bounds=new T.Box3().setFromObject(root);
 assert.ok(bounds.min.x>=-14&&bounds.max.x<=14,'gate stays within its frontage allocation');
 assert.ok(bounds.min.z>=-12&&bounds.max.z<=4,'gate fits the entrance apron');
});
