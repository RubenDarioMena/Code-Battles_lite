import { asentar, apoyos, reservaFabrica } from './apoyo.js';
import { superficie, acabadoTerreno } from './terreno.js';
import { consultaMuralla, marcarAdarve, montarPuertas, piezasPorton } from './porton.js';
import { montarCable } from './cable.js';

async function leer(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Maqueta · ${url} (HTTP ${r.status})`);
  return r.json();
}

async function enLotes(entradas, montar) {
  let siguiente = 0;
  async function trabajador() {
    while (siguiente < entradas.length) await montar(entradas[siguiente++]);
  }
  await Promise.all(Array.from({ length: Math.min(4, entradas.length) }, trabajador));
}

function marcar(obj, clave) {
  obj.userData.vocabulario = clave;
  if (obj.isMesh) obj.castShadow = obj.receiveShadow = true;
  return obj;
}

function nivelDetalle(gltf) {
  return gltf.scene.children.find(n => n.name.startsWith('L0_')) ?? gltf.scene;
}

function integrarBrazo(carro, gltf) {
  const anterior = carro.getObjectByName('torreta');
  const brazo = nivelDetalle(gltf).clone(true);
  const torreta = brazo.getObjectByName('L0_torreta');
  const cuerpo = anterior.parent;
  const montaje = torreta.getWorldPosition(anterior.position.clone());
  brazo.position.add(anterior.position).sub(montaje);
  for (const nombre of ['hombro', 'codo', 'muneca', 'dedo_i', 'dedo_d']) {
    brazo.getObjectByName('L0_' + nombre).quaternion.copy(anterior.getObjectByName(nombre).quaternion);
  }
  // Se conservan los pivotes del clip original, sin duplicar la silueta del brazo.
  const mallasDuplicadas = [];
  anterior.traverse(n => { if (n.isMesh) mallasDuplicadas.push(n); });
  brazo.traverse(n => {
    if (n.isMesh && !torreta.getObjectById(n.id)) mallasDuplicadas.push(n);
  });
  mallasDuplicadas.forEach(n => n.removeFromParent());
  anterior.removeFromParent();
  cuerpo.add(brazo, anterior);
}

export async function montarEscena({ THREE, renderer, escena, parametros, ruta, cargarGLB }) {
  const d = await leer(ruta('escena.json'));
  const sitios = await leer(ruta(d.kit.colocaciones));
  const raiz = new THREE.Group();
  raiz.name = 'Code Battle · Maqueta';
  const anclas = { fabrica: new THREE.Group(), vfx: new THREE.Group() };
  for (const [nombre, grupo] of Object.entries(anclas)) {
    grupo.name = nombre;
    marcar(grupo, nombre);
    raiz.add(grupo);
  }
  const acabados = [], terrenos = [], lotesVegetacion = [], lotesDecorado = [];
  const materiales = [], unidades = new Map(), plantillas = new Map();
  let papel;
  async function pieza(archivo) {
    const gltf = await cargarGLB(archivo);
    const malla = gltf.scene.getObjectByProperty('isMesh', true);
    if (!papel) {
      papel = malla.material.clone();
      for (const tex of [papel.map, papel.normalMap]) {
        if (tex) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      }
    }
    return malla.geometry;
  }
  const trozos = [];
  for (let f = 0; f < d.terreno.filas; f++) {
    for (let c = 0; c < d.terreno.columnas; c++) trozos.push(`terreno-${f}-${c}`);
  }
  await enLotes(trozos, async nombre => {
    // Solo el terreno cambia de pigmento y grosor. Su copia pertenece al montaje.
    const geo = (await pieza(d.terreno.directorio + nombre + '.glb')).clone();
    const malla = marcar(new THREE.Mesh(geo, papel), 'maqueta.' + nombre);
    malla.name = nombre;
    raiz.add(malla);
    terrenos.push(malla);
    acabados.push(acabadoTerreno(THREE, malla, d.terreno.canto));
  });
  const suelo = superficie(terrenos, d.terreno.metros);
  const cable = montarCable(THREE, terrenos, d.cable, marcar);
  raiz.add(cable.malla);
  let losa = null, cajaLosa = null, revisarLosa = true;
  const rayoLosa = new THREE.Raycaster();
  rayoLosa.ray.direction.set(0, -1, 0);
  const alturaEn = (x, z) => {
    const h = suelo(x, z);
    if (cajaLosa && x >= cajaLosa.min.x && x <= cajaLosa.max.x && z >= cajaLosa.min.z && z <= cajaLosa.max.z) {
      rayoLosa.ray.origin.set(x, cajaLosa.max.y + 1, z);
      return Math.max(h, rayoLosa.intersectObject(losa, false)[0]?.point.y ?? h);
    }
    return h;
  };
  const fabrica = d.fabrica;
  anclas.fabrica.position.set(fabrica.x, alturaEn(fabrica.x, fabrica.y), fabrica.y);
  anclas.fabrica.rotation.y = -fabrica.giro;

  const reserva = reservaFabrica(fabrica);
  function cambioFabrica() { revisarLosa = true; }
  anclas.fabrica.addEventListener('childadded', cambioFabrica);
  anclas.fabrica.addEventListener('childremoved', cambioFabrica);
  const lotes = new Map();
  const indiceMuro = { lienzo: 0, torre: 0 };
  for (const original of sitios) {
    const nombre = original.pieza;
    let punto = original, clave = 'decorado.' + nombre, archivo = d.kit.directorio + nombre + '.glb';
    let escala = [punto.escala, punto.escala, punto.escala];
    if (Object.hasOwn(indiceMuro, nombre)) {
      punto = { ...original, ...d.muralla[nombre][indiceMuro[nombre]++] };
      const tipo = punto.tipo ?? 'tramo', perfil = d.muralla.escalaPerfil;
      clave = 'muralla.' + tipo;
      archivo = d.muralla.directorio + d.muralla.modelos[tipo] + '.glb';
      // El tramo y las hiladas estrechas del torreón comparten grosor en el kit.
      // Un pequeño resalte evita caras coplanares donde se solapan.
      const fondo = tipo === 'torreon' ? perfil * 1.015 : perfil;
      escala = [tipo === 'tramo' ? (punto.largo ?? punto.escala * 7) / 7 : perfil, perfil * d.muralla.escalaAlto, fondo];
    }
    if (!lotes.has(clave)) lotes.set(clave, { clave, archivo, puntos: [] });
    lotes.get(clave).puntos.push({ punto, escala });
  }
  const muros = [];
  const cotaPorton = suelo(...d.muralla.puerta);
  await enLotes([...lotes.values()], async ({ clave, archivo, puntos }) => {
    const original = await pieza(archivo);
    marcarAdarve(original, clave);
    const huella = apoyos(original);
    const esMuro = clave.startsWith('muralla.');
    const porGeometria = new Map();
    const obj = new THREE.Object3D();
    for (const { punto: p, escala } of puntos) {
      obj.position.set(p.x, 0, p.y);
      obj.rotation.y = -p.giro;
      obj.scale.fromArray(escala);
      const geo = asentar(obj, original, huella, suelo, esMuro, reserva);
      if (!porGeometria.has(geo)) porGeometria.set(geo, []);
      porGeometria.get(geo).push(obj.matrix.clone());
    }
    if (clave === 'muralla.tramo') {
      for (const { geometria, desde, hasta, x, fondo, cota } of piezasPorton(THREE, original, d.muralla, cotaPorton)) {
        obj.position.set(x, cota ?? 0, (desde + hasta) / 2);
        obj.rotation.y = -Math.PI / 2;
        obj.scale.set((hasta - desde) / 7, 1, fondo / 3.2);
        obj.updateMatrix();
        const geo = cota === undefined
          ? asentar(obj, geometria, apoyos(geometria), suelo, true, reserva, cotaPorton)
          : geometria;
        geo.userData.dintel = cota !== undefined;
        if (!porGeometria.has(geo)) porGeometria.set(geo, []);
        porGeometria.get(geo).push(obj.matrix.clone());
      }
    }
    for (const [geo, matrices] of porGeometria) {
      const malla = marcar(new THREE.InstancedMesh(geo, papel, matrices.length), clave);
      malla.name = clave;
      matrices.forEach((matriz, i) => malla.setMatrixAt(i, matriz));
      if (!esMuro) lotesDecorado.push({ malla, total: matrices.length });
      if (esMuro) muros.push(malla);
      if (/\.(pino-alto|pino-joven|espigas)$/.test(clave)) {
        lotesVegetacion.push(malla);
        malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      }
      malla.computeBoundingSphere();
      malla.boundingSphere.radius += .25;
      raiz.add(malla);
    }
  });

  const alturaMuralla = consultaMuralla(THREE, muros, alturaEn);
  raiz.updateMatrixWorld(true);
  const puertas = montarPuertas(THREE, raiz, (await cargarGLB(d.muralla.vano.glb)).scene, d.muralla, cotaPorton, marcar);
  await enLotes(Object.entries(d.modelos), async ([clave, modelo]) => {
    let gltf;
    try {
      gltf = await cargarGLB(modelo.glb);
    } catch (error) {
      // El contrato permite modelos pendientes, pero un GLB malformado debe aflorar en QA.
      if (error?.response?.status !== 404 && !/\b404\b/.test(String(error))) throw error;
      console.info(`Maqueta · pendiente ${clave} (${modelo.glb})`);
      return;
    }
    const base = new THREE.Group();
    base.animations = gltf.animations;
    // Los GLB de CV2 llevan niveles hermanos con un rig completo por nivel.
    const fuente = nivelDetalle(gltf).clone(true);
    if (modelo.brazo) integrarBrazo(fuente, await cargarGLB(modelo.brazo));
    const paleta = new Map();
    function material(original) {
      if (!paleta.has(original)) {
        const copia = original.clone();
        paleta.set(original, copia);
        materiales.push({ copia, rugosidad: original.roughness, bando: modelo.bando, tono: modelo.tono });
      }
      return paleta.get(original);
    }
    fuente.traverse(n => {
      marcar(n, clave);
      if (!n.isMesh && (n.userData.rig || (n.name.startsWith('L0_') && !n.name.endsWith('_malla')))) {
        n.userData.pivote = n.name.replace(/^L0_/, '');
      }
      if (n.isMesh) n.material = Array.isArray(n.material) ? n.material.map(material) : material(n.material);
    });
    // Se conserva el nombre que realmente trae cada GLB para getObjectByName y AnimationMixer.
    const caja = new THREE.Box3().setFromObject(fuente, true);
    fuente.position.y -= caja.min.y + (caja.max.y - caja.min.y) * (modelo.enterrada ?? 0);
    base.add(fuente);
    marcar(base, clave);
    plantillas.set(clave, () => base.clone(true));
  });

  for (const u of d.unidades) {
    const obj = plantillas.get(u.clave)?.();
    if (!obj) continue;
    obj.name = u.id;
    const apoyo = u.apoyo === 'muralla' ? alturaMuralla : alturaEn;
    obj.position.set(u.x, apoyo(u.x, u.y), u.y);
    obj.userData.apoyo = u.apoyo ?? 'terreno';
    obj.rotation.y = -u.giro;
    unidades.set(u.id, obj);
    raiz.add(obj);
  }
  const sol = new THREE.DirectionalLight();
  const relleno = new THREE.DirectionalLight();
  sol.name = 'Sol'; relleno.name = 'Relleno';
  sol.castShadow = true;
  sol.target.position.set(d.terreno.metros[0] / 2, 0, d.terreno.metros[1] / 2);
  relleno.target.position.copy(sol.target.position);
  raiz.add(sol, sol.target, relleno, relleno.target);
  Object.assign(sol.shadow.camera, { left: -229, right: 229, top: 174, bottom: -174, near: 5, far: 680 });
  sol.shadow.camera.updateProjectionMatrix();
  sol.shadow.bias = -.00004;
  sol.shadow.normalBias = .014;
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.AgXToneMapping;
  let viento = 0;
  function aplicar(p) {
    for (const [grupo, luz] of [['sol', sol], ['relleno', relleno]]) {
      const k = 'luz.' + grupo + '.';
      luz.color.set(p[k + 'color']);
      luz.intensity = p[k + 'intensidad'];
      luz.position.fromArray(p[k + 'direccion']).normalize().multiplyScalar(325).add(luz.target.position);
    }
    const px = Math.min(p['calidad.sombras.tamano'], renderer.capabilities.maxTextureSize);
    if (sol.shadow.mapSize.x !== px) {
      sol.shadow.mapSize.setScalar(px);
      sol.shadow.map?.dispose();
      sol.shadow.map = null;
      sol.shadow.needsUpdate = true;
    }
    sol.shadow.intensity = p['sombra.contacto.intensidad'];
    renderer.toneMappingExposure = p['luz.exposicion'];
    escena.background = new THREE.Color(p[d.terreno.fondo]);
    escena.fog = new THREE.FogExp2(escena.background, p['cielo.niebla.densidad']);
    for (const { copia, rugosidad, bando, tono } of materiales) {
      copia.roughness = THREE.MathUtils.clamp(rugosidad + p['material.miniatura.rugosidad'], .04, 1);
      if (copia.name === 'rol') copia.color.set(tono ?? p['bando.' + bando + '.color']);
    }
    papel.normalScale.setScalar(p['material.papel.grano']);
    cable.aplicar(p);
    for (const acabado of acabados) acabado(p);
    for (const { malla, total } of lotesDecorado) malla.count = Math.round(total * p['maqueta.decorado.densidad']);
    viento = p['maqueta.decorado.viento'];
    for (const u of d.unidades) {
      const obj = unidades.get(u.id);
      if (obj && u.pose?.altura) obj.position.y = alturaEn(obj.position.x, obj.position.z) + p[u.pose.altura];
    }
  }
  function actualizar(dt, t) {
    // El motor cuelga la planta después del montaje. Su losa ofrece una
    // superficie transitable también a las unidades del guion.
    if (revisarLosa) {
      revisarLosa = false;
      const anteriores = new Map([...unidades.values()].filter(u => u.userData.apoyo !== 'muralla')
        .map(u => [u, alturaEn(u.position.x, u.position.z)]));
      losa = null;
      anclas.fabrica.traverse(n => {
        if (n.isMesh && n.userData.vocabulario === 'fabrica.losa') losa = n;
      });
      losa?.updateWorldMatrix(true, false);
      cajaLosa = losa ? new THREE.Box3().setFromObject(losa, true) : null;
      for (const [u, antes] of anteriores) u.position.y += alturaEn(u.position.x, u.position.z) - antes;
    }
    // Cizalla alrededor del pie. Sombra y dibujo leen las mismas matrices.
    for (const malla of lotesVegetacion) {
      const a = malla.instanceMatrix.array;
      for (let i = 0; i < malla.count * 16; i += 16) {
        const fase = t * 1.6 + a[i + 12] * .11 + a[i + 14] * .07;
        a[i + 4] = a[i + 5] * .028 * viento * Math.sin(fase);
      }
      malla.instanceMatrix.needsUpdate = true;
    }
  }
  function medir() {
    let triangulos = 0, mallas = 0, instancias = 0;
    raiz.traverseVisible(n => {
      if (!n.isMesh) return;
      mallas++;
      const cantidad = n.isInstancedMesh ? n.count : 1;
      if (n.isInstancedMesh) instancias += cantidad;
      triangulos += (n.geometry.index?.count ?? n.geometry.attributes.position.count) * cantidad / 3;
    });
    return { triangulos, mallas, instancias };
  }
  aplicar(parametros);
  escena.add(raiz);
  return { raiz, sol, anclas, unidades, plantillas, alturaEn, alturaMuralla, puertas, aplicar, actualizar, medir };
}
