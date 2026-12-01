const claveColor = 'maqueta.cable.color';

function grano(THREE, largo) {
  const nx = 256, ny = 32, pixeles = new Uint8Array(nx * ny * 4);
  const azar = (x, y) => {
    const n = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801);
    return (Math.imul(n ^ (n >>> 16), 0x45d9f3b) >>> 0) / 2**32;
  };
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const u = i / (nx - 1), v = j / (ny - 1);
      const x = u * largo * 10, y = v * 5;
      let cerca = Infinity, otro = Infinity;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const a = Math.floor(x) + dx, b = Math.floor(y) + dy;
          const d = Math.hypot(a + azar(a, b) - x, b + azar(b + 31, a) - y);
          if (d < cerca) { otro = cerca; cerca = d; }
          else if (d < otro) otro = d;
        }
      }
      const grieta = 1 - THREE.MathUtils.smoothstep(otro - cerca, .008, .075);
      const moteado = azar(i, j);
      const contorno = Math.sin(x * .58) * .034 + Math.sin(x * 1.91) * .014;
      const borde = THREE.MathUtils.smoothstep(Math.min(v, 1 - v) + contorno, .015, .18);
      const k = (j * nx + i) * 4;
      const valor = 205 + 48 * moteado - 96 * grieta;
      pixeles.set([valor, valor, valor, 225 * borde], k);
    }
  }
  const tex = new THREE.DataTexture(pixeles, nx, ny);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// Recorta cada triángulo de terreno en coordenadas del cable. Sus desniveles
// y escalones quedan en el decal sin tender triángulos por encima del relieve.
function recortar(vertices, eje, borde, signo) {
  const recorte = [];
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i], b = vertices[(i + 1) % vertices.length];
    const dentro = signo * (a[eje] - borde) >= 0;
    if (dentro) recorte.push(a);
    if (dentro !== (signo * (b[eje] - borde) >= 0)) {
      const t = (borde - a[eje]) / (b[eje] - a[eje]);
      recorte.push(a.map((n, k) => n + (b[k] - n) * t));
    }
  }
  return recorte;
}

export function montarCable(THREE, terrenos, { desde, hasta, ancho }, marcar) {
  const [x, z] = desde;
  const largo = Math.hypot(hasta[0] - x, hasta[1] - z);
  const c = (hasta[0] - x) / largo, s = (hasta[1] - z) / largo;
  const mitad = ancho / 2;
  const cortes = [[0, 0, 1], [0, largo, -1], [1, -mitad, 1], [1, mitad, -1]];
  const coords = [], uvs = [], indices = [];
  for (const { geometry } of terrenos) {
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    if (min.x > Math.max(x, hasta[0]) + mitad || max.x < Math.min(x, hasta[0]) - mitad ||
        min.z > Math.max(z, hasta[1]) + mitad || max.z < Math.min(z, hasta[1]) - mitad) continue;
    const { attributes: { position }, index } = geometry;
    for (let i = 0; i < index.count; i += 3) {
      const puntos = [0, 1, 2].map(j => {
        const k = index.getX(i + j), dx = position.getX(k) - x, dz = position.getZ(k) - z;
        return [dx * c + dz * s, -dx * s + dz * c, position.getY(k)];
      });
      if (puntos.some(p => p[2] < -.5)) continue; // Capas del canto de cartón.
      if (cortes.some(([eje, borde, signo]) => puntos.every(p => signo * (p[eje] - borde) < 0))) continue;
      const poligono = cortes.reduce((pol, corte) => recortar(pol, ...corte), puntos);
      if (poligono.length < 3) continue;
      const inicio = coords.length / 3;
      for (const [u, v, h] of poligono) {
        // Un milímetro permite que el rayo de «Señalar» encuentre antes el decal.
        coords.push(x + c * u - s * v, h + .001, z + s * u + c * v);
        uvs.push(u / largo, v / ancho + .5);
      }
      for (let k = 1; k < poligono.length - 1; k++) indices.push(inicio, inicio + k, inicio + k + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    map: grano(THREE, largo), roughness: 1, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3
  });
  const malla = marcar(new THREE.Mesh(geo, material), 'maqueta.cable');
  malla.name = 'maqueta.cable';
  malla.castShadow = false;
  return { malla, aplicar: parametros => material.color.set(parametros[claveColor]) };
}
