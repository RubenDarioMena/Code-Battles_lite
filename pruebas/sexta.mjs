import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { intento, inicial, avanzar, documento, plantilla } from '../Prototypes/Sexta/partida.js';
import { unidades,reglas } from '../Prototypes/Sexta/planta.js';
import { adoptar } from '../Prototypes/Sexta/swarm.js';
const proveedor=(f,n)=>vm.runInNewContext(readFileSync(new URL('../shared/vendor/'+f+'.js',import.meta.url),'utf8')+';'+n);
const servicios={acorn:proveedor('acorn-8.11.3','acorn'),lezer:proveedor('lezer-python-1.1.19','LezerPython')};
function correr(p){
  const s=intento(p,servicios);
  while(!s.fin){
    s.paso();
    if(p.i===2)assert.equal(reglas.masaEnPlanta(s.planta.m)+s.planta.m.perdida,50);
  }
  return s;
}
function escribir(p,id,texto,lang='js'){
  const doc=documento(p,id,lang);
  p.lenguajes[p.i+id]=lang;
  p.docs[doc.id]={...doc,texto};
}
for(const lang of ['js','python']){
  let p=inicial();
  for(let i=0;i<10;i++){
    assert.equal(p.i,i);
    for(const id of unidades(i)) escribir(p,id,plantilla(i,id,lang==='python',true),lang);
    const s=correr(p);
    console.log(lang,i,s.tick,s.motivo);
    assert.ok(s.exito,s.motivo);
    const repetida=correr(p);
    assert.deepEqual(s.batalla?.d,repetida.batalla?.d);
    assert.equal(s.tick,repetida.tick);
    assert.ok(avanzar(p,s));
    assert.ok(!avanzar(p,s));
    if(i===5) assert.ok(adoptar(p,0,[2,2,2,2]));
    p=JSON.parse(JSON.stringify(p));
  }
  assert.ok(p.terminada && p.stock===16 && p.logros.length===10);
}
const p=inicial(true);
assert.equal(correr(p).motivo,'jam');
const ciclo=plantilla(2,'BOT-01',false,true);
for(const tipo of ['saw','laser']){
  const codigo=ciclo.replace('saw',tipo);
  escribir(p,'BOT-01',codigo.replace('recycle','store').replace('< 7','< 5'));
  const sin=correr(p);
  assert.equal(sin.planta.n(),5); assert.ok(!sin.exito);
  escribir(p,'BOT-01',codigo.replace('< 7','< 6'));
  assert.ok(correr(p).exito);
  escribir(p,'BOT-01',codigo);
  const s=correr(p);
  assert.equal(s.planta.n(),7);
  assert.equal(s.planta.datos().perdida,4);
  assert.equal(s.planta.datos().desgaste,tipo==='saw'?70:0);
  assert.ok(Math.abs(s.planta.m.porId[tipo].st.tTrabajo-7*(tipo==='saw'?6:2))<1e-6);
}
assert.ok(avanzar(p,correr(p)));
assert.equal(p.i,5);
escribir(p,'WALL','while(true) { await wait(1); }');
assert.equal(correr(p).motivo,'breach');
escribir(p,'WALL','while(true) {}');
assert.ok(!correr(p).exito);
console.log('OK · campaña y ensayo aislado');

// Scene graph only, without rendering a frame on the GPU.
const THREE=await import('../shared/vendor/three-r180/three.module.min.js');
const {crearFabricaCV2}=await import('../Prototypes/Sexta/arte/planta.js');
const {mapa,crearPlanta}=await import('../Prototypes/Sexta/planta.js');
for(const i of [0,1,2,4]){
  const planta=crearPlanta(i),estado={escena:planta.m,seleccionadas:new Set(['BOT-01'])};
  const vista=crearFabricaCV2(estado,{THREE,mapa,reglas,montarEn:new THREE.Group(),radioDe:()=>1});
  vista.construir();
  vista.actualizar(0,0);
  assert.ok(vista.planta.getObjectByProperty('isMesh',true));
  assert.ok(new THREE.Box3().setFromObject(vista.planta).max.y>1);
}
const pared=inicial(true);
pared.i=5;
assert.equal(correr(pared).motivo,'offline');
for(const stock of [6,7]){
  pared.stock=stock;
  assert.equal(intento(pared,servicios,false).batalla.d.max,stock);
}
console.log('OK · planta Three sin GPU, muralla y guardia');
