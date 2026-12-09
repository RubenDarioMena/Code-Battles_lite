// Puerto de juego: la única puerta entre la interfaz y un motor.
// La interfaz habla con CB.sim (simulación) y CB.juego (escenario, programas y mapa); nunca con el motor.
// Cada motor es un adaptador registrado aquí. Contrato completo en puerto/README.md.
(function () {
  const CB = (window.CB = window.CB || {});
  const adaptadores = {};
  const CLAVE = 'cbl-proto-motor';
  const url = new URLSearchParams(location.search);
  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } };
  const guardar = (v) => { try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch (e) { /* sin guardado */ } };
  const esperando = [];

  const puerto = (CB.puerto = {
    /** Registra un adaptador: { nombre, variantes?: [{ valor, nombre }], crear(opciones) → juego | Promise<juego> }. */
    registrar(id, def) { adaptadores[id] = Object.assign({ id, variantes: [] }, def); },
    lista: () => Object.values(adaptadores),
    /** Motor y variante elegidos: ?motor=war&variante=5, o lo último guardado, o el guion. */
    eleccion() {
      const g = leer();
      const motor = adaptadores[url.get('motor')] ? url.get('motor') : adaptadores[g.motor] ? g.motor : 'guion';
      const variante = url.get('variante') || (g.motor === motor ? g.variante : '') || '';
      return { motor, variante };
    },
    actual: null,
    listo: false,
    /** Crea el adaptador elegido, lo instala y llama a `listo`. Si falla, vuelve al guion. */
    async arrancar(listo) {
      const { motor, variante } = puerto.eleccion();
      let juego = null;
      try { juego = await adaptadores[motor].crear({ variante }); }
      catch (e) {
        console.error(`Puerto: no se pudo conectar «${motor}»`, e);
        juego = await adaptadores.guion.crear({});
        setTimeout(() => CB.aviso && CB.aviso(`No se pudo conectar ${adaptadores[motor].nombre}; sigue la maqueta`), 600);
      }
      instalar(juego);
      puerto.listo = true;
      esperando.splice(0).forEach((fn) => fn(juego));
      listo();
    },
    /** Llama a `fn(juego)` cuando el adaptador esté instalado (o ya); antes de montar la interfaz. */
    alListo(fn) { puerto.listo ? fn(puerto.actual) : esperando.push(fn); },
    /** Cambia de motor: se guarda y la página se recarga con el nuevo. */
    cambiar(motor, variante = '') {
      guardar({ motor, variante });
      const u = new URL(location.href);
      u.searchParams.set('motor', motor);
      if (variante) u.searchParams.set('variante', variante); else u.searchParams.delete('variante');
      location.href = u.toString();
    },
    /** Selector de motor y variante para cualquier barra. */
    selector() {
      const { motor, variante } = puerto.eleccion();
      const s = document.createElement('select');
      s.className = 'sel puerto-sel';
      s.title = 'Motor conectado a la interfaz';
      s.setAttribute('aria-label', 'Motor conectado a la interfaz');
      puerto.lista().forEach((a) => {
        const vs = a.variantes.length ? a.variantes : [{ valor: '', nombre: a.nombre }];
        const g = vs.length > 1 ? document.createElement('optgroup') : s;
        if (vs.length > 1) { g.label = a.nombre; s.append(g); }
        vs.forEach((v) => {
          const o = new Option(v.nombre, `${a.id}|${v.valor}`);
          o.selected = a.id === motor && (String(v.valor) === String(variante) || (!variante && v === vs[0]));
          g.append(o);
        });
      });
      s.addEventListener('change', () => { const [m, v] = s.value.split('|'); puerto.cambiar(m, v); });
      return s;
    },
  });

  /** Instala el juego: CB.sim y CB.juego, el escenario en los datos que lee la interfaz y sus capacidades. */
  function instalar(juego) {
    puerto.actual = juego;
    CB.juego = juego;
    CB.sim = juego.sim;
    const e = juego.escenario;
    if (e) {
      const D = CB.datos;
      if (e.mision) D.mision = Object.assign({}, D.mision, e.mision);
      if (e.unidades) D.unidades = e.unidades;
      if (e.vigilables) CB.vigilables = e.vigilables;
      if (e.maquinas && CB.planta) {
        const ms = CB.planta.maquinas, grupo = e.reemplazaGrupo || 'combate';
        for (let i = ms.length - 1; i >= 0; i--) if (ms[i].grupo === grupo) ms.splice(i, 1);
        ms.unshift(...e.maquinas);
      }
    }
    const cap = juego.capacidades || {};
    const h = document.documentElement.dataset;
    h.motor = juego.id;
    h.motorArreglar = cap.arreglar ? 'si' : 'no';
    h.motorMapa = juego.mapa ? 'propio' : 'maqueta';
    (cap.lenguajes || ['js', 'py', 'seudo']).forEach((l) => (h[`motorLang${l[0].toUpperCase()}${l.slice(1)}`] = 'si'));
    if (CB.escuchar && juego.usarLenguaje) {
      CB.escuchar('ajuste', ({ nombre, valor }) => { if (nombre === 'lenguaje') juego.usarLenguaje(valor); });
    }
  }

  /** Idiomas de programa que el motor sabe ejecutar o mostrar. */
  puerto.admite = (lang) => !puerto.actual || (puerto.actual.capacidades?.lenguajes || ['js', 'py', 'seudo']).includes(lang);
})();
