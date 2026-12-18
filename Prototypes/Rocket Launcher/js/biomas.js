/* Escenarios de las cámaras fijas. La textura del suelo se genera al montar el
 * mapa. La decoración tiene su propia secuencia, independiente de la partida. */
(() => {
  "use strict";
  const angulos = { cenital: 0, inclinada: 25, nocturna: 10, glaciar: 32 };
  const noche = { fondo: 0x141a2c, cabina: 0xe8a632, chasis: 0xffdbaf, techo: 0x58647a, pared: 0x283448, carril: 0xffbc48 };
  const hielo = { fondo: 0x233775, cabina: 0xff435b, chasis: 0xfff5ff, techo: 0x2e335e, pared: 0x121539, carril: 0xff5663 };
  const estilo = v => v === "nocturna" ? noche : v === "glaciar" ? hielo : null;
  function iluminar(a, renderer, escena, hemi, sol, { cols, rows }) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.enabled = sol.castShadow = !!a;
    if (!a) {
      hemi.color.set(0xffffff); hemi.groundColor.set(0x8a9488);
      sol.color.set(0xffffff); sol.target.position.set(0, 0, 0); sol.position.set(-12, 30, 18);
      return;
    }
    const azul = a === hielo;
    hemi.color.set(azul ? 0x699dff : 0x98afff); hemi.groundColor.set(0x485684);
    hemi.intensity = azul ? .52 : .58;
    sol.color.set(azul ? 0xffedeb : 0xffefdb); sol.intensity = azul ? .98 : .77;
    const x = cols / 2, y = rows / 2;
    escena.add(sol.target); sol.target.position.set(x, 0, y);
    sol.position.set(x - 16, 25, y - (azul ? 11 : 6));
    const r = Math.hypot(x, y) + 2;
    Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: .5, far: 72 });
    sol.shadow.camera.updateProjectionMatrix();
    sol.shadow.mapSize.set(1024, 1024);
    sol.shadow.bias = -.0003;
  }

  function construir(a, { cols: w, rows: h, mundo }, fijo) {
    let semilla = 421;
    const azar = () => (semilla = Math.imul(1664525, semilla) + 1013904223 >>> 0) / 4294967296;
    const azul = a === hielo, lado = w * 2, escala = w / 12;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1536;
    const c = cv.getContext("2d");
    c.scale(cv.width / lado, cv.width / lado); c.translate(w / 2, (lado - h) / 2);
    c.scale(escala, escala);
    // En estas coordenadas el campo mide siempre 12 de ancho.
    const H = h / escala;
    function rect(x, y, ancho, alto, tono) {
      c.fillStyle = tono; c.fillRect(x, y, ancho, alto);
    }
    function luz(x, y, r, color) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + "00");
      rect(x - r, y - r, 2 * r, 2 * r, g);
    }
    function linea(ruta, tono, ancho) {
      c.beginPath(); ruta.forEach(([x, y]) => c.lineTo(x, y));
      c.lineWidth = ancho; c.strokeStyle = tono; c.stroke();
    }
    const bloques = [], rocas = [];
    function bloque(x, y, z, dx, dy, dz, color) {
      bloques.push({ x, y, z, dx, dy, dz, color });
    }

    if (!azul) {
      rect(-6, -10, 24, 30, "#202942");
      rect(-.4, -.36, 12.8, H + .72, "#475370");
      rect(0, 0, 12, H, "#363e57");
      for (let i = 0; i < 320; i++) luz(azar() * 15 - 1.5, azar() * (H + 4) - 2, .2 + azar() * 2,
        i % 3 ? "#111a331a" : "#b0c8ff20");
      // Pavimento, marcas desgastadas y rodadas curvas de la zona de maniobras.
      for (const y of [H * .28, H * .74]) {
        rect(-2, y - .6, 16, 1.2, "#151c3138");
        for (const d of [-.56, .56]) rect(-2, y + d, 16, .015, "#b4b7c546");
        for (let x = -1; x < 13; x += .53) rect(x, y, .27, .022, "#ffdb8e61");
      }
      for (let i = 0; i < 6; i++) {
        const x = azar() * 14 - 1, y = azar() * H;
        for (const d of [0, .23]) {
          c.beginPath(); c.moveTo(x + d, -1); c.bezierCurveTo(x + d, y, x + d - 3, y, x + d - 3, H + 1);
          c.strokeStyle = "#1218274d"; c.lineWidth = .055; c.stroke();
          c.setLineDash([.019, .032]); c.strokeStyle = "#13182755"; c.lineWidth = .086; c.stroke(); c.setLineDash([]);
        }
      }
      for (const s of [-1, 1]) {
        const y = s < 0 ? 0 : H;
        for (let i = 0; i < 4; i++) {
          const x = 1.35 + i * 3.14;
          bloque(x, y + s * 1.2, .17, 2.72, 1.25, .34, 0x171d30);
          bloque(x, y + s * 1.2, .36, 2.76, 1.27, .05, 0x505e7b);
          for (let j = -4; j <= 4; j++) bloque(x + j * .29, y + s * 1.2, .39, .024, 1.24, .02, 0x414c67);
          for (const dx of [-.88, .84]) {
            bloque(x + dx, y + s * 1.18, .43, .37, .44, .09, 0x243045);
            for (let n = -2; n <= 2; n++) bloque(x + dx, y + s * 1.18 + .075 * n, .49, .32, .04, .03, 0x657391);
          }
          for (let j = -2; j <= 2; j++) bloque(x + j * .14, y + s * .77, .4, .092, .085, .02, 0xffd182);
          for (const dx of [-.86, 0, .86]) {
            bloque(x + dx, y + s * .55, .32, .24, .045, .06, 0xffde9a);
            luz(x + dx, y + s * .53, .74, "#ffa74892");
            luz(x + dx, y + s * .51, .35, "#ffedc8cc");
          }
        }
        for (let x = .18; x < 12; x += .3) {
          rect(x, y + s * .08, .14, .046, "#ffce6b88");
          if (x % 2.4 < .3) {
            const p = y + s * .23;
            bloque(x, p, .24, .035, .035, .48, 0x131b28);
            bloque(x, p, .51, .16, .1, .045, 0xffefba);
            luz(x, p, 1.54, "#ff92457d"); luz(x, p, .72, "#ffe2a7c9");
          }
        }
      }
    } else {
      rect(-6, -10, 24, 30, "#304893");
      const grad = c.createLinearGradient(1, H, 11, 0);
      grad.addColorStop(0, "#958edb"); grad.addColorStop(.48, "#4088de"); grad.addColorStop(1, "#65cefc");
      rect(-1, -2.5, 14, H + 5, grad);
      for (let i = 0; i < 75; i++) {
        const x = azar() * 14 - 1, y = azar() * (H + 3) - 1.5;
        luz(x, y, .6 + 2 * azar(), i % 2 ? "#e0e9ff71" : "#2248c563");
      }
      // Placas de hielo y grietas con un bisel claro en una sola cara.
      for (let i = 0; i < 170; i++) {
        const x = azar() * 16 - 2, y = azar() * (H + 4) - 2;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - azar(), y + azar());
        c.lineTo(x + azar() * 2, y - azar() * .5); c.closePath();
        c.fillStyle = i % 2 ? "#cefaff17" : "#3059ca11"; c.fill();
      }
      for (let i = 0; i < 13; i++) {
        let x = azar() * 14 - 1, y = i % 2 ? -.3 : H + .3;
        const ruta = [[x, y]], dx = azar() - .5;
        for (let j = 0; j < 10; j++) {
          x += dx + (azar() - .5) * .58; y += (i % 2 ? 1 : -1) * azar() * .61;
          ruta.push([x, y]);
        }
        linea(ruta, "#20469072", .036);
        linea(ruta.map(([x, y]) => [x + .02, y]), "#c7ffffac", .014);
      }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 115; i++) {
          const x = azar() * 14 - 1, d = azar() * 1.5, y = (s < 0 ? 0 : H) + s * (.44 + d);
          const r = Math.min(.19 + d * .54, .1 + azar() * .56);
          rocas.push({ x, y, r, alto: r * (1 + azar() * 1.2), giro: azar() * 6, color: [0x19265f, 0x333784, 0x3671b9, 0x8bc5ff][i % 4] });
          if (i % 8 === 0) {
            luz(x, y, .8, "#60fbff99");
            for (let j = -1; j <= 1; j++) rocas.push({ x: x + .11 * j, y, r: .105, alto: j ? .63 : 1, giro: j, color: 0x83ffff });
          }
        }
      }
    }

    for (let i = 0; i < 19000; i++) {
      const r = .005 + azar() ** 5 * .026;
      rect(azar() * 14 - 1, azar() * (H + 4) - 2, r, r, i % 2 ? "#080c2825" : "#f0ffff2f");
    }
    c.scale(1 / escala, 1 / escala);
    const paso = lado / cv.width;
    for (let i = 0; i <= w; i++) rect(i, 0, paso * 1.6, h, azul ? "#0b2c6450" : "#b7d0ff35");
    for (let j = 0; j <= h; j++) rect(0, j, w, paso * 1.6, azul ? "#0b2c6450" : "#b7d0ff35");
    for (const e of mundo.entidades || mundo.lanzadores) {
      luz(e.cx, e.cy, mundo.robot ? .92 : 1.68, "#070f28ce");
      if (e.puerta) luz(e.puerta.x + .5, e.puerta.y + .5, .69, azul ? "#142380bb" : "#ffc37687");
    }
    function agregar(geo, mat) {
      const obj = new THREE.Mesh(geo, mat);
      obj.userData.local = true;
      fijo.add(obj); return obj;
    }
    const mapa = new THREE.CanvasTexture(cv);
    const suelo = agregar(new THREE.PlaneGeometry(lado, lado), new THREE.MeshLambertMaterial({ map: mapa }));
    suelo.rotation.x = -Math.PI / 2; suelo.position.set(w / 2, 0, h / 2); suelo.receiveShadow = true;
    // Un único lote para los tejados o la cornisa rocosa.
    const lista = azul ? rocas : bloques;
    const geo = azul ? new THREE.DodecahedronGeometry(1) : new THREE.BoxGeometry();
    const lote = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), lista.length);
    const pieza = new THREE.Object3D();
    lista.forEach((p, i) => {
      pieza.position.set(p.x, p.z || 0, p.y);
      if (azul) {
        pieza.scale.set(p.r, p.alto, p.r); pieza.rotation.set(.15, p.giro, .32 * Math.sin(p.giro));
      } else pieza.scale.set(p.dx, p.dz, p.dy);
      pieza.updateMatrix(); lote.setMatrixAt(i, pieza.matrix);
      lote.setColorAt(i, new THREE.Color(p.color));
    });
    lote.userData.local = true; lote.castShadow = true; lote.frustumCulled = false;
    lote.scale.setScalar(escala); fijo.add(lote);
  }
  window.BIOMAS = { angulos, estilo, iluminar, construir };
})();
