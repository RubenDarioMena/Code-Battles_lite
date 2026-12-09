// Registro del adaptador «war»: el motor real (paquetes/) con los retos B1–B5.
// Solo registra; el módulo se carga al elegirlo, así la maqueta no descarga el motor.
(function () {
  const CB = window.CB;
  const base = document.currentScript.src;
  const RETOS = ['Primer blanco', 'Prioridades', 'Niebla', 'Enjambre', 'Dos lanzadores'];
  CB.puerto.registrar('war', {
    nombre: 'War real',
    variantes: RETOS.map((t, i) => ({ valor: String(i + 1), nombre: `War · B${i + 1} ${t}` })),
    async crear({ variante }) {
      const m = await import(new URL('adaptador-war.mjs', base).href);
      return m.crear({ reto: +variante || 1, base });
    },
  });
})();
