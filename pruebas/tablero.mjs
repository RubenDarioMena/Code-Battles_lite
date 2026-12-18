// Mismo contrato de página que las demás pruebas de navegador. Solo en el origen de QA.
import assert from "node:assert/strict";

export async function probarTablero(page) {
  const origen = "http://127.0.0.1:8771";
  const base = origen + "/Prototypes/Rocket%20Launcher/";
  await page.goto(origen);
  const copia = await page.evaluate(() => Object.entries(localStorage));
  let checks = 0;
  function verificar(condicion, mensaje) {
    assert.ok(condicion, mensaje); checks++;
  }
  try {
    for (const serie of ["factory", "war"]) {
      await page.goto(origen);
      await page.evaluate(() => localStorage.clear());
      await page.goto(base + "?serie=" + serie);
      await page.waitForFunction(() => window.__juegoListo);
      verificar(await page.evaluate(() => document.querySelector('[data-vista][aria-pressed="true"]').dataset.vista === "2d"), "Empieza en Plano");
      await page.evaluate(serie => {
        const b = window.__banco;
        b.elegirReto(serie === "factory" ? 1 : 4);
        if (serie === "war") {
          for (const [id, lineas] of Object.entries(b.def.inicial)) b.programas[id] = lineas.join("\n");
          b.abrirPrograma("LAU-01");
        }
        b.fijarSemilla(14); b.turbo(4); b.ejecutar();
      }, serie);
      await page.waitForFunction(() => {
        const m = window.__banco.mundo;
        if (m.robot ? !m.robot.carga : !m.explosiones.some(e => e.golpe && m.t - e.t0 < .4)) return false;
        document.getElementById("b-pausa").click();
        return true;
      });
      const datos = () => page.evaluate(() => {
        const b = window.__banco;
        return JSON.stringify([b.mundo.t, b.mundo.robot?.carga, b.mundo.enemigos, b.programas, b.seleccionadas]);
      });
      const antes = await datos();
      const angulos = { cenital: 0, inclinada: 25, nocturna: 10, glaciar: 32 };
      for (const vista of ["vector", ...Object.keys(angulos), "2d"]) {
        await page.click('[data-vista="' + vista + '"]');
        await page.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => ok(true)))));
        const fx = await page.evaluate(async () => {
          const boton = document.querySelector("#b-fx");
          const imagen = async () => {
            await new Promise(ok => requestAnimationFrame(() => ok()));
            return document.querySelector("#c2d").toDataURL();
          };
          const con = await imagen();
          boton.click();
          const sin = await imagen();
          boton.click();
          return { distintos: con !== sin, estable: con === await imagen() };
        });
        verificar(fx.distintos && fx.estable, "FX visibles y reproducibles en pausa en " + vista);
        verificar(await datos() === antes, "Conserva el intento en " + vista);
        const camara = await page.evaluate(() => window.cmg.camara());
        if (vista in angulos) {
          verificar(camara?.clave === "ortografica" && Math.abs(90 - camara.pitch * 180 / Math.PI - angulos[vista]) < .01, "Inclinación correcta");
          verificar(await page.evaluate(() => !document.querySelector("#c3d").hidden && getComputedStyle(document.querySelector("#c2d")).pointerEvents === "none"), "El HUD no intercepta gestos");
        }
      }
      await page.evaluate(() => document.getElementById("b-pausa").click());
      await page.waitForFunction(t => window.__banco.mundo.t > t, JSON.parse(antes)[0]);
      verificar(await page.evaluate(() => !!window.__banco.mundo.activo), "El intento continúa");
      await page.evaluate(() => document.getElementById("b-ejecutar").click());
      if (serie === "factory") {
        await page.evaluate(() => window.__banco.elegirReto(4));
        await page.click('[data-vista="cenital"]');
        await page.waitForFunction(() => window.FACTORY_3D.ultimo.robot.nivel >= 0);
        verificar(await page.evaluate(() => {
          const e = window.__banco.mundo.entidades.find(e => e.oculto);
          return window.FACTORY_3D.ultimo.edificios.get(e.id).pilas.every(pila => pila.p.every(o => !o.visible));
        }), "Las pilas no delatan el stock");
      }
    }
    return checks;
  } finally {
    await page.goto(origen);
    await page.evaluate(datos => { localStorage.clear(); for (const [k, v] of datos) localStorage.setItem(k, v); }, copia);
  }
}
