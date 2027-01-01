/**
 * Trusted parametric geometry. Never execute model-generated code.
 * All coordinates are millimetres. Geometry is intentionally limited to
 * rectangular, non-load-bearing desktop prototypes.
 */
export const TEMPLATES = Object.freeze({
  organiser: { label: 'Desk organiser', description: 'An open desk tray with removable dividers.', width: 200, depth: 120, height: 65, thickness: 4, dividers: 2 },
  tray: { label: 'Storage tray', description: 'A shallow open-top tray for stationery and small items.', width: 180, depth: 100, height: 35, thickness: 4, dividers: 0 },
  display: { label: 'Mini display plinth', description: 'A small desktop display platform for lightweight objects.', width: 110, depth: 90, height: 30, thickness: 5, dividers: 0 },
  enclosure: { label: 'Keepsake box', description: 'A simple open box with a loose fitted top, for dry items.', width: 130, depth: 90, height: 55, thickness: 4, dividers: 0 }
});
export const LIMITS = Object.freeze({ width: [60,280], depth: [50,220], height: [18,100], thickness: [3,8], dividers: [0,4] });
const NUMBERS = Object.keys(LIMITS);
export class ValidationError extends Error { constructor(message) { super(message); this.name='ValidationError'; } }
export function baseSpec(template='organiser') {
  const t=TEMPLATES[template];
  if (!Object.hasOwn(TEMPLATES,template)) throw new ValidationError('Choose a supported desktop object.');
  return { template, width:t.width, depth:t.depth, height:t.height, thickness:t.thickness, dividers:t.dividers };
}
export function validateSpec(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || !Object.hasOwn(TEMPLATES,input.template)) throw new ValidationError('Unsupported template.');
  const fields = ['template', ...NUMBERS];
  if (Object.keys(input).some(k=>!fields.includes(k))) throw new ValidationError('Only template dimensions are accepted.');
  const out={template:input.template};
  for (const key of NUMBERS) {
    const [min,max]=LIMITS[key], value=input[key];
    if (!Number.isSafeInteger(value)|| value<min||value>max) throw new ValidationError(`${key} must be an integer from ${min} to ${max} mm.`);
    out[key]=value;
  }
  if (out.template !== 'organiser' && out.dividers !== 0) throw new ValidationError('Dividers are available on organisers only.');
  const inner=out.width-2*out.thickness;
  if ((inner-out.dividers*out.thickness)/(out.dividers+1)<12) throw new ValidationError('Compartments need at least 12 mm clearance.');
  if (out.height<2*out.thickness+8) throw new ValidationError('Height must exceed two wall thicknesses plus 8 mm.');
  return out;
}
const PALETTE=['#b5c7dc','#85a8cb','#638fc0','#a3bad4','#5280b6','#d4a568','#d4a568','#d4a568','#d4a568','#a3bad4'];
export function partsOf(raw) {
  const s=validateSpec(raw), {width:w,depth:d,height:h,thickness:t,dividers:n}=s;
  const parts=[];
  const add=(name,x,y,z,sx,sy,sz,explode)=>parts.push({id:'P'+String(parts.length+1).padStart(2,'0'),name,x,y,z,sx,sy,sz,explode,color:PALETTE[parts.length%PALETTE.length]});
  if(s.template==='display') {
    add('Display deck',0,0,h-t,w,d,t,[0,0,1]);
    add('Left plinth',0,0,0,t*2,d,h-t,[-1,0,-.2]);
    add('Right plinth',w-t*2,0,0,t*2,d,h-t,[1,0,-.2]);
    return parts;
  }
  add('Base plate',0,0,0,w,d,t,[0,0,-.6]);
  add('Rear wall',0,d-t,t,w,t,h-t,[0,1,.2]);
  add('Left wall',0,t,t,t,d-2*t,h-t,[-1,0,.2]);
  add('Right wall',w-t,t,t,t,d-2*t,h-t,[1,0,.2]);
  add('Front wall',0,0,t,w,t,h-t,[0,-1,.2]);
  for(let i=0;i<n;i++) {
    const gap=(w-2*t-n*t)/(n+1);
    const x=t+gap*(i+1)+i*t;
    add('Divider '+(i+1),x,t,t,t,d-2*t,h-2*t,[(i-(n-1)/2)*.5,0,1.3+i*.25]);
  }
  if(s.template==='enclosure') add('Loose top',0,0,h,w,d,t,[0,0,1.8]);
  return parts;
}
export function boundsOf(parts) {
  return {width:Math.max(...parts.map(p=>p.x+p.sx))-Math.min(...parts.map(p=>p.x)),depth:Math.max(...parts.map(p=>p.y+p.sy))-Math.min(...parts.map(p=>p.y)),height:Math.max(...parts.map(p=>p.z+p.sz))-Math.min(...parts.map(p=>p.z))};
}
export function hasVolumeOverlap(a,b) {
  return ['x','y','z'].every(k=>Math.min(a[k]+a['s'+k],b[k]+b['s'+k])-Math.max(a[k],b[k])>1e-8);
}
export function verifyGeometry(parts) {
  if(!Array.isArray(parts)||!parts.length) return false;
  if(parts.some(p=>['x','y','z','sx','sy','sz'].some(k=>!Number.isFinite(p[k]))||['sx','sy','sz'].some(k=>p[k]<=0))) return false;
  return !parts.some((p,i)=>parts.slice(i+1).some(q=>hasVolumeOverlap(p,q)));
}
export function offlineProposal(template) { return validateSpec(baseSpec(template)); }
