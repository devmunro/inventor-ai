import test from 'node:test';
import assert from 'node:assert/strict';
import {baseSpec, validateSpec, partsOf, verifyGeometry, boundsOf, TEMPLATES} from '../src/domain.mjs';
import {meshPart, stlPart, objAssembly, dxfDrawing, svgDrawing} from '../src/exports.mjs';
for(const template of Object.keys(TEMPLATES)) test(template+' geometry valid',()=>{
  const spec=baseSpec(template),parts=partsOf(spec);
  assert(verifyGeometry(parts)); assert.equal(boundsOf(parts).width,spec.width);
  assert.equal(boundsOf(parts).height,spec.height+(template==='enclosure'?spec.thickness:0));
  assert.equal(boundsOf(parts).depth,spec.depth);
  for(const p of parts){
    const tris=meshPart(p); assert.equal(tris.length,12); assert(tris.every(x=>Math.abs(Math.hypot(...x.normal)-1)<1e-10));
    const edges=new Map(); for(const tri of tris)for(let i=0;i<3;i++){const key=[tri.points[i].join(','),tri.points[(i+1)%3].join(',')].sort().join('|');edges.set(key,(edges.get(key)||0)+1);}
    assert([...edges.values()].every(x=>x===2));
    const volume=tris.reduce((sum,{points:[a,b,c]})=>sum+(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6,0);
    assert(Math.abs(volume-p.sx*p.sy*p.sz)<1e-7);
  }
});
test('strict dimensions and object types',()=>{for(const value of [NaN,Infinity,'200',200.5,-1,999])assert.throws(()=>validateSpec({...baseSpec(),width:value}));assert.throws(()=>validateSpec({...baseSpec(),template:'unsupported'}));assert.throws(()=>validateSpec({...baseSpec(),code:'arbitrary'}));assert.throws(()=>validateSpec({...baseSpec(),width:60,dividers:4}));});
test('exports are explicit and complete',()=>{const s=baseSpec();assert.equal((stlPart(s,'P01').match(/facet normal/g)||[]).length,12);assert.throws(()=>stlPart(s,'P99'));assert(objAssembly(s).includes('o P07'));assert(dxfDrawing(s).endsWith('EOF\n'));assert(svgDrawing(s,'side').includes('CONCEPT ONLY'));});
test('all accepted dimensions sampled for overlap',()=>{for(const template of Object.keys(TEMPLATES))for(const width of [60,100,280])for(const depth of [50,120,220])for(const height of [18,50,100])for(const thickness of [3,5,8])for(const dividers of template==='organiser'?[0,2,4]:[0]){const spec={template,width,depth,height,thickness,dividers};try{validateSpec(spec)}catch{continue}assert(verifyGeometry(partsOf(spec)));}});
