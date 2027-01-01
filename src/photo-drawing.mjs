import {validatePhotoAnalysis} from './photo-schema.mjs';

const photoEscape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const shortPhoto=(s,n=30)=>s.length>n?s.slice(0,n-1)+'…':s;
const photoPartId=i=>'P'+String(i+1).padStart(2,'0');
/** Drawing coordinates are image-relative and schematic, never measurements. */
export function photoDrawing(raw,{source='sample',referenceMm=null}={}){
 const data=validatePhotoAnalysis(raw);if(data.status!=='supported')return '';
 const draw=(x,y,content,style='fine')=>'<text x="'+x+'" y="'+y+'" class="'+style+'">'+photoEscape(content)+'</text>';
 const rects=data.parts.map((p,i)=>{
  const x=78+p.x*.48,y=155+p.y*.39,w=p.w*.48,h=p.h*.39;
  const dashed=p.certainty==='inferred'?' stroke-dasharray="7 5"':'';
  const cx=x+w/2,cy=y+h/2;
  return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" class="outline"'+dashed+'/>'+
   '<circle cx="'+cx+'" cy="'+cy+'" r="15" class="bubble"/>'+draw(cx,cy+4,photoPartId(i),'pin');
 }).join('');
 const exploded=data.parts.map((p,i)=>{
  const col=i%3,row=Math.floor(i/3),x=655+col*175,y=182+row*106;
  const w=Math.max(30,Math.min(98,p.w*.1)),h=Math.max(20,Math.min(60,p.h*.08));
  const dashed=p.certainty==='inferred'?' stroke-dasharray="6 4"':'';
  // Generic projected rectangles, not reconstructed 3D geometry.
  return '<g><path d="M'+x+' '+y+'l18 -10 '+w+' 0 -18 10z M'+x+' '+y+'v'+h+'h'+w+'v-'+h+' M'+(x+w)+' '+y+'l18 -10v'+h+'l-18 10" class="outline"'+dashed+'/>'+
   draw(x,y-18,photoPartId(i),'part-number')+draw(x,y+h+16,shortPhoto(p.name,19),'fine')+'</g>';
 }).join('');
 const column=data.parts.length>9?760:735;
 const notice=source==='gemini'?'AI PHOTO ANALYSIS · VERIFY MANUALLY':'ILLUSTRATIVE SAMPLE · NO PHOTO ANALYSED';
 const title=photoEscape(shortPhoto(data.title.toUpperCase(),70));
 const ref=referenceMm!==null&&Number.isFinite(referenceMm)?'User supplied reference: '+referenceMm+' mm (uncalibrated)':'No measured scale supplied';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 870" role="img" aria-label="Concept blueprint: '+title+'">'+
 '<defs><pattern id="photoGridSmall" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#8cbaf2" stroke-opacity=".10" stroke-width="1"/></pattern><pattern id="photoGridLarge" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="url(#photoGridSmall)"/><path d="M80 0H0V80" fill="none" stroke="#8cbaf2" stroke-opacity=".26" stroke-width="1.2"/></pattern></defs>'+
 '<style>text{fill:#e4f1ff;font-family:Arial,sans-serif}.fine{font-size:13px;letter-spacing:.2px}.part-number{font-size:12px;font-weight:700;letter-spacing:1px;fill:#a7cfff}.heading{font-size:18px;font-weight:700;letter-spacing:1.4px}.spec{font-size:14px;letter-spacing:2px;fill:#b6d9ff}.title{font-size:32px;font-weight:700;letter-spacing:1px}.outline{fill:#b9ddff;fill-opacity:.035;stroke:#e5f2ff;stroke-width:1.5;stroke-linejoin:round}.bubble{fill:#163666;stroke:#cfebff;stroke-width:1.2}.pin{font-size:11px;font-weight:700;text-anchor:middle}.border{stroke:#c4dfff;stroke-width:1.2;fill:none}.guide{stroke:#95b8e8;stroke-width:1;stroke-dasharray:4 4;fill:none}.muted{fill:#a9c8ed;font-size:12px}.sheetnotice{font-size:12px;letter-spacing:1.2px;text-anchor:end;fill:#b6d9ff}</style>'+
 '<rect width="1240" height="870" fill="#123061"/><rect x="18" y="18" width="1204" height="834" fill="url(#photoGridLarge)" stroke="#e4f1ff" stroke-width="1.4"/>'+
 draw(40,51,'INVENTOR AI / PHOTO CONCEPT','spec')+draw(40,92,shortPhoto(data.title.toUpperCase(),48),'title')+draw(1200,51,notice,'sheetnotice')+
 '<line x1="40" y1="112" x2="1200" y2="112" class="border"/><line x1="602" y1="124" x2="602" y2="660" class="border"/>'+
 draw(42,139,'A / IMAGE-RELATIVE COMPONENT MAP','heading')+draw(626,139,'B / SEPARATED COMPONENT STUDY','heading')+
 '<rect x="78" y="155" width="480" height="390" class="guide"/>'+rects+
 '<path d="M78 565v12h480v-12M58 155H46v390h12" class="guide"/>'+draw(174,597,'1000 IMAGE UNITS · NOT MILLIMETRES','muted')+
 draw(78,630,'Solid outline = observed · dashed = inferred','fine')+draw(78,649,'Overlapping regions may represent one physical part.','fine')+exploded+
 '<rect x="40" y="678" width="1160" height="152" class="border"/><line x1="'+column+'" y1="678" x2="'+column+'" y2="830" class="border"/>'+
 draw(56,707,'DRAWING NOTES','heading')+draw(56,736,'1. Conceptual reconstruction from a single view. No reliable depth, scale or hidden geometry.','fine')+
 draw(56,760,'2. Material and assembly relationships are tentative visual hypotheses.','fine')+
 draw(56,784,'3. Confirm with direct inspection and measured dimensions; not for fabrication.','fine')+
 draw(56,809,ref,'fine')+draw(column+18,705,'SHEET ID   IA-PHOTO-001','spec')+draw(column+18,737,'REV  A     /    SHEET  1 OF 1','spec')+
 draw(column+18,769,'SCALE: NTS  /  UNITS: RELATIVE','spec')+draw(column+18,807,'STATUS: PRELIMINARY CONCEPT','heading')+'</svg>';
}
