import {validateSpec,partsOf,boundsOf,verifyGeometry,TEMPLATES} from './domain.mjs';
import {projections} from './exports.mjs';

/** Nominal geometry dossier, not a certified manufacturing drawing. */
const fmtD=n=>Number(n.toFixed(3)).toString();
const escD=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function drawingDetails(raw){
 const spec=validateSpec(raw),parts=partsOf(spec),bounds=boundsOf(parts);
 if(!verifyGeometry(parts))throw Error('Invalid geometry');
 const cutList=parts.map(p=>({id:p.id,name:p.name,quantity:1,dimensions:[p.sx,p.sy,p.sz],origin:[p.x,p.y,p.z],volumeCm3:p.sx*p.sy*p.sz/1000}));
 const cavity=spec.template==='display'?null:{width:spec.width-2*spec.thickness,depth:spec.depth-2*spec.thickness,height:spec.height-spec.thickness,clearCompartment:(spec.width-2*spec.thickness-spec.dividers*spec.thickness)/(spec.dividers+1)};
 const sectionAt=spec.depth/2;
 const section=parts.filter(p=>p.y<sectionAt&&p.y+p.sy>sectionAt).map(p=>({id:p.id,x:p.x,z:p.z,width:p.sx,height:p.sz}));
 const sequence=spec.template==='display'?['Position the two plinths at the nominal X offsets.','Place the deck over the supports; confirm the interfaces.']:['Position the base plate on a flat datum.','Locate rear, front and side walls on the base.','Check nominal cavity and corner interfaces.',...(spec.dividers?['Locate dividers at the X offsets in the component schedule.']:[]),...(spec.template==='enclosure'?['Set the loose top over the box; retention is unspecified.']:[])];
 return {spec,bounds,cutList,cavity,sectionAt,section,totalVolumeCm3:cutList.reduce((sum,p)=>sum+p.volumeCm3,0),sequence,tolerance:{status:'Unspecified; process and fit must be reviewed',planningExampleMm:0.5,warning:'Illustrative ±0.5 mm planning allowance only; not an assigned tolerance or verified fit.'}};
}

const inkD='#18365e',dimD='#4f7199',lightD='#edf4fb';
const txtD=(x,y,s,o='')=>`<text x="${x}" y="${y}" ${o}>${escD(s)}</text>`;
const lineD=(x1,y1,x2,y2,o='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${o}/>`;
const rectD=(x,y,w,h,o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${o}/>`;
function dimLineD(x1,y1,x2,y2,value,vertical=false){
 const x=(x1+x2)/2,y=(y1+y2)/2;
 return lineD(x1,y1,x2,y2,`stroke="${dimD}" marker-start="url(#dim-arrow)" marker-end="url(#dim-arrow)"`)+txtD(vertical?x-8:x,vertical?y:y-8,value,`fill="${dimD}" font-size="13" text-anchor="middle"${vertical?` transform="rotate(-90 ${x-8} ${y})"`:''}`);
}
function panelD(x,y,w,h,name,rows,extra='',cutAt=null){
 const maxX=Math.max(...rows.map(r=>r[0]+r[2])),maxY=Math.max(...rows.map(r=>r[1]+r[3]));
 const scale=Math.min((w-128)/maxX,(h-120)/maxY),left=x+(w-maxX*scale)/2+12,top=y+(h-maxY*scale)/2+17;
 const right=left+maxX*scale,bottom=top+maxY*scale;
 let s=rectD(x,y,w,h,'rx="8" fill="#fff" stroke="#c0d2e4"')+txtD(x+17,y+27,name,'font-size="16" font-weight="700"');
 for(const [u,v,a,b,id,hatch] of rows){const rx=left+u*scale,ry=bottom-(v+b)*scale,rw=a*scale,rh=b*scale;s+=rectD(rx,ry,rw,rh,`fill="${hatch?'url(#section-hatch)':lightD}" fill-opacity="${hatch?1:.33}" stroke="${inkD}" stroke-width="1.4"`);if(rows.length===1&&rw>44&&rh>20)s+=txtD(rx+rw/2,ry+rh/2+4,id,'font-size="11" text-anchor="middle"');}
 if(cutAt!==null){const cy=bottom-cutAt*scale;s+=lineD(left-9,cy,right+9,cy,`stroke="#2c6d9e" stroke-width="1.6" stroke-dasharray="8 5"`)+txtD(left-13,cy-7,'A','font-size="11" text-anchor="end"')+txtD(right+13,cy-7,'A','font-size="11"');}
 s+=lineD(left,top,left,top-27,`stroke="${dimD}"`)+lineD(right,top,right,top-27,`stroke="${dimD}"`)+dimLineD(left,top-22,right,top-22,fmtD(maxX)+' mm');
 s+=lineD(left,top,left-29,top,`stroke="${dimD}"`)+lineD(left,bottom,left-29,bottom,`stroke="${dimD}"`)+dimLineD(left-24,top,left-24,bottom,fmtD(maxY)+' mm',true);
 return s+txtD(x+17,y+h-12,extra||'Nominal dimensions • fitted view, no fixed print scale','font-size="10" fill="#627b97"');
}
const svgStartD=(w,h,title)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title>${escD(title)}</title><defs><marker id="dim-arrow" markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto-start-reverse"><path d="M7 0L0 3.5 7 7" fill="none" stroke="${dimD}" stroke-width="1"/></marker><pattern id="section-hatch" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#e4eef8"/><path d="M-2 2L2 -2M0 8L8 0M6 10L10 6" stroke="#789bc1" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="#f4f7fb"/><g font-family="Arial, sans-serif" fill="${inkD}">`;
export function conceptDossier(raw){
 const a=drawingDetails(raw),ps=partsOf(a.spec),w=1240,h=1320+Math.max(0,ps.length-6)*27;
 let out=svgStartD(w,h,'Inventor AI · '+TEMPLATES[a.spec.template].label+' drawing dossier');
 out+=rectD(0,0,w,104,'fill="#172b49"')+txtD(30,38,'INVENTOR AI / ENGINEERING CONCEPT DOSSIER','font-size="22" font-weight="700" fill="white"')+txtD(30,74,TEMPLATES[a.spec.template].label.toUpperCase()+' · NOMINAL MODEL · REV A','font-size="14" fill="#cbe1ff"')+txtD(w-30,38,[a.bounds.width,a.bounds.depth,a.bounds.height].map(fmtD).join(' × ')+' mm','font-size="23" text-anchor="end" fill="white"')+txtD(w-30,74,'Units: mm | Concept only | Not to scale','font-size="13" text-anchor="end" fill="#cbe1ff"');
 const pRows=view=>ps.map(p=>[...projections[view](p),p.id,false]);
 out+=panelD(30,122,580,315,'01 / PLAN (TOP)',pRows('top'),'Projected component outlines · A–A cut plane',a.sectionAt)+panelD(630,122,580,315,'02 / FRONT ELEVATION',pRows('front'));
 out+=panelD(30,452,580,315,'03 / RIGHT ELEVATION',pRows('side'))+panelD(630,452,580,315,'04 / SECTION A–A',a.section.map(p=>[p.x,p.z,p.width,p.height,p.id,true]),'Cut plane Y = '+fmtD(a.sectionAt)+' mm (mid-depth); hatched solids');
 let y=805;out+=txtD(30,y,'05 / COMPONENT SCHEDULE & DATUM OFFSETS','font-size="17" font-weight="700"'); y+=27;
 out+=rectD(30,y,1180,28,'fill="#263e5f" rx="4"');for(const [x,t] of [[44,'ID'],[115,'COMPONENT'],[415,'NOMINAL X × Y × Z (mm)'],[735,'ORIGIN X / Y / Z (mm)'],[1025,'VOLUME (cm³)'],[1170,'QTY']])out+=txtD(x,y+19,t,'font-size="11" font-weight="700" fill="white"'); y+=28;
 for(const [i,p] of a.cutList.entries()){out+=rectD(30,y,1180,27,`fill="${i%2?'#e9f0f9':'#fff'}"`);for(const [x,t] of [[44,p.id],[115,p.name],[415,p.dimensions.map(fmtD).join(' × ')],[735,p.origin.map(fmtD).join(' / ')],[1025,fmtD(p.volumeCm3)],[1170,'1']])out+=txtD(x,y+18,t,'font-size="12"');y+=27;}
 y+=26;out+=txtD(30,y,'06 / ASSEMBLY & REVIEW NOTES','font-size="17" font-weight="700"');y+=24;
 for(const [i,step] of a.sequence.entries()){out+=txtD(30,y,`${i+1}. ${step}`,'font-size="13"');y+=23;}
 if(a.cavity){out+=txtD(30,y,`Nominal cavity: ${[a.cavity.width,a.cavity.depth,a.cavity.height].map(fmtD).join(' × ')} mm · clear compartment width ${fmtD(a.cavity.clearCompartment)} mm`,'font-size="13"');y+=23;}
 out+=txtD(30,y,`Total solid geometric volume ${fmtD(a.totalVolumeCm3)} cm³; excludes waste, joints and fasteners.`,'font-size="13"');y+=23;
 out+=txtD(30,y,a.tolerance.warning,'font-size="12" fill="#8f5a19"');y+=22;
 out+=txtD(30,y,'Review material, joint method, reliefs, clearance, tolerances and intended use before making.','font-size="12" fill="#8f5a19"');
 return out+'</g></svg>';
}
export function componentDossier(raw,id){
 const a=drawingDetails(raw),p=partsOf(a.spec).find(p=>p.id===id);if(!p)throw Error('Unknown component');
 const iso={...p,x:0,y:0,z:0};const w=1240,h=800;
 let out=svgStartD(w,h,p.id+' '+p.name+' detail drawing');out+=rectD(0,0,w,108,'fill="#172b49"')+txtD(30,40,`${p.id} / ${p.name.toUpperCase()}`,'font-size="24" font-weight="700" fill="white"')+txtD(30,75,'COMPONENT DETAIL · NOMINAL RECTANGULAR SOLID · REV A','font-size="13" fill="#cbe1ff"')+txtD(w-30,43,[p.sx,p.sy,p.sz].map(fmtD).join(' × ')+' mm','font-size="23" fill="white" text-anchor="end"');
 for(const [i,v] of ['top','front','side'].entries())out+=panelD(30+i*400,132,380,430,`${i+1} / ${v.toUpperCase()}`,[[...projections[v](iso),p.id,false]]);
 out+=txtD(30,600,`Assembly datum offset: X ${fmtD(p.x)} / Y ${fmtD(p.y)} / Z ${fmtD(p.z)} mm`,'font-size="16" font-weight="700"')+txtD(30,631,`Quantity: 1 · Nominal solid volume: ${fmtD(p.sx*p.sy*p.sz/1000)} cm³`,'font-size="14"')+txtD(30,662,'No drilled holes, fillets, joinery or fastener details specified.','font-size="14"')+txtD(30,693,a.tolerance.warning,'font-size="13" fill="#8f5a19"')+txtD(30,727,'CONCEPT ONLY — verify dimensions, materials, tolerances and joint design before making.','font-size="14" font-weight="700" fill="#8f5a19"');
 return out+'</g></svg>';
}
