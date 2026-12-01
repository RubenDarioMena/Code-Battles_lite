// Tarjetas agrupadas por material y clave del Vocabulario. El atlas se muestrea en lineal,
// sin premultiplicar de nuevo el PNG ni filtrar con la celda vecina.
export const mezclaPremultiplicada = THREE => ({
  transparent: true, depthTest: true, depthWrite: false, toneMapped: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
});

const salida = `
  // Conserva también la emisión del atlas cuando el alfa óptico es bajo.
  float cobertura = max(gl_FragColor.a, min(1., max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b))));
  gl_FragColor.rgb /= max(cobertura, .0001);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= cobertura;
  gl_FragColor *= estado.w;
`;

const muestras = {
  brillo: `
    float r = length(vUv - .5) * 2.;
    float a = 1. - smoothstep(0., 1., r);
    gl_FragColor = vec4(mix(tinte, vec3(1., .88, .63), a * a) * a * a, .35 * a * a);
  `,
  humo: `
    vec2 q = vUv - .5;
    float a = (1. - smoothstep(.07, .49, length(q))) *
      (.8 + .2 * sin(20. * q.x + 6. * q.y) * sin(17. * q.y));
    gl_FragColor = vec4(tinte * a, a);
  `,
  fuego: `
    vec2 q = vUv - vec2(.5, .31);
    q.x += .045 * sin(estado.x * 9. + q.y * 15.);
    float a = 1. - smoothstep(.03, .43, length(q * vec2(1.5, .8)));
    gl_FragColor = vec4(mix(tinte, vec3(1., .68, .17), a * a) * a * a, a * .65);
  `,
  onda: `
    float r = length(vUv - .5) * 2.;
    float a = smoothstep(.76, .89, r) * (1. - smoothstep(.91, 1., r));
    gl_FragColor = vec4(tinte * a, a);
  `,
  atlas: `
    gl_FragColor = mix(cuadro(estado.x), cuadro(estado.y), estado.z);
    gl_FragColor.rgb *= tinte;
  `,
};

export async function cargarAtlas(THREE, ruta, nombre) {
  const r = await fetch(ruta('vfx/' + nombre + '.json')).catch(() => null);
  if (!r?.ok) return null;
  const meta = await r.json();
  if (typeof document === 'undefined') return { meta, textura: null };
  const textura = await new THREE.TextureLoader().loadAsync(ruta('vfx/' + nombre + '.png')).catch(() => null);
  if (!textura) return null;
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.premultiplyAlpha = false;
  textura.minFilter = THREE.LinearFilter;
  textura.generateMipmaps = false;
  return { meta, textura };
}

export function crearTarjetas(THREE, grupo, clave, capacidad, { atlas, forma, color, horizontal = false, orden = 0 }) {
  const meta = atlas?.meta;
  const geometria = new THREE.PlaneGeometry(1, 1);
  const estados = new THREE.InstancedBufferAttribute(new Float32Array(capacidad * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geometria.setAttribute('datosVFX', estados);
  const ax = meta?.ancla[0] ?? .5, ay = meta?.ancla[1] ?? .5;
  const material = new THREE.ShaderMaterial({
    ...mezclaPremultiplicada(THREE), side: THREE.DoubleSide, forceSinglePass: true,
    uniforms: {
      anclaje: { value: new THREE.Vector2(ax, ay) }, tinte: { value: new THREE.Color(color) },
      atlas: { value: atlas?.textura ?? null },
      rejilla: { value: new THREE.Vector2(meta?.columnas ?? 1, meta?.filas ?? 1) },
      margen: { value: .5 / (meta?.px ?? 256) },
    },
    vertexShader: `
      attribute vec4 datosVFX;
      uniform vec2 anclaje;
      varying vec2 vUv;
      varying vec4 estado;
      void main() {
        vUv = uv;
        estado = datosVFX;
        ${horizontal ? 'vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.);' : `
          vec4 p = modelViewMatrix * instanceMatrix[3];
          p.xy += (uv - anclaje) * vec2(instanceMatrix[0].x, instanceMatrix[1].y);
        `}
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      uniform vec3 tinte;
      uniform sampler2D atlas;
      uniform vec2 rejilla;
      uniform float margen;
      varying vec2 vUv;
      varying vec4 estado;
      vec4 cuadro(float f) {
        vec2 celda = vec2(mod(f, rejilla.x), rejilla.y - 1. - floor(f / rejilla.x));
        return texture2D(atlas, (celda + clamp(vUv, margen, 1. - margen)) / rejilla);
      }
      void main() {
        ${muestras[meta ? 'atlas' : forma]}
        ${salida}
      }
    `,
  });
  const malla = new THREE.InstancedMesh(geometria, material, capacidad);
  malla.name = clave;
  malla.userData.vocabulario = clave;
  malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malla.frustumCulled = false;
  malla.renderOrder = orden;
  grupo.add(malla);
  const pose = new THREE.Object3D();
  if (horizontal) pose.rotation.x = -Math.PI / 2;
  // Señalar usa el mismo plano orientado a cámara que el shader.
  if (!horizontal) {
    const puntero = new THREE.Sprite();
    puntero.center.set(ax, ay);
    const matriz = new THREE.Matrix4(), hits = [];
    malla.raycast = (rayo, out) => {
      for (let i = 0; i < malla.count; i++) {
        malla.getMatrixAt(i, matriz);
        puntero.matrixWorld.multiplyMatrices(malla.matrixWorld, matriz);
        puntero.raycast(rayo, hits);
        for (const hit of hits) {
          hit.object = malla;
          hit.instanceId = i;
          out.push(hit);
        }
        hits.length = 0;
      }
    };
  } else {
    // La esfera de las instancias dinámicas se calcula al señalar, nunca en el bucle de render.
    const raycast = malla.raycast;
    malla.raycast = function (rayo, out) {
      this.computeBoundingSphere();
      raycast.call(this, rayo, out);
    };
  }
  let n = 0;
  const rangoMatriz = { start: 0, count: 0 }, rangoEstado = { start: 0, count: 0 };
  malla.count = 0;
  malla.visible = false;
  const porFila = meta?.orden === 'una fila por semilla';
  return {
    vaciar() { n = 0; },
    poner(x, z, y, ancho, alto, opacidad, edad = 0, semilla = 0) {
      if (n >= capacidad || opacidad <= 0 || ancho <= 0 || alto <= 0) return;
      pose.position.set(x, z, y);
      pose.scale.set(ancho, alto, 1);
      pose.updateMatrix();
      malla.setMatrixAt(n, pose.matrix);
      if (meta) {
        const cuadros = meta.cuadros;
        const f = meta.bucle ? (edad * meta.fps) % cuadros : Math.min(cuadros - 1, edad * meta.fps);
        const actual = Math.floor(f), siguiente = meta.bucle ? (actual + 1) % cuadros : Math.min(cuadros - 1, actual + 1);
        const fila = porFila ? (semilla % meta.filas) * meta.columnas : 0;
        estados.setXYZW(n, fila + actual, fila + siguiente, f - actual, opacidad);
      } else estados.setXYZW(n, edad, 0, 0, opacidad);
      n++;
    },
    cerrar() {
      malla.count = n;
      malla.visible = n > 0;
      if (n) {
        malla.instanceMatrix.clearUpdateRanges();
        estados.clearUpdateRanges();
        rangoMatriz.count = n * 16;
        rangoEstado.count = n * 4;
        malla.instanceMatrix.updateRanges[0] = rangoMatriz;
        estados.updateRanges[0] = rangoEstado;
        malla.instanceMatrix.needsUpdate = estados.needsUpdate = true;
      }
      return n;
    },
    destruir() {
      malla.removeFromParent();
      malla.dispose();
      geometria.dispose();
      material.dispose();
    },
  };
}
