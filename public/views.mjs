import { boundsOf } from './domain.mjs';
import { vertices, projections } from './exports.mjs';
const W=800,H=525;
const NS='http://www.w3.org/2000/svg';
function el(type,attrs={},text=''){const n=document.createElementNS(NS,type);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text)n.textContent=text;return n;}
const path=(svg,coords,attrs={})=>svg.append(el('path',{d:coords,...attrs}));
const label=(svg,x,y,value,attrs={})=>svg.append(el('text',{x,y,'font-family':'Arial, sans-serif','font-size':12,fill:'#405d87',...attrs},value));
const shade=(hex,d)=>{let a=hex.slice(1).match(/../g).map(x=>parseInt(x,16));return '#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v*d))).toString(16).padStart(2,'0')).join('')};
const iso=p=>[(p[0]-p[1])*.88,(p[0]+p[1])*.42-p[2]*.95];
function fit(points,w=W,h=H,pad=90){
 const x=points.map(p=>p[0]),y=points.map(p=>p[1]),minX=Math.min(...x),maxX=Math.max(...x),minY=Math.min(...y),maxY=Math.max(...y);
 const scale=Math.min((w-2*pad)/(maxX-minX||1),(h-2*pad)/(maxY-minY||1));
 return p=>[(p[0]-(minX+maxX)/2)*scale+w/2,(p[1]-(minY+maxY)/2)*scale+h/2];
}
export function renderIso(svg,parts,selected,explosion,labels=true){
 const separation=explosion*.78;
 const moved=parts.map(p=>({...p,x:p.x+p.explode[0]*separation,y:p.y+p.explode[1]*separation,z:p.z+p.explode[2]*separation}));
 const transform=fit(moved.flatMap(p=>vertices(p).map(iso)),W,H,78);
 const point=p=>transform(iso(p));
 const faces=[];
 for(const part of moved){
   const v=vertices(part);
   for(const [ids,brightness] of [[[4,5,6,7],1.08],[[1,2,6,5],.82],[[3,2,6,7],.94]]){
     const score=ids.reduce((t,i)=>t+v[i][0]+v[i][1]+v[i][2]*.85,0)/4;
     faces.push({coords:ids.map(i=>point(v[i])),fill:shade(part.color,brightness),active:part.id===selected,score});
   }
 }
 if(explosion>1) for(let i=0;i<parts.length;i++){
   const p=parts[i],m=moved[i],cx=p.x+p.sx/2,cy=p.y+p.sy/2,cz=p.z+p.sz/2,a=point([cx,cy,cz]),b=point([m.x+m.sx/2,m.y+m.sy/2,m.z+m.sz/2]);
   path(svg,`M${a.join(' ')}L${b.join(' ')}`,{stroke:'#7598c7','stroke-width':1.2,'stroke-dasharray':'5 5',fill:'none'});
 }
 for(const face of faces.sort((a,b)=>a.score-b.score))svg.append(el('polygon',{points:face.coords.map(x=>x.join(',')).join(' '),fill:face.active?shade(face.fill,1.05):face.fill,stroke:face.active?'#2166ca':'#5477a4','stroke-width':face.active?2.1:1.05,'stroke-linejoin':'round'}));
 if(labels){
  const annotations=moved.map(p=>{const anchor=point([p.x+p.sx/2,p.y+p.sy/2,p.z+p.sz]);return {p,anchor};});
  annotations.sort((a,b)=>a.anchor[1]-b.anchor[1]);
  let left=52,right=52;
  for(const {p,anchor} of annotations){const isLeft=anchor[0]<W/2,x=isLeft?25:695;const y=Math.max(anchor[1],isLeft?left:right)+5;if(isLeft)left=y+28;else right=y+28;
   const endX=isLeft?x+51:x-8;
   path(svg,`M${anchor.join(' ')} L${endX} ${y-5}`,{stroke:'#6889b4','stroke-width':1.1,fill:'none'});
   svg.append(el('circle',{cx:anchor[0],cy:anchor[1],r:2.8,fill:'#376ab0'}));
   svg.append(el('rect',{x,y:y-15,width:43,height:21,rx:5,fill:'#fff',stroke:p.id===selected?'#2a6bd9':'#c3d3e8'}));
   label(svg,x+21.5,y,p.id,{'text-anchor':'middle','font-size':10,'font-weight':750});
  }
 }
 const corner=[51,H-56];path(svg,`M${corner.join(' ')}l30 14m-30 -14l-30 14m30 -14v-32`,{stroke:'#6d8daf','stroke-width':1.3,fill:'none'});
 label(svg,corner[0]+34,corner[1]+18,'X',{'font-size':10});label(svg,corner[0]-38,corner[1]+18,'Y',{'font-size':10});label(svg,corner[0]-3,corner[1]-37,'Z',{'font-size':10});
}
export function renderOrthographic(svg,parts,view,selected,labels=true){
 const project=projections[view], boxes=parts.map(p=>[...project(p),p]);
 const ext=boxes.flatMap(([x,y,w,h])=>[[x,-y],[x+w,-y-h]]),t=fit(ext,W,H,95);
 for(const [x,y,w,h,p] of boxes){const a=t([x,-y-h]),b=t([x+w,-y]);
   svg.append(el('rect',{x:a[0],y:a[1],width:b[0]-a[0],height:b[1]-a[1],fill:p.id===selected?'#d0e2fa':'#deebfa','fill-opacity':p.id===selected?1:.21,stroke:p.id===selected?'#236ee4':'#6285b0','stroke-width':p.id===selected?2.5:1.2,'stroke-linejoin':'round'}));
   if(labels&&b[0]-a[0]>25&&b[1]-a[1]>16)label(svg,(a[0]+b[0])/2,(a[1]+b[1])/2,p.id,{'text-anchor':'middle','font-size':11});
 }
 const maxX=Math.max(...boxes.map(([x,y,w])=>x+w)),maxY=Math.max(...boxes.map(([x,y,w,h])=>y+h)),a=t([0,-maxY]),b=t([maxX,0]);
 const dim={stroke:'#5c7faa','stroke-width':1.2,fill:'none'};
 path(svg,`M${a[0]} ${a[1]-12}v-25 m0 10h${b[0]-a[0]} m0 -10v25 M${a[0]-12} ${a[1]}h-25 m10 0v${b[1]-a[1]} m-10 0h25`,dim);
 label(svg,(a[0]+b[0])/2,a[1]-34,maxX+' mm',{'text-anchor':'middle','font-weight':750});
 label(svg,a[0]-36,(a[1]+b[1])/2,maxY+' mm',{'text-anchor':'middle',transform:`rotate(-90 ${a[0]-36} ${(a[1]+b[1])/2})`,'font-weight':750});
 label(svg,70,H-31,view.toUpperCase()+' / PROJECTED OUTLINES · CONCEPT ONLY',{'font-size':10,'letter-spacing':1});
}
