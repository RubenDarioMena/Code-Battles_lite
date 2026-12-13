import * as T from 'three';
import { GLTFLoader } from '../../shared/vendor/three-r180/loaders/GLTFLoader.js';
import { crearFabricaCV2 } from './arte/planta.js';
import { mapa, reglas } from './planta.js';

export function crearMapa(root,seleccionar,nombres){
  const plano=document.createElement('canvas'), canvas=document.createElement('canvas');
  root.append(plano,canvas);
  const ctx=plano.getContext('2d');
  const escena=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,220);
  const sol=new T.DirectionalLight(0xffedcc,2.1);
  sol.position.set(-15,35,22);
  escena.add(new T.HemisphereLight(0xfff6ed,0x97acc6,2),sol);
  escena.background=new T.Color(0x72967a);
  const ancla=new T.Group(),moviles=new T.Group(),muros=[];
  ancla.position.set(178,1,67);
  escena.add(ancla,moviles);
  const estado={escena:null,seleccionadas:new Set()};
  const planta=crearFabricaCV2(estado,{THREE:T,mapa,reglas,montarEn:ancla,radioDe:e=>reglas.RADIO[e.clase]||1});
  let render,calidad=1,cambio=true,anterior='',modo3=true,sector=false;
  const modelos={},loader=new GLTFLoader();
  const marcas=new Map();
  function bloque(parent,x,y,z,w,h,d,color){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
    m.position.set(x,y,z);parent.add(m);return m;
  }
  for(let k=0;k<14;k++){
    const z=60+k*2.85;
    const m=bloque(escena,207,1.6,z,1.8,3.6,2.78,0x475166);
    bloque(m,0,1.9,0,2.1,.25,2.79,0xe4aa59);
    bloque(m,0,2.25,0,1.6,.65,1.4,0x354050);
    muros.push(m);
  }
  bloque(escena,220,.65,76,4,.1,90,0x399baf);
  for(let j=0;j<3;j++) bloque(escena,220,.87,70+j*6,5,.55,3.7,0xc6ad81);
  if(!canvas.getContext('webgl2')) modo3=false;
  else {
    render=new T.WebGLRenderer({canvas});
    for(const nombre of ['0-1','0-2','1-1','1-2','2-1','2-2','tanque','oruga','transporte']){
      loader.load(globalThis.CBLModelos?.[nombre] ?? './arte/'+nombre+'.glb',g=>{
        if(nombre.includes('-')) escena.add(g.scene);
        else modelos[nombre]=g.scene.children.find(n=>n.name.startsWith('L0_'))??g.scene;
        cambio=true;
      });
    }
  }
  function seleccionarId(id) {
    estado.seleccionadas.clear();
    estado.seleccionadas.add(id);
    cambio=true;
    seleccionar(id);
  }
  function refrescar(s){
    estado.escena=s.planta.m;
    estado.seleccionadas.clear();
    planta.construir();
    sector=!!s.batalla;
    cambio=true;
    moviles.clear();
    for(const m of marcas.values())m.remove();
    marcas.clear();
  }
  function dibujar(s,stock){
    const w=root.clientWidth,h=root.clientHeight;
    const firma=[s.tick,s.fin,w,h,modo3,sector,calidad].join('/');
    if(!w||!h||(!cambio&&firma===anterior))return;
    anterior=firma;cambio=false;
    plano.hidden=modo3;canvas.hidden=!modo3;
    const d=s.batalla?.d;
    const ancho=sector?43:30,alto=sector?23:19;
    const x0=sector?212:190,z0=sector?76:74.5;
    const a=Math.max(ancho,alto*w/h),b=a*h/w;
    const proyectar=(x,z,y=1)=>{
      if(!modo3)return [(0.5+(x-x0)/a)*w,(.5+(z-z0)/b)*h];
      const v=new T.Vector3(x,y,z).project(cam);
      return [(v.x+1)*w/2,(1-v.y)*h/2];
    };
    if(modo3){
      const pixel=calidad?Math.min(2,devicePixelRatio):1;
      if(render.getPixelRatio()!==pixel)render.setPixelRatio(pixel);
      if(canvas.width!==Math.floor(w*pixel)||canvas.height!==Math.floor(h*pixel))render.setSize(w,h,false);
      Object.assign(cam,{left:-a/2,right:a/2,top:b/2,bottom:-b/2});
      cam.position.set(x0+9,48,z0+33);cam.lookAt(x0,1,z0);cam.updateProjectionMatrix();cam.updateMatrixWorld();
      planta.actualizar(0,s.tick*50);
      muros.forEach((m,k)=>{
        m.scale.y=d&&k<Math.round(14*(1-d.hp/d.max))?0.32:1;
        m.children[0].material.color.set(k<stock?0x48edc8:0xe4aa59);
      });
    }else{
      if(plano.width!==w*2||plano.height!==h*2){plano.width=w*2;plano.height=h*2;ctx.scale(2,2);}
      ctx.fillStyle='#15282b';ctx.fillRect(0,0,w,h);
      function zona(x,z,l,f,c){
        const [u,v]=proyectar(x,z);ctx.fillStyle=c;ctx.fillRect(u,v,l*w/a,f*h/b);
      }
      zona(178,67,24,15,'#354758');zona(178,73,24,3,'#53616a');
      zona(206,51,2,52,'#b69a68');zona(218,51,4,52,'#267485');
      for(let j=0;j<3;j++)zona(218,68+j*6,4,4,'#ae9866');
      for(const u of s.planta.m.maquinas)zona(u.cx+177,u.cy+66,2,2,u.tarea?'#71efa4':u.proceso?'#ffb45e':'#6a92b3');
    }
    const presentes=new Set();
    function marca(id,label,x,z,y,clase=''){
      const [left,top]=proyectar(x,z,y);
      let el=marcas.get(id);
      if(!el){
        el=document.createElement('button');el.onclick=()=>seleccionarId(id);
        marcas.set(id,el);root.append(el);
      }
      presentes.add(id);
      el.hidden=false;el.className='pin '+clase+(estado.seleccionadas.has(id)?' sel':'');
      el.textContent=label;el.style.left=left+'px';el.style.top=top+'px';
    }
    if(!sector)for(const u of s.planta.m.maquinas){
      const robot=reglas.esRobot(u);
      marca(u.id,nombres[u.id]||u.id,178+u.cx,67+u.cy,robot?2.6:3.6,robot?'bot':u.proceso?'on':'');
    }
    if(sector){
      marca('WALL',nombres.WALL+' '+d.hp+'/'+d.max,207,63,4);
      marca('ford',nombres.ford,220,64,1);
      for(const e of d.enemigos){
        if(e.inicio>d.tick)continue;
        const x=231-e.avance*23,z=70+e.fila*6;
        let obj=moviles.getObjectByName('u'+e.id);
        const modelo=modelos[e.fila===1?'oruga':'tanque'];
        if(!obj&&modelo){
          obj=modelo.clone();obj.name='u'+e.id;obj.rotation.y=Math.PI/2;
          moviles.add(obj);
        }
        if(obj){obj.position.set(x,1.15,z);obj.scale.set(1.2,e.hp?1.2:.22,1.2);}
        if(e.hp)marca('u'+e.id,'#'+e.id+' '+('◆'.repeat(e.hp)),x,z,3.4,'foe');
        else if(!modo3)marca('u'+e.id,'×',x,z,1,'debris');
      }
      if(!moviles.getObjectByName('aliado')&&modelos.transporte){
        const u=modelos.transporte.clone();u.name='aliado';u.position.set(204,1,76);moviles.add(u);
      }
      for(const [j,f] of d.flashes.entries()){
        marca('fx'+j,calidad?'✷':'•',231-f.avance*23,70+f.fila*6,2,'flash');
      }
    }
    for(const [id,el]of marcas)if(!presentes.has(id))el.hidden=true;
    if(modo3)render.render(escena,cam);
  }
  return {refrescar,dibujar,get disponible(){return !!render;},get modo3(){return modo3;},
    cambiar(){modo3=!!render&&!modo3;},sector(){sector=!sector;},calidad(){calidad=1-calidad;return calidad;}};
}
