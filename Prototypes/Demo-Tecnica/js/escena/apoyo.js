// La cota de colocaciones.json describe el centro del pie. Sobre una terraza
// de cartulina, las esquinas de una pieza ancha pueden caer en otro escalón.
export function apoyos(geometria) {
  const pos = geometria.attributes.position;
  geometria.computeBoundingBox();
  const base = geometria.boundingBox.min.y, vertices = [], puntos = new Map();
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > base + .005) continue;
    const x = pos.getX(i), z = pos.getZ(i);
    vertices.push(i);
    puntos.set(x + '/' + z, [x, z]);
  }
  return { vertices, puntos: [...puntos.values()] };
}

export function reservaFabrica({ x, y, giro, reservaLocal }) {
  const [x0, z0, x1, z1] = reservaLocal;
  const c = Math.cos(giro), s = Math.sin(giro);
  // Tres lados para salir. La cara este de la instalación linda con el portón.
  return function borde(px, pz, radio) {
    const dx = px - x, dz = pz - y;
    const u = c * dx + s * dz, v = -s * dx + c * dz;
    if (u <= x0-radio || u >= x1+radio || v <= z0-radio || v >= z1+radio) return null;
    const oeste = u - (x0-radio), norte = v - (z0-radio), sur = z1+radio - v;
    const libreU = oeste <= Math.min(norte, sur) ? x0-radio : u;
    const libreV = libreU !== u ? v : norte <= sur ? z0-radio : z1+radio;
    return [x + c*libreU - s*libreV, y + s*libreU + c*libreV];
  };
}

export function asentar(obj, geometria, huella, alturaEn, esMuro, reserva, cotaFija) {
  let { x, z } = obj.position;
  const giro = obj.rotation.y;
  const caja = geometria.boundingBox;
  const radio = Math.hypot(Math.max(-caja.min.x, caja.max.x) * obj.scale.x,
    Math.max(-caja.min.z, caja.max.z) * obj.scale.z);
  const libre = !esMuro && reserva(x, z, radio);
  if (libre) [x, z] = libre;
  const c = Math.cos(giro), s = Math.sin(giro);
  const puntos = huella.puntos.map(([u, v]) => [
    c * u * obj.scale.x + s * v * obj.scale.z,
    -s * u * obj.scale.x + c * v * obj.scale.z
  ]);
  function medir(dx, dz) {
    const h = alturaEn(x + dx, z + dz);
    let bajo = h, alto = h;
    for (const [u, v] of puntos) {
      const pie = alturaEn(x + dx + u, z + dz + v);
      bajo = Math.min(bajo, pie);
      alto = Math.max(alto, pie);
    }
    return { bajo, alto, dx, dz };
  }
  let sitio = medir(0, 0);
  if (!esMuro && sitio.alto - sitio.bajo > .018) {
    // Conserva el pie original donde quepa. En el borde busca el rellano
    // inmediato en anillos crecientes, sin cambiar la rotación ni la escala.
    for (let n = 1; n <= 20 && sitio.alto - sitio.bajo > .018; n++) {
      for (let j = 0; j < 16; j++) {
        const ang = j * Math.PI / 8;
        const dx = n * .30 * Math.cos(ang), dz = n * .30 * Math.sin(ang);
        if (reserva(x + dx, z + dz, radio)) continue;
        const candidato = medir(dx, dz);
        if (candidato.alto - candidato.bajo < sitio.alto - sitio.bajo) sitio = candidato;
        if (sitio.alto - sitio.bajo <= .018) break;
      }
    }
  }
  const cota = cotaFija ?? sitio.alto;
  obj.position.set(x + sitio.dx, cota, z + sitio.dz);
  obj.updateMatrix();
  if (!esMuro || Math.max(sitio.alto - cota, cota - sitio.bajo) <= .018) return geometria;

  // En la J se conserva la traza exacta. Solo la primera hilada del GLB baja
  // hasta el relieve. Las almenas y las juntas superiores quedan horizontales.
  const propia = geometria.clone();
  const pos = propia.attributes.position;
  for (const i of huella.vertices) {
    const u = pos.getX(i) * obj.scale.x, v = pos.getZ(i) * obj.scale.z;
    const h = alturaEn(x + c * u + s * v, z - s * u + c * v);
    pos.setY(i, (h - cota) / obj.scale.y);
  }
  propia.userData.verticesApoyo = huella.vertices;
  propia.computeVertexNormals();
  propia.computeBoundingBox();
  propia.computeBoundingSphere();
  return propia;
}
