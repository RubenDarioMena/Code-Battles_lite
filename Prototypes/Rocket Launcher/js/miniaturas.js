/* Miniaturas de War. Los GLB de assets-3d miran a −Z. Se hornean una vez
 * en una malla por silueta para que un enjambre no multiplique los draw calls. */
(() => {
  "use strict";
  const modelos = new Map();
  let cargador;
  function cargar(ruta) {
    if (!cargador) cargador = new Promise((ok, error) => {
      if (THREE.GLTFLoader) return ok();
      const s = document.createElement("script");
      s.src = "../../shared/vendor/GLTFLoader-r128.js";
      s.onload = ok; s.onerror = error; document.head.append(s);
    });
    return cargador.then(() => new THREE.GLTFLoader().loadAsync(ruta));
  }

  // Longitud visible en casillas, independiente del radio físico y de los sensores.
  const fichas = {
    lanzador: ["robot_salva", 1.86, 0x24b7b2],
    vibracion: ["torreta_tesla", 1.16, 0x48d9fe],
    crawler: ["robot_brasa", 1.32, 0xf35438],
    drone: ["robot_escarcha", 1.26, 0xff6850],
    stealth: ["robot_escarcha", 1.26, 0x76dafa],
  };
  function compactar(raiz, largo, tono, enemigo) {
    const posicion = [], normal = [], colores = [], indices = [];
    raiz.updateMatrixWorld(true);
    raiz.traverse(o => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      const mat = o.material, color = mat.color.clone().convertLinearToSRGB();
      if (mat.name === "rol" || (enemigo && mat.name === "crema")) color.setHex(tono);
      if (enemigo && mat.name === "escarcha") color.setHex(0xffebdb);
      if (mat.name === "ojiva") color.setHex(0xffaf35);
      if (mat.name === "firma_criogenica") color.setHex(0xffffed);
      const inicio = posicion.length / 3;
      const { position, normal: n } = geo.attributes;
      posicion.push(...position.array); normal.push(...n.array);
      for (let i = 0; i < position.count; i++) colores.push(color.r, color.g, color.b);
      if (geo.index) for (const i of geo.index.array) indices.push(i + inicio);
      else for (let i = 0; i < position.count; i++) indices.push(i + inicio);
      geo.dispose();
    });
    const g = new THREE.BufferGeometry();
    for (const [k, datos] of [["position", posicion], ["normal", normal], ["color", colores]]) g.setAttribute(k, new THREE.Float32BufferAttribute(datos, 3));
    g.setIndex(indices); g.computeBoundingBox();
    const b = g.boundingBox, centro = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3());
    const escala = largo / Math.max(d.x, d.z);
    g.translate(-centro.x, -b.min.y, -centro.z);
    g.scale(escala, escala * .86, escala);
    g.userData.compartida = true;
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  }
  function instalar(tipo, grupo, ambiente) {
    const [archivo, largo, tono] = fichas[tipo];
    if (!modelos.has(tipo)) {
      modelos.set(tipo, cargar("modelos/" + archivo + ".glb?v=1")
        .then(g => compactar(g.scene, largo, tono, tipo !== "lanzador" && tipo !== "vibracion"))
        .catch(() => null));
    }
    const provisional = grupo.children.slice();
    modelos.get(tipo).then(modelo => {
      if (!modelo) return; // Las primitivas originales siguen siendo jugables sin el archivo.
      for (const parte of provisional) parte.visible = false;
      const copia = modelo.clone();
      if (ambiente) {
        copia.castShadow = true;
        copia.material = modelo.material.clone();
        copia.userData.local = true;
        copia.material.color.set(ambiente.chasis);
        copia.scale.y = 1.2;
      }
      copia.rotation.y = tipo === "lanzador" ? -Math.PI / 2 : Math.PI / 2;
      grupo.add(copia);
    });
  }
  window.MINIATURAS = { instalar, cargar };
})();
