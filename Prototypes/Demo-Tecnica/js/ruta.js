// Rutas de la demo. En raw.githack los binarios (GLB, PNG) responden 403: se piden a
// raw.githubusercontent con la misma ruta (usuario/repo/ref/…), que permite CORS (como papercraft/visor).
const demo = new URL('../', import.meta.url);
const repo = new URL('../../../', import.meta.url);
const enGithack = /(^|\.)githack\.com$/.test(demo.hostname);
const binarios = u => enGithack ? new URL(u.pathname, 'https://raw.githubusercontent.com') : u;

/** Ruta relativa a Prototypes/Demo-Tecnica/ (datos y binarios de la demo). */
export const ruta = relativa => binarios(new URL(relativa, demo)).href;
/** Ruta relativa a la raíz del repositorio (arte/, paquetes/, Prototypes/Campaign-V2/…). */
export const rutaRepo = relativa => binarios(new URL(relativa, repo)).href;

export async function leerJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' · ' + r.status);
  return r.json();
}
