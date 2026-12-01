import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rutaParametros = resolve(raiz, 'Prototypes/Demo-Tecnica/parametros.json');
const rutaPlanos = resolve(raiz, 'Prototypes/Demo-Tecnica/planos.json');
const rutaSalida = resolve(raiz, 'docs/salidas/2026-11-30-demo-tecnica-glosario.html');

const escapar = (valor) => String(valor).replace(/[&<>"']/g, (caracter) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[caracter]);

function mostrar(valor) {
  if (Array.isArray(valor)) return `[${valor.map(mostrar).join(', ')}]`;
  if (typeof valor === 'number') return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 6 }).format(valor);
  return String(valor);
}

function tiempo(segundos) {
  const total = Math.floor(segundos);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

const parametros = JSON.parse(await readFile(rutaParametros, 'utf8'));
const guion = JSON.parse(await readFile(rutaPlanos, 'utf8'));
const terminos = Object.entries(parametros.terminos);
const ambientes = Object.entries(parametros.ambientes ?? {}).filter(([, valores]) => Object.keys(valores).length > 0);
const grupos = new Map();
for (const termino of terminos) {
  const prefijo = termino[0].split('.')[0];
  if (!grupos.has(prefijo)) grupos.set(prefijo, []);
  grupos.get(prefijo).push(termino);
}

const secciones = [...grupos].map(([prefijo, entradas]) => {
  const filas = entradas.map(([clave, dato]) => {
    const intervalo = dato.rango ? `${mostrar(dato.rango[0])}–${mostrar(dato.rango[1])}` : '';
    const opciones = dato.opciones ? dato.opciones.map(mostrar).join(', ') : '';
    const limites = [intervalo && `Rango: ${intervalo}`, opciones && `Opciones: ${opciones}`].filter(Boolean).join(' · ') || '—';
    const columnasAmbiente = ambientes.map(([nombre, valores]) => {
      const valor = Object.hasOwn(valores, clave) ? mostrar(valores[clave]) : '—';
      return `<td>${escapar(valor)}</td>`;
    }).join('');
    return `<tr><th scope="row"><code>${escapar(clave)}</code></th><td>${escapar(dato.describe)}</td><td>${escapar(mostrar(dato.valor))}</td><td>${escapar(dato.unidad ?? '—')}</td><td>${escapar(limites)}</td>${columnasAmbiente}</tr>`;
  }).join('\n');
  const columnas = ambientes.map(([nombre]) => `<th scope="col">${escapar(nombre)}</th>`).join('');
  return `<section class="grupo" data-grupo="${escapar(prefijo)}"><h2>${escapar(prefijo)}</h2><div class="tabla-desplazable"><table><thead><tr><th scope="col">Clave</th><th scope="col">Descripción</th><th scope="col">Por defecto</th><th scope="col">Unidad</th><th scope="col">Rango u opciones</th>${columnas}</tr></thead><tbody>${filas}</tbody></table></div></section>`;
}).join('\n');

const tramos = guion.tramos.map((tramo) => {
  const planos = tramo.planos.map((plano) => `<li><time>${tiempo(plano.en)}</time> <code>${escapar(plano.id)}</code>${plano.describe ? ` — ${escapar(plano.describe)}` : ''}</li>`).join('');
  return `<article class="tramo"><h3><code>${escapar(tramo.id)}</code> <span>${tiempo(tramo.desde)}–${tiempo(tramo.hasta)}</span></h3>${tramo.describe ? `<p>${escapar(tramo.describe)}</p>` : ''}<ul>${planos}</ul></article>`;
}).join('\n');

const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Vocabulario · Code Battle · Maqueta</title>
<style>
:root{color-scheme:light;--papel:#F3EAD6;--tinta:#29251f;--borde:#a99777;--recorte:#fff9eb;--sombra:#5c49301a}*{box-sizing:border-box}body{margin:0;background:#d8cfbb;color:var(--tinta);font:16px/1.5 Georgia,"Times New Roman",serif}.hoja{max-width:1240px;margin:28px auto;padding:clamp(20px,5vw,64px);background:var(--papel);box-shadow:0 10px 34px var(--sombra)}header{border-bottom:2px solid var(--tinta);padding-bottom:24px}h1{font-size:clamp(2rem,5vw,3.6rem);line-height:1.05;margin:0 0 10px;letter-spacing:-.04em}header p{margin:0;max-width:70ch}.busqueda{margin:24px 0 34px;padding:16px;background:var(--recorte);border:1px solid var(--borde);box-shadow:3px 4px 0 #a9977733}label{display:block;font-weight:bold;margin-bottom:6px}input{width:100%;max-width:620px;padding:11px 13px;border:1px solid var(--borde);background:#fffdf7;color:var(--tinta);font:inherit}h2{font-size:1.7rem;text-transform:capitalize;margin:32px 0 12px;border-bottom:1px solid var(--borde);padding-bottom:5px}.tabla-desplazable{overflow-x:auto;background:var(--recorte);border:1px solid var(--borde);box-shadow:3px 4px 0 #a9977733}table{border-collapse:collapse;width:100%;min-width:900px}th,td{text-align:left;vertical-align:top;padding:9px 11px;border-bottom:1px solid #d8cbb2}thead{background:#e9dcc1}thead th{font-size:.87rem;position:sticky;top:0}tbody th{font-weight:normal}code{font-family:"SFMono-Regular",Consolas,"Liberation Mono",monospace;font-size:.9em;overflow-wrap:anywhere}tbody tr:last-child th,tbody tr:last-child td{border-bottom:0}.guion{margin-top:48px}.guion>h2{font-size:2rem}.tramo{margin:20px 0;padding:18px 20px;background:var(--recorte);border:1px solid var(--borde);box-shadow:3px 4px 0 #a9977733}.tramo h3{display:flex;justify-content:space-between;gap:14px;margin:0;font-size:1.1rem}.tramo h3 span{white-space:nowrap;font-variant-numeric:tabular-nums}.tramo p{margin:7px 0}.tramo ul{padding-left:22px;margin:8px 0 0}.tramo li{margin:5px 0}.tramo time{display:inline-block;min-width:3.2em;font-variant-numeric:tabular-nums;font-weight:bold}footer{margin-top:38px;border-top:1px solid var(--borde);padding-top:12px;font-size:.9rem}@media(max-width:600px){.hoja{margin:0;padding:22px 16px}.tramo h3{display:block}.tramo h3 span{margin-left:8px}}@media print{body{background:white}.hoja{margin:0;box-shadow:none;max-width:none}.busqueda{display:none}.tabla-desplazable{overflow:visible}table{min-width:0;font-size:9pt}}
</style></head><body><main class="hoja"><header><h1>Vocabulario</h1><p>Code Battle · Maqueta. Parámetros de montaje y dirección de arte, agrupados por clave. Los valores de ambiente muestran solo los cambios respecto al valor por defecto.</p></header>
<div class="busqueda"><label for="filtro">Filtrar términos</label><input id="filtro" type="search" placeholder="Escribe una clave o descripción" autocomplete="off"></div>
<div id="glosario">${secciones}</div><section class="guion"><h2>Guion</h2>${tramos}</section><footer>Generado desde <code>parametros.json</code> y <code>planos.json</code>.</footer></main>
<script>const filtro=document.querySelector('#filtro');filtro.addEventListener('input',()=>{const q=filtro.value.trim().toLocaleLowerCase('es');document.querySelectorAll('.grupo tbody tr').forEach(f=>{f.hidden=!f.textContent.toLocaleLowerCase('es').includes(q)});document.querySelectorAll('.grupo').forEach(g=>{g.hidden=!g.querySelector('tbody tr:not([hidden])')})});</script></body></html>
`;

await writeFile(rutaSalida, html, 'utf8');
console.log(`Glosario escrito: ${rutaSalida} (${terminos.length} términos, ${guion.tramos.length} tramos).`);
