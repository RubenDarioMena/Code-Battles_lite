// Efectos de disparo y animación en reposo del visor del arsenal. Cada munición dispara a su manera: ráfaga
// con trazadoras y vainas, rayo continuo, arcos que saltan, carga y destello, chorro de gotas, llamas, salva de
// misiles y niebla helada. Solo usa los pivotes con nombre de los GLB (giro, elevacion, boca, tambor, radar…).

export function crearEfectos(THREE, escena) {
  const unidades = new Map();
  const vivos = [];
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  const ARRIBA = new THREE.Vector3(0, 1, 0);

  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 64;
  const ctx = lienzo.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, '#fff'); grad.addColorStop(.35, '#ffffffaa'); grad.addColorStop(1, '#fff0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const mancha = new THREE.CanvasTexture(lienzo);
  mancha.colorSpace = THREE.SRGBColorSpace;

  const geo = {
    bala: new THREE.CylinderGeometry(.022, .022, .6, 6).rotateX(Math.PI / 2),
    vaina: new THREE.CylinderGeometry(.026, .026, .09, 8),
    gota: new THREE.SphereGeometry(.035, 8, 6),
    cristal: new THREE.OctahedronGeometry(.03),
    aro: new THREE.TorusGeometry(1, .03, 6, 32),
    misil: new THREE.CylinderGeometry(.045, .045, .34, 10).rotateX(Math.PI / 2),
    ojiva: new THREE.ConeGeometry(.045, .11, 10).rotateX(-Math.PI / 2).translate(0, 0, -.225),
  };
  const aditivo = color => new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });

  function sprite(color, escala, aditiva = true, opacidad = 1) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mancha, color, transparent: true, opacity: opacidad,
      depthWrite: false, blending: aditiva ? THREE.AdditiveBlending : THREE.NormalBlending }));
    s.scale.setScalar(escala);
    return s;
  }
  /** Añade una partícula: obj, vida (s) y paso(p, dt) que devuelve false para morir antes. */
  function particula(obj, vida, paso, extra = {}) {
    escena.add(obj);
    vivos.push({ obj, vida, edad: 0, paso, vel: new THREE.Vector3(), ...extra });
  }
  function boca(u) {
    const b = u.pivotes.boca ?? u.raiz;
    const pos = b.getWorldPosition(new THREE.Vector3());
    const dir = b.getWorldDirection(new THREE.Vector3()).negate(); // el frente de los modelos es −Z
    return { pos, dir };
  }
  const azar = (a = 1) => (Math.random() * 2 - 1) * a;
  const dispersion = (dir, a) => dir.clone().add(new THREE.Vector3(azar(a), azar(a), azar(a))).normalize();

  // ---------------------------------------------------------------- por munición

  const FX = {
    balistica(u, e) {
      if (u.pivotes.tambor) u.giroTambor = 32;
      e.cada(.045, () => {
        const { pos, dir } = boca(u);
        const m = new THREE.Mesh(geo.bala, aditivo('#FFE29A'));
        const d = dispersion(dir, .03);
        m.position.copy(pos).addScaledVector(d, .2);
        m.lookAt(v.copy(m.position).add(d));
        particula(m, .32, p => { m.position.addScaledVector(d, 38 * p.dt); });
        const f = sprite('#FFC861', .25 + Math.random() * .25);
        f.position.copy(pos);
        particula(f, .05, () => true);
      });
      e.cada(.09, () => {
        const salida = u.pivotes.expulsion ?? u.pivotes.boca;
        const m = new THREE.Mesh(geo.vaina, new THREE.MeshStandardMaterial({ color: '#C9963A', metalness: .8, roughness: .3 }));
        salida.getWorldPosition(m.position);
        const lado = new THREE.Vector3(-1, 0, 0).applyQuaternion(salida.getWorldQuaternion(q));
        const vel = lado.multiplyScalar(1.4 + Math.random()).add(new THREE.Vector3(azar(.3), 1.6, azar(.3)));
        particula(m, 1.2, p => {
          vel.y -= 9.8 * p.dt;
          m.position.addScaledVector(vel, p.dt);
          if (m.position.y < .02) { m.position.y = .02; vel.set(vel.x * .3, Math.abs(vel.y) * .25, vel.z * .3); }
          m.rotation.x += 14 * p.dt; m.rotation.z += 9 * p.dt;
        });
      });
    },
    laser(u, e) {
      const largo = 12;
      const nucleo = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, largo, 8).rotateX(Math.PI / 2).translate(0, 0, largo / 2),
        aditivo('#FFE3E6'));
      const halo = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, largo, 12).rotateX(Math.PI / 2).translate(0, 0, largo / 2),
        aditivo('#FF2E4D'));
      halo.material.opacity = .45;
      const chispa = sprite('#FF6A7E', .5);
      const pegar = () => {
        const { pos, dir } = boca(u);
        for (const m of [nucleo, halo]) { m.position.copy(pos); m.lookAt(v.copy(pos).add(dir)); }
        chispa.position.copy(pos).addScaledVector(dir, largo);
      };
      pegar();
      for (const m of [nucleo, halo, chispa]) particula(m, 1.5, p => {
        pegar();
        halo.scale.set(1 + azar(.25), 1 + azar(.25), 1);
        chispa.scale.setScalar(.4 + Math.random() * .4);
      });
      u.brillo = 3;
    },
    arco(u, e) {
      e.cada(.07, () => {
        const { pos } = boca(u);
        for (let k = 0; k < 2; k++) {
          const ang = Math.random() * Math.PI * 2, r = 2.2 + Math.random() * 1.4;
          const fin = new THREE.Vector3(pos.x + Math.cos(ang) * r, Math.random() * .3, pos.z + Math.sin(ang) * r);
          const camino = new THREE.CurvePath();
          let previo = pos.clone();
          for (let i = 1; i <= 9; i++) {
            const t = i / 9;
            const punto = pos.clone().lerp(fin, t);
            if (i < 9) punto.add(new THREE.Vector3(azar(.22), azar(.22), azar(.22)).multiplyScalar(Math.sin(Math.PI * t) + .2));
            camino.add(new THREE.LineCurve3(previo, punto));
            previo = punto;
          }
          for (const [r2, color, op] of [[.012, '#EAF4FF', 1], [.04, '#6FB6FF', .35]]) {
            const m = new THREE.Mesh(new THREE.TubeGeometry(camino, 36, r2, 4), aditivo(color));
            m.material.opacity = op;
            particula(m, .09, () => true, { geometria: true });
          }
          const s = sprite('#9CCBFF', .55);
          s.position.copy(fin);
          particula(s, .12, () => true);
        }
      });
      u.brillo = 4;
    },
    electromagnetica(u, e) {
      u.brillo = 1;
      e.en(0, () => { u.cargando = .6; });
      e.en(.6, () => {
        const { pos, dir } = boca(u);
        const largo = 18;
        const estela = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, largo, 8).rotateX(Math.PI / 2).translate(0, 0, largo / 2),
          aditivo('#C8FDFF'));
        estela.position.copy(pos);
        estela.lookAt(v.copy(pos).add(dir));
        particula(estela, .4, p => { estela.material.opacity = 1 - p.edad / p.vida; estela.scale.x = estela.scale.y = 1 + p.edad * 4; },
          { geometria: true });
        for (let k = 0; k < 3; k++) {
          const aro = new THREE.Mesh(geo.aro, aditivo('#38F2FF'));
          aro.position.copy(pos).addScaledVector(dir, .3 + k * .5);
          aro.lookAt(v.copy(aro.position).add(dir));
          particula(aro, .45, p => { const s = .12 + p.edad * (1.6 - k * .3); aro.scale.setScalar(s); aro.material.opacity = 1 - p.edad / p.vida; });
        }
        u.retroceso = .12;
        u.brillo = 5;
      });
    },
    acido(u, e) {
      e.cada(.016, () => {
        const { pos, dir } = boca(u);
        const m = new THREE.Mesh(geo.gota, new THREE.MeshBasicMaterial({ color: '#8DFF2A', transparent: true }));
        m.position.copy(pos);
        const vel = dispersion(dir, .14).multiplyScalar(5 + Math.random()).add(new THREE.Vector3(0, 1.3, 0));
        let charco = false;
        particula(m, 2, p => {
          if (!charco) {
            vel.y -= 9.8 * p.dt;
            m.position.addScaledVector(vel, p.dt);
            if (m.position.y < .01) { charco = true; m.position.y = .01; m.scale.set(1.8, .15, 1.8); }
          } else {
            m.scale.x = m.scale.z = Math.min(3, m.scale.x + p.dt * 1.5);
            m.material.opacity = Math.max(0, 1 - (p.edad - 1) * 1.2);
          }
        });
      });
    },
    fuego(u, e) {
      e.cada(.011, () => {
        const { pos, dir } = boca(u);
        const s = sprite('#FFF1B0', .12);
        s.position.copy(pos);
        const vel = dispersion(dir, .12).multiplyScalar(4.5 + Math.random() * 1.5);
        const c0 = new THREE.Color('#FFF1B0'), c1 = new THREE.Color('#FF7A1A'), c2 = new THREE.Color('#7A2410');
        particula(s, .55 + Math.random() * .2, p => {
          const t = p.edad / p.vida;
          vel.multiplyScalar(1 - 1.6 * p.dt);
          vel.y += 2.2 * p.dt;
          s.position.addScaledVector(vel, p.dt);
          s.scale.setScalar(.12 + t * 1.1);
          s.material.color.copy(t < .4 ? c0.clone().lerp(c1, t / .4) : c1.clone().lerp(c2, (t - .4) / .6));
          s.material.opacity = 1 - t;
        });
        if (Math.random() < .25) {
          const h = sprite('#3A3A3A', .3, false, .35);
          h.position.copy(pos).addScaledVector(dir, 1.5 + Math.random());
          particula(h, 1.2, p => { h.position.y += .8 * p.dt; h.scale.setScalar(.3 + p.edad); h.material.opacity = .35 * (1 - p.edad / p.vida); });
        }
      });
      u.brillo = 2.5;
    },
    misil(u, e) {
      const listos = u.ojivas.filter(o => o.visible);
      listos.forEach((o, i) => e.en(i * .14, () => {
        o.visible = false;
        const grupo = new THREE.Group();
        grupo.add(new THREE.Mesh(geo.misil, new THREE.MeshStandardMaterial({ color: '#E7DFCE', roughness: .5 })));
        grupo.add(new THREE.Mesh(geo.ojiva, new THREE.MeshStandardMaterial({ color: '#FFC21A', roughness: .4 })));
        o.getWorldPosition(grupo.position);
        const { dir } = boca(u);
        const vel = dir.clone().multiplyScalar(3);
        const giro = new THREE.Vector3(azar(1.5), 0, azar(1.5));
        let humo = 0;
        particula(grupo, 1.8, p => {
          vel.addScaledVector(dir, 7 * p.dt).addScaledVector(ARRIBA, 3.5 * p.dt).addScaledVector(giro, p.dt);
          grupo.position.addScaledVector(vel, p.dt);
          grupo.lookAt(v.copy(grupo.position).sub(vel));
          if ((humo += p.dt) > .02) {
            humo = 0;
            const s = sprite('#BDBDBD', .12, false, .5);
            s.position.copy(grupo.position);
            particula(s, .9, h => { s.scale.setScalar(.12 + h.edad * .7); s.material.opacity = .5 * (1 - h.edad / h.vida); });
            const f = sprite('#FFB347', .2);
            f.position.copy(grupo.position);
            particula(f, .05, () => true);
          }
        });
      }));
      e.en(2.6, () => u.ojivas.forEach(o => { o.visible = true; }));
    },
    criogenica(u, e) {
      e.cada(.018, () => {
        const { pos, dir } = boca(u);
        const s = sprite('#DFF6FF', .15, false, .55);
        s.position.copy(pos);
        const vel = dispersion(dir, .2).multiplyScalar(2.6 + Math.random());
        particula(s, 1.1, p => {
          vel.multiplyScalar(1 - 1.2 * p.dt);
          vel.y -= .9 * p.dt; // el aire frío baja
          s.position.addScaledVector(vel, p.dt);
          s.scale.setScalar(.15 + p.edad * 1.2);
          s.material.opacity = .55 * (1 - p.edad / p.vida);
        });
        if (Math.random() < .45) {
          const c = new THREE.Mesh(geo.cristal, new THREE.MeshStandardMaterial({ color: '#E8FAFF', emissive: '#7FD8FF', emissiveIntensity: .6, roughness: .2 }));
          c.position.copy(pos);
          const vc = dispersion(dir, .25).multiplyScalar(5);
          particula(c, 1.4, p => {
            vc.y -= 9.8 * p.dt;
            c.position.addScaledVector(vc, p.dt);
            if (c.position.y < .02) { c.position.y = .02; vc.set(0, 0, 0); }
            c.rotation.x += 6 * p.dt;
          });
        }
      });
      u.brillo = 3;
    },
  };

  // ---------------------------------------------------------------- registro y bucle

  return {
    registrar(d, raiz) {
      const pivotes = {}, rotores = [], patas = [], ojivas = [], firmas = [];
      raiz.traverse(o => {
        const n = o.name;
        if (['giro', 'elevacion', 'boca', 'tambor', 'radar', 'expulsion', 'cristal', 'piloto', 'electrodo'].includes(n)) pivotes[n] = o;
        if (n.startsWith('rotor_')) rotores.push(o);
        if (n.startsWith('pata_')) patas.push({ o, base: o.quaternion.clone(), fase: Math.random() * 6 });
        if (/^misil_\d\d$/.test(n)) ojivas.push(o);
        if (o.isMesh && o.material.name?.startsWith('firma_') && !firmas.some(f => f.m === o.material))
          firmas.push({ m: o.material, base: o.material.emissiveIntensity });
      });
      const u = { d, raiz, pivotes, rotores, patas, ojivas, firmas, fase: Math.random() * 6, giroTambor: 0, brillo: 1,
        cargando: 0, retroceso: 0, baseY: raiz.position.y, elevBase: pivotes.elevacion?.quaternion.clone(), tareas: [] };
      unidades.set(d.id, u);
    },
    disparar(id) {
      const u = unidades.get(id);
      if (!u || u.tareas.length) return;
      const dur = { balistica: 1.2, laser: 1.5, arco: 1.3, electromagnetica: .7, acido: 1.1, fuego: 1.2, misil: 1.3, criogenica: 1.3 }[u.d.fx];
      const e = { t: 0, dur, cada: (paso, fn) => u.tareas.push({ tipo: 'cada', paso, fn, acum: paso }),
        en: (t, fn) => u.tareas.push({ tipo: 'en', t, fn }) };
      u.disparo = e;
      FX[u.d.fx](u, e);
      u.tareas.push({ tipo: 'fin', t: Math.max(dur, ...u.tareas.filter(x => x.tipo === 'en').map(x => x.t)) + .01 });
    },
    actualizar(dt, t) {
      for (const u of unidades.values()) {
        const { pivotes: p } = u;
        // Reposo: barrido de guiñada, radar, rotores, patas y vuelo
        if (p.giro && u.d.fx !== 'arco') p.giro.rotation.y = Math.sin(t * .55 + u.fase) * .35;
        if (p.radar) p.radar.rotation.y += dt * 1.6;
        for (const r of u.rotores) r.rotation.y += dt * 24;
        for (const pa of u.patas) pa.o.quaternion.copy(pa.base).multiply(q.setFromAxisAngle(ARRIBA, Math.sin(t * 1.6 + pa.fase) * .06));
        if (u.d.fx === 'criogenica') u.raiz.position.y = u.baseY + Math.sin(t * 2.2 + u.fase) * .025;
        if (p.tambor) { p.tambor.rotation.z += u.giroTambor * dt; u.giroTambor *= Math.pow(.25, dt); }
        if (p.elevacion && u.elevBase) {
          u.retroceso *= Math.pow(.02, dt);
          const cabeceo = Math.sin(t * .4 + u.fase) * .05 + u.retroceso;
          p.elevacion.quaternion.copy(u.elevBase).multiply(q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), cabeceo));
        }
        if (u.cargando > 0) { u.cargando = Math.max(0, u.cargando - dt); u.brillo = 1 + (1 - u.cargando / .6) * 4; }
        else u.brillo = 1 + (u.brillo - 1) * Math.pow(.08, dt);
        const parpadeo = u.d.fx === 'arco' ? 1 + Math.random() * .25 : 1;
        for (const f of u.firmas) f.m.emissiveIntensity = f.base * u.brillo * parpadeo;
        if (p.piloto) p.piloto.scale.setScalar(1 + Math.sin(t * 23) * .08 + Math.random() * .06);
        // Disparo en curso
        const e = u.disparo;
        if (!e) continue;
        e.t += dt;
        for (const tarea of u.tareas) {
          if (tarea.tipo === 'cada' && e.t <= e.dur) {
            tarea.acum += dt;
            while (tarea.acum >= tarea.paso) { tarea.acum -= tarea.paso; tarea.fn(); }
          } else if (tarea.tipo === 'en' && !tarea.hecho && e.t >= tarea.t) { tarea.hecho = true; tarea.fn(); }
        }
        if (u.tareas.some(x => x.tipo === 'fin' && e.t >= x.t)) { u.tareas = []; u.disparo = null; }
      }
      for (let i = vivos.length - 1; i >= 0; i--) {
        const p = vivos[i];
        p.dt = dt;
        p.edad += dt;
        if (p.edad >= p.vida || p.paso(p) === false) {
          escena.remove(p.obj);
          p.obj.traverse(o => { if (o.material) o.material.dispose(); if (p.geometria && o.geometry) o.geometry.dispose(); });
          vivos.splice(i, 1);
        }
      }
    },
    /** Corta los disparos en curso y retira sus partículas (al cambiar de modelo o de vista). */
    limpiar() {
      for (const p of vivos) {
        escena.remove(p.obj);
        p.obj.traverse(o => { if (o.material) o.material.dispose(); if (p.geometria && o.geometry) o.geometry.dispose(); });
      }
      vivos.length = 0;
      for (const u of unidades.values()) {
        u.tareas = []; u.disparo = null; u.cargando = 0; u.giroTambor = 0;
        u.ojivas.forEach(o => { o.visible = true; });
      }
    },
    get particulas() { return vivos.length; },
  };
}
