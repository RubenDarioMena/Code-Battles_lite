import { configurar,CMGEditor,CMGAdaptadorJS,CMGAdaptadorPython } from '../../paquetes/editor/index.js';
import { inicial,documento,plantilla,funciones,intento,avanzar } from './partida.js';
import { unidades } from './planta.js';
import { arbol,propuesta,adoptar } from './swarm.js';
import { crearMapa } from './mapa.js';
import { es,en } from '../../shared/i18n/sexta.js';

const R=CB.r8, ico=CB.ico;
// R8 may temporarily detach every inactive tab. Keep the same DOM nodes and CodeMirror instance.
const paneles=[...document.querySelectorAll('#parking > section')];
const $=s=>document.querySelector(s) || paneles.find(el=>el.matches(s)) || paneles.map(el=>el.querySelector(s)).find(Boolean);
const query=new URLSearchParams(location.search), ensayo=query.has('ensayo');
const t=query.get('lang')==='en'?en:es;
document.documentElement.lang=t===es?'es':'en';
const clave='cbl-sexta-v1-'+(ensayo?'ensayo':'campana');
const p=R.cargar(clave,inicial(ensayo));
const pantallas=Object.fromEntries(['mundo','codigo','industria','swarm'].map(id=>[id,$('#'+id)]));
const servicios={acorn:window.acorn,lezer:window.LezerPython};
let s,corre=false,pausa=false,bot=unidades(p.i)[0],editor;
const letra=i=>i<5?'F'+(i+1):'B'+(i-4);
function guardar(){
  try{localStorage.setItem(clave,JSON.stringify(p));$('#saved').textContent='✓ '+t.guardado;}
  catch{$('#saved').textContent=t.sinGuardar;}
}
const modal=$('body > dialog');
function mostrar(texto){
  $('article').textContent=texto;
  modal.showModal();
}
$('#close').onclick=()=>modal.close();
$('#close').textContent=t.ocultar;
$('#route').onclick=()=>mostrar(t.nombres.map((n,i)=>letra(i)+'   '+n+(p.logros.some(a=>a.i===i)?'   ✓':i===p.i?'   ◀':'')).join('\n'));
$('#trial').textContent=ensayo?t.campana:t.ensayo;
$('#trial').href=location.pathname+(ensayo?'?':'?ensayo=1')+(t===en?'&lang=en':'');
$('#layout').innerHTML=ico('distribucion')+'<span>'+t.layout+'</span>';
$('#layout').ariaLabel=t.layout;
const root=$('.r8-escena');
const movil=matchMedia('(max-width: 800px)').matches;
Object.assign(CB,{
  aviso:msg=>$('#events').textContent=msg,
  escuchar:(k,fn)=>root.addEventListener(k,fn),
  emitir:k=>root.dispatchEvent(new Event(k))
});
R.V=Object.fromEntries(Object.keys(pantallas).map((id,i)=>[id,{id,t:t[id],ico:['mundo','codigo','maquina','matraz'][i],w:510,h:540,grupo:t.campana}]));
R.aplicarBarra=()=>editor?.refrescar();
R.construir=(tipo,el)=>{el.append(pantallas[tipo]);if(tipo==='codigo')requestAnimationFrame(()=>editor?.refrescar());};
const base='sexta-'+(movil?'tel':'pc');
const mosaico=R.crearMosaico($('.r8-mosaico'),{clave:base+'-mos',inicial:'base',presets:{
  base:movil?R.H('mundo','codigo','industria','swarm'):R.C(.55,R.H('mundo','industria','swarm'),R.H('codigo'))}});
const ventanas=R.crearEscena(root,{clave:base+'-ven',inicial:'base',presets:{base:{ventanas:[
  {tipo:'codigo',modo:movil?'boton':'ancla',lado:movil?'arriba':'der'},
  {tipo:'industria',modo:'boton',lado:'arriba'},{tipo:'swarm',modo:'boton',lado:'arriba'}]}}});
let actual;
function cambiar(v){
  actual=v;
  root.dataset.vista=v===mosaico?'mosaico':'mapa';
  R.guardar(base+'-vista',root.dataset.vista);
  if(v===ventanas) $('.r8-centro').append(pantallas.mundo);
  v.pintar();
}
function abrir(id){
  if(actual===mosaico)mosaico.mostrar(id);
  else if(id==='mundo')ventanas.cerrarDesp();
  else ventanas.abrir(id);
}
$('#layout').onclick=ev=>R.menu(ev.currentTarget,[
  ...Object.values(R.V).map(v=>({t:v.t,ico:v.ico,fn:()=>abrir(v.id)})),
  {titulo:t.layout},{t:t.mosaico,ico:'mosaico',fn:()=>cambiar(mosaico)},
  {t:t.ventanas,ico:'columnas',fn:()=>cambiar(ventanas)},
  {t:t.guardar,ico:'guardar',fn:()=>{actual.guardarMio();CB.aviso(t.guardado);}},
  {t:t.cargar,ico:'carpeta',des:!actual.presets.mio,fn:()=>actual.usar('mio')},
  {t:t.restablecer,ico:'volver',fn:()=>actual.usar('base')}
]);
cambiar(R.cargar(base+'-vista')==='mapa'?ventanas:mosaico);
const opciones={feed:[],cut:['tool','route'],supply:['material'],guard:['id'],wait:['s'],count:['id','piece']};
const proveedor={
  funciones(lang){
    const ids=bot==='WALL'?['guard',lang==='python'?'auto_target':'autoTarget','wait']:
      [p.i===0?'feed':p.i===1?'supply':'cut','count','wait'];
    return funciones.filter(f=>ids.includes(f.nombre)).map(f=>({...f,firma:opciones[f.nombre]||[],grupo:bot}));
  },
  vocabulario:lang=>({objetos:[],funciones:proveedor.funciones(lang).map(f=>f.nombre),propiedades:['id','age','confidence','hp']}),
  sugerencias:c=>['cut','supply'].includes(c.funcion)?{titulo:c.funcion,grupos:[{items:(c.funcion==='cut'?['saw','laser','store','recycle','backup']:['steel','polymer']).map(v=>({ins:JSON.stringify(v),cls:'str'}))}]}:null
};
configurar({...servicios,codemirror:window.CMGCodeMirror,vistas:true});
editor=CMGEditor.crear({raiz:$('#editor'),documento:documento(p,bot),proveedor,serie:'factory',vistas:['pseudo','bloques'],
  datos:()=>({tipos:[],red:[],lugares:[],materiales:[],sensores:[],otras:[],
    ordenes:{feed:{},supply:{material:['steel','polymer']},cut:{tool:['saw','laser'],route:['none','store','recycle'],source:['stock','backup']}},
    ladrillos:[p.i===0?'feed':p.i===1?'supply':'cut','repetir','esperar']}),
  adaptadores:{js:CMGAdaptadorJS,python:CMGAdaptadorPython},
  alCambiar(doc){p.docs[doc.id]=doc;guardar();},
  alCambiarLenguaje({documento:doc,lenguaje}){
    p.docs[doc.id]=doc;p.lenguajes[p.i+bot]=lenguaje;guardar();return documento(p,bot);
  },
  alEjecutar:()=>$('#run').click(),
  alAviso:html=>{const a=document.createElement('div');a.innerHTML=html;CB.aviso(a.textContent);}
});
window.cmg=editor.fachada;
$('#editor').addEventListener('cmg:lenguaje',()=>$('#editor .modos-codigo').hidden=bot==='WALL'||editor.documento().lenguaje!=='js');
$('#editor .modos-codigo').insertAdjacentHTML('beforeend','<button class="mini" data-modo-codigo="bloques">▦</button>');
$('#editor [data-modo-codigo="bloques"]').title=t===es?'Bloques':'Blocks';
function unidad(id){
  bot=id;$('#bot').value=id;
  if(editor.fachada.seudo?.activo)editor.fachada.seudo.aplicarModo('js');
  editor.abrir(documento(p,id));
  $('#editor .modos-codigo').hidden=id==='WALL'||editor.documento().lenguaje!=='js';
}
$('#bot').onchange=e=>unidad(e.target.value);
$('#example').textContent=t.ejemplo;
$('#example').onclick=()=>mostrar(plantilla(p.i,bot,editor.documento().lenguaje==='python',true));
const mapa=crearMapa($('#map'),seleccionar,t.puestos);
function seleccionar(id){
  const zona=$('#select');
  const esBot=unidades(p.i).includes(id);
  const accion={saw:'cut("saw", "store")',laser:'cut("laser", "store")',forge:'cut("saw", "recycle")',store:'cut("saw", "store")',
    press:p.i===0?'feed()':'cut("saw")',steel:'supply("steel")',polymer:'supply("polymer")',backup:'cut("laser", "store", "backup")'}[id];
  zona.textContent=(t.puestos[id]||id)+'  ';
  const b=document.createElement('button');
  b.textContent=esBot?t.codigo:accion?t.insertar+' · '+accion:t.industria;
  b.onclick=()=>{
    if(esBot){unidad(id);abrir('codigo');}
    else if(accion){
      if(bot==='WALL')unidad('BOT-01');
      abrir('codigo');
      editor.insertar('await '+accion+(editor.documento().lenguaje==='python'?'':';')+'\n');
    }else abrir('industria');
  };
  zona.append(b);
}
function vista(){
  $('#view').textContent=mapa.modo3?'2D':'3D';
  $('#view').disabled=!mapa.disponible;
}
vista();
$('#view').onclick=()=>{mapa.cambiar();vista();};
$('#quality').textContent=t.calidad+' · '+t.alto;
$('#quality').onclick=()=>$('#quality').textContent=t.calidad+' · '+(mapa.calidad()?t.alto:t.bajo);
$('#sector').textContent=t.mapa;
$('#sector').onclick=()=>mapa.sector();
function metricas(datos){
  return datos.map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('');
}
function industria(){
  const f=s.planta.datos();
  $('#industria').innerHTML=`<small>${t.industria} / ${letra(p.i)}</small><h2>${t.existencias}</h2>
  <div class="stats">${metricas([[t.cortes,p.stock],[t.restos,p.restos],[t.presupuesto,p.creditos],['Fe',p.kg+' kg']])}</div>
  <h2>${t.nombres[p.i]}</h2><div class="stats">${metricas([[t.placas,f.placas],[t.restos,f.restos],[t.perdida,f.perdida+' kg'],[t.energia,f.kJ+' kJ'],[t.desgaste,f.desgaste+'%']])}</div>
  <table><tr><th>${t.puestos.saw}</th><td>6 s</td><td>1 kW</td><td>6 kg + 4 kg</td></tr>
  <tr><th>${t.puestos.laser}</th><td>2 s</td><td>5 kW</td><td>6 kg + 4 kg</td></tr>
  <tr><th>${t.puestos.forge}</th><td>6 s</td><td>3 kW</td><td>12 kg → 10 kg</td></tr></table><p>${t.ayuda[2]}</p>`;
}
let proyecto=0;
const recursos=[2,2,2,2];
function investigacion(){
  const v=propuesta(p,proyecto,recursos);
  const panel=$('#swarm');
  panel.innerHTML=`<small>Swarm / ${t.presupuesto} · ${p.creditos}</small><h2>${t.swarm}</h2>
    <p>${p.abierto?t.asignar:t.bloqueo}</p><div class="stats">${t.recursos.map((r,i)=>`<label>${r}<select>${[1,2,3,4].map(j=>`<option ${j===recursos[i]?'selected':''}>${j}</option>`).join('')}</select></label>`).join('')}</div>
    <div class="preview"><b>${t.proyectos[proyecto]}</b> · ${t.bonus[v.tipo]}<p>${t.actual} ${p.bonus[v.tipo]||0} → ${t.prototipo} ${v.nivel} · ${v.precio} ${t.presupuesto}</p>
    ${v.req.length?t.requisito+' '+v.req.map(k=>t.proyectos[k]).join(' + '):''}
    <button class="primary" id="adopt" ${v.viable?'':'disabled'}>${t.adoptar}</button></div>
    ${arbol.map(([r,e],k)=>`<button class="tech ${k===proyecto?'active':''}" data-k="${k}"><small>${t.era} ${e} / ${t.ramas[r]}</small>${t.proyectos[k]} ${p.tech.includes(k)?'✓':''}</button>`).join('')}`;
  panel.querySelectorAll('select').forEach((el,i)=>el.onchange=()=>{recursos[i]=+el.value;investigacion();});
  panel.querySelectorAll('.tech').forEach(el=>el.onclick=()=>{proyecto=+el.dataset.k;investigacion();});
  $('#adopt').onclick=()=>{if(adoptar(p,proyecto,recursos)){guardar();investigacion();industria();}};
}
function nuevo(){
  $('#route').textContent=(ensayo?t.ensayo:t.campana)+' ▾';
  $('#steps').innerHTML=t.nombres.map((n,i)=>`<span title="${n}" class="${p.i===i?'active':p.logros.some(x=>x.i===i)?'done':''}">${letra(i)}</span>`).join('');
  $('#number').textContent=letra(p.i)+'   /   '+t.semilla+' '+p.semilla;
  $('h1').textContent=t.nombres[p.i];
  $('#goal').textContent=t.metas[p.i];
  $('#help summary').textContent=t.control+' · '+letra(p.i);
  $('#help p').textContent=t.ayuda[p.i];
  $('#sector').hidden=p.i<5;
  $('#bot').innerHTML=unidades(p.i).map(id=>'<option>'+id+'</option>').join('');
  unidad(unidades(p.i)[0]);
  investigacion();reiniciar(false);
}
function reiniciar(iniciar){
  s=intento(p,servicios,iniciar);
  corre=iniciar&&!s.fin;pausa=false;
  mapa.refrescar(s);
  $('#select').textContent=t.seleccion;
  $('#retry').innerHTML=ico('volver')+'<span>'+t.repetir+'</span>';
  $('#retry').title=t.repetir;
  estado();
}
function estado(){
  $('#run').innerHTML=ico(corre?'pausa':'play')+(corre?t.pausa:pausa?t.seguir:t.jugar);
  $('#next').hidden=!s.exito||!!p.terminada;
  if(p.terminada&&ensayo){$('#next').hidden=false;$('#next').textContent=t.nuevo;}
  if(!p.terminada)$('#next').textContent=ensayo&&p.i===2?t.laboratorio:p.i===9||ensayo?t.fin:t.pasar;
  $('#events').className=s.fin?(s.exito?'success':'error'):'';
  $('#events').textContent=s.fin?(s.exito?'':s.unidad+' · ')+(t.errores[s.motivo]||s.motivo):
    p.terminada?t.terminada:corre?t.marcha:pausa?t.pausa:t.lista;
  industria();pintar();
}
function pintar(){
  const f=s.planta.datos(),d=s.batalla?.d;
  const valor=d?d.bajas+d.impactos:f.n;
  $('progress').max=s.meta;$('progress').value=valor;
  $('time').textContent=(s.tick/20).toFixed(1)+' s';
  const items=d?[[t.vida,d.hp+'/'+d.max],[t.carga,d.carga],[t.bajas,d.bajas+'/'+s.meta],[t.sensor,(20/d.intervalo).toFixed(1)+' Hz'],[t.consultas,d.consultas]]:
    [[p.i<2?t.puestos.out:t.cortes,f.n+'/'+s.meta],...(p.i===1?['steel','polymer'].map(k=>[t.puestos[k],s.planta.cuenta(k,k)]):[[t.placas,f.placas],[t.restos,f.restos]]),[t.energia,f.kw+' kW']];
  if(p.i===9)items.push([t.cortes,f.n+'/2']);
  $('#counts').innerHTML=metricas(items);
}
$('#run').onclick=()=>{
  if(!corre&&!pausa)reiniciar(true);
  else {corre=!corre;pausa=!corre;estado();}
};
$('#retry').onclick=()=>reiniciar(true);
$('#next').onclick=()=>{
  if(p.terminada&&ensayo){
    Object.assign(p,inicial(true),{docs:p.docs,lenguajes:p.lenguajes,terminada:false});
    guardar();nuevo();abrir('mundo');return;
  }
  if(avanzar(p,s)){
    guardar();nuevo();abrir('mundo');
    if(p.logros.at(-1).i===5){abrir('swarm');CB.aviso(t.abierta);}
  }
};
for(const o of $('#speed').options){o.value=o.textContent;o.textContent+='×';}
nuevo();guardar();
let anterior=0,resto=0,ultimo=-1;
function cuadro(ms){
  if(corre){
    resto+=Math.min(200,ms-anterior)*Number($('#speed').value);
    while(resto>=50&&!s.fin){s.paso();resto-=50;}
    if(s.fin){corre=false;estado();}
  } else resto=0;
  anterior=ms;
  if(ultimo!==s.tick){pintar();ultimo=s.tick;if($('#industria').offsetWidth)industria();}
  mapa.dibujar(s,p.stock);
  requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);
