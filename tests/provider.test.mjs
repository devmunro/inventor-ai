import test from 'node:test';
import assert from 'node:assert/strict';
import {createProvider,validateRequest} from '../src/provider.mjs';
import {baseSpec} from '../src/domain.mjs';
import {createApp} from '../src/server.mjs';
const req={template:'organiser',mode:'demo',idea:'Desk organiser 220 x 130 x 50 mm with 3 dividers'};
test('offline demo is deterministic and parses explicit dimensions', async()=>{
 const p=createProvider(), a=await p.propose(req);assert.equal(a.source,'demo');assert.equal(a.spec.width,220);assert.equal(a.spec.dividers,3);assert.deepEqual(a,await p.propose(req));});
test('blocked intent, unsupported parameters and dimensions rejected',async()=>{
 assert.throws(()=>validateRequest({...req,idea:'weapon'}));assert.throws(()=>validateRequest({...req,template:'other'}));await assert.rejects(createProvider().propose({...req,idea:'999 x 100 x 50 mm'}));});
test('local AI endpoint is fixed loopback only',()=>{assert.throws(()=>createProvider({endpoint:'https://example.com'}));assert.throws(()=>createProvider({endpoint:'http://localhost@elsewhere.test'}));});
test('local AI response schema and template enforced', async()=>{
 let called=false;const fetcher=async(url,opt)=>{called=true;assert.equal(url.toString(),'http://127.0.0.1:11434/api/chat');assert(JSON.parse(opt.body).format.additionalProperties===false);return new Response(JSON.stringify({message:{content:JSON.stringify(baseSpec())}}));};
 const p=createProvider({model:'local-test',fetcher});assert.equal((await p.propose({...req,mode:'local-ai'})).source,'local-ai');assert(called);
 const bad=createProvider({model:'local-test',fetcher:async()=>new Response(JSON.stringify({message:{content:JSON.stringify(baseSpec('tray'))}}))});await assert.rejects(bad.propose({...req,mode:'local-ai'}));
});
test('local AI never silently falls back',async()=>{await assert.rejects(createProvider({model:''}).propose({...req,mode:'local-ai'}));});
test('HTTP API validates requests and cross-origin guard',async(t)=>{
 const app=createApp(createProvider({model:''}));await new Promise(ok=>app.listen(0,'127.0.0.1',ok));t.after(()=>app.close());const u='http://127.0.0.1:'+app.address().port;
 let r=await fetch(u+'/api/status');assert.deepEqual(await r.json(),{localAI:false,gemini:false});
 r=await fetch(u+'/api/propose',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req)});assert.equal(r.status,200);assert.equal((await r.json()).source,'demo');assert.equal(r.headers.get('x-content-type-options'),'nosniff');
 r=await fetch(u+'/api/propose',{method:'POST',headers:{'Content-Type':'application/json','Origin':'http://foreign.example'},body:JSON.stringify(req)});assert.equal(r.status,403);
});
