// «Señalar»: al pasar sobre la escena muestra la clave del Vocabulario del objeto; al tocarlo abre su ficha
// y lleva el panel a esa clave. Cada objeto guarda su clave en userData.vocabulario (PLAN §7).
// La pista se recalcula después de dibujar (matrices del cuadro visible) mientras el puntero esté dentro,
// también si se mueve la cámara o el guion con el puntero quieto.

export function claveDe(objeto) {
  for (let o = objeto; o; o = o.parent) if (o.userData?.vocabulario) return { clave: o.userData.vocabulario, objeto: o };
  return null;
}

const CADENCIA = 100; // ms entre raycasts con el puntero quieto

export function crearSenalar({ THREE, camara, lienzo, raices, pista, alElegir }) {
  const rayo = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let activo = false, puntero = null, movido = false, ultimo = 0, mostrada = null;

  function buscar(x, y) {
    const r = lienzo.getBoundingClientRect();
    ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    camara.updateMatrixWorld();
    rayo.setFromCamera(ndc, camara);
    for (const hit of rayo.intersectObjects(raices(), true)) {
      let visible = true;
      for (let o = hit.object; o; o = o.parent) if (!o.visible) { visible = false; break; }
      if (!visible) continue;
      // Aceptación 8: nada visible queda sin nombre; si aparece «desconocido» es un fallo a corregir.
      return claveDe(hit.object) ?? { clave: 'desconocido', objeto: hit.object };
    }
    return null;
  }
  function ocultar() {
    pista.hidden = true;
    mostrada = null;
  }
  lienzo.addEventListener('pointermove', e => {
    if (!activo) return;
    puntero = { x: e.clientX, y: e.clientY };
    movido = true;
  });
  lienzo.addEventListener('pointerleave', () => { puntero = null; ocultar(); });
  lienzo.addEventListener('click', e => {
    if (!activo) return;
    const k = buscar(e.clientX, e.clientY);
    if (k) alElegir(k);
  });

  return {
    get activo() { return activo; },
    set activo(si) {
      activo = !!si;
      lienzo.classList.toggle('senalando', activo);
      if (!activo) { puntero = null; ocultar(); }
    },
    /** Llamar después de dibujar: un raycast al moverse el puntero o cada CADENCIA ms con él quieto. */
    actualizar(ahora) {
      if (!activo || !puntero) return;
      if (!movido && ahora - ultimo < CADENCIA) return;
      movido = false;
      ultimo = ahora;
      const k = buscar(puntero.x, puntero.y);
      if (!k) { ocultar(); return; }
      if (k.clave !== mostrada) {
        mostrada = k.clave;
        pista.replaceChildren(Object.assign(document.createElement('span'), { className: 'clave', textContent: k.clave }));
      }
      pista.style.left = puntero.x + 'px';
      pista.style.top = puntero.y + 'px';
      pista.hidden = false;
    },
  };
}
