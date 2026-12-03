"""Robot «Salva» · misiles: seis ruedas, lanzador de celdas con las ojivas asomando y radar de guiado.

La forma sale de la munición: un misil es un proyectil autónomo y largo, así que el arma es una caja de celdas
(se lee cuántos quedan por las ojivas que asoman) con deflectores atrás para el chorro. El radar giratorio
explica que se guían solos. Dos misiles de recambio en los costados enseñan la munición entera.
"""
import math
from base import (barra, caja, chapa, cilindro, insignia, rueda, torno, vacio)

MUNICION = "misil"


def ojiva(nombre, pos, padre):
    o = vacio(nombre, padre, pos)
    torno("punta", [(.046, 0), (.044, .03), (.03, .07), (0, .11)], (0, 0, 0), "ojiva", o, eje="Y", verts=10)
    cilindro("banda", .047, .025, (0, -.012, 0), "firma_misil", o, eje="Y", verts=10, bisel=0)
    return o


def misil(nombre, pos, padre):
    m = vacio(nombre, padre, pos)
    cilindro("cuerpo", .045, .44, (0, 0, 0), "crema", m, eje="Y", verts=10, bisel=.004, segs=1)
    ojiva("ojiva", (0, .22, 0), m)
    cilindro("tobera", .035, .04, (0, -.24, 0), "grafito", m, eje="Y", verts=10, bisel=.004)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        caja(f"aleta_{k}", (.004, .09, .06), (.055 * math.cos(a), -.17, .055 * math.sin(a)), "rol", m, bisel=.0015,
             rot=(0, -a + math.pi / 2, 0))
    return m


def construir():
    raiz = vacio("RobotSalva")
    chapa("batea", .7, 1.6, .14, .18, .32, (0, 0, 0), "grafito", raiz)
    chapa("chasis", .9, 1.7, .18, .3, .52, (0, 0, 0), "crema", raiz)
    for lado, s in (("i", -1), ("d", 1)):
        for k, y in enumerate((-.56, 0, .56)):
            rueda(f"rueda_{lado}_{k}", (s * .52, y, .2), .2, .16, raiz)
        caja("guardabarros_" + lado, (.22, 1.62, .05), (s * .52, 0, .44), "rol", raiz, bisel=.02)
        insignia("insignia_" + lado, (s * .455, .55, .41), raiz, MUNICION, r=.055, eje="X")
        # Misil de recambio en su soporte lateral
        for y in (-.3, .1):
            caja(f"abrazadera_{lado}_{y}", (.05, .04, .1), (s * .43, y, .6), "grafito", raiz, bisel=.008)
        misil("recambio_" + lado, (s * .46, -.08, .63), raiz)
    # Cabina delantera
    chapa("cabina", .62, .34, .08, .52, .76, (0, .6, 0), "crema", raiz)
    caja("visor", (.44, .05, .09), (0, .78, .66), "grafito", raiz, bisel=.02)
    caja("visor_luz", (.34, .012, .03), (0, .806, .665), "ambar_luz", raiz, bisel=.004)
    # Lanzador de celdas
    giro = vacio("giro", raiz, (0, -.18, .52))
    cilindro("corona", .3, .07, (0, 0, .035), "acero", giro, verts=20, bisel=.01)
    cilindro("pedestal", .13, .2, (0, 0, .17), "grafito", giro, verts=14, bisel=.01)
    cilindro("munon", .07, .36, (0, 0, .3), "acero", giro, eje="X", verts=12, bisel=.006)
    elev = vacio("elevacion", giro, (0, 0, .3))
    elev.rotation_euler.x = math.radians(14)
    caja("cajon", (.54, .62, .44), (0, 0, .06), "crema", elev, bisel=.03)
    for lado, s in (("i", -1), ("d", 1)):
        caja("panel_" + lado, (.02, .46, .3), (s * .275, 0, .06), "rol", elev, bisel=.006)
    caja("marco", (.56, .04, .46), (0, .31, .06), "grafito", elev, bisel=.012)
    caja("franja", (.5, .012, .03), (0, .332, .27), "firma_misil", elev, bisel=0)
    for i, x in enumerate((-.17, 0, .17)):
        for j, z in enumerate((-.08, .06, .2)):
            cilindro(f"celda_{i}{j}", .06, .02, (x, .335, z), "grafito", elev, eje="Y", verts=12, bisel=.004)
            cilindro(f"hueco_{i}{j}", .048, .022, (x, .337, z), "negro_mate", elev, eje="Y", verts=12, bisel=0)
            if (i + j) % 3 != 2:  # quedan seis de nueve
                ojiva(f"misil_{i}{j}", (x, .34, z), elev)
    for k in range(4):
        caja(f"deflector_{k}", (.5, .015, .06), (0, -.32, -.08 + k * .1), "grafito", elev, bisel=.004,
             rot=(.5, 0, 0))
    vacio("boca", elev, (0, .45, .06))
    # Radar de guiado sobre un mástil
    barra("mastil", (0, -.7, .52), (0, -.7, 1.02), .03, "grafito", raiz, verts=10)
    radar = vacio("radar", raiz, (0, -.7, 1.04))
    cilindro("eje_radar", .05, .05, (0, 0, 0), "acero", radar, verts=10)
    plato = vacio("plato", radar, (0, .02, .1), (math.radians(-20), 0, 0))
    torno("antena", [(0, 0), (.2, .07), (.21, .09), (.0, .03)], (0, 0, 0), "crema", plato, eje="Y", verts=16,
          cerrado=True)
    barra("alimentador", (0, .03, 0), (0, .17, 0), .01, "grafito", plato, verts=6)
    cilindro("bocina", .022, .03, (0, .17, 0), "rol", plato, eje="Y", verts=8)
    return raiz
