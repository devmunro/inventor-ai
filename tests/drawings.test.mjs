import test from 'node:test';
import assert from 'node:assert/strict';
import {baseSpec,partsOf,boundsOf,TEMPLATES} from '../src/domain.mjs';
import {drawingDetails,conceptDossier,componentDossier} from '../src/drawings.mjs';
for(const template of Object.keys(TEMPLATES)) test(`${template} drawing dossier matches trusted component geometry`,()=>{
 const spec=baseSpec(template),parts=partsOf(spec),d=drawingDetails(spec),svg=conceptDossier(spec);
 assert.deepEqual(d.bounds,boundsOf(parts));assert.equal(d.cutList.length,parts.length);
 for(const p of parts){const row=d.cutList.find(r=>r.id===p.id);assert.deepEqual(row.origin,[p.x,p.y,p.z]);assert.deepEqual(row.dimensions,[p.sx,p.sy,p.sz]);assert.equal(row.quantity,1);assert(svg.includes(p.name));assert(componentDossier(spec,p.id).includes('Assembly datum offset'));}
 assert.equal(d.totalVolumeCm3,parts.reduce((sum,p)=>sum+p.sx*p.sy*p.sz/1000,0));
 assert(svg.includes('SECTION A–A'));assert(svg.includes('section-hatch'));assert(svg.endsWith('</g></svg>'));
 assert(!/NaN|Infinity|undefined/.test(svg));assert(svg.includes('not an assigned tolerance'));
});
test('organiser cavity and divider offsets remain consistent with geometry',()=>{
 const s={...baseSpec(),width:240,depth:130,height:60,thickness:4,dividers:3},d=drawingDetails(s);
 assert.equal(d.cavity.width,232);assert.equal(d.cavity.depth,122);assert.equal(d.cavity.height,56);
 assert.equal(d.cavity.clearCompartment,55);assert.deepEqual(d.cutList.filter(r=>r.name.startsWith('Divider')).map(r=>r.origin[0]),[59,118,177]);
 assert(d.section.some(p=>p.id==='P06'));assert(!d.section.some(p=>p.id==='P02'));assert(!d.section.some(p=>p.id==='P05'));
});
test('display dossier has no cavity and section includes support/deck',()=>{let d=drawingDetails(baseSpec('display'));assert.equal(d.cavity,null);assert.equal(d.section.length,3);});
test('unknown component and malformed dimensions are rejected',()=>{assert.throws(()=>componentDossier(baseSpec(),'P99'));assert.throws(()=>conceptDossier({...baseSpec(),depth:0}));});
test('largest valid model produces a complete finite drawing',()=>{const s={...baseSpec(),width:280,depth:220,height:100,thickness:8,dividers:4};const svg=conceptDossier(s);assert(svg.includes('P09'));assert(!/NaN|Infinity|undefined/.test(svg));assert(svg.includes('Not to scale'));});
