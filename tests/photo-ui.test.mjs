import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Exercise the production event handlers without requiring an installed browser.
test('Escape dismisses visible photo drawers and returns keyboard focus to the originating tool',async()=>{
 const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
 const nodes=new Map(),documentHandlers=new Map();
 let activeElement=null;
 class Element{
  constructor(hidden=false){this.hidden=hidden;this.open=false;this.children=[];this.attributes=new Map();this.handlers=new Map();this.classList={toggle(){}};}
  addEventListener(name,fn){this.handlers.set(name,fn)}
  click(){this.handlers.get('click')?.()}
  setAttribute(k,v){this.attributes.set(k,v)}
  getAttribute(k){return this.attributes.get(k)}
  removeAttribute(k){this.attributes.delete(k)}
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this.children=items}
  focus(){activeElement=this}
  showModal(){this.open=true}
  close(){this.open=false}
 }
 for(const m of html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g))nodes.set(m[1],new Element(/\bhidden\b/.test(m[0])));
 const el=id=>nodes.get(id);
 const globalNames=['document','matchMedia','location'];
 const originals=Object.fromEntries(globalNames.map(n=>[n,Object.getOwnPropertyDescriptor(globalThis,n)]));
 try{
  globalThis.document={getElementById:el,createElement:()=>new Element(),querySelector:()=>new Element(),addEventListener:(name,fn)=>documentHandlers.set(name,fn)};
  globalThis.matchMedia=()=>({matches:true,addEventListener(){}});
  globalThis.location={hostname:'example.test',protocol:'https:'};
  // Browser module aliases resolve against dist, but tests use the same source modules.
  let source=await readFile(new URL('../public/photo.mjs',import.meta.url),'utf8');
  for(const name of ['photo-schema.mjs','photo-drawing.mjs'])source=source.replace("'./"+name+"'",JSON.stringify(new URL('../src/'+name,import.meta.url).href));
  await import('data:text/javascript,'+encodeURIComponent(source));
  const escape=()=>{
   let prevented=false;
   documentHandlers.get('keydown')({key:'Escape',preventDefault(){prevented=true}});
   return prevented;
  };
  const sourcePanel=el('photo-source-panel'),sourceToggle=el('photo-source-toggle');
  sourceToggle.click();
  assert.equal(sourcePanel.hidden,false);
  assert.equal(activeElement,el('photo-file'));
  assert.equal(escape(),true);
  assert.equal(sourcePanel.hidden,true);
  assert.equal(sourceToggle.getAttribute('aria-expanded'),'false');
  assert.equal(activeElement,sourceToggle);

  const partsPanel=el('photo-details-panel'),partsToggle=el('photo-details-toggle');
  partsToggle.click();
  assert.equal(partsPanel.hidden,false);
  assert.equal(activeElement,el('photo-details-close'));
  assert.equal(escape(),true);
  assert.equal(partsPanel.hidden,true);
  assert.equal(partsToggle.getAttribute('aria-expanded'),'false');
  assert.equal(activeElement,partsToggle);

  // Native dialogs keep priority; selecting the other workspace must not steal focus.
  sourceToggle.click();
  el('photo-export-dialog').showModal();
  assert.equal(escape(),false);
  assert.equal(sourcePanel.hidden,false);
  el('photo-export-dialog').close();
  el('photo-studio').hidden=true;
  assert.equal(escape(),false);
  assert.equal(sourcePanel.hidden,false);
  el('photo-studio').hidden=false;
  el('photo-source-close').click();
  assert.equal(activeElement,sourceToggle);
  assert.equal(escape(),false);

  el('photo-expand').click();
  assert.equal(el('photo-dialog-image').className,'zoom-1');
  assert.equal(el('photo-zoom-out').disabled,true);
  el('photo-zoom-in').click();
  assert.equal(el('photo-dialog-image').className,'zoom-2');
  el('photo-zoom-out').click();
  assert.equal(el('photo-dialog-image').className,'zoom-1');
 }finally{
  for(const n of globalNames){if(originals[n])Object.defineProperty(globalThis,n,originals[n]);else delete globalThis[n];}
 }
});

test('inspector starts with fit-to-viewport sizing and has intentional progressive zoom',async()=>{
 const css=await readFile(new URL('../public/styles.css',import.meta.url),'utf8');
 const rule=level=>css.match(new RegExp('\\.photo-dialog-canvas \\.zoom-'+level+'\\{([^}]+)\\}'))?.[1];
 assert.match(rule(1),/^width:100%;/);
 assert.match(rule(1),/max-height:76dvh;object-fit:contain/);
 assert.equal(rule(2),'width:150%');
 assert.equal(rule(3),'width:200%');
 assert.equal(rule(4),'width:300%');
});
