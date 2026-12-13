// Exportación opcional sin servidor. El juego web sigue usando módulos ES sin compilar.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, relative, resolve } from 'node:path';
const acorn=createRequire(import.meta.url)('../shared/vendor/acorn-8.11.3.js');
const raiz=fileURLToPath(new URL('../',import.meta.url));
const base=resolve(raiz,'Prototypes/Sexta');
const leer=f=>readFileSync(resolve(base,f),'utf8');
const imports={};
function modulo(archivo){
  const id=archivo===resolve(base,'app.js')?'cbl/app.js':'cbl/'+relative(raiz,archivo);
  if(id in imports)return id;
  imports[id]=null;
  let codigo=leer(archivo);
  const ast=acorn.parse(codigo,{ecmaVersion:'latest',sourceType:'module'});
  for(const {source} of ast.body.reverse()){
    if(!source)continue;
    const dep=source.value==='three'?resolve(raiz,'shared/vendor/three-r180/three.module.min.js'):resolve(dirname(archivo),source.value);
    codigo=codigo.slice(0,source.start)+JSON.stringify(modulo(dep))+codigo.slice(source.end);
  }
  imports[id]='data:text/javascript;base64,'+Buffer.from(codigo).toString('base64');
  return id;
}
const main=modulo(resolve(base,'app.js'));
const modelos={};
for(const f of readdirSync(resolve(base,'arte')).filter(f=>f.endsWith('.glb'))){
  modelos[f.slice(0,-4)]='data:model/gltf-binary;base64,'+readFileSync(resolve(base,'arte',f)).toString('base64');
}
const html=leer('index.html')
  .replace(/<link rel="stylesheet" href="([^"?]+)[^"]*">/g,(_,f)=>'<style>'+leer(f)+'</style>')
  .replace(/<script type="importmap">.*?<\/script>/,()=>'<script type="importmap">'+JSON.stringify({imports})+'</script>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>'+leer(f).replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace(/<script type="module" src="[^"]+"><\/script>/,()=>'<script>globalThis.CBLModelos='+JSON.stringify(modelos)+'</script><script type="module">import "'+main+'";</script>')
  .replace('href="../../"','href="?"');
writeFileSync(process.argv[2]||'Code-Battle-Lite.html',html);
console.log(Object.keys(imports).length,'módulos,',Object.keys(modelos).length,'modelos');
