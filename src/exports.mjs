import { partsOf, verifyGeometry, validateSpec } from './domain.mjs';
const FACE_TRIANGLES=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
export function vertices(p) {
  let {x,y,z,sx,sy,sz}=p;
  return [[x,y,z],[x+sx,y,z],[x+sx,y+sy,z],[x,y+sy,z],[x,y,z+sz],[x+sx,y,z+sz],[x+sx,y+sy,z+sz],[x,y+sy,z+sz]];
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export function meshPart(p) {
  const vs=vertices({...p,x:0,y:0,z:0});
  return FACE_TRIANGLES.map(face=>{
    const points=face.map(i=>vs[i]);const n=cross(sub(points[1],points[0]),sub(points[2],points[0]));const l=Math.hypot(...n);
    if(!l)throw Error('Degenerate face');
    return {points,normal:n.map(v=>v/l)};
  });
}
export function stlPart(raw,id) {
  const parts=partsOf(raw);if(!verifyGeometry(parts))throw Error('Geometry invalid');
  const p=parts.find(v=>v.id===id);if(!p)throw Error('Choose a component.');
  return ['solid '+p.id,...meshPart(p).flatMap(({points,normal})=>['  facet normal '+normal.join(' '),'    outer loop',...points.map(v=>'      vertex '+v.join(' ')),'    endloop','  endfacet']),'endsolid '+p.id,''].join('\n');
}
export function objAssembly(raw) {
  const ps=partsOf(raw);if(!verifyGeometry(ps))throw Error('Geometry invalid');
  const result=['# Inventor AI: separate component shells, mm; concept only'];
  ps.forEach((p,i)=>{result.push('o '+p.id);vertices(p).forEach(v=>result.push('v '+v.join(' ')));FACE_TRIANGLES.forEach(f=>result.push('f '+f.map(x=>x+1+8*i).join(' ')));});
  return result.join('\n')+'\n';
}
export const projections={front:p=>[p.x,p.z,p.sx,p.sz],top:p=>[p.x,p.y,p.sx,p.sy],side:p=>[p.y,p.z,p.sy,p.sz]};
export function dxfDrawing(raw,view='top'){
  const ps=partsOf(raw), projection=projections[view];if(!projection)throw Error('Unknown view');
  let d=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1015','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES'];
  for(const p of ps){const [x,y,w,h]=projection(p); const coords=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    for(let i=0;i<4;i++){let a=coords[i],b=coords[(i+1)%4];d.push('0','LINE','8',p.id,'10',a[0],'20',a[1],'30',0,'11',b[0],'21',b[1],'31',0);}
  }
  return [...d,'0','ENDSEC','0','EOF',''].join('\n');
}
export function svgDrawing(raw,view='top'){
  const s=validateSpec(raw),ps=partsOf(s),project=projections[view];if(!project)throw Error('Unknown view');
  const projected=ps.map(project);const width=Math.max(...projected.map(([x,y,w])=>x+w)),height=Math.max(...projected.map(([x,y,w,h])=>y+h));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -28 ${width+32} ${height+50}" width="${width+32}mm" height="${height+50}mm"><title>${view} concept drawing</title><rect x="-16" y="-28" width="${width+32}" height="${height+50}" fill="#fff"/><g stroke="#1e4075" stroke-width=".6" fill="none">${projected.map(([x,y,w,h])=>`<rect x="${x}" y="${height-y-h}" width="${w}" height="${h}"/>`).join('')}<path stroke="#7a8ca0" stroke-width=".4" d="M0 -4V-9 M${width} -4V-9 M0 -7H${width} M-4 0H-9 M-4 ${height}H-9 M-7 0V${height}"/></g><g fill="#1e4075" font-size="4" font-family="sans-serif"><text x="0" y="-15">${view.toUpperCase()} / ${s.template.toUpperCase()} / CONCEPT ONLY</text><text x="${width/2}" y="-8" text-anchor="middle">${width} mm</text><text x="-9" y="${height/2}" transform="rotate(-90 -9 ${height/2})" text-anchor="middle">${height} mm</text><text x="0" y="${height+9}">Projected outlines • not a fabrication or assembly drawing</text></g></svg>`;
}
