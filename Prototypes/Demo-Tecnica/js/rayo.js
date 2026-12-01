// Rayo láser (porción 5): shader en tiempo real, no horneado (PLAN Q13). Cinta orientada a la cámara entre
// el origen y el objetivo, con núcleo, vaina y halo gaussianos y ondas que viajan hacia el blanco
// (arte/blender/vfx/rayo_config.json). Función pura del tiempo del guion: saltar o repetir da la misma imagen.

const SEGMENTOS = 48;
const MAX = 3;

const VERTEX = /* glsl */`
uniform vec3 uOrigen;
uniform vec3 uDestino;
uniform float uTiempo;
uniform float uAncho;
uniform float uSerpenteo;
attribute float aS;     // 0 en el origen, 1 en el blanco
attribute float aLado;  // -1 / +1
varying vec2 vUv;
varying float vLargo;
float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  vec3 eje = uDestino - uOrigen;
  float largo = length(eje);
  vec3 dir = eje / max(largo, 1e-4);
  float d = aS * largo;
  // Arco eléctrico: quiebros rectos entre nudos cada 0,9 m (y otros finos cada 0,3 m) que cambian de forma
  // 22 veces por segundo; envolvente nula en los extremos para que el arco nazca y muera en su sitio.
  float paso = floor(uTiempo * 22.0) * 17.0;
  float s1 = d / 0.9, i1 = floor(s1), f1 = fract(s1);
  float s2 = d / 0.3, i2 = floor(s2), f2 = fract(s2);
  float jx = mix(azar(i1 + paso), azar(i1 + 1.0 + paso), f1) * 2.0 - 1.0
           + (mix(azar(i2 + paso + 53.0), azar(i2 + 1.0 + paso + 53.0), f2) * 2.0 - 1.0) * 0.35;
  float jy = mix(azar(i1 + paso + 91.0), azar(i1 + 1.0 + paso + 91.0), f1) * 2.0 - 1.0;
  float env = sin(3.14159 * clamp(aS, 0.0, 1.0));
  vec3 p = uOrigen + dir * d;
  vec3 haciaCam = normalize(cameraPosition - p);
  vec3 lado = normalize(cross(dir, haciaCam));
  vec3 normalOnda = normalize(cross(lado, dir));
  float amp = uSerpenteo * 1.5 * env * min(1.0, largo / 4.0);
  p += (lado * jx + normalOnda * jy * 0.7) * amp;
  // Grosor que late: pulsos que viajan por el haz.
  float pulso = 1.0 + 0.22 * sin(6.2832 * (d / 1.7 - uTiempo * 30.0 / 1.7)) + 0.14 * sin(6.2832 * (d / 0.55 - uTiempo * 52.0 / 0.55));
  p += lado * aLado * uAncho * pulso;
  vUv = vec2(aS, aLado);
  vLargo = largo;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const FRAGMENT = /* glsl */`
uniform vec3 uNucleo;
uniform vec3 uVaina;
uniform vec3 uHalo;
uniform float uIntensidad;
uniform float uTiempo;
varying vec2 vUv;
varying float vLargo;
void main() {
  float r = abs(vUv.y);                 // 0 en el eje, 1 en el borde de la cinta
  // Sigmas relativas al ancho de la cinta (halo = 1): núcleo 0,05/0,4, vaina 0,18/0,4.
  float n = exp(-pow(r / 0.125, 2.0));
  float v = exp(-pow(r / 0.45, 2.0));
  float h = exp(-pow(r / 1.0, 2.0) * 2.5);
  // Textura de plasma en la vaina, que corre hacia el blanco.
  float fibra = 0.75 + 0.25 * sin(vUv.x * vLargo * 9.0 - uTiempo * 60.0 + r * 12.0);
  vec3 c = uNucleo * n * 2.2 + uVaina * v * fibra * 1.4 + uHalo * h;
  // Destellos en la boca y en el blanco.
  float extremos = exp(-pow(vUv.x * vLargo / 0.25, 2.0)) + exp(-pow((1.0 - vUv.x) * vLargo / 0.35, 2.0)) * 1.6;
  c += uNucleo * extremos * (1.0 - r);
  float a = clamp(max(max(n, v * 0.8), h * 0.5) + extremos * 0.5, 0.0, 1.0) * uIntensidad;
  gl_FragColor = vec4(c * uIntensidad, a);
}`;

export function crearRayos({ THREE, ancla, sucesos, dt, mundo }) {
  const disparos = sucesos.sucesos.filter(s => s.tipo === 'rayo').map(s => ({
    t0: s.paso * dt, dur: s.datos.duracion ?? .9, origen: s.datos.origen, tirador: s.unidad, destino: [s.datos.x, s.datos.y, s.datos.z], objetivo: s.datos.objetivo,
  }));

  // Geometría compartida: tira de quads (aS, aLado).
  const geo = new THREE.BufferGeometry();
  const s = [], lado = [], indices = [];
  for (let i = 0; i <= SEGMENTOS; i++) {
    s.push(i / SEGMENTOS, i / SEGMENTOS);
    lado.push(-1, 1);
    if (i < SEGMENTOS) { const k = i * 2; indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((SEGMENTOS + 1) * 2 * 3), 3));
  geo.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1));
  geo.setAttribute('aLado', new THREE.Float32BufferAttribute(lado, 1));
  geo.setIndex(indices);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); // la posición sale del shader

  const haces = [];
  for (let i = 0; i < MAX; i++) {
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT,
      uniforms: {
        uOrigen: { value: new THREE.Vector3() }, uDestino: { value: new THREE.Vector3() }, uTiempo: { value: 0 },
        uAncho: { value: .16 }, uSerpenteo: { value: .3 }, uIntensidad: { value: 0 },
        uNucleo: { value: new THREE.Color() }, uVaina: { value: new THREE.Color() }, uHalo: { value: new THREE.Color() },
      },
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const malla = new THREE.Mesh(geo, mat);
    malla.frustumCulled = false;
    malla.visible = false;
    malla.renderOrder = 5;
    malla.userData.vocabulario = 'vfx.rayo';
    ancla.add(malla);
    haces.push(malla);
  }
  const destino = new THREE.Vector3();
  const caja = new THREE.Box3();
  // Emisor visible: sobre el eje del telescopio, a la altura del cabezal giratorio (que incluye los tramos del
  // telescopio cuando se estiran). Sigue la animación y la colocación de escena.json.
  const emisores = new Map();
  function emisorDe(id) {
    if (!emisores.has(id)) {
      const u = mundo.unidades.get(id);
      let eje = null, cabezal = null, emisor = null;
      u?.traverse(o => {
        if (!emisor && /emisor$/.test(o.name)) emisor = o;
        if (!eje && /telescopio_4$/.test(o.name)) eje = o;
        if (!cabezal && /base_giro$/.test(o.name)) cabezal = o;
      });
      emisores.set(id, emisor ? { emisor } : eje && cabezal ? { eje, cabezal } : null);
    }
    return emisores.get(id);
  }
  function origenDe(d, v) {
    const e = emisorDe(d.tirador);
    if (e?.emisor && mundo.unidades.get(d.tirador)?.visible) {
      e.emisor.updateWorldMatrix(true, false);
      return e.emisor.getWorldPosition(v);
    }
    if (e && mundo.unidades.get(d.tirador)?.visible) {
      e.cabezal.updateWorldMatrix(true, true);
      caja.setFromObject(e.cabezal);
      const alto = caja.max.y;
      caja.setFromObject(e.eje);
      return v.set((caja.min.x + caja.max.x) / 2, alto, (caja.min.z + caja.max.z) / 2);
    }
    return v.set(d.origen[0], mundo.alturaEn(d.origen[0], d.origen[1]) + d.origen[2], d.origen[1]);
  }

  return {
    aplicar(p) {
      for (const h of haces) {
        const u = h.material.uniforms;
        u.uNucleo.value.set(p['vfx.rayo.color'] ?? '#F2F8FF').convertSRGBToLinear();
        u.uVaina.value.set(p['vfx.rayo.color-vaina'] ?? '#6FB6FF').convertSRGBToLinear();
        u.uHalo.value.copy(u.uVaina.value).multiplyScalar(.28).lerp(new THREE.Color(.3, .016, .004), .5);
        // grosor = sigma del núcleo; la cinta cubre el halo (≈ 0,4 / 0,05 = 8 veces el núcleo, acotado).
        u.uAncho.value = Math.min(.6, (p['vfx.rayo.grosor'] ?? .064) * 3.2);
        u.uSerpenteo.value = p['vfx.rayo.serpenteo'] ?? .3;
      }
    },
    actualizar(t) {
      let i = 0;
      for (const d of disparos) {
        const edad = t - d.t0;
        if (edad < 0 || edad > d.dur + .12 || i >= MAX) continue;
        const h = haces[i++];
        const u = h.material.uniforms;
        origenDe(d, u.uOrigen.value);
        // El haz barre siguiendo al objetivo mientras vive; al final queda en su último punto.
        const obj = mundo.unidades.get(d.objetivo);
        if (obj?.visible) obj.getWorldPosition(destino);
        else destino.set(d.destino[0], mundo.alturaEn(d.destino[0], d.destino[1]) + d.destino[2], d.destino[1]);
        u.uDestino.value.copy(destino);
        u.uTiempo.value = edad;
        // Encendido rápido, parpadeo leve y apagado tras el impacto.
        const enc = Math.min(1, edad / .06), apag = edad > d.dur ? 1 - (edad - d.dur) / .12 : 1;
        u.uIntensidad.value = Math.max(0, enc * apag * (.92 + .08 * Math.sin(edad * 90)));
        h.visible = true;
      }
      for (; i < MAX; i++) haces[i].visible = false;
    },
    medir: () => ({ rayos: haces.filter(h => h.visible).length }),
    destruir() { for (const h of haces) { h.removeFromParent(); h.material.dispose(); } geo.dispose(); },
  };
}
