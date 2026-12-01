// El tramo 03 tiene dos hiladas inferiores separadas del dintel y sus almenas.
const separacionHiladas = 6.65;
const bajoDintel = 6.675496578216553;
const altoJamba = 6.619867324829102;
const adarveTramo = 9.957615852355957;
const adarveTorreon = 15.494736671447754;

export function marcarAdarve(geometria, clave) {
  if (clave === 'muralla.tramo') geometria.userData.adarve = adarveTramo;
  if (clave === 'muralla.torreon') geometria.userData.adarve = adarveTorreon;
}

function hiladas(THREE, original, encima, alto, coronacion) {
  const pos = original.attributes.position;
  const indices = original.index.array;
  const remapa = new Map(), vertices = [], caras = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i];
    if ((pos.getY(a) >= separacionHiladas) !== encima) continue;
    for (let j = i; j < i + 3; j++) {
      const v = indices[j];
      if (!remapa.has(v)) {
        remapa.set(v, vertices.length);
        vertices.push(v);
      }
      caras.push(remapa.get(v));
    }
  }
  const geo = new THREE.BufferGeometry();
  for (const [nombre, origen] of Object.entries(original.attributes)) {
    const valores = new origen.array.constructor(vertices.length * origen.itemSize);
    vertices.forEach((v, i) => {
      const inicio = v * origen.itemSize;
      valores.set(origen.array.subarray(inicio, inicio + origen.itemSize), i * origen.itemSize);
    });
    geo.setAttribute(nombre, new THREE.BufferAttribute(valores, origen.itemSize, origen.normalized));
  }
  geo.setIndex(caras);
  // La última hilada termina en el adarve. La altura de la almena conserva la escala del kit.
  const escalarDintel = y => y > adarveTramo
    ? coronacion + (y - 10.5) * (coronacion / 10.5)
    : alto + (y - bajoDintel) * (coronacion * (adarveTramo / 10.5) - alto) / (adarveTramo - bajoDintel);
  const coordenadas = geo.attributes.position;
  for (let i = 0; i < coordenadas.count; i++) {
    const y = coordenadas.getY(i);
    // Cerramos la junta entre los dos sillares del dintel donde se esconden las hojas.
    if (encima && y <= adarveTramo && Math.abs(coordenadas.getX(i)) < .03) coordenadas.setX(i, 0);
    coordenadas.setY(i, encima ? escalarDintel(y) : y * alto / altoJamba);
  }
  if (encima) geo.userData.adarve = escalarDintel(adarveTramo);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}

export function piezasPorton(THREE, tramo, muralla, cota) {
  const [x, y] = muralla.puerta;
  const { ancho, alto, extremos, fondo } = muralla.vano;
  const techo = 10.5 * muralla.escalaPerfil * muralla.escalaAlto;
  const jambas = hiladas(THREE, tramo, false, alto, techo);
  const dintel = hiladas(THREE, tramo, true, alto, techo);
  const [norte, sur] = extremos;
  const vano = [y - ancho / 2, y + ancho / 2];
  return [
    { geometria: jambas, desde: norte, hasta: vano[0], x, fondo },
    { geometria: jambas, desde: vano[1], hasta: sur, x, fondo },
    { geometria: dintel, desde: norte, hasta: sur, x, fondo, cota }
  ];
}

export function consultaMuralla(THREE, muros, alturaEn) {
  const rayo = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  return (x, y) => {
    rayo.ray.origin.set(x, 100, y);
    const hit = rayo.intersectObjects(muros, false).find(({ object, face }) => {
      const { attributes, userData } = object.geometry;
      const limite = userData.adarve ?? Infinity;
      return Math.max(...[face.a, face.b, face.c].map(i => attributes.position.getY(i))) <= limite + .002;
    });
    return hit?.point.y ?? alturaEn(x, y);
  };
}

export function montarPuertas(THREE, raiz, modelo, muralla, cota, marcar) {
  const [x, y] = muralla.puerta;
  const puertas = {};
  for (const [nombre, lado] of [['interior', -1], ['exterior', 1]]) {
    const hoja = modelo.clone(true);
    hoja.name = 'muralla.puerta-' + nombre;
    hoja.traverse(n => marcar(n, hoja.name));
    hoja.position.set(x + lado * muralla.vano.offsetHojas, cota, y);
    hoja.rotation.y = -lado * Math.PI / 2;
    puertas[nombre] = hoja;
    raiz.add(hoja);
  }
  puertas.abrir = (nombre, k) => {
    const fase = THREE.MathUtils.clamp(k, 0, 1);
    const hoja = puertas[nombre];
    const lado = nombre === 'interior' ? -1 : 1;
    // La guía se retranquea para que el piloto y los remaches queden dentro del dintel.
    hoja.position.x = x + lado * (muralla.vano.offsetHojas - .065 * Math.min(1, fase * 8));
    hoja.position.y = cota + fase * (muralla.vano.alto + .02);
  };
  return puertas;
}
