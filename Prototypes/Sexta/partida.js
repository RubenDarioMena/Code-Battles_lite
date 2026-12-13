import { crearInterprete } from '../../paquetes/interprete/index.js';
import { crearPython } from '../../paquetes/lenguaje/index.js';
import { crearPlanta, metas, unidades } from './planta.js';
import { defensa } from './defensa.js';

export function inicial(practica=false){
  return {version:1, practica, i:practica?2:0, semilla:63307, stock:0, domos:0, mezclas:0, restos:0, kg:0,
    creditos:0,abierto:false,tech:[],bonus:{},docs:{},lenguajes:{},logros:[]};
}
export const funciones=['feed','cut','supply','guard','wait','autoTarget','auto_target','count'].map(nombre=>({
  nombre,destino:nombre,await:!['autoTarget','auto_target','count'].includes(nombre)
}));
export function plantilla(i,id,py=false,ejemplo=false) {
  const repetir=(n,cuerpo)=>py?'for i in range('+n+'):\n    '+cuerpo.join('\n    ')+'\n':
    'for (let i = 0; i < '+n+'; i++) {\n  '+cuerpo.join('\n  ')+'\n}\n';
  const cmd=s=>py?'await '+s:'await '+s+';';
  if(id==='WALL'){
    if(i===5&&!ejemplo)return py?'while False:\n    t = auto_target()\n    if t:\n        await guard(t.id)\n    else:\n        await wait(0.1)\n':
      'while (false) {\n  const t = autoTarget();\n  if (t) {\n    await guard(t.id);\n  } else {\n    await wait(0.1);\n  }\n}\n';
    const espera=ejemplo && i>=7;
    if(py) return 'last = 0\nwhile True:\n    t = auto_target()\n    if t'+(espera?' and t.id != last':'')+':\n        await guard(t.id'+(ejemplo?', t.hp':'')+')\n        last = t.id\n    else:\n        await wait(0.1)\n';
    return 'let last = 0;\nwhile (true) {\n  const t = autoTarget();\n  if (t'+(espera?' && t.id !== last':'')+') {\n    await guard(t.id'+(ejemplo?', t.hp':'')+');\n    last = t.id;\n  } else {\n    await wait(0.1);\n  }\n}\n';
  }
  if(i===0) return repetir(ejemplo?3:1,[cmd('feed()')]);
  if(i===1) return repetir(2,[cmd('supply("steel")'),...(ejemplo?[cmd('supply("polymer")')]:[])]);
  if(i===4) return repetir(2,[cmd(id==='BOT-02'&&ejemplo?'cut("laser", "store", "backup")':'cut("saw", "store")')]);
  if(i===9) return repetir(ejemplo?2:1,[cmd('cut("laser", "store")')]);
  if(i===3) return repetir(3,[cmd(ejemplo?'cut("saw", "store")':'cut("laser", "store")')]);
  return repetir(ejemplo?7:6,[cmd(ejemplo?'cut("saw", "recycle")':'cut("saw")')]);
}
export function documento(p,id,lang=p.lenguajes[p.i+id]||'js') {
  const clave=p.i+'-'+id+'-'+lang;
  return p.docs[clave]??{id:clave,lenguaje:lang,texto:plantilla(p.i,id,lang==='python'),revision:0};
}

// Resume each interpreted program only at fixed simulation boundaries.
function programa(doc,api,{acorn,lezer}){
  let texto=doc.texto, py;
  if(doc.lenguaje==='python'){
    const traductor=crearPython({lezer});
    const t=traductor.traducir(texto,{funciones,propiedades:['hp','id','age','confidence']});
    if(!t.ok) throw Error(t.diagnosticos[0].mensaje);
    texto=t.js; py=traductor.preludio();
  }
  let tarea,fin=false,error;
  const globales={__py:py, count:api.cuenta,autoTarget:api.leer,auto_target:api.leer};
  for(const {nombre,await:accion} of funciones) if(accion) globales[nombre]=(...args)=>{
    if(tarea) throw Error('await');
    return new motor.Promise(resolver=>{tarea={it:api.orden(nombre,args),resolver};});
  };
  const motor=crearInterprete({acorn,presupuesto:80000,globales});
  motor.ejecutar('(async()=>{\n'+texto+'\n})()').then(()=>fin=true,e=>error=e);
  motor.vaciarTrabajos();
  return {paso(){
    if(error) throw error;
    if(tarea&&tarea.it.next().done){
      const r=tarea.resolver; tarea=null;
      motor.reiniciarPresupuesto(); r(true); motor.vaciarTrabajos();
    }
    if(error) throw error;
    return fin&&!tarea;
  },cerrar(){motor.liberar();}};
}
export function intento(p,servicios,arrancar=true) {
  const i=p.i,planta=crearPlanta(i), batalla=i>=5?defensa(i,p):null;
  const s={i,planta,batalla,tick:0,fin:false,exito:false,motivo:'',unidad:'',meta:metas[i]};
  const pilotos=[];
  function terminar(motivo,exito=false){
    s.fin=true; s.motivo=motivo; s.exito=exito;
    planta.m.activo=false;
    for(const piloto of pilotos) piloto.cerrar();
  }
  function* orden(id,op,args){
    if(op==='wait'){
      if(!Number.isFinite(args[0])||args[0]<0) throw Error('args');
      for(let t=0;t<Math.max(1,args[0]*20);t++) yield;
    } else if(id==='WALL') yield* batalla.ejecutar(op,args);
    else yield* planta.ejecutar(id,op,args);
  }
  if(arrancar) try{
    for(const id of unidades(i)){
      s.unidad=id;
      pilotos.push(programa(documento(p,id),{cuenta:planta.cuenta,leer:()=>batalla?.leer()??null,
        orden:(op,args)=>orden(id,op,args)},servicios));
    }
  }catch(e){terminar(e.message);}
  s.paso=()=>{
    if(s.fin||!arrancar) return;
    try{
      s.tick++;
      planta.paso();
      batalla?.paso();
      const listos=pilotos.map((r,k)=>{s.unidad=unidades(i)[k];return r.paso();});
      if(batalla){
        const d=batalla.d;
        if(d.hp<=0) return terminar('breach');
        if(d.bajas+d.impactos===s.meta&&(i!==9||planta.n()>=2)) return terminar('won',true);
        if(i===9&&listos[1]&&planta.n()<2)return terminar('dual');
        if(listos[0]&&d.bajas+d.impactos<s.meta)return terminar('offline');
      } else if(listos.every(Boolean)&&!planta.m.estaciones.some(q=>q.proceso)){
        if(i===4&&Object.keys(planta.porRobot).length<2) return terminar('pair');
        if(planta.n()>=s.meta)return terminar('won',true);
        return terminar(i===1?'mix':'short');
      }
      if(s.tick>12000) terminar('timeout');
    }catch(e){terminar(e.message||String(e));}
  };
  return s;
}

// Commit only when leaving a successful attempt. A replay always starts from the same checkpoint.
export function avanzar(p,s){
  if(!s.exito||p.i!==s.i||p.terminada) return false;
  const f=s.planta.datos(),d=s.batalla?.d;
  if(p.i===0)p.domos+=f.n;
  else if(p.i===1)p.mezclas+=f.n;
  else {p.stock+=f.n;p.restos+=f.restos;}
  if(d){
    p.abierto=true; p.kg+=d.masa;
    p.creditos+=12+Math.floor(p.kg/12);p.kg%=12;
  }
  p.logros.push({i:p.i,semilla:p.semilla,ticks:s.tick,n:d?.bajas??f.n});
  if(p.i===9||(p.practica&&p.i===5)) p.terminada=true;
  else p.i=p.practica?5:p.i+1;
  p.semilla+=71;
  return true;
}
