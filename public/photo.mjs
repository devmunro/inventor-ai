import {demoPhotoAnalysis,validatePhotoAnalysis,PHOTO_CATEGORIES} from './photo-schema.mjs';
import {photoDrawing} from './photo-drawing.mjs';

/** Local browser state only: no storage, cookies, or telemetry. */
function initPhotoStudio(){
 const el=id=>document.getElementById(id);
 if(!el('photo-studio'))return;
 let image=null,available=false,busy=false,result=null,revision=0,zoom=1;
 const mobile=matchMedia('(max-width:760px)');
 const setSource=open=>{el('photo-source-panel').hidden=!open;el('photo-source-toggle').setAttribute('aria-expanded',String(open));document.querySelector('.photo-workspace').classList.toggle('source-open',open);if(open&&mobile.matches)setDetails(false)};
 const setDetails=open=>{el('photo-details-panel').hidden=!open;el('photo-details-toggle').setAttribute('aria-expanded',String(open));if(open&&mobile.matches)setSource(false)};
 const displayDrawing=()=>{if(result)el('photo-blueprint').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(mobile.matches?result.portrait:result.svg)};
 const resultControls=()=>{for(const id of ['photo-details-toggle','photo-expand','photo-export-toggle'])el(id).disabled=!result};
 const status=(message,error=false)=>{el('photo-status').textContent=message;el('photo-status').classList.toggle('error',error)};
 const controls=()=>{
  el('photo-generate').disabled=!available||!image||!el('photo-consent').checked||busy;
  for(const id of ['photo-file','photo-category','photo-reference','photo-demo','photo-clear'])el(id).disabled=busy;el('photo-consent').disabled=busy||!available;
 };
 const clearOutput=()=>{result=null;el('photo-output').hidden=true;el('photo-empty').hidden=false;el('photo-title').textContent='Untitled drawing';el('photo-source').textContent='Photo workspace';el('photo-blueprint').removeAttribute('src');el('photo-dialog-image').removeAttribute('src');if(el('photo-dialog').open)el('photo-dialog').close();if(el('photo-export-dialog').open)el('photo-export-dialog').close();setDetails(false);resultControls();el('photo-parts').replaceChildren();el('photo-links').replaceChildren();el('photo-checks').replaceChildren()};
 const make=(tag,text,cls)=>{const elem=document.createElement(tag);if(text)elem.textContent=text;if(cls)elem.className=cls;return elem};
 function render(raw,source,referenceMm=null){
  const analysis=validatePhotoAnalysis(raw);clearOutput();
  if(analysis.status!=='supported'){status(analysis.summary,true);return}
  const svg=photoDrawing(analysis,{source,referenceMm});
  result={analysis,source,referenceMm,svg,portrait:photoDrawing(analysis,{source,referenceMm,layout:'portrait'})};
  el('photo-source').textContent=source==='gemini'?'Gemini analysis':'Illustrative sample';
  el('photo-title').textContent=analysis.title;el('photo-summary').textContent=analysis.summary;
  displayDrawing();
  el('photo-part-count').textContent=analysis.parts.length;
  analysis.parts.forEach((p,i)=>{
   const card=make('article','','photo-part'),header=make('header');
   header.append(make('span','P'+String(i+1).padStart(2,'0'),'tiny-label'),make('span',p.certainty.toUpperCase(),'photo-badge '+(p.certainty==='inferred'?'inferred':'')));
   card.append(header,make('h4',p.name),make('p','Role: '+p.role),make('p','Material hypothesis: '+p.material),make('p','Evidence: '+p.evidence),make('p','Image-relative bounds: '+[p.x,p.y,p.w,p.h].join(' / ')+' (0–1000)'));
   el('photo-parts').append(card);
  });
  for(const [id,items] of [['photo-links',analysis.relationships],['photo-checks',analysis.verification]])el(id).replaceChildren(...items.map(s=>make('li',s)));
  el('photo-output').hidden=false;el('photo-empty').hidden=true;resultControls();if(mobile.matches&&!el('photo-source-panel').hidden){setSource(false);el('photo-source-toggle').focus({preventScroll:true})}status(source==='gemini'?'Analysis ready. Verify the hypotheses manually.':'Sample drawing. No photo analysed or uploaded.');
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
  el('photo-preview').hidden=true;el('photo-preview').removeAttribute('src');el('photo-stage-preview').hidden=true;el('photo-stage-preview').removeAttribute('src');el('photo-empty-text').hidden=false;controls();
  if(!file){el('photo-filename').textContent='Simple, passive household objects only.';return}
  status('Preparing photo locally…');
  try{const prepared=await preparePhoto(file);if(ticket!==revision)return;image=prepared;el('photo-preview').src=image.preview;el('photo-preview').hidden=false;el('photo-stage-preview').src=image.preview;el('photo-stage-preview').hidden=false;el('photo-empty-text').hidden=true;el('photo-title').textContent='Source photograph';el('photo-filename').textContent=file.name.slice(0,150)+' · prepared privately';status(available?'Ready. Select the type and consent.':'Gemini is not configured. Preview only.')}
  catch(e){if(ticket!==revision)return;el('photo-file').value='';el('photo-filename').textContent='Choose a valid object photograph.';status(e.message,true)}
  finally{controls()}
 });
 el('photo-consent').addEventListener('change',controls);
 el('photo-demo').addEventListener('click',()=>render(demoPhotoAnalysis(),'sample'));
 el('photo-clear').addEventListener('click',()=>{
  revision++;image=null;el('photo-file').value='';el('photo-preview').removeAttribute('src');el('photo-preview').hidden=true;el('photo-stage-preview').removeAttribute('src');el('photo-stage-preview').hidden=true;el('photo-empty-text').hidden=false;el('photo-consent').checked=false;el('photo-reference').value='';el('photo-filename').textContent='Simple, passive household objects only.';clearOutput();status('Photo cleared.');controls();
 });
 el('photo-generate').addEventListener('click',async()=>{
  if(!available||!image||!el('photo-consent').checked||busy)return;
  const category=el('photo-category').value,ref=el('photo-reference').value.trim(),referenceMm=ref===''?null:Number(ref);
  if(!PHOTO_CATEGORIES.includes(category)||referenceMm!==null&&(!Number.isFinite(referenceMm)||referenceMm<1||referenceMm>2000)){status('Choose a valid object and reference length.',true);return}
  busy=true;controls();clearOutput();status('Analysing photo…');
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
 el('photo-source-toggle').addEventListener('click',()=>{const open=el('photo-source-panel').hidden;setSource(open);if(open)el('photo-file').focus({preventScroll:true})});
 const closeSource=()=>{setSource(false);el('photo-source-toggle').focus({preventScroll:true})};
 const closeDetails=()=>{setDetails(false);el('photo-details-toggle').focus({preventScroll:true})};
 el('photo-source-close').addEventListener('click',closeSource);
 el('photo-details-toggle').addEventListener('click',()=>{if(result){const open=el('photo-details-panel').hidden;setDetails(open);if(open)el('photo-details-close').focus({preventScroll:true})}});
 el('photo-details-close').addEventListener('click',closeDetails);
 el('photo-export-toggle').addEventListener('click',()=>{if(result)el('photo-export-dialog').showModal()});
 el('photo-export-close').addEventListener('click',()=>el('photo-export-dialog').close());
 mobile.addEventListener('change',()=>{setDetails(false);setSource(!mobile.matches);displayDrawing()});
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||el('photo-studio').hidden||el('photo-dialog').open||el('photo-export-dialog').open)return;
  if(!el('photo-details-panel').hidden){e.preventDefault();closeDetails()}
  else if(mobile.matches&&!el('photo-source-panel').hidden){e.preventDefault();closeSource()}
 });
 const updateZoom=()=>{el('photo-dialog-image').className='zoom-'+zoom;el('photo-zoom-out').disabled=zoom<=1;el('photo-zoom-in').disabled=zoom>=4};
 el('photo-expand').addEventListener('click',()=>{if(!result)return;el('photo-dialog-image').src=el('photo-blueprint').src;zoom=1;updateZoom();el('photo-dialog').showModal()});
 el('photo-dialog-close').addEventListener('click',()=>el('photo-dialog').close());
 el('photo-zoom-out').addEventListener('click',()=>{zoom=Math.max(1,zoom-1);updateZoom()});
 el('photo-zoom-in').addEventListener('click',()=>{zoom=Math.min(4,zoom+1);updateZoom()});
 el('photo-svg').addEventListener('click',()=>{if(result)savePhotoFile('inventor-photo-concept.svg',result.svg,'image/svg+xml')});
 el('photo-json').addEventListener('click',()=>{if(result)savePhotoFile('inventor-photo-analysis.json',JSON.stringify({version:1,source:result.source,referenceMm:result.referenceMm,analysis:result.analysis,notice:'Concept only; no image, measured geometry or fabrication instructions included.'},null,2),'application/json')});
 if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&location.protocol.startsWith('http')){
  fetch(new URL('./api/status',location.href)).then(r=>r.json()).then(data=>{available=data.gemini===true;el('photoProvider').textContent=available?'Gemini ready':'Offline sample';document.querySelector('.studio-status').classList.toggle('ready',available);controls()}).catch(()=>{});
 }
 setSource(!mobile.matches);controls();render(demoPhotoAnalysis(),'sample');
}
initPhotoStudio();
