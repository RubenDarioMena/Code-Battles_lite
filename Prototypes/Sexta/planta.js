import { crearMotor } from './motor/index.js';
import * as catalogo from './motor/catalogo.js';
import { DT } from '../../paquetes/nucleo/index.js';

// The mixer in this workshop accepts individual deliveries, without pallet handlers.
const { zona, salidaTarima, ...mezcladora } = catalogo.MAQUINAS.mezcladora;
export const reglas = { ...catalogo, ...crearMotor({ ...catalogo, MAQUINAS: { ...catalogo.MAQUINAS, mezcladora } }) };
export const mapa = { losa:{ x0:0, x1:24, y0:0, y1:15 }, pasillo:{ x0:1, x1:23, y0:6, y1:9 } };
export const metas = [3, 2, 6, 3, 4, 5, 6, 7, 9, 10];
export function unidades(i) {
  if (i === 4) return ['BOT-01','BOT-02'];
  if (i === 9) return ['WALL','BOT-01'];
  return [i < 5 ? 'BOT-01' : 'WALL'];
}
export function crearPlanta(i) {
  const piezas = [];
  function puesto(id, clase, cx, cy, datos) {
    piezas.push({ id, clase, cx, cy, ax:cx, ay:cy+(cy<7?1.5:-1.5), ...datos });
  }
  const lote = (id,x,y,pieza,n) => puesto(id,'lugar',x,y,{tipo:'lot',tarimaInicial:n?{pieza,n}:true});
  puesto('BOT-01','obrero',6,7.5);
  if (i === 4) puesto('BOT-02','obrero',16,7.5);
  if (i===1) {
    lote('steel',4,4,'steel',2); lote('polymer',4,11,'polymer',2);
    puesto('mix','mezcladora',14,4);
  } else {
    lote('stock',3,4,'plate',i===2?5:i===4?2:3);
    puesto('press','embutidora',9,4);
    if (i!==0) {
      puesto('saw','sierra',15,4); puesto('laser','laser',15,11);
      puesto('forge','fundidora',9,11);
      lote('store',21,11);
      if (i===4) lote('backup',3,11,'plate',2);
    }
    lote('out',21,4);
  }
  const m=reglas.crear({clave:'sexta',revision:1,mapa,unidades:piezas,hitos:[{metas:[]}],inicial:{},presupuesto:0,energia:i===3?3:12});
  m.activo=true;
  const pendientes=new Map();
  const c=reglas.conectar(m,{terminarOrden(id,orden,r){ pendientes.set(id,r); }});
  let consecutivo=0, kJ=0;
  const cuenta=(id,p)=>reglas.cuantos(m,id,p) || 0;
  const n=()=>i===0?(m.producidos.dome||0):i===1?(m.producidos.charge||0):cuenta('out','shell');
  const porRobot={};
  let recoge=false;
  function* mover(id,verbo,...args) {
    c.iniciarOrden(id,{id:++consecutivo,verbo,args});
    while(!pendientes.has(id)) yield;
    const res=pendientes.get(id);
    pendientes.delete(id);
    if(res!=='ok') throw Error(res);
  }
  function* llevar(id,de,a,pieza) {
    yield* mover(id,'pickUp',de,pieza);
    yield* mover(id,'deliver',a);
  }
  function* esperar(q,p) {
    while(!m.porId[q].salida.includes(p)) {
      if(reglas.salidaLlena(m,m.porId[q])) throw Error('jam');
      yield;
    }
  }
  function* ejecutar(id,op,[tipo='saw',ruta='none',origen='stock']) {
    if(op==='feed' && i===0) {
      if(!cuenta('stock','plate')) throw Error('stock');
      yield* llevar(id,'stock','press','plate');
      while(recoge) yield;
      recoge=true;
      yield* esperar('press','dome');
      yield* llevar(id,'press','out','dome');
      recoge=false;
    } else if(op==='supply' && i===1) {
      if(!['steel','polymer'].includes(tipo)||!cuenta(tipo,tipo)) throw Error('mix');
      yield* llevar(id,tipo,'mix',tipo);
    } else if(op==='cut' && m.porId.saw && i!==1) {
      if(!['saw','laser'].includes(tipo)||!['none','store','recycle'].includes(ruta)||
        !['stock','backup'].includes(origen)||!m.porId[origen]) throw Error('args');
      if(!cuenta(origen,'plate')) {
        if(!m.porId.forge.proceso&&!cuenta('forge','plate')) throw Error('stock');
        yield* esperar('forge','plate');
        origen='forge';
      }
      yield* llevar(id,origen,'press','plate');
      while(recoge) yield;
      recoge=true;
      yield* esperar('press','dome');
      yield* llevar(id,'press',tipo,'dome');
      recoge=false;
      yield* esperar(tipo,'shell');
      yield* llevar(id,tipo,'out','shell');
      porRobot[id]=(porRobot[id]||0)+1;
      if(ruta!=='none') yield* llevar(id,tipo,ruta==='store'?'store':'forge','scrap');
    } else throw Error('args');
  }
  return {m,ejecutar,cuenta,n,porRobot,
    paso(){
      c.paso(DT,{sinHitos:true});
      kJ+=m.energia.uso*DT;
      if(i===3 && m.energia.uso>m.energia.max) throw Error('power');
    },
    datos(){
      return {n:n(), placas:cuenta('stock','plate')+cuenta('backup','plate')+cuenta('forge','plate'),
        restos:(m.producidos.scrap||0)-3*((m.producidos.plate||0)+(m.porId.forge?.proceso?1:0)),
        refundidas:m.producidos.plate||0, perdida:m.perdida, kJ:Math.round(kJ), kw:m.energia.uso,
        desgaste:(m.porId.saw?.hechos||0)*10};
    }
  };
}
