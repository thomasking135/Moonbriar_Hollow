// Static build and preflight gate. No external service, build dependency or upload.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { staticServer } from './serve.mjs';
import { REVISION } from '../dist/vendor/three/three.module.min.js';

const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=path.join(base,'dist');
const studio=fs.readFileSync(path.join(dist,'character.html'),'utf8');
// Netlify can normalise character.html to /character/. Generate that route as
// well, with its own correct relative URLs. character.html remains the source.
const studioRoute=studio.replace(/\b(src|href)="\.\//g,'$1="../')
 .replace(/(<script type="importmap">)([^<]+)(<\/script>)/,(_m,a,json,b)=>{
  const map=JSON.parse(json);
  for(const key of Object.keys(map.imports))if(map.imports[key].startsWith('./'))map.imports[key]='../'+map.imports[key].slice(2);
  return a+JSON.stringify(map)+b;
 });
fs.mkdirSync(path.join(dist,'character'),{recursive:true});
fs.writeFileSync(path.join(dist,'character/index.html'),studioRoute);
const packageJson=JSON.parse(fs.readFileSync(path.join(base,'package.json'),'utf8'));
const lock=JSON.parse(fs.readFileSync(path.join(base,'package-lock.json'),'utf8'));
assert.equal(packageJson.dependencies.three,lock.packages['node_modules/three'].version);
assert.equal(REVISION,'183');
assert.equal(packageJson.dependencies.three,'0.183.2');
const files=[];
function walk(dir){
 for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.join(dir,ent.name);assert(!ent.isSymbolicLink(),'Symlink in publish directory: '+p);
  if(ent.isDirectory())walk(p);
  else {assert(!ent.name.startsWith('.'),'Hidden/unexpected production file: '+p);files.push(p)}
 }
}
walk(dist);
const rel=f=>path.relative(dist,f).split(path.sep).join('/');
const js=files.filter(f=>f.endsWith('.js'));
for(const p of js){
 const result=spawnSync(process.execPath,['--check',p],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr||'Syntax check: '+rel(p));
}
const config=JSON.parse(fs.readFileSync(path.join(dist,'assets/config.json'),'utf8'));
for(const kind of ['hero','forest']){
 const url=config[kind]?.url;
 if(url){
  assert(!url.startsWith('/')&&!/^\w+:/.test(url),'Asset URLs must be relative');
  const target=path.resolve(dist,'assets',url);
  assert(target.startsWith(path.join(dist,'assets')+path.sep)&&fs.existsSync(target),'Missing configured '+kind+' model: '+url);
 }
}
for(const p of files.filter(f=>f.endsWith('.woff2')))assert.equal(fs.readFileSync(p).subarray(0,4).toString(),'wOF2');
assert(fs.existsSync(path.join(dist,'assets/fonts/Cormorant-OFL.txt')));
assert(fs.existsSync(path.join(dist,'vendor/three/LICENSE')));
const track=fs.readFileSync(path.join(dist,'assets/audio/music/forest-soundtrack.mp3'));
assert.equal(createHash('sha256').update(track).digest('hex'),'b70367b22716594f0577ec1181dca0f8a7fac74e7438b3d1119d98f9506993bd');
const pathTest=spawnSync(process.execPath,[path.join(base,'tests/project-structure.mjs')],{cwd:base,stdio:'inherit'});
assert.equal(pathTest.status,0,'Asset graph validation failed');

// Fetch and compare every public file, not just the links listed in HTML.
// Local HTTP validates paths, response types and bytes, not Netlify's CDN.
let verified=0;
for(const mount of ['/', '/portfolio/moonbriar/']){
 const server=staticServer({directory:dist,mount});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
  const root='http://127.0.0.1:'+server.address().port+mount;
  for(const p of files){
   if(rel(p)==='_headers')continue; // hosting configuration, not a game request
   const url=new URL(rel(p),root);
   const res=await fetch(url);
   assert.equal(res.status,200,'GET failed: '+rel(p));
   const contentType=res.headers.get('content-type');
   const expected={'.js':'text/javascript','.css':'text/css','.html':'text/html','.mp3':'audio/mpeg','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json'}[path.extname(p)];
   if(expected)assert(contentType.startsWith(expected),'Wrong MIME: '+rel(p));
   const body=Buffer.from(await res.arrayBuffer());
   assert(body.equals(fs.readFileSync(p)),'HTTP bytes differ: '+rel(p));
   verified++;
  }
  for(const [alias,actual] of [['','index.html'],['character/','character/index.html']]){
   const response=await fetch(new URL(alias,root));
   assert.equal(response.status,200);
   assert(Buffer.from(await response.arrayBuffer()).equals(fs.readFileSync(path.join(dist,actual))));
  }
  const bad=await fetch(new URL('missing-file.js',root));assert.equal(bad.status,404);
 }finally{server.closeAllConnections?.();await new Promise(resolve=>server.close(resolve))}
}
const bytes=files.reduce((n,f)=>n+fs.statSync(f).size,0);
console.log('PASS: '+js.length+' JavaScript modules parsed; '+verified+' GET responses verified byte-for-byte at root and nested URLs.');
console.log('PASS: both character routes, local Three.js r'+REVISION+', WOFF2, MP3 integrity, and proper 404 for missing resources.');
console.log('STATIC BUILD READY: '+files.length+' files, '+bytes+' bytes, publish directory dist/. Nothing uploaded.');
