// Dependency-free local development server. Only the deployable dist/ tree is served.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const projectRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'};
export function staticServer({directory=path.join(projectRoot,'dist'),mount='/'}={}){
 const root=path.resolve(directory);
 if(!mount.startsWith('/')||!mount.endsWith('/'))throw Error('Mount must start and finish with /');
 return http.createServer(async(req,res)=>{
  try{
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return}
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   if(!pathname.startsWith(mount)){res.writeHead(404).end('Not found');return}
   let target=path.resolve(root,pathname.slice(mount.length)||'index.html');
   if(!target.startsWith(root+path.sep)){res.writeHead(403).end('Forbidden');return}
   if((await stat(target)).isDirectory())target=path.join(target,'index.html');
   const body=await readFile(target);
   res.writeHead(200,{'Content-Type':MIME[path.extname(target)]||'application/octet-stream','Content-Length':body.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(req.method==='HEAD'?undefined:body);
  }catch{res.writeHead(404,{'Content-Type':'text/plain'}).end('Not found')}
 });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||8080);
 staticServer().listen(port,'127.0.0.1',()=>console.log('Moonbriar Hollow — http://127.0.0.1:'+port+'/'));
}
