import { mkdir, copyFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root=new URL('../',import.meta.url);const dist=new URL('dist/',root);
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});
for(const file of ['index.html','styles.css','app.mjs','views.mjs','photo.mjs'])await copyFile(new URL('public/'+file,root),new URL(file,dist));
for(const file of ['domain.mjs','exports.mjs','brief.mjs','drawings.mjs','photo-schema.mjs','photo-drawing.mjs'])await copyFile(new URL('src/'+file,root),new URL(file,dist));
console.log('Built offline static studio: '+fileURLToPath(dist));
