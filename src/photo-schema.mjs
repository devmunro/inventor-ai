/** Conservative, photo-based conceptual analysis. Coordinates are image-relative (0..1000). */
import {ValidationError} from './domain.mjs';
export const PHOTO_CATEGORIES=['desk organiser','stationery holder','phone stand','bookend','storage tray','passive household decor'];
export const MAX_PHOTO_BYTES=2_000_000;
const clean=(s,n)=>{if(typeof s!=='string'||!s.trim()||s.length>n||/[\u0000-\u001f]/.test(s))throw new ValidationError('Invalid analysis text.');return s.trim()};
const photoText=(n)=>({type:'string',minLength:1,maxLength:n});
export const photoSchema={
 type:'object',properties:{
  status:{type:'string',enum:['supported','unsupported']},category:{type:'string',enum:[...PHOTO_CATEGORIES,'unsupported']},
  title:photoText(80),summary:photoText(300),parts:{type:'array',maxItems:12,items:{type:'object',properties:{
   name:photoText(60),role:photoText(120),material:photoText(90),evidence:photoText(180),certainty:{type:'string',enum:['observed','inferred']},
   x:{type:'integer',minimum:0,maximum:999},y:{type:'integer',minimum:0,maximum:999},w:{type:'integer',minimum:1,maximum:1000},h:{type:'integer',minimum:1,maximum:1000}},
   required:['name','role','material','evidence','certainty','x','y','w','h']}},
  relationships:{type:'array',maxItems:8,items:photoText(150)},verification:{type:'array',maxItems:8,items:photoText(150)}
 },required:['status','category','title','summary','parts','relationships','verification']
};
const strictKeys=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export function validatePhotoRequest(raw){
 if(!strictKeys(raw,['category','mime','base64','consent','referenceMm'])||raw.consent!==true||!PHOTO_CATEGORIES.includes(raw.category))throw new ValidationError('Select a supported object and explicitly consent to the Gemini upload.');
 if(!['image/jpeg','image/png','image/webp'].includes(raw.mime)||typeof raw.base64!=='string'||raw.base64.length>Math.ceil(MAX_PHOTO_BYTES/3)*4||!/^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(raw.base64))throw new ValidationError('Use one JPEG, PNG or WebP photo up to 2 MB.');
 const bytes=Buffer.from(raw.base64,'base64');
 if(bytes.length<12||bytes.length>MAX_PHOTO_BYTES)throw new ValidationError('Photo exceeds size limits or is empty.');
 const actual=bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'image/jpeg':bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'image/png':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'image/webp':'';
 if(actual!==raw.mime)throw new ValidationError('Photo type does not match its bytes.');
 if(raw.referenceMm!==null&&(!Number.isFinite(raw.referenceMm)||raw.referenceMm<1||raw.referenceMm>2000))throw new ValidationError('Reference length must be between 1 and 2,000 mm.');
 return {category:raw.category,mime:actual,base64:bytes.toString('base64'),referenceMm:raw.referenceMm};
}
const avoid=/\b(weapon|firearm|gun|missile|grenade|explosive|bomb|detonat\w*|military|attack drone|ammunition|suppressor|blade|trigger|electrocut\w*|high voltage|medical device|pressure vessel|load bearing)\b/i;
export function validatePhotoAnalysis(raw){
 if(!strictKeys(raw,photoSchema.required)||!['supported','unsupported'].includes(raw.status))throw new ValidationError('AI analysis did not match the expected format.');
 if(raw.status==='unsupported')return {status:'unsupported',category:'unsupported',title:'Unsupported object',summary:'This tool only analyses simple passive household and desktop objects.',parts:[],relationships:[],verification:[]};
 if(!PHOTO_CATEGORIES.includes(raw.category)||!Array.isArray(raw.parts)||raw.parts.length<1||raw.parts.length>12)throw new ValidationError('No supported object analysis was returned.');
 const parts=raw.parts.map((p,i)=>{
  if(!strictKeys(p,photoSchema.properties.parts.items.required)||!['observed','inferred'].includes(p.certainty))throw new ValidationError('Invalid component record.');
  for(const k of ['x','y','w','h'])if(!Number.isInteger(p[k])||p[k]<(k==='w'||k==='h'?1:0)||p[k]>1000)throw new ValidationError('Invalid relative geometry.');
  if(p.x+p.w>1000||p.y+p.h>1000)throw new ValidationError('Component lies outside the image frame.');
  return {name:clean(p.name,60),role:clean(p.role,120),material:clean(p.material,90),evidence:clean(p.evidence,180),certainty:p.certainty,x:p.x,y:p.y,w:p.w,h:p.h};
 });
 const list=(a)=>{if(!Array.isArray(a)||a.length>8)throw new ValidationError('Invalid verification or relationship data.');return a.map(s=>clean(s,150))};
 const result={status:'supported',category:raw.category,title:clean(raw.title,80),summary:clean(raw.summary,300),parts,relationships:list(raw.relationships),verification:list(raw.verification)};
 if(avoid.test(JSON.stringify(result)))throw new ValidationError('This object is outside the supported safe categories.');
 return result;
}
export const demoPhotoAnalysis=()=>validatePhotoAnalysis({
 status:'supported',category:'desk organiser',title:'Desktop stationery tray',summary:'Illustrative sample, not an analysis of your uploaded photo. The tray has a shallow open body and visible internal dividers.',
 parts:[
 {name:'Base panel',role:'Supports the stationery',material:'Possible moulded polymer',evidence:'Broad visible floor of the tray',certainty:'observed',x:80,y:690,w:840,h:190},
 {name:'Left side wall',role:'Contains contents at the left edge',material:'Possible polymer',evidence:'Raised left perimeter',certainty:'observed',x:80,y:160,w:100,h:570},
 {name:'Right side wall',role:'Contains contents at the right edge',material:'Possible polymer',evidence:'Raised right perimeter',certainty:'observed',x:820,y:160,w:100,h:570},
 {name:'Rear rim',role:'Contains contents at the rear',material:'Possible polymer',evidence:'Raised rear edge',certainty:'observed',x:180,y:160,w:640,h:100},
 {name:'Divider A',role:'Separates the left compartment',material:'Possible polymer',evidence:'Visible internal split',certainty:'observed',x:380,y:260,w:60,h:430},
 {name:'Divider B',role:'Separates the right compartment',material:'Possible polymer',evidence:'Visible internal split',certainty:'observed',x:620,y:260,w:60,h:430},
 {name:'Front rim',role:'May retain contents at the front',material:'Unverified',evidence:'Near edge appears partly obscured',certainty:'inferred',x:180,y:660,w:640,h:85}],
 relationships:['Dividers appear to meet the base and rear rim.','The tray shell may be a single moulded part rather than separate panels.'],
 verification:['Inspect the underside and edges to determine whether shell pieces are separate.','Measure the exterior manually; do not use image-relative outlines as dimensions.']
});
