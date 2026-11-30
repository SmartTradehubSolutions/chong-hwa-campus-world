import * as T from 'three';
import { type CampusFootprint, frontRoad } from './campus-footprints.mjs';

// Plan rings use X/Z with Z toward the street. Three's shapes are drawn in X/Y.
export function campusShape(outline: CampusFootprint) {
 const shape=new T.Shape();
 outline.forEach(([x,z],index)=>{
  if(index===0)shape.moveTo(x,-z);
  else shape.lineTo(x,-z);
 });
 shape.closePath();
 return shape;
}

export function campusSurface(outline: CampusFootprint, y: number) {
 return new T.ShapeGeometry(campusShape(outline)).rotateX(-Math.PI/2).translate(0,y,0);
}

function pointAtZ([x,z]: readonly [number,number], [endX,endZ]: readonly [number,number], edgeZ:number) {
 return [x+(endX-x)*(edgeZ-z)/(endZ-z),edgeZ] as const;
}

/** The visible frontage is a continuous ribbon following the mapped bends. */
export function frontageGeometry(y: number, width: number) {
 const path=[
  pointAtZ(frontRoad[0],frontRoad[1],81),
  ...frontRoad.slice(1,-2),
  pointAtZ(frontRoad.at(-3)!,frontRoad.at(-2)!,84),
 ];
 const positions:number[]=[];
 const indices:number[]=[];
 path.forEach(([x,z],index)=>{
  const before=path[Math.max(0,index-1)],after=path[Math.min(index+1,path.length-1)];
  const tangent=new T.Vector2(after[0]-before[0],after[1]-before[1]).normalize();
  const sx=-tangent.y*width/2,sz=tangent.x*width/2;
  positions.push(x+sx,y,z+sz,x-sx,y,z-sz);
  if(index){
   const i=index*2;
   indices.push(i-2,i,i-1,i-1,i,i+1);
  }
 });
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 if(geometry.getAttribute('normal').getY(0)<0){
  for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
 }
 return geometry;
}
