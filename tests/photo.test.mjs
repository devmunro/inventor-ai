import test from 'node:test';
import assert from 'node:assert/strict';
import {photoSchema,validatePhotoRequest,validatePhotoAnalysis,demoPhotoAnalysis} from '../src/photo-schema.mjs';
import {createGeminiProvider} from '../src/gemini.mjs';
import {photoDrawing} from '../src/photo-drawing.mjs';
import {createProvider} from '../src/provider.mjs';
import {createApp} from '../src/server.mjs';

const sample=demoPhotoAnalysis();
const req={category:'desk organiser',mime:'image/png',base64:Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0]).toString('base64'),referenceMm:120,consent:true};
const responseFor=a=>new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(a)}]}}]}));
test('photo request requires explicit consent, category, bounded image bytes and honest optional reference',()=>{
 assert.equal(validatePhotoRequest(req).mime,'image/png');
 assert.throws(()=>validatePhotoRequest({...req,consent:false}));
 assert.throws(()=>validatePhotoRequest({...req,category:'weapon'}));
 assert.throws(()=>validatePhotoRequest({...req,mime:'image/jpeg'}));
 assert.throws(()=>validatePhotoRequest({...req,referenceMm:-1}));
 assert.throws(()=>validatePhotoRequest({...req,base64:'a'.repeat(2_700_000)}));
 assert.throws(()=>validatePhotoRequest({...req,base64:'invalid###'}));
});
test('analysis strictly validates bounded relative boxes, text lengths, certainty and unsupported objects',()=>{
 assert.equal(sample.parts.length,7);
 assert.ok(sample.parts.some(p=>p.certainty==='inferred'));
 const bad=structuredClone(sample);bad.parts[0].x=999;assert.throws(()=>validatePhotoAnalysis(bad));
 const extra=structuredClone(sample);extra.hiddenGeometry='bad';assert.throws(()=>validatePhotoAnalysis(extra));
 assert.throws(()=>validatePhotoAnalysis({...sample,title:'Weapon firing mechanism'}));
 assert.deepEqual(validatePhotoAnalysis({...sample,status:'unsupported'}).parts,[]);
});
test('Gemini sends only the selected compressed image and category to fixed HTTPS endpoint with key in header',async()=>{
 let calls=0;
 const provider=createGeminiProvider({key:'test-key-not-real',model:'gemini-helium',now:()=>1,fetcher:async(url,opt)=>{
  calls++;assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-helium:generateContent');
  assert.equal(opt.headers['x-goog-api-key'],'test-key-not-real');assert.equal(opt.redirect,'error');assert.ok(opt.signal);
  const body=JSON.parse(opt.body);assert.deepEqual(body.generationConfig.responseJsonSchema,photoSchema);assert.equal(body.generationConfig.responseMimeType,'application/json');assert.equal(body.contents[0].parts[1].inline_data.data,req.base64);assert(!opt.body.includes('test-key-not-real'));assert(!opt.body.includes('120 mm'));
  return responseFor(sample);
 }});
 const result=await provider.analyse(req);assert.equal(result.source,'gemini');assert.equal(result.referenceMm,120);assert.equal(calls,1);
 await assert.rejects(provider.analyse(req),/15 seconds/);assert.equal(calls,1);
});
test('unconfigured, invalid, refused, interrupted and category-mismatch results fail closed',async()=>{
 const disabled=createGeminiProvider({key:'',fetcher:()=>{throw Error('must not call')}});assert.equal(disabled.available,false);await assert.rejects(disabled.analyse(req));
 const bad=createGeminiProvider({key:'x',model:'../../etc',fetcher:()=>{throw Error('must not call')}});assert.equal(bad.available,false);
 const refusal=createGeminiProvider({key:'x',fetcher:async()=>responseFor({...sample,status:'unsupported'})});assert.equal((await refusal.analyse(req)).analysis.status,'unsupported');
 const mismatch=createGeminiProvider({key:'x',fetcher:async()=>responseFor({...sample,category:'bookend'})});await assert.rejects(mismatch.analyse(req));
 const blocked=createGeminiProvider({key:'x',fetcher:async()=>new Response(JSON.stringify({candidates:[{finishReason:'SAFETY'}]}))});await assert.rejects(blocked.analyse(req));
 const network=createGeminiProvider({key:'x',fetcher:async()=>new Response('',{status:429})});await assert.rejects(network.analyse(req));
});
test('blueprint sheet uses an engineering grid, original concept geometry and safe escaped labels',()=>{
 const value=structuredClone(sample);value.title='<script>example</script>';
 const svg=photoDrawing(value,{source:'sample',referenceMm:120});
 assert(svg.includes('photoGridSmall'));assert(svg.includes('SCALE: NTS'));assert(svg.includes('ILLUSTRATIVE SAMPLE'));assert(svg.includes('120 mm (uncalibrated)'));assert(svg.includes('stroke-dasharray'));assert(!svg.includes('<script>'));assert(!svg.includes('image/png'));
});
test('HTTP photo endpoint blocks cross-origin/missing-origin and missing consent; key not exposed',async(t)=>{
 const gemini=createGeminiProvider({key:'mock-only',fetcher:async()=>responseFor(sample)});
 const app=createApp(createProvider({model:''}),gemini);await new Promise(ok=>app.listen(0,'127.0.0.1',ok));t.after(()=>app.close());
 const origin='http://127.0.0.1:'+app.address().port;
 const headers={'Content-Type':'application/json','Origin':origin};
 let r=await fetch(origin+'/api/status');const status=await r.json();assert.equal(status.gemini,true);assert(!JSON.stringify(status).includes('mock-only'));
 r=await fetch(origin+'/api/photo',{method:'POST',headers:{'Content-Type':'application/json','Origin':'https://foreign.example'},body:JSON.stringify(req)});assert.equal(r.status,403);
 r=await fetch(origin+'/api/photo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req)});assert.equal(r.status,403);
 r=await fetch(origin+'/api/photo',{method:'POST',headers,body:JSON.stringify({...req,consent:false})});assert.equal(r.status,400);
 r=await fetch(origin+'/api/photo',{method:'POST',headers,body:JSON.stringify(req)});assert.equal(r.status,200);assert.equal((await r.json()).source,'gemini');assert.equal(r.headers.get('cache-control'),'no-store');
 for(const name of ['photo.mjs','photo-schema.mjs','photo-drawing.mjs']){r=await fetch(origin+'/'+name);assert.equal(r.status,200)}
 r=await fetch(origin+'/gemini.mjs');assert.equal(r.status,404);
});

test('portrait mobile drawing shares validated data, all component IDs and relative-only title block',()=>{
 const svg=photoDrawing(sample,{layout:'portrait',source:'sample'});
 assert.match(svg,/viewBox="0 0 680 1117"/);assert(svg.includes('SCALE: NTS'));assert(svg.includes('Relative image units'));
 for(let i=1;i<=sample.parts.length;i++)assert(svg.includes('P'+String(i).padStart(2,'0')));
 assert(svg.includes('ILLUSTRATIVE SAMPLE'));assert(svg.includes('stroke-dasharray'));
});
