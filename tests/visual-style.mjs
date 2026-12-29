import assert from 'node:assert/strict';
import * as THREE from 'three';
import { facetedBlock, hollowMaterial, hollowArt, harmonizeImported } from '../dist/js/rendering/visual-style.js';
const g=facetedBlock();const p=g.attributes.position,n=g.attributes.normal;
assert(p.count===g.attributes.uv.count);
for(let i=0;i<p.count;i+=3){
 const a=new THREE.Vector3().fromBufferAttribute(p,i),b=new THREE.Vector3().fromBufferAttribute(p,i+1),c=new THREE.Vector3().fromBufferAttribute(p,i+2);
 const center=a.add(b).add(c).multiplyScalar(1/3),normal=new THREE.Vector3().fromBufferAttribute(n,i);
 assert(center.dot(normal)>0,'faceted block surface normal points outward');
}
const mat1=hollowMaterial(hollowArt.colors.teal),mat2=hollowMaterial(hollowArt.canopy[0]);
assert.equal(mat1.map,mat2.map,'hero and world share the same grain texture');
assert(mat1.flatShading&&mat2.flatShading);
assert(mat1.roughness>=.9&&mat2.roughness>=.9);
const gold=hollowMaterial(hollowArt.colors.gold,0,0,'metal');assert.equal(gold.map,null);
const imported=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xff0000,roughness:.2,metalness:1}));
harmonizeImported(imported);assert(imported.castShadow&&imported.receiveShadow);assert.equal(imported.material.color.getHex(),0xff0000);assert(imported.material.roughness>=.78&&imported.material.metalness<=.25);
console.log('PASS: outward faceted block normals, UVs, shared matte grain, consistent material finish, source import color preservation.');
