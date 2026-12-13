import { mulberry32 } from '../../paquetes/nucleo/index.js';
import { metas } from './planta.js';

export function defensa(i,p) {
  const azar=mulberry32(p.semilla);
  const b=p.bonus;
  const intervalo=Math.max(4,(i===7?36:18)-(b.sensor||0)*2);
  const enemigos=Array.from({length:metas[i]},(_,j)=>({
    id:j+1, fila:Math.floor(azar()*3), inicio:j*(i===8?19:42),
    hp:i>=6 && j%3===1?2:1, avance:0, vel:0.003+azar()*.002
  }));
  const max=Math.max(1,p.stock)+(b.materials||0);
  const d={enemigos,max,hp:max,intervalo,eco:null,tick:0,bajas:0,impactos:0,consultas:0,
    carga:(i===8?12:i===7?10:i===6?9:24)+(b.efficiency||0), masa:0, flashes:[]};
  const vivos=()=>enemigos.filter(e=>e.inicio<=d.tick&&e.hp>0);
  function leer(){
    d.consultas++;
    if(!d.eco) return null;
    const age=(d.tick-d.eco.tick)/20;
    return {id:d.eco.id, hp:d.eco.hp, age, confidence:Math.max(.1,1-age*.45)};
  }
  function* ejecutar(op,[id,potencia=1]) {
    if(op!=='guard'||![1,2].includes(potencia)) throw Error('args');
    if(d.carga<potencia) throw Error('empty');
    d.carga-=potencia;
    const e=vivos().find(u=>u.id===id);
    if(e){
      e.hp=Math.max(0,e.hp-potencia);
      d.flashes.push({tick:d.tick,fila:e.fila,avance:e.avance,destruido:!e.hp});
      if(!e.hp){ d.bajas++; d.masa+=e.fila===1?8:4; }
    }
    for(let j=0;j<Math.max(6,16-(b.speed||0));j++) yield;
  }
  function paso(){
    d.tick++;
    d.flashes=d.flashes.filter(f=>d.tick-f.tick<12);
    for(const e of vivos()){
      e.avance+=e.vel*(e.hp===1?.85:1);
      if(e.avance>=1){d.hp=Math.max(0,d.hp-4*e.hp); d.impactos++; e.hp=0;}
    }
    if(d.tick===1 || d.tick%intervalo===0){
      const e=vivos().sort((a,b)=>b.avance-a.avance)[0];
      d.eco=e && {id:e.id,hp:e.hp,tick:d.tick};
    }
  }
  return {d,paso,leer,ejecutar};
}
