// Verify every locally referenced runtime file at a non-root hosting path,
// including import-map dependencies, CSS resources and module-relative assets.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { staticServer } from '../scripts/serve.mjs';
import { ASSET_CONFIG_URL, assetURL } from '../dist/js/core/asset-paths.js';
import { TRACK_URL } from '../dist/js/audio/soundtrack.js';

const root=fileURLToPath(new URL('../dist/',import.meta.url)), files=[];
function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,ent.name);ent.isDirectory()?walk(p):files.push(p)}}
walk(root);
const relative=p=>path.relative(root,p).split(path.sep).join('/');
const site='https://example.invalid/portfolio/moonbriar/';
const references=new Set(['index.html','character.html']);
const importMap=JSON.parse(fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script type="importmap">([^<]+)<\/script>/)[1]).imports;
function reference(from,value,type){
 if(value.startsWith('#')||value.startsWith('data:'))return;
 assert(!value.startsWith('/')&&!/^\w+:/.test(value),type+' must be relative: '+from+' -> '+value);
 let url=new URL(value,new URL(from,site));
 assert(url.href.startsWith(site),'Path escapes build: '+url.href);
 let target=decodeURIComponent(url.pathname.slice(new URL(site).pathname.length));
 assert(fs.existsSync(path.join(root,target)),'Missing '+type+': '+from+' -> '+target);
 if(fs.statSync(path.join(root,target)).isFile())references.add(target);
}
for(const p of files){
 const filename=relative(p),ext=path.extname(p);
 if(!['.html','.css','.js'].includes(ext)||filename.endsWith('.min.js'))continue;
 const content=fs.readFileSync(p,'utf8').replace(/^\s*\/\/.*$/gm,'');
 if(ext==='.html'){for(const x of content.matchAll(/\b(?:src|href)=["']([^"']+)["']/g))reference(filename,x[1],'HTML');const map=JSON.parse(content.match(/<script type="importmap">([^<]+)<\/script>/)[1]).imports;for(const x of Object.values(map))reference(filename,x,'import map')}
 if(ext==='.css')for(const x of content.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g))reference(filename,x[1].trim(),'CSS');
 if(ext==='.js'){
  for(const x of content.matchAll(/^(?:import\s+[^\n]+?\bfrom|export\s+[^\n]+?\bfrom|}\s+from)\s+['"]([^'"\n]+)['"]|\bimport\s*\(\s*['"]([^'"\n]+)['"]|^\s*import\s+['"]([^'"\n]+)['"]/gm)){
   let value=x[1]??x[2]??x[3];
   if(value.startsWith('.'))reference(filename,value,'module');
   else{
    const key=Object.keys(importMap).sort((a,b)=>b.length-a.length).find(k=>k===value||k.endsWith('/')&&value.startsWith(k));
    assert(key,'Unmapped module: '+value);
    reference('index.html',importMap[key]+value.slice(key.length),'mapped module');
   }
  }
  for(const x of content.matchAll(/new URL\(['"]([^'"]+)['"],\s*import\.meta\.url\)/g))reference(filename,x[1],'module URL');
 }
}
assert(fs.existsSync(ASSET_CONFIG_URL));
assert(fs.existsSync(TRACK_URL));
assert.equal(assetURL('models/characters/example.glb'),new URL('assets/models/characters/example.glb',pathToFileURL(root)).href);
references.add(relative(fileURLToPath(ASSET_CONFIG_URL)));
references.add(relative(fileURLToPath(TRACK_URL)));
const hash=createHash('sha256').update(fs.readFileSync(TRACK_URL)).digest('hex');
assert.equal(hash,'b70367b22716594f0577ec1181dca0f8a7fac74e7438b3d1119d98f9506993bd');
assert(!files.some(p=>path.basename(p).startsWith('.qa-')),'Temporary QA module left in dist');
assert.equal(files.filter(p=>p.endsWith('.mp3')).length,1);
const sourceFolders=['js/core','js/gameplay','js/camera','js/animation','js/rendering','js/world','js/ui','js/audio','assets/models/characters','assets/models/environment','assets/models/props','assets/textures','assets/audio/music','assets/audio/sfx','assets/fonts','css'];
for(const dir of sourceFolders)assert(fs.statSync(path.join(root,dir)).isDirectory(),dir);
const server=staticServer({directory:root,mount:'/portfolio/moonbriar/'});
server.listen(0,'127.0.0.1');await once(server,'listening');
try{
 const base='http://127.0.0.1:'+server.address().port+'/portfolio/moonbriar/';
 for(const filename of references){
  const response=await fetch(new URL(filename,base),{method:'HEAD'});
  assert.equal(response.status,200,'Missing HTTP file '+filename);
  assert.equal(Number(response.headers.get('content-length')),fs.statSync(path.join(root,filename)).size);
  if(filename.endsWith('.js'))assert.match(response.headers.get('content-type'),/javascript/);
  if(filename.endsWith('.css'))assert.match(response.headers.get('content-type'),/text\/css/);
  if(filename.endsWith('.mp3'))assert.match(response.headers.get('content-type'),/audio\/mpeg/);
 }
 const main=await fetch(base);assert.equal(main.status,200);assert.match(await main.text(),/Moonbriar Hollow/);
 assert.equal((await fetch(new URL('README.md',base))).status,404);
 console.log('PASS: '+references.size+' referenced files resolve correctly under a nested HTTP hosting path; local import maps, CSS, models, font and MP3 URLs; exact audio SHA-256; no temporary QA files.');
}finally{server.closeAllConnections?.();server.close()}
