/** Render the actual SVG view code using a tiny SVG serialization sink. */
import {mkdir,writeFile} from 'node:fs/promises';
import {baseSpec,partsOf,boundsOf,verifyGeometry} from '../src/domain.mjs';
import {svgDrawing} from '../src/exports.mjs';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
class SVGNode{
 constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.textContent='';}
 setAttribute(k,v){this.attrs[k]=v}
 append(x){this.children.push(x)}
 toString(){return '<'+this.tag+Object.entries(this.attrs).map(([k,v])=>' '+k+'="'+escape(v)+'"').join('')+'>'+escape(this.textContent)+this.children.map(x=>x.toString()).join('')+'</'+this.tag+'>'}
}
globalThis.document={createElementNS:(_,tag)=>new SVGNode(tag)};
const {renderIso,renderOrthographic}=await import('../dist/views.mjs');
const spec={...baseSpec(),width:220,depth:130,height:55,dividers:3};
const parts=partsOf(spec),bounds=boundsOf(parts);
if(!verifyGeometry(parts))throw Error('Invalid example');
const make=(view,explode)=>{const g=new SVGNode('g');if(view==='iso')renderIso(g,parts,'P01',explode,true);else renderOrthographic(g,parts,view,'P01',false);return g.toString()};
const iso=make('iso',42);
const projected=['top','front','side'].map((v,i)=>`<g transform="translate(${40+410*i} 680)"><rect width="390" height="265" rx="10" fill="#f5f8fc" stroke="#cedbeb"/><g transform="translate(5 0) scale(.48)">${make(v,0)}</g><text x="15" y="248" font-size="13" fill="#254a7a" font-weight="700">${v.toUpperCase()} VIEW</text></g>`).join('');
const rows=parts.map((p,i)=>`<g transform="translate(0 ${i*39})"><rect x="872" y="188" width="365" height="34" rx="6" fill="${i%2?'#f1f5fa':'#ffffff'}"/><text x="885" y="210" font-size="12" fill="#4873a5" font-weight="700">${p.id}</text><text x="924" y="210" font-size="13" fill="#1e304a">${p.name}</text><text x="1224" y="210" text-anchor="end" font-size="12" fill="#697d94">${[p.sx,p.sy,p.sz].map(x=>+x.toFixed(2)).join(' × ')}</text></g>`).join('');
const sheet=`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="1024" viewBox="0 0 1280 1024" font-family="Arial, sans-serif">
<rect width="1280" height="1024" fill="#eef3f9"/><rect width="1280" height="117" fill="#162339"/>
<rect x="40" y="28" width="42" height="42" rx="9" fill="#2869df"/><path d="M61 34 77 43v12l-16 9-16-9V43zM45 43l16 9 16-9M61 52v12" fill="none" stroke="#fff" stroke-width="1.6"/>
<text x="97" y="58" fill="#fff" font-size="29" font-weight="700">inventor.</text><text x="228" y="58" fill="#a7c9ff" font-size="19" font-weight="700">AI</text>
<text x="40" y="96" fill="#b4c7e2" font-size="14">CONCEPT BLUEPRINT / LIVE GEOMETRY EXPORT / INV-001</text>
<text x="1240" y="54" text-anchor="end" fill="#fff" font-size="21" font-weight="700">Desk organiser</text><text x="1240" y="80" text-anchor="end" fill="#bdcbe0" font-size="13">${bounds.width} × ${bounds.depth} × ${bounds.height} mm / ${parts.length} components</text>
<rect x="40" y="137" width="796" height="521" rx="12" fill="#f8fbff" stroke="#cfdeef"/>
<defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#d8e4f1" stroke-width="1"/></pattern></defs>
<rect x="50" y="177" width="776" height="455" rx="8" fill="url(#grid)"/><text x="58" y="163" fill="#59779d" font-size="12" font-weight="700">01 / EXPLODED ISOMETRIC</text>
<g transform="translate(44 160) scale(.98 .88)">${iso}</g>
<rect x="854" y="137" width="386" height="521" rx="12" fill="#fff" stroke="#cfdeef"/>
<text x="875" y="163" fill="#59779d" font-size="12" font-weight="700">02 / COMPONENTS &amp; NOMINAL SIZE (mm)</text>
${rows}
<rect x="875" y="540" width="343" height="93" rx="9" fill="#eaf3ff" stroke="#cbdef9"/><text x="889" y="564" fill="#285b9b" font-size="13" font-weight="700">Geometry checks passed</text><text x="889" y="587" fill="#506987" font-size="12">No positive-volume component overlaps.</text><text x="889" y="609" fill="#506987" font-size="12">Selected part exports as a closed rectilinear mesh.</text>
${projected}
<text x="40" y="975" font-size="14" fill="#1d3d67" font-weight="700">CONCEPT ONLY / NO MATERIAL, FIT, JOINERY OR MANUFACTURING GUARANTEE</text><text x="40" y="997" font-size="11" fill="#71849c">Rendered directly from the same parameter and drawing engine as Inventor AI. Independent review required before physical implementation.</text>
</svg>`;
await mkdir(new URL('../examples/',import.meta.url),{recursive:true});
await writeFile(new URL('../examples/organiser-concept-sheet.svg',import.meta.url),sheet);
await writeFile(new URL('../examples/organiser-top.svg',import.meta.url),svgDrawing(spec,'top'));
console.log('Generated reproducible concept sheet and top drawing.');
