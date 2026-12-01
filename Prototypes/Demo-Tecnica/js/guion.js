// Reloj del guion: tiempo determinista, pausa, velocidad y bucle. Los tramos y planos vienen de planos.json.
// La línea de sucesos ({ paso, tipo, unidad?, datos? }) se añade en la porción 3 sobre este mismo reloj.

export function crearGuion(planos) {
  const duracion = planos.duracion;
  const tramos = [...planos.tramos].sort((a, b) => a.desde - b.desde);
  const listaPlanos = tramos.flatMap(t => t.planos.map(p => ({ ...p, tramo: t.id }))).sort((a, b) => a.en - b.en);
  let t = 0, pausado = false, velocidad = 1, bucle = true;
  const oyentes = new Set();

  return {
    duracion,
    tramos,
    planos: listaPlanos,
    get t() { return t; },
    get pausado() { return pausado; },
    set pausado(si) { pausado = !!si; },
    get velocidad() { return velocidad; },
    set velocidad(v) { velocidad = Math.max(0, v); },
    set bucle(si) { bucle = !!si; },
    /** Avanza dt segundos reales; devuelve el dt de guion aplicado. */
    avanzar(dt) {
      if (pausado) return 0;
      const d = dt * velocidad;
      t += d;
      if (t >= duracion) {
        if (bucle) { t %= duracion; for (const f of oyentes) f('bucle'); } else { t = duracion; pausado = true; for (const f of oyentes) f('fin'); }
      }
      return d;
    },
    ir(segundo) { t = Math.min(Math.max(0, segundo), duracion); for (const f of oyentes) f('salto'); },
    tramo() { return tramos.findLast(x => x.desde <= t) ?? tramos[0]; },
    /** Plano vigente y el anterior, con los segundos desde el corte. */
    plano() {
      let i = listaPlanos.findLastIndex(p => p.en <= t);
      if (i < 0) i = 0;
      const actual = listaPlanos[i];
      const previo = listaPlanos[i - 1] ?? listaPlanos[listaPlanos.length - 1];
      return { actual, previo, desde: t - actual.en };
    },
    alSuceso(f) { oyentes.add(f); return () => oyentes.delete(f); },
  };
}

export function reloj(seg) {
  const s = Math.floor(seg);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
