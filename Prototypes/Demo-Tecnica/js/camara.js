// Cámara: la del guion (planos.json) y la libre (OrbitControls). Un gesto sobre el lienzo pasa a libre y ese
// mismo gesto sigue moviendo la cámara; el botón «Guion» vuelve (PLAN Q16).
import { OrbitControls } from 'three/addons/OrbitControls.js';

const suave = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const UMBRAL = 6; // px de arrastre que toman la cámara

export function crearCamara({ THREE, camara, lienzo, guion, alCambiarModo }) {
  const orbita = new OrbitControls(camara, lienzo);
  orbita.enabled = false;
  orbita.enableDamping = true;
  // Sin tope de inclinación propio: los planos del guion pueden mirar al cielo y pasar a libre no debe saltar.
  orbita.minPolarAngle = .02;
  orbita.maxPolarAngle = Math.PI - .02;
  orbita.minDistance = .5;
  orbita.maxDistance = 900;
  orbita.zoomToCursor = true;

  let modo = 'guion', unidades = new Map(), transicion = 2.5, fovBase = 30;
  const pos = new THREE.Vector3(), mira = new THREE.Vector3();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  const atras = new THREE.Vector3(), delante = new THREE.Vector3();

  /** Posición y objetivo de un plano; los planos con «sigue» buscan su unidad por id o por clave. */
  function encuadre(p, salidaPos, salidaMira) {
    if (p.sigue) {
      const u = unidades.get(p.sigue) ?? [...unidades.values()].find(o => o.visible && o.userData?.vocabulario === p.sigue);
      if (!u) return false;
      u.getWorldPosition(salidaMira);
      // Los modelos miran a −Z local: el +Z del mundo de la unidad es su espalda.
      u.getWorldDirection(atras);
      atras.y = 0;
      if (atras.lengthSq() < 1e-6) atras.set(0, 0, 1);
      atras.normalize();
      salidaPos.copy(salidaMira).addScaledVector(atras, p.distancia ?? 5);
      salidaPos.y += p.altura ?? 1.5;
      return true;
    }
    salidaPos.set(...p.posicion);
    salidaMira.set(...p.mira);
    return true;
  }

  /** Prepara la órbita en la vista actual sin moverla. */
  function sincronizarOrbita() {
    camara.getWorldDirection(delante);
    orbita.target.copy(camara.position).addScaledVector(delante, Math.max(2, mira.distanceTo(camara.position) || 20));
  }
  function aGuion() {
    if (modo === 'guion') return;
    modo = 'guion';
    orbita.enabled = false;
    alCambiarModo?.(modo);
  }
  function aLibre() {
    if (modo === 'libre') return;
    if (!orbita.enabled) { sincronizarOrbita(); orbita.enabled = true; }
    modo = 'libre';
    alCambiarModo?.(modo);
  }

  // En fase de captura, antes que OrbitControls: la órbita queda lista para recibir este mismo gesto.
  let abajo = null;
  lienzo.addEventListener('pointerdown', e => {
    abajo = { x: e.clientX, y: e.clientY };
    if (modo === 'guion' && !orbita.enabled) { sincronizarOrbita(); orbita.enabled = true; }
  }, { capture: true });
  lienzo.addEventListener('pointermove', e => {
    if (!abajo || modo === 'libre') return;
    if (Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) > UMBRAL) aLibre();
  }, { capture: true });
  const soltar = () => {
    abajo = null;
    if (modo === 'guion') orbita.enabled = false; // un toque sin arrastre no toma la cámara
  };
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  lienzo.addEventListener('wheel', () => aLibre(), { capture: true, passive: true });

  return {
    get modo() { return modo; },
    aGuion, aLibre,
    alternar() { modo === 'guion' ? aLibre() : aGuion(); },
    usarUnidades(mapa) { unidades = mapa ?? new Map(); },
    aplicar(p) {
      transicion = Math.max(0, p['camara.transicion.duracion'] ?? transicion);
      fovBase = p['camara.fov'] ?? fovBase;
      orbita.rotateSpeed = p['camara.libre.sensibilidad'] ?? 1;
    },
    actualizar() {
      if (modo === 'libre') { orbita.update(); return; }
      const { actual, previo, desde } = guion.plano();
      const k = transicion > 0 ? suave(desde / transicion) : 1;
      const okA = encuadre(actual, a, b);
      const okP = encuadre(previo, c, d);
      if (!okA && !okP) return;
      if (!okA) { a.copy(c); b.copy(d); }
      if (!okP || actual === previo) { c.copy(a); d.copy(b); }
      pos.lerpVectors(c, a, k);
      mira.lerpVectors(d, b, k);
      camara.position.copy(pos);
      camara.lookAt(mira);
      const f0 = previo.fov ?? fovBase, f1 = actual.fov ?? fovBase;
      const fov = f0 + (f1 - f0) * k;
      if (Math.abs(camara.fov - fov) > 1e-3) { camara.fov = fov; camara.updateProjectionMatrix(); }
    },
    destruir() { orbita.dispose(); },
  };
}
