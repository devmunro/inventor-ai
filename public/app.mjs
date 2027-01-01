import {TEMPLATES,LIMITS,baseSpec,validateSpec,partsOf,verifyGeometry,boundsOf} from './domain.mjs';
import {stlPart,objAssembly,dxfDrawing,svgDrawing} from './exports.mjs';
import {renderIso,renderOrthographic} from './views.mjs';
import {validateRequest,demoProposal} from './brief.mjs';
import {drawingDetails,conceptDossier,componentDossier} from './drawings.mjs';
const $=id=>document.getElementById(id);
const storage='inventor-ai-concept-v1';
let spec=baseSpec(),view='iso',selected='P01',explosion=32,labels=true;
try{const value=localStorage.getItem(storage);if(value)spec=validateSpec(JSON.parse(value));}catch{}
let validInput=true;
const setValidInput=(valid,error='')=>{validInput=valid;$('validationMessage').textContent=error;document.querySelectorAll('[data-export]').forEach(b=>b.disabled=!valid);};
const fieldLabels={width:'Width',depth:'Depth',height:'Height',thickness:'Wall thickness',dividers:'Dividers'};
const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8 12 3l9 5v9l-9 5-9-5V8zm0 0 9 5 9-5m-9 5v9" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
function node(tag,options={}){const e=document.createElement(tag);if(options.cls)e.className=options.cls;if(options.text)e.textContent=options.text;return e;}
function status(text,error=false){$('generationStatus').textContent=text;$('generationStatus').classList.toggle('error',error)}
function renderTemplates(){
 $('templates').replaceChildren();
 for(const [key,data] of Object.entries(TEMPLATES)){
  const b=node('button',{cls:'template-button'+(spec.template===key?' active':'')});b.type='button';b.setAttribute('aria-pressed',String(spec.template===key));b.innerHTML=icon;b.append(node('span',{text:data.label}));b.addEventListener('click',()=>changeTemplate(key));$('templates').append(b);
 }
 if (!$('templatePicker').options.length){
  for(const [key,data] of Object.entries(TEMPLATES)){const opt=node('option',{text:data.label});opt.value=key;$('templatePicker').append(opt);}
  $('templatePicker').addEventListener('change',()=>changeTemplate($('templatePicker').value));
 }
 $('templatePicker').value=spec.template;
}
function renderFields(){
 $('dimensionFields').replaceChildren();
 for(const [key,[min,max]] of Object.entries(LIMITS)){
  const c=node('div',{cls:'field'}),l=node('label',{text:fieldLabels[key]});l.htmlFor=key;
  const w=node('div',{cls:'input-wrap'}),n=node('input');n.id=key;n.type='number';n.step='1';n.min=min;n.max=max;n.value=spec[key];n.disabled=key==='dividers'&&spec.template!=='organiser';
  n.addEventListener('input',()=>{
   const candidate={template:spec.template,...Object.fromEntries(Object.keys(LIMITS).map(k=>[k,$(k).valueAsNumber]))};
   try{spec=validateSpec(candidate);setValidInput(true);document.querySelectorAll('#dimensionFields input').forEach(x=>x.removeAttribute('aria-invalid'));renderModel();save();}
   catch(e){setValidInput(false,e.message+' Showing the last valid geometry. Exports paused.');n.setAttribute('aria-invalid','true');}
  });w.append(n,node('span',{text:key==='dividers'?'pcs':'mm'}));c.append(l,w);$('dimensionFields').append(c);
 }
}
function save(){try{localStorage.setItem(storage,JSON.stringify(spec));$('saved').textContent='● Local draft saved';}catch{$('saved').textContent='● Unsaved session';}}
function renderModel(){
 const ps=partsOf(spec),b=boundsOf(ps);
 if(!ps.some(p=>p.id===selected))selected=ps[0].id;
 $('projectName').textContent=TEMPLATES[spec.template].label;$('canvasTitle').textContent=TEMPLATES[spec.template].label;
 $('canvasMeta').textContent=ps.length+' components · '+(view==='iso'?'Parametric assembly':'Orthographic view')+' · mm';
 $('overallSize').textContent=[b.width,b.depth,b.height].join(' × ')+' mm';$('geometryStatus').textContent=verifyGeometry(ps)?'✓ Valid geometry':'Check failed';$('partCount').textContent=ps.length;
 $('drawing').replaceChildren();$('drawing').setAttribute('aria-label',view==='iso'?'Isometric exploded concept drawing':view+' orthographic projected outlines');
 if(view==='iso')renderIso($('drawing'),ps,selected,explosion,labels);else renderOrthographic($('drawing'),ps,view,selected,labels);
 $('viewLabel').textContent=view==='iso'?'ISOMETRIC · CONCEPT':view.toUpperCase()+' · ORTHOGRAPHIC';
 $('explode').disabled=view!=='iso';$('assembled').disabled=view!=='iso';$('explodeValue').textContent=explosion+'%';
 $('parts').replaceChildren();
 for(const p of ps){const b=node('button',{cls:'part-row'+(p.id===selected?' active':'')});b.type='button';b.setAttribute('aria-pressed',String(p.id===selected));
  const sw=node('span',{cls:'part-swatch'}),info=node('span',{cls:'part-info'});info.append(node('strong',{text:p.name}),node('small',{text:[p.sx,p.sy,p.sz].map(x=>+x.toFixed(2)).join(' × ')+' mm'}));b.append(sw,info,node('span',{cls:'part-code',text:p.id}));b.addEventListener('click',()=>{selected=p.id;renderModel();$('parts').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});});$('parts').append(b);
 }
 const part=ps.find(p=>p.id===selected);$('stlName').textContent=part.id+' · '+part.name;
 const detail=drawingDetails(spec),num=v=>Number(v.toFixed(3));
 $('detailName').textContent=part.id+' · '+part.name;
 $('detailDims').textContent=[part.sx,part.sy,part.sz].map(num).join(' × ')+' mm';
 $('detailOrigin').textContent=[part.x,part.y,part.z].map(num).join(' / ')+' mm';
 $('detailVolume').textContent=num(part.sx*part.sy*part.sz/1000)+' cm³';
 $('assemblyVolume').textContent=num(detail.totalVolumeCm3)+' cm³';
 $('detailCavity').textContent=detail.cavity?[detail.cavity.width,detail.cavity.depth,detail.cavity.height].map(num).join(' × ')+' mm':'Not applicable';
 $('detailTolerance').textContent=detail.tolerance.warning;
 $('detailSteps').replaceChildren(...detail.sequence.map(step=>node('li',{text:step})));
 document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});
}
function changeTemplate(key){spec=baseSpec(key);selected='P01';$('idea').value=TEMPLATES[key].description;renderTemplates();renderFields();renderModel();setValidInput(true);$('providerTag').textContent='OFFLINE DEMO';status('Template loaded. Dimensions can be edited directly.');save();}
function download(name,contents,mime='text/plain'){const blob=new Blob([contents],{type:mime});const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('view-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b){view=b.dataset.view;renderModel();}});
$('explode').addEventListener('input',()=>{explosion=Number($('explode').value);renderModel()});
$('assembled').addEventListener('click',()=>{explosion=0;$('explode').value='0';renderModel();});
$('labels').addEventListener('click',()=>{labels=!labels;$('labels').setAttribute('aria-pressed',String(labels));renderModel();});
$('generate').addEventListener('click',async()=>{
 const button=$('generate');button.disabled=true;status('Generating dimensions…');
 try{
  const request=validateRequest({template:spec.template,mode:$('mode').value,idea:$('idea').value});
  let payload;
  if(request.mode==='demo') payload={spec:demoProposal(request),source:'demo'};
  else {
   const res=await fetch(new URL('./api/propose',import.meta.url),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)});
   payload=await res.json();if(!res.ok)throw Error(payload.error||'Generation failed');
  }
  spec=validateSpec(payload.spec);selected='P01';$('providerTag').textContent=payload.source==='local-ai'?'LOCAL AI':'OFFLINE DEMO';renderFields();renderModel();setValidInput(true);save();
  status(payload.source==='local-ai'?'Local AI dimensions validated. Review before exporting.':'Offline template generated. No AI model was called.');
 }catch(e){status(e.message,true)}finally{button.disabled=false}
});
$('reset').addEventListener('click',()=>{changeTemplate('organiser');view='iso';explosion=32;$('explode').value='32';renderModel();});
$('export-jump').addEventListener('click',()=>$('exports').scrollIntoView({block:'start'}));
$('nav-project').addEventListener('click',()=>$('workspace').scrollIntoView({block:'start'}));
$('nav-library').addEventListener('click',()=>{$('templatePicker').scrollIntoView({block:'center'});$('templatePicker').focus();});
$('nav-settings').addEventListener('click',()=>$('parameters').scrollIntoView({block:'start'}));
document.querySelectorAll('[data-export]').forEach(b=>b.addEventListener('click',()=>{
 const ps=partsOf(spec),projection=view==='iso'?'top':view,file=spec.template;
 if(!validInput||!verifyGeometry(ps)){status('The model geometry could not be verified.',true);return;}
 if(b.dataset.export==='dossier')download(file+'-dossier.svg',conceptDossier(spec),'image/svg+xml');
 if(b.dataset.export==='part-detail')download(file+'-'+selected+'-detail.svg',componentDossier(spec,selected),'image/svg+xml');
 if(b.dataset.export==='svg')download(file+'-'+projection+'.svg',svgDrawing(spec,projection),'image/svg+xml');
 if(b.dataset.export==='dxf')download(file+'-'+projection+'.dxf',dxfDrawing(spec,projection),'application/dxf');
 if(b.dataset.export==='stl')download(file+'-'+selected+'.stl',stlPart(spec,selected),'model/stl');
 if(b.dataset.export==='obj')download(file+'-assembly.obj',objAssembly(spec),'model/obj');
 if(b.dataset.export==='csv'){const rows=['Part ID,Component,Width (mm),Depth (mm),Height (mm),Quantity',...ps.map(p=>[p.id,p.name,p.sx,p.sy,p.sz,1].map(v=>String(v)).join(','))];download(file+'-bill-of-materials.csv',rows.join('\n')+'\n','text/csv');}
 if(b.dataset.export==='json')download(file+'-project.json',JSON.stringify({version:2,units:'mm',spec,parts:ps,details:drawingDetails(spec),notice:'Concept only; no fabrication guarantees.'},null,2),'application/json');
}));
renderTemplates();renderFields();renderModel();save();
if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
 fetch(new URL('./api/status',import.meta.url)).then(r=>r.json()).then(o=>{$('mode').querySelector('[value="local-ai"]').disabled=!o.localAI;}).catch(()=>{});
}

import './photo.mjs';

// Workspaces are mutually exclusive, preserving their local state while switching.
function showWorkspace(mode){
 const photo=mode==='photo';
 $('photo-studio').hidden=!photo;$('parametric-workspace').hidden=photo;
 $('mode-photo').setAttribute('aria-pressed',String(photo));$('mode-template').setAttribute('aria-pressed',String(!photo));
 document.body.dataset.workspace=photo?'photo':'template';window.scrollTo({top:0,behavior:'instant'});
}
$('mode-photo').addEventListener('click',()=>showWorkspace('photo'));
$('mode-template').addEventListener('click',()=>showWorkspace('template'));
