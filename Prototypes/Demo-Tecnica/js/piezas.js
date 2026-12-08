import { crearActores } from './actores.js';

// Vuelo de destruccion-piezas: gravedad, restitución, rozamiento y amortiguación angular.
// Se hornea una trayectoria corta por malla a 60 Hz; saltar en el guion solo cambia la muestra.
const PASO = 1 / 60;
const MUESTRAS = 6 * 60 + 1;
const GRAVEDAD = 9.81;
const CLAVE = 'destruccion.piezas';
// Restos (feedback del autor, 6 dic.): las piezas grandes quedan en el campo; las menores se hunden en el terreno
// y la rotura puede dejar un montón de materia reciclable donde se hundieron.
const MATERIA = 'destruccion.materia';
const CRISTALES = 5;
const suave = k => (k = Math.min(1, Math.max(0, k)), k * k * (3 - 2 * k));

export function crearPiezas(THREE, grupo, mundo, guion, dt, golpes) {
  const rot = new THREE.Quaternion(), giro = new THREE.Quaternion();
  const centro = new THREE.Vector3(), escala = new THREE.Vector3(), brazo = new THREE.Vector3(), impulso = new THREE.Vector3();
  const punto = new THREE.Vector3();
  let potencia, alturaDron, minimo = .9, hundir = 1.6, probabilidad = .7;
  const roturas = [];
  for (const golpe of golpes) {
    const actor = guion?.porId?.get(golpe.unidad);
    const unidad = mundo.unidades.get(golpe.unidad);
    if (!unidad) continue;
    const modelo = (actor && mundo.plantillas?.get(actor.clave)?.()) || unidad.clone(true);
    modelo.visible = true;
    const copias = { ...mundo, raiz: new THREE.Group(), unidades: new Map([[golpe.unidad, modelo]]) };
    copias.raiz.add(modelo);
    const animador = actor && crearActores({
      THREE, mundo: copias, dt, guion: { actores: [actor], sucesos: guion.sucesos },
    });
    const trozos = new THREE.Group();
    trozos.name = CLAVE;
    trozos.userData.vocabulario = CLAVE;
    trozos.visible = false;
    grupo.add(trozos);
    const piezas = [];
    modelo.traverseVisible(original => {
      if (!original.isMesh || original.isSkinnedMesh || original.isInstancedMesh) return;
      const geo = original.geometry;
      geo.computeBoundingBox();
      const caja = geo.boundingBox;
      if (caja.isEmpty()) return;
      const pivote = new THREE.Group();
      const malla = original.clone(false);
      malla.matrixAutoUpdate = true;
      malla.rotation.set(0, 0, 0);
      malla.visible = true;
      malla.userData = { vocabulario: CLAVE, unidad: golpe.unidad };
      // Materiales y geometría compartidos con la unidad para conservar el acabado de Astra.
      pivote.add(malla);
      trozos.add(pivote);
      pivote.userData.vocabulario = CLAVE;
      const medio = caja.getCenter(new THREE.Vector3());
      const cantos = [];
      for (const x of [caja.min.x, caja.max.x]) for (const y of [caja.min.y, caja.max.y]) for (const z of [caja.min.z, caja.max.z]) {
        cantos.push(new THREE.Vector3(x - medio.x, y - medio.y, z - medio.z));
      }
      const posiciones = geo.attributes.position;
      const vertices = [], vistos = new Set();
      for (let i = 0; i < posiciones.count; i++) {
        const x = posiciones.getX(i) - medio.x, y = posiciones.getY(i) - medio.y, z = posiciones.getZ(i) - medio.z;
        const id = x + '/' + y + '/' + z;
        if (vistos.has(id)) continue;
        vistos.add(id);
        vertices.push(x, y, z);
      }
      piezas.push({ original, pivote, malla, medio, cantos, limites: cantos.map(v => v.clone()),
        vertices: Float32Array.from(vertices), escalados: new Float32Array(vertices.length), reposo: 0,
        pista: new Float64Array(MUESTRAS * 7), eje: new THREE.Vector3(), n: 0 });
    });
    roturas.push({ golpe, actor, modelo, animador, trozos, piezas });
  }

  // Soporte inferior del volumen orientado. Se sondea el terreno bajo cada esquina y su centro.
  function apoyo(pieza, x, z, q, k) {
    let altura = -Infinity, bajo = Infinity;
    for (const limite of pieza.limites) {
      punto.copy(limite).multiplyScalar(k).applyQuaternion(q);
      bajo = Math.min(bajo, punto.y);
      altura = Math.max(altura, mundo.alturaEn(x + punto.x, z + punto.z) - punto.y);
    }
    return Math.max(altura, mundo.alturaEn(x, z) - bajo) + .005;
  }

  // Los rellanos y escalones de la maqueta pueden quedar entre las esquinas.
  // Comprueba los vértices del GLB; el reposo conserva el resultado calculado al hornear.
  function contacto(pieza, x, z, q, k) {
    let altura = -Infinity;
    const vertices = pieza.escalados;
    for (let i = 0; i < vertices.length; i += 3) {
      punto.set(vertices[i] * k, vertices[i + 1] * k, vertices[i + 2] * k).applyQuaternion(q);
      altura = Math.max(altura, mundo.alturaEn(x + punto.x, z + punto.z) - punto.y);
    }
    return altura + .005;
  }

  function hornear(pieza, golpe, i) {
    const { original, pivote, malla, medio, cantos, limites, vertices, escalados, pista, eje } = pieza;
    original.matrixWorld.decompose(centro, rot, escala);
    centro.copy(medio).applyMatrix4(original.matrixWorld);
    malla.scale.copy(escala);
    malla.position.copy(medio).multiply(escala).negate();
    for (let j = 0; j < cantos.length; j++) limites[j].copy(cantos[j]).multiply(escala);
    for (let j = 0; j < vertices.length; j += 3) {
      escalados[j] = vertices[j] * escala.x;
      escalados[j + 1] = vertices[j + 1] * escala.y;
      escalados[j + 2] = vertices[j + 2] * escala.z;
    }

    // La dirección se aleja del impacto. Una perturbación sembrada suelta también los componentes centrales.
    const fase = golpe.muestra(i * 3) * Math.PI * 2;
    brazo.set(centro.x - golpe.x, centro.y - golpe.altura, centro.z - golpe.y);
    impulso.set(brazo.x + Math.cos(fase) * .42, 0, brazo.z + Math.sin(fase) * .42).normalize();
    const peso = .7 + Math.min(1.1, limites[7].distanceTo(limites[0]) * .23);
    const velocidad = potencia * (2 + golpe.muestra(i * 3 + 1) * 2.2) / peso;
    impulso.multiplyScalar(velocidad);
    impulso.y = velocidad * (.58 + golpe.muestra(i * 3 + 2) * .48);
    eje.crossVectors(brazo, impulso).add(punto.set(Math.cos(fase), .4, Math.sin(fase))).normalize();
    let omega = potencia * (2 + golpe.muestra(i * 3 + 2) * 4);
    let apoyos = 0;
    let x = centro.x, z = centro.z, y = Math.max(centro.y, apoyo(pieza, x, z, rot, 1));
    for (let paso = 0; paso < MUESTRAS; paso++) {
      const base = paso * 7;
      pista[base] = x;
      pista[base + 1] = y;
      pista[base + 2] = z;
      rot.toArray(pista, base + 3);
      pieza.n = paso;
      if (apoyos >= 18) break;
      x += impulso.x * PASO;
      z += impulso.z * PASO;
      impulso.y -= GRAVEDAD * PASO;
      y += impulso.y * PASO;
      rot.premultiply(giro.setFromAxisAngle(eje, omega * PASO)).normalize();
      const suelo = apoyo(pieza, x, z, rot, 1);
      if (y <= suelo) {
        y = suelo;
        impulso.x *= .79;
        impulso.z *= .79;
        impulso.y = Math.abs(impulso.y) * .22;
        omega *= .84;
        apoyos = impulso.lengthSq() < .11 ** 2 && omega < .11 ? apoyos + 1 : 0;
      } else apoyos = 0;
    }
    const final = pieza.n * 7;
    pieza.reposo = contacto(pieza, pista[final], pista[final + 2], rot.fromArray(pista, final + 3), 1);
    // Lado mayor de la pieza ya escalada: decide si queda en el campo o se hunde.
    pieza.tamano = Math.max(...['x', 'y', 'z'].map(e => Math.abs(limites[7][e] - limites[0][e])));
    pivote.userData.tamano = pieza.tamano;
    pivote.scale.setScalar(1);
  }

  // Materia reciclable: cristales instanciados, un montón por rotura que haya hundido piezas.
  const cristal = new THREE.OctahedronGeometry(1, 0);
  const brillo = new THREE.MeshStandardMaterial({ color: 0x47d9a8, emissive: 0x179c74, emissiveIntensity: .85, roughness: .35, metalness: .1, flatShading: true });
  const materia = new THREE.InstancedMesh(cristal, brillo, Math.max(1, roturas.length * CRISTALES));
  materia.name = MATERIA;
  materia.userData.vocabulario = MATERIA;
  materia.frustumCulled = false;
  materia.castShadow = true;
  grupo.add(materia);
  const nada = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4(), e = new THREE.Euler();
  for (let i = 0; i < materia.count; i++) materia.setMatrixAt(i, nada);

  function colocarMateria() {
    for (const r of roturas) {
      const hundidas = r.piezas.filter(pz => pz.tamano < minimo);
      r.materia = null;
      if (!hundidas.length || r.golpe.muestra(9001) >= probabilidad) continue;
      let x = 0, z = 0;
      for (const { pista, n } of hundidas) { x += pista[n * 7]; z += pista[n * 7 + 2]; }
      x /= hundidas.length;
      z /= hundidas.length;
      r.materia = Array.from({ length: CRISTALES }, (_, c) => {
        const ang = r.golpe.muestra(9010 + c) * Math.PI * 2, dist = c ? .12 + .3 * r.golpe.muestra(9020 + c) : 0;
        const px = x + Math.cos(ang) * dist, pz = z + Math.sin(ang) * dist;
        return { x: px, z: pz, suelo: mundo.alturaEn(px, pz), r: c ? .07 + .06 * r.golpe.muestra(9030 + c) : .16,
          giro: [r.golpe.muestra(9040 + c) * .9, ang, r.golpe.muestra(9050 + c) * .9] };
      });
    }
  }

  return {
    aplicar(p) {
      const nuevaPotencia = p['destruccion.piezas.impulso'] ?? 1;
      const nuevaAltura = p['unidad.dron.altura'] ?? 2.5;
      minimo = p['destruccion.restos.tamano'] ?? .9;
      hundir = p['destruccion.restos.hundir'] ?? 1.6;
      probabilidad = p['destruccion.materia.probabilidad'] ?? .7;
      if (nuevaPotencia === potencia && nuevaAltura === alturaDron) return colocarMateria();
      potencia = nuevaPotencia;
      alturaDron = nuevaAltura;
      for (const { golpe, actor, modelo, animador, piezas } of roturas) {
        if (animador) {
          animador.aplicar(p);
          animador.actualizar(Math.min(golpe.t, actor.muere) - .00001);
        } else {
          modelo.position.set(golpe.x, golpe.suelo + (golpe.aereo ? alturaDron : 0), golpe.y);
          modelo.rotation.set(0, 0, 0);
        }
        modelo.updateMatrixWorld(true);
        for (let i = 0; i < piezas.length; i++) hornear(piezas[i], golpe, i);
      }
      colocarMateria();
    },
    actualizar(t, vida) {
      let total = 0, montones = 0;
      roturas.forEach(({ golpe, trozos, piezas, materia: cristales }, ri) => {
        const edad = t - golpe.t;
        const hundidas = edad >= vida + hundir;
        trozos.visible = edad >= 0 && (!hundidas || piezas.some(pz => pz.tamano >= minimo));
        if (trozos.visible) for (const pieza of piezas) {
          const { pivote, pista, n } = pieza;
          const queda = pieza.tamano >= minimo;
          pivote.visible = queda || !hundidas;
          if (!pivote.visible) continue;
          const indice = Math.min(n, edad / PASO);
          const paso = Math.floor(indice), f = indice - paso;
          const a = paso * 7, b = Math.min(n, paso + 1) * 7;
          pivote.quaternion.fromArray(pista, a + 3).slerp(rot.fromArray(pista, b + 3), f);
          const x = pista[a] + (pista[b] - pista[a]) * f;
          const z = pista[a + 2] + (pista[b + 2] - pista[a + 2]) * f;
          let y = pista[a + 1] + (pista[b + 1] - pista[a + 1]) * f;
          const suelo = paso === n ? pieza.reposo : contacto(pieza, x, z, pivote.quaternion, 1);
          y = paso === n ? suelo : Math.max(y, suelo);
          // Las menores se hunden en el terreno al acabar su vida; las grandes quedan.
          if (!queda && edad > vida) y -= (pieza.tamano + .06) * suave((edad - vida) / hundir);
          pivote.position.set(x, y, z);
          total++;
        }
        // La materia brota mientras se hunden las piezas y se queda.
        const k = cristales && edad >= 0 ? suave((edad - vida - hundir * .4) / .7) : 0;
        for (let c = 0; c < CRISTALES; c++) {
          const i = ri * CRISTALES + c;
          if (!k) { materia.setMatrixAt(i, nada); continue; }
          const q = cristales[c], r = q.r * k;
          m4.makeRotationFromEuler(e.set(...q.giro)).scale(punto.set(r * .7, r * 1.25, r * .7)).setPosition(q.x, q.suelo + r * .55, q.z);
          materia.setMatrixAt(i, m4);
        }
        if (k) montones++;
      });
      materia.instanceMatrix.needsUpdate = true;
      materia.visible = montones > 0;
      brillo.emissiveIntensity = .7 + .25 * Math.sin(t * 2.4);
      return total;
    },
  };
}
