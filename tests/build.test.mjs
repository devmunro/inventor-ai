import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
test('static build includes only public assets and uses relative module paths',async()=>{
 execFileSync(process.execPath,['scripts/build.mjs']);
 const html=await readFile('dist/index.html','utf8');
 assert(html.includes('src="./app.mjs"'));
 assert(html.includes('href="./styles.css"'));
 const app=await readFile('dist/app.mjs','utf8');
 assert(app.includes('demoProposal(request)'));
 assert(!app.includes('process.env'));
 for(const name of ['index.html','app.mjs','styles.css','views.mjs','domain.mjs','exports.mjs','brief.mjs','drawings.mjs','photo.mjs','photo-schema.mjs','photo-drawing.mjs'])assert((await readFile('dist/'+name)).length>0);
});

test('editor shell includes distinct modes, drawers and export controls with no duplicate ids',async()=>{
 const html=await readFile('public/index.html','utf8');const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const id of ['mode-photo','mode-template','photo-source-panel','photo-details-panel','photo-export-dialog','photo-dialog','parametric-workspace','photo-generate','photo-blueprint','drawing','exports'])assert(ids.includes(id),id);
 assert.match(html,/id="parametric-workspace"[^>]*hidden/);assert(!html.includes('PHOTO INTELLIGENCE / NEW WORKFLOW'));for(const view of ['iso','top','front','side'])assert(html.includes('data-view="'+view+'"'),view);
});
