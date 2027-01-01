/** Creates an offline demo HTML file: no module fetch, local server or network. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root),'utf8');
const files=['src/domain.mjs','src/brief.mjs','src/exports.mjs','src/drawings.mjs','public/views.mjs','src/photo-schema.mjs','src/photo-drawing.mjs','public/photo.mjs','public/app.mjs'];
const modules=await Promise.all(files.map(read));
const script=modules.map((s,i)=>'\n// '+files[i]+'\n'+s.replace(/^import .*?;\r?\n/gm,'').replace(/^export /gm,'')).join('\n');
if(/^\s*(import|export)\s/m.test(script))throw Error('Unexpected module syntax');
const css=await read('public/styles.css'),html=await read('public/index.html');
const result=html.replace('<link rel="stylesheet" href="./styles.css"/>','<style>\n'+css+'</style>').replace('<script type="module" src="./app.mjs"></script>',()=>'<script type="module">\n'+script+'</script>');
await mkdir(new URL('artifacts/',root),{recursive:true});
await writeFile(new URL('artifacts/Inventor-AI-Offline-Studio.html',root),result);
await writeFile(new URL('artifacts/standalone-module.mjs',root),script);
console.log('Standalone offline studio written to artifacts/Inventor-AI-Offline-Studio.html');
