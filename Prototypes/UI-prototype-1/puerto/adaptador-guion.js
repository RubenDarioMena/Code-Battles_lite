// Adaptador «guion»: la maqueta de B6 de siempre (comun/sim.js y comun/datos.js), detrás del puerto.
// Un único programa para todas las unidades, en JS, Python y seudocódigo; no ejecuta nada.
(function () {
  const CB = window.CB;
  CB.puerto.registrar('guion', {
    nombre: 'Maqueta B6 (guion)',
    crear() {
      const D = CB.datos;
      return {
        id: 'guion',
        nombre: 'Maqueta B6 (guion)',
        sim: CB.sim,
        capacidades: { arreglar: true, paso: true, lenguajes: ['js', 'py', 'seudo'], ejecutaProgramas: false },
        escenario: null, // la interfaz ya trae sus datos (comun/datos.js)
        programa: (unidad, lang) => (D.programa[lang] || D.programa.js).join('\n'),
        ponerPrograma(unidad, lang, texto) { D.programa[lang] = String(texto).split('\n'); },
        mapa: null, // la interfaz usa su mapa de maqueta
      };
    },
  });
})();
