"""Torreta «Metralla» · munición balística: seis cañones que giran, alimentados por cinta de latón.

La forma sale de la munición: la cinta de cartuchos va a la vista desde la caja hasta el cajón, los tubos son
muchos y cortos porque disparan en ráfaga (el tambor gira) y el lado derecho escupe vainas por la ventana de
expulsión. Nada brilla salvo el latón: es la única arma «fría» del set.
"""
import math
from base import (barra, caja, chapa, cilindro, franja_municion, insignia, manguera, torno, vacio, zocalo)

MUNICION = "balistica"


def cartucho(nombre, pos, padre, vaina_sola=False, rot=(0, 0, 0)):
    """Cartucho a lo largo de +Y: vaina de latón y punta de cobre."""
    c = vacio(nombre, padre, pos, rot)
    cilindro(nombre + "_vaina", .026, .09, (0, 0, 0), "laton", c, eje="Y", verts=8, bisel=.003, segs=1)
    if not vaina_sola:
        torno(nombre + "_punta", [(.022, 0), (.02, .022), (.0, .05)], (0, .045, 0), "cobre", c, eje="Y", verts=8)
    return c


def construir():
    raiz = vacio("TorretaMetralla")
    giro = zocalo(raiz, MUNICION)
    cilindro("plato", .44, .07, (0, 0, .035), "grafito", giro, verts=20, bisel=.012)
    for lado, s in (("i", -1), ("d", 1)):
        caja("mejilla_" + lado, (.08, .40, .50), (s * .31, 0, .30), "crema", giro, bisel=.025)
        cilindro("munon_" + lado, .085, .06, (s * .31, 0, .46), "grafito", giro, eje="X", verts=14)
        cilindro("munon_tapa_" + lado, .045, .075, (s * .31, 0, .46), "acero", giro, eje="X", verts=10)
    elev = vacio("elevacion", giro, (0, 0, .46))
    # Cajón de mecanismos y mira
    chapa("cajon", .44, .56, .07, -.16, .16, (0, -.02, 0), "crema", elev)
    caja("lomo", (.30, .44, .03), (0, -.04, .175), "rol", elev, bisel=.01)
    caja("mira", (.10, .12, .08), (.10, -.10, .22), "grafito", elev, bisel=.02)
    caja("mira_lente", (.07, .012, .045), (.10, -.035, .225), "ambar_luz", elev, bisel=.004)
    # Tambor de seis tubos: gira sobre Y
    tambor = vacio("tambor", elev, (0, .26, 0))
    cilindro("cubo", .135, .09, (0, .02, 0), "grafito", tambor, eje="Y", verts=12, bisel=.01)
    for k in range(6):
        a = 2 * math.pi * k / 6
        x, z = .078 * math.cos(a), .078 * math.sin(a)
        cilindro(f"tubo_{k}", .03, .86, (x, .46, z), "acero", tambor, eje="Y", verts=10, bisel=.003, segs=1)
        cilindro(f"anima_{k}", .018, .012, (x, .893, z), "lente", tambor, eje="Y", verts=8, bisel=0)
    cilindro("abrazadera", .13, .05, (0, .52, 0), "grafito", tambor, eje="Y", verts=12, bisel=.008)
    cilindro("bocacha", .125, .06, (0, .86, 0), "crema", tambor, eje="Y", verts=12, bisel=.01)
    franja_municion("franja", .14, .07, (0, .12, 0), tambor, MUNICION)
    vacio("boca", elev, (0, 1.16, 0))
    # Caja de munición a la izquierda y cinta de cartuchos que sube en arco hasta la toma del cajón
    cajon_mun = vacio("caja_municion", giro, (.47, -.22, .14))
    caja("caja", (.24, .34, .28), (0, 0, 0), "rol", cajon_mun, bisel=.025)
    caja("tapa", (.25, .35, .03), (0, 0, .15), "crema", cajon_mun, bisel=.01)
    caja("asa", (.03, .16, .03), (.13, 0, .03), "grafito", cajon_mun, bisel=.008)
    insignia("insignia_caja", (.122, 0, -.04), cajon_mun, MUNICION, r=.06, eje="X")
    # Arco en el plano XZ del giro, de la boca de la caja (.47, .30) a la toma del cajón (.23, .46)
    arco = []
    for i in range(8):
        t = i / 7
        x = .47 - .24 * t
        z = .30 + .16 * t + .13 * math.sin(math.pi * t)
        arco.append((x, z))
    for i, (x, z) in enumerate(arco):
        cartucho(f"cartucho_{i}", (x, -.25, z), giro)
        if i < len(arco) - 1:
            x2, z2 = arco[i + 1]
            barra(f"eslabon_{i}", (x, -.285, z), (x2, -.285, z2), .008, "negro_mate", giro, verts=6)
    caja("toma", (.07, .14, .1), (.25, -.23, .46), "grafito", giro, bisel=.015)
    # Ventana de expulsión a la derecha con dos vainas saliendo
    elev_d = vacio("expulsion", elev, (-.235, -.02, -.02))
    caja("ventana", (.03, .16, .08), (0, 0, 0), "negro_mate", elev_d, bisel=.008)
    caja("rampa", (.12, .13, .02), (-.07, 0, -.07), "grafito", elev_d, bisel=.006, rot=(0, -.5, 0))
    cartucho("vaina_0", (-.07, 0, -.035), elev_d, vaina_sola=True, rot=(0, 0, -1.2))
    cartucho("vaina_1", (-.15, .03, -.12), elev_d, vaina_sola=True, rot=(.6, 0, -.4))
    manguera("cable", [(-.20, -.30, .05), (-.26, -.32, .25), (-.18, -.22, .38), (.0, -.28, .40)], .016, "goma", giro)
    return raiz
