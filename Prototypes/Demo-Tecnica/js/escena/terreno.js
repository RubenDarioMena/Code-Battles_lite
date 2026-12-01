// Los 16 GLB llevan posiciones absolutas. Indexamos la proyección XZ de sus
// triángulos para consultar también relieves finos entre muestras del mapa.
export function superficie(terrenos, [ancho, fondo]) {
  const paso = 5;
  const columnas = Math.ceil(ancho / paso), filas = Math.ceil(fondo / paso);
  const celdas = Array.from({ length: columnas * filas }, () => []);
  const columna = x => Math.max(0, Math.min(columnas - 1, Math.floor(x / paso)));
  const fila = z => Math.max(0, Math.min(filas - 1, Math.floor(z / paso)));
  for (const { geometry } of terrenos) {
    const pos = geometry.attributes.position;
    const idx = geometry.index;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
      const x = pos.getX(a), z = pos.getZ(a);
      const bx = pos.getX(b) - x, bz = pos.getZ(b) - z;
      const cx = pos.getX(c) - x, cz = pos.getZ(c) - z;
      const det = bx * cz - bz * cx;
      if (Math.abs(det) < 1e-9) continue;
      const h = pos.getY(a);
      const tri = { x, z, h, bx, bz, cx, cz, inv: 1 / det, hb: pos.getY(b) - h, hc: pos.getY(c) - h };
      const f1 = fila(z + Math.max(0, bz, cz)), c1 = columna(x + Math.max(0, bx, cx));
      for (let f = fila(z + Math.min(0, bz, cz)); f <= f1; f++) {
        for (let col = columna(x + Math.min(0, bx, cx)); col <= c1; col++) celdas[f * columnas + col].push(tri);
      }
    }
  }
  return (x, z) => {
    let alto = -Infinity;
    for (const t of celdas[fila(z) * columnas + columna(x)]) {
      const dx = x - t.x, dz = z - t.z;
      const b = (dx * t.cz - dz * t.cx) * t.inv, c = (dz * t.bx - dx * t.bz) * t.inv;
      if (b >= -1e-7 && c >= -1e-7 && b + c <= 1.0000001) alto = Math.max(alto, t.h + b * t.hb + c * t.hc);
    }
    return Number.isFinite(alto) ? alto : 0;
  };
}

// Las láminas inferiores forman el canto real. El pigmento lleva la oclusión
// horneada en COLOR_0. Se conserva su variación al teñir el cartón y el kraft.
export function acabadoTerreno(THREE, malla, canto) {
  const geo = malla.geometry;
  const { position, color, color_1: pigmento } = geo.attributes;
  const original = color.clone();
  const indiceCanto = [], altura = [], borde = [];
  const alma = new THREE.Color('#ead6a9');
  for (let i = 0; i < position.count; i++) {
    const h = position.getY(i);
    if (h <= canto.techo + .0001) {
      indiceCanto.push(i);
      altura.push(h);
    } else if (pigmento && Math.abs(pigmento.getX(i) - alma.r) < .015 &&
               Math.abs(pigmento.getY(i) - alma.g) < .015) borde.push(i);
  }
  let previo = '';
  return (p) => {
    const tinte = new THREE.Color(p[canto.material]);
    const grosor = p[canto.grosor], luz = p['material.papel.borde'];
    const clave = [tinte.getHex(), grosor, luz].join('/');
    if (clave === previo) return;
    previo = clave;
    indiceCanto.forEach((i, j) => {
      const factor = (altura[j] - canto.techo) / (canto.techo - canto.base);
      position.setY(i, canto.techo + grosor * factor);
      const l = .52 + original.getY(i) * 1.45;
      color.setXYZ(i, tinte.r * l, tinte.g * l, tinte.b * l);
    });
    for (const i of borde) {
      const k = .70 + luz * .60;
      color.setXYZ(i, original.getX(i) * k, original.getY(i) * k, original.getZ(i) * k);
    }
    position.needsUpdate = color.needsUpdate = true;
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  };
}
