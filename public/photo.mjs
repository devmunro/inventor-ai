import {demoPhotoAnalysis,validatePhotoAnalysis,PHOTO_CATEGORIES} from './photo-schema.mjs';
import {photoDrawing} from './photo-drawing.mjs';

/** Local browser state only: no storage, cookies, or telemetry. */
function initPhotoStudio(){
 const el=id=>document.getElementById(id);
 if(!el('photo-studio'))return;
 let image=null,available=false,busy=false,result=null,revision=0,zoom=1;
 const status=(message,error=false)=>{el('photo-status').textContent=message;el('photo-status').classList.toggle('error',error)};
 const controls=()=>{
  el('photo-generate').disabled=!available||!image||!el('photo-consent').checked||busy;
  for(const id of ['photo-file','photo-category','photo-reference','photo-demo','photo-clear','photo-consent'])el(id).disabled=busy;
 };
 const clearOutput=()=>{result=null;el('photo-output').hidden=true;el('photo-blueprint').removeAttribute('src');el('photo-dialog-image').removeAttribute('src');if(el('photo-dialog').open)el('photo-dialog').close();el('photo-parts').replaceChildren();el('photo-links').replaceChildren();el('photo-checks').replaceChildren()};
 const make=(tag,text,cls)=>{const elem=document.createElement(tag);if(text)elem.textContent=text;if(cls)elem.className=cls;return elem};
 function render(raw,source,referenceMm=null){
  const analysis=validatePhotoAnalysis(raw);clearOutput();
  if(analysis.status!=='supported'){status(analysis.summary,true);return}
  const svg=photoDrawing(analysis,{source,referenceMm});
  result={analysis,source,referenceMm,svg};
  el('photo-source').textContent=source==='gemini'?'GEMINI / PHOTO CONCEPT':'ILLUSTRATIVE SAMPLE / NO PHOTO ANALYSIS';
  el('photo-title').textContent=analysis.title;el('photo-summary').textContent=analysis.summary;
  el('photo-blueprint').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  el('photo-part-count').textContent=analysis.parts.length+' COMPONENT REGIONS';
  analysis.parts.forEach((p,i)=>{
   const card=make('article','','photo-part'),header=make('header');
   header.append(make('span','P'+String(i+1).padStart(2,'0'),'tiny-label'),make('span',p.certainty.toUpperCase(),'photo-badge '+(p.certainty==='inferred'?'inferred':'')));
   card.append(header,make('h4',p.name),make('p','Role: '+p.role),make('p','Material hypothesis: '+p.material),make('p','Evidence: '+p.evidence),make('p','Image-relative bounds: '+[p.x,p.y,p.w,p.h].join(' / ')+' (0–1000)'));
   el('photo-parts').append(card);
  });
  for(const [id,items] of [['photo-links',analysis.relationships],['photo-checks',analysis.verification]])el(id).replaceChildren(...items.map(s=>make('li',s)));
  el('photo-output').hidden=false;status(source==='gemini'?'Gemini analysis received and validated. Review all hypotheses manually.':'Offline sample displayed. No photo was analysed or uploaded.');
 }
 async function preparePhoto(file){
  if(file.size>10_000_000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose one JPEG, PNG or WebP file under 10 MB.');
  const bitmap=await createImageBitmap(file);
  try{
   if(bitmap.width<10||bitmap.height<10||bitmap.width*bitmap.height>40_000_000)throw Error('Photo dimensions are unsupported.');
   const scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
   const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
   const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
   let data=canvas.toDataURL('image/jpeg',.88);
   if(data.length>2_650_000)data=canvas.toDataURL('image/jpeg',.65);
   if(!data.startsWith('data:image/jpeg;base64,')||data.length>2_650_000)throw Error('The re-encoded photo exceeds the 2 MB request limit.');
   return {mime:'image/jpeg',base64:data.split(',')[1],preview:data};
  }finally{bitmap.close()}
 }
 el('photo-file').addEventListener('change',async()=>{
  const ticket=++revision,file=el('photo-file').files[0];image=null;clearOutput();el('photo-consent').checked=false;
  el('photo-preview').hidden=true;el('photo-preview').removeAttribute('src');controls();
  if(!file){el('photo-filename').textContent='Choose one plain object with a clear view.';return}
  status('Preparing photo locally…');
  try{const prepared=await preparePhoto(file);if(ticket!==revision)return;image=prepared;el('photo-preview').src=image.preview;el('photo-preview').hidden=false;el('photo-filename').textContent=file.name.slice(0,150)+' · re-encoded locally; metadata stripped';status(available?'Ready. Select the category and consent before analysing.':'Photo preview ready. Gemini is not configured; sample mode remains available.')}
  catch(e){if(ticket!==revision)return;el('photo-file').value='';el('photo-filename').textContent='Choose a valid object photograph.';status(e.message,true)}
  finally{controls()}
 });
 el('photo-consent').addEventListener('change',controls);
 el('photo-demo').addEventListener('click',()=>render(demoPhotoAnalysis(),'sample'));
 el('photo-clear').addEventListener('click',()=>{
  revision++;image=null;el('photo-file').value='';el('photo-preview').removeAttribute('src');el('photo-preview').hidden=true;el('photo-consent').checked=false;el('photo-reference').value='';el('photo-filename').textContent='Choose one plain object with a clear view.';clearOutput();status('Photo and analysis cleared from this page.');controls();
 });
 el('photo-generate').addEventListener('click',async()=>{
  if(!available||!image||!el('photo-consent').checked||busy)return;
  const category=el('photo-category').value,ref=el('photo-reference').value.trim(),referenceMm=ref===''?null:Number(ref);
  if(!PHOTO_CATEGORIES.includes(category)||referenceMm!==null&&(!Number.isFinite(referenceMm)||referenceMm<1||referenceMm>2000)){status('Choose a valid object and reference length.',true);return}
  busy=true;controls();clearOutput();status('Analysing your selected photo with Gemini…');
  try{
   const req={mime:image.mime,base64:image.base64,category,referenceMm,consent:true};
   const resp=await fetch(new URL('./api/photo',location.href),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req),signal:AbortSignal.timeout(50_000)});
   const data=await resp.json();if(!resp.ok||data.source!=='gemini')throw Error(data.error||'Gemini analysis failed.');
   render(data.analysis,'gemini',data.referenceMm);
  }catch(e){status(e.message||'Gemini analysis failed. Try again after reviewing the configuration.',true)}
  finally{busy=false;el('photo-consent').checked=false;controls()}
 });
 function savePhotoFile(name,contents,mime){
  const url=URL.createObjectURL(new Blob([contents],{type:mime})),a=make('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const updateZoom=()=>{el('photo-dialog-image').className='zoom-'+zoom;el('photo-zoom-out').disabled=zoom<=1;el('photo-zoom-in').disabled=zoom>=4};
 el('photo-expand').addEventListener('click',()=>{if(!result)return;el('photo-dialog-image').src=el('photo-blueprint').src;zoom=1;updateZoom();el('photo-dialog').showModal()});
 el('photo-dialog-close').addEventListener('click',()=>el('photo-dialog').close());
 el('photo-zoom-out').addEventListener('click',()=>{zoom=Math.max(1,zoom-1);updateZoom()});
 el('photo-zoom-in').addEventListener('click',()=>{zoom=Math.min(4,zoom+1);updateZoom()});
 el('photo-svg').addEventListener('click',()=>{if(result)savePhotoFile('inventor-photo-concept.svg',result.svg,'image/svg+xml')});
 el('photo-json').addEventListener('click',()=>{if(result)savePhotoFile('inventor-photo-analysis.json',JSON.stringify({version:1,source:result.source,referenceMm:result.referenceMm,analysis:result.analysis,notice:'Concept only; no image, measured geometry or fabrication instructions included.'},null,2),'application/json')});
 if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&location.protocol.startsWith('http')){
  fetch(new URL('./api/status',location.href)).then(r=>r.json()).then(data=>{available=data.gemini===true;el('photoProvider').textContent=available?'GEMINI READY':'OFFLINE SAMPLE';controls()}).catch(()=>{});
 }
 controls();render(demoPhotoAnalysis(),'sample');
}
initPhotoStudio();
