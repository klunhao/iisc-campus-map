import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {realpathSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {Kit} from 'campus-map-engine/src/world3d/landmarks/kit.js';
import {strip} from 'campus-map-engine/tools/lib/publish.mjs';

// the engine's three.js: hoisted beside it by npm ci, inside it when it is a linked checkout
const deps=createRequire(realpathSync(new URL('../node_modules/campus-map-engine/package.json',import.meta.url)));
const THREE=await import(new URL('three.module.js',pathToFileURL(deps.resolve('three'))));

test('landmark meshes share corners and keep position, normal, colour and pattern',()=>{
  const k=new Kit(THREE);
  k.pattern('#8a5a3c',5);
  k.box(0,2,0,3,0,4,'#8a5a3c');
  k.poly([[0,0,9],[1,0,9],[1,1,9],[0,1,9]],'#ffffff',[0,0,0]);
  const g=k.build(new THREE.MeshBasicMaterial()).geometry,{position,normal,color,pat}=g.attributes;
  assert.equal(position.count,28);
  assert.equal(g.index.count,(12+2)*3);
  assert.deepEqual(g.boundingBox.max.toArray(),[2,9,0]);
  const want=new THREE.Color('#8a5a3c');
  for(const [got,c] of [[color.getX(0),want.r],[color.getY(0),want.g],[color.getZ(0),want.b]]) assert.ok(Math.abs(got-c)<1e-4);
  assert.equal(pat.getX(0),5); assert.equal(pat.getX(27),0);
  // every triangle faces the way its normal says
  const v=i=>new THREE.Vector3().fromBufferAttribute(position,g.index.getX(i));
  for(let i=0;i<g.index.count;i+=3) {
    const n=v(i+1).sub(v(i)).cross(v(i+2).sub(v(i))).normalize();
    assert.ok(n.dot(new THREE.Vector3().fromBufferAttribute(normal,g.index.getX(i)))>0.99);
  }
});

test('publishing drops whole-line comments and nothing else',()=>{
  assert.equal(strip("// a\nconst u='http://x'; // kept\n/* b\n * c */\nf(/* d */ 1);\n/* glsl */`x`;"),"const u='http://x'; // kept\nf(/* d */ 1);\n/* glsl */`x`;");
  assert.match(strip('/**\n * @license\n * MIT\n */\nlet a;'),/@license/);
  for(const same of ['const u=`a\n//example.org/map\n${x?`/*`:1}\n// y\n`;','const r=/[/*]/g, q=a/b;\nlet s="/*";','/* @license MIT */\nlet a;']) assert.equal(strip(same),same);
  assert.equal(strip('let a; /* one\n// two */ let b;'),'let a; /* one\n// two */ let b;');
});
