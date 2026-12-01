// Singularidad (porción 5, clímax): shaders en tiempo real (PLAN Q13).
//  · Carga: figuras de Lichtenberg que se ramifican por el piso desde la torreta hasta el punto de colapso.
//  · Horizonte y lente: pase de pantalla que curva la imagen alrededor del disco negro, con anillo de fotones
//    y resplandor del borde (arte/blender/vfx/singularidad_config.json).
//  · Fin: colapso con destello.
// La espaguetificación de las unidades la hace actores.js con estos mismos tiempos.
// Todo es función pura del tiempo del guion.

function rng(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LICHT_VERTEX = /* glsl */`
attribute float aAparece;
attribute float aGrosor;
varying float vAparece;
varying float vGrosor;
varying float vLado;
attribute float aLado;
void main() {
  vAparece = aAparece; vGrosor = aGrosor; vLado = aLado;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const LICHT_FRAGMENT = /* glsl */`
uniform float uProgreso;   // 0..1 frente de la descarga
uniform float uBrillo;
uniform float uTiempo;
uniform vec3 uColor;
uniform vec3 uNucleo;
varying float vAparece;
varying float vGrosor;
varying float vLado;
void main() {
  float frente = smoothstep(vAparece, vAparece + 0.04, uProgreso);
  float chispa = exp(-pow((uProgreso - vAparece) / 0.03, 2.0)) * 3.0;
  float perfil = exp(-pow(vLado / 0.45, 2.0));
  float parpadeo = 0.75 + 0.25 * sin(uTiempo * 47.0 + vAparece * 80.0);
  vec3 c = mix(uColor, uNucleo, perfil * 0.7) * (frente * parpadeo + chispa) * vGrosor;
  gl_FragColor = vec4(c * uBrillo, frente * perfil * uBrillo);
}`;

const LENTE_VERTEX = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const LENTE_FRAGMENT = /* glsl */`
uniform sampler2D tEscena;
uniform vec2 uCentro;      // uv
uniform float uAspecto;    // ancho / alto
uniform float uRadio;      // radio del horizonte en unidades de alto de pantalla
uniform float uLente;      // fuerza (radio de Einstein relativo)
uniform vec3 uDisco;
uniform vec3 uBorde;
uniform float uTiempo;
uniform float uDestello;
varying vec2 vUv;
void main() {
  vec2 d = vUv - uCentro;
  d.x *= uAspecto;
  float r = length(d);
  vec2 dir = d / max(r, 1e-5);
  // Lente gravitatoria: desvío ∝ rE² / r, fuera del horizonte; dentro, negro.
  float rE = uRadio * (1.6 + 1.4 * uLente);
  float desvio = r > uRadio ? (rE * rE) / r * uLente * 0.55 : 0.0;
  vec2 muestra = d - dir * desvio;
  muestra.x /= uAspecto;
  vec3 c = texture2D(tEscena, uCentro + muestra).rgb;
  // Disco: negro azulado con un borde interior morado y anillo de fotones que gira.
  float horizonte = 1.0 - smoothstep(uRadio * 0.96, uRadio * 1.02, r);
  float anillo = exp(-pow((r - uRadio * 1.07) / (uRadio * 0.06 + 0.002), 2.0));
  float angulo = atan(d.y, d.x);
  float giro = 0.65 + 0.35 * sin(angulo * 3.0 - uTiempo * 4.0) * sin(angulo * 7.0 + uTiempo * 2.3);
  float resplandor = exp(-pow(max(r - uRadio, 0.0) / (uRadio * 0.9 + 0.002), 1.3)) * (1.0 - horizonte);
  c = mix(c, uDisco, horizonte);
  c += uBorde * (anillo * 2.4 * giro + resplandor * 0.55);
  c += vec3(1.0, 0.95, 1.0) * uDestello;
  gl_FragColor = vec4(c, 1.0);
  // La escena llega lineal al objetivo intermedio: el tono y el espacio de color se aplican aquí.
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function crearSingularidad({ THREE, renderer, ancla, sucesos, dt, mundo }) {
  const buscar = tipo => sucesos.sucesos.find(s => s.tipo === tipo);
  const carga = buscar('singularidad-carga'), forma = buscar('singularidad'), fin = buscar('singularidad-fin');
  if (!carga || !forma || !fin) return null;
  const tCarga = carga.paso * dt, tForma = forma.paso * dt, tFin = fin.paso * dt;
  const centro = [forma.datos.x, forma.datos.y];
  const alturaCentro = mundo.alturaEn(centro[0], centro[1]) + (forma.datos.z ?? 1.5);

  // ---------- Lichtenberg: ramas deterministas por el piso ----------
  const azar = rng(9241);
  const pos = [], aparece = [], grosor = [], lado = [], indices = [];
  const ALTO = .04;
  function segmento(x0, y0, x1, y1, a0, a1, g) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l * .07 * g, ny = dx / l * .07 * g;
    const z0 = mundo.alturaEn(x0, y0) + ALTO, z1 = mundo.alturaEn(x1, y1) + ALTO;
    const k = pos.length / 3;
    pos.push(x0 - nx, z0, y0 - ny, x0 + nx, z0, y0 + ny, x1 - nx, z1, y1 - ny, x1 + nx, z1, y1 + ny);
    aparece.push(a0, a0, a1, a1);
    grosor.push(g, g, g, g);
    lado.push(-1, 1, -1, 1);
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  function rama(x, y, rumbo, largo, a, g, prof) {
    const pasos = Math.max(3, Math.round(largo / .6));
    for (let i = 0; i < pasos && a < 1; i++) {
      rumbo += (azar() - .5) * .9;
      const l = .35 + azar() * .5;
      const x1 = x + Math.cos(rumbo) * l, y1 = y + Math.sin(rumbo) * l;
      const a1 = a + l / 40;
      segmento(x, y, x1, y1, a, a1, g);
      if (prof < 4 && azar() < .22) rama(x1, y1, rumbo + (azar() < .5 ? -1 : 1) * (.5 + azar() * .6), largo * .45, a1, g * .6, prof + 1);
      x = x1; y = y1; a = a1;
    }
    return [x, y, a];
  }
  const origen = carga.datos.origen ?? [centro[0] - 30, centro[1]];
  // Tronco desde la torreta hasta el centro, y corona alrededor del centro.
  {
    let [x, y] = origen, a = 0;
    const pasos = 40;
    for (let i = 0; i < pasos; i++) {
      const k = (i + 1) / pasos;
      const tx = origen[0] + (centro[0] - origen[0]) * k + (azar() - .5) * 1.6 * Math.sin(k * Math.PI);
      const ty = origen[1] + (centro[1] - origen[1]) * k + (azar() - .5) * 1.6 * Math.sin(k * Math.PI);
      const a1 = .55 * k;
      segmento(x, y, tx, ty, a, a1, 1.6);
      if (azar() < .35) rama(tx, ty, Math.atan2(ty - y, tx - x) + (azar() < .5 ? -1 : 1) * (.6 + azar() * .7), 3 + azar() * 4, a1, .9, 1);
      x = tx; y = ty; a = a1;
    }
    for (let i = 0; i < 14; i++) rama(centro[0], centro[1], i / 14 * Math.PI * 2 + azar() * .3, 5 + azar() * 6, .55, 1.2, 1);
  }
  const geoL = new THREE.BufferGeometry();
  geoL.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geoL.setAttribute('aAparece', new THREE.Float32BufferAttribute(aparece, 1));
  geoL.setAttribute('aGrosor', new THREE.Float32BufferAttribute(grosor, 1));
  geoL.setAttribute('aLado', new THREE.Float32BufferAttribute(lado, 1));
  geoL.setIndex(indices);
  geoL.computeBoundingSphere();
  const matL = new THREE.ShaderMaterial({
    vertexShader: LICHT_VERTEX, fragmentShader: LICHT_FRAGMENT,
    uniforms: { uProgreso: { value: 0 }, uBrillo: { value: 0 }, uTiempo: { value: 0 }, uColor: { value: new THREE.Color() }, uNucleo: { value: new THREE.Color(1, .95, 1) } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const lichtenberg = new THREE.Mesh(geoL, matL);
  lichtenberg.visible = false;
  lichtenberg.renderOrder = 4;
  lichtenberg.userData.vocabulario = 'vfx.singularidad';
  ancla.add(lichtenberg);
  const luz = new THREE.PointLight(0xcb54ff, 0, 30, 1.6);
  luz.position.set(centro[0], alturaCentro, centro[1]);
  ancla.add(luz);

  // ---------- Lente en pantalla ----------
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 0 });
  const matLente = new THREE.ShaderMaterial({
    vertexShader: LENTE_VERTEX, fragmentShader: LENTE_FRAGMENT,
    uniforms: {
      tEscena: { value: rt.texture }, uCentro: { value: new THREE.Vector2(.5, .5) }, uAspecto: { value: 1 }, uRadio: { value: 0 },
      uLente: { value: 1 }, uDisco: { value: new THREE.Color() }, uBorde: { value: new THREE.Color() }, uTiempo: { value: 0 }, uDestello: { value: 0 },
    },
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matLente);
  quad.frustumCulled = false;
  const escenaQuad = new THREE.Scene();
  escenaQuad.add(quad);
  const camQuad = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let radioFinal = 1.4, lente = 1, media = false, activo = false, radioMundo = 0, destello = 0;
  const c3 = new THREE.Vector3(), tam = new THREE.Vector2();

  return {
    tiempos: { tCarga, tForma, tFin, centro },
    aplicar(p) {
      matL.uniforms.uColor.value.set(p['vfx.singularidad.color-borde'] ?? '#CB54FF').convertSRGBToLinear();
      matLente.uniforms.uDisco.value.set(p['vfx.singularidad.color-disco'] ?? '#090F26').convertSRGBToLinear();
      matLente.uniforms.uBorde.value.set(p['vfx.singularidad.color-borde'] ?? '#CB54FF').convertSRGBToLinear();
      luz.color.set(p['vfx.singularidad.color-borde'] ?? '#CB54FF');
      radioFinal = p['vfx.singularidad.radio-final'] ?? 1.4;
      lente = p['vfx.singularidad.lente'] ?? 1;
      media = p['calidad.render'] === 'media';
    },
    actualizar(t) {
      // Carga: la descarga avanza por el piso y se queda latiendo hasta el colapso.
      const k = (t - tCarga) / (tForma - tCarga);
      lichtenberg.visible = t >= tCarga && t < tFin + 1;
      if (lichtenberg.visible) {
        matL.uniforms.uProgreso.value = Math.min(1, Math.max(0, k * 1.05));
        matL.uniforms.uTiempo.value = t;
        matL.uniforms.uBrillo.value = t < tForma ? Math.min(1, k * 4) : Math.max(0, 1 - (t - tForma) / 2.5) * .8; // tras tFin el destello ya ilumina solo
      }
      // Horizonte: crece con la masa devorada (curva de la config: base · masa^exponente).
      activo = t >= tForma - .1 && t < tFin + .9;
      if (t < tForma) radioMundo = 0;
      else if (t < tFin) { const m = 1 + (t - tForma) / (tFin - tForma) * 9; radioMundo = radioFinal * Math.pow(m / 10, 1.3) * 1.15 + .12; }
      else radioMundo = Math.max(0, radioFinal * 1.15 * (1 - (t - tFin) / .35));
      destello = t >= tFin ? Math.max(0, 1 - (t - tFin) / .9) * 1.4 : 0;
      luz.intensity = (lichtenberg.visible ? matL.uniforms.uBrillo.value * 40 : 0) + destello * 300;
      matLente.uniforms.uTiempo.value = t;
      matLente.uniforms.uDestello.value = destello * .6;
    },
    /** Dibuja el cuadro; devuelve false si no hay singularidad y el motor debe dibujar normal. */
    render(escena, camara) {
      if (!activo) return false;
      renderer.getDrawingBufferSize(tam);
      const escala = media ? .5 : 1;
      const w = Math.max(2, Math.floor(tam.x * escala)), h = Math.max(2, Math.floor(tam.y * escala));
      if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      c3.set(centro[0], alturaCentro, centro[1]);
      const dist = c3.distanceTo(camara.position);
      c3.project(camara);
      if (c3.z > 1) return false; // detrás de la cámara
      const u = matLente.uniforms;
      u.uCentro.value.set((c3.x + 1) / 2, (c3.y + 1) / 2);
      u.uAspecto.value = tam.x / tam.y;
      u.uRadio.value = radioMundo / (2 * dist * Math.tan(camara.fov * Math.PI / 360));
      u.uLente.value = lente * (media ? .6 : 1);
      renderer.setRenderTarget(rt);
      renderer.render(escena, camara);
      renderer.setRenderTarget(null);
      renderer.render(escenaQuad, camQuad);
      return true;
    },
    medir: () => ({ singularidad: activo, radio: radioMundo }),
    destruir() { lichtenberg.removeFromParent(); luz.removeFromParent(); geoL.dispose(); matL.dispose(); rt.dispose(); matLente.dispose(); quad.geometry.dispose(); },
  };
}
