import { mezclaPremultiplicada } from './tarjetas.js';

const CLAVE = 'vfx.quemadura';

export function prepararMuralla(THREE, escena, mundo) {
  const muros = [];
  (mundo.raiz ?? escena).traverse(o => {
    if (o.isMesh && o.userData.vocabulario?.startsWith('muralla.')) muros.push(o);
  });
  for (const muro of muros) muro.updateWorldMatrix(true, false);
  const rayo = new THREE.Raycaster(), hits = [];
  return (x, z, y, origen) => {
    const rumbo = rayo.ray.direction.set(x - (origen?.[0] ?? x + 1), 0, y - (origen?.[1] ?? y));
    if (!rumbo.lengthSq()) rumbo.x = -1;
    rumbo.normalize();
    rayo.far = 12;
    // El blanco del guion es nominal: ajusta la cota a la cara exterior si hay almenas o pilastras.
    for (const ajuste of [0, -.3, .3, -.65, .65, -1, 1]) {
      rayo.ray.origin.set(x - rumbo.x * 6, z + ajuste, y - rumbo.z * 6);
      rayo.intersectObjects(muros, false, hits);
      const hit = hits.find(h => h.face);
      hits.length = 0;
      if (!hit) continue;
      const matriz = new THREE.Matrix4();
      if (hit.object.isInstancedMesh) hit.object.getMatrixAt(hit.instanceId, matriz);
      matriz.premultiply(hit.object.matrixWorld);
      const normal = hit.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(matriz));
      return { punto: hit.point, normal, matriz, geometria: hit.object.geometry };
    }
    return null;
  };
}

/** Proyecta la mancha sobre los triángulos de la instancia alcanzada, incluidos sus relieves. */
export function crearQuemadura(THREE, grupo, pared, radio, semilla) {
  const { punto, normal, matriz, geometria } = pared;
  const vertical = new THREE.Vector3(0, 1, 0);
  if (Math.abs(normal.y) > .95) vertical.set(0, 0, 1);
  const horizontal = vertical.clone().cross(normal).normalize();
  vertical.crossVectors(normal, horizontal);
  const posiciones = [], uv = [];
  const pos = geometria.attributes.position, indices = geometria.index;
  const tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const uu = [0, 0, 0], vv = [0, 0, 0], distancia = [0, 0, 0];
  for (let i = 0; i < (indices?.count ?? pos.count); i += 3) {
    for (let j = 0; j < 3; j++) {
      tri[j].fromBufferAttribute(pos, indices ? indices.getX(i + j) : i + j).applyMatrix4(matriz);
      a.subVectors(tri[j], punto);
      uu[j] = a.dot(horizontal) / radio;
      vv[j] = a.dot(vertical) / radio;
      distancia[j] = a.dot(normal);
    }
    if (Math.min(...uu) > 1 || Math.max(...uu) < -1 || Math.min(...vv) > 1 || Math.max(...vv) < -1 ||
        Math.min(...distancia) > .23 || Math.max(...distancia) < -.23) continue;
    if (a.subVectors(tri[1], tri[0]).cross(b.subVectors(tri[2], tri[0])).normalize().dot(normal) < .45) continue;
    for (let j = 0; j < 3; j++) {
      a.subVectors(tri[j], punto);
      posiciones.push(a.x, a.y, a.z);
      uv.push(uu[j], vv[j], distancia[j]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('proyeccion', new THREE.Float32BufferAttribute(uv, 3));
  const opacidad = { value: .86 };
  const material = new THREE.ShaderMaterial({
    ...mezclaPremultiplicada(THREE), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    uniforms: { opacidad, semilla: { value: semilla % 997 } },
    vertexShader: `
      attribute vec3 proyeccion;
      varying vec3 mancha;
      void main() {
        mancha = proyeccion;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform float opacidad, semilla;
      varying vec3 mancha;
      void main() {
        float ang = atan(mancha.y, mancha.x + .00001);
        float borde = .85 + .12 * sin(5. * ang + semilla) + .08 * sin(13. * ang - semilla);
        float r = length(mancha.xy) / borde;
        float a = (1. - smoothstep(.25, 1., r)) * (1. - smoothstep(.14, .23, abs(mancha.z))) * opacidad;
        if (a < .01) discard;
        gl_FragColor = vec4(vec3(.12, .087, .06) * a, a);
      }
    `,
  });
  const malla = new THREE.Mesh(geo, material);
  malla.position.copy(punto);
  malla.visible = false;
  malla.name = CLAVE;
  malla.userData.vocabulario = CLAVE;
  grupo.add(malla);
  const original = malla.raycast;
  malla.raycast = function (rayo, out) {
    const primero = out.length;
    original.call(this, rayo, out);
    let n = primero;
    for (let i = primero; i < out.length; i++) {
      const hit = out[i];
      a.subVectors(hit.point, punto);
      if (Math.abs(a.dot(normal)) <= .23 && Math.hypot(a.dot(horizontal), a.dot(vertical)) <= radio) out[n++] = hit;
    }
    out.length = n;
  };
  return {
    actualizar(edad, vida) {
      malla.visible = edad >= 0 && edad < vida;
      if (malla.visible) opacidad.value = .86 * Math.min(1, (vida - edad) / 2);
    },
    destruir() { malla.removeFromParent(); geo.dispose(); material.dispose(); },
  };
}
