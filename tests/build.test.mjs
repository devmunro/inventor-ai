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
