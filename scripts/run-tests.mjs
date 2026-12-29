import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const files=readdirSync(path.join(root,'tests')).filter(f=>f.endsWith('.mjs')).sort();
for(const file of files){
 console.log('\n==== tests/'+file);
 const result=spawnSync(process.execPath,[path.join(root,'tests',file)],{cwd:root,stdio:'inherit'});
 if(result.status!==0){console.error('FAILED: '+file);process.exit(result.status||1)}
}
console.log('\nPASS: '+files.length+' test suites.');
