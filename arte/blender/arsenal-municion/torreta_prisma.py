"""Torreta «Prisma» · láser: un telescopio al revés que concentra la luz de un cristal de rubí.

La forma sale de la munición: no hay cargador porque la munición es energía, así que el volumen se va en
disipar calor (aletas de radiador en toda la mitad trasera) y en enfocar (anillos de lente cada vez más finos
hacia la boca). El cristal rubí se ve dentro de su cámara de vidrio: es la «bala» y la fuente del color.
"""
import math
from base import (aro, caja, cilindro, franja_municion, insignia, manguera, torno, vacio, zocalo)

MUNICION = "laser"


def construir():
    raiz = vacio("TorretaPrisma")
    giro = zocalo(raiz, MUNICION)
    # Columna única y horquilla fina: el láser no retrocede, así que el soporte es esbelto.
    cilindro("columna", .14, .30, (0, -.05, .15), "grafito", giro, verts=16, bisel=.01)
    cilindro("collar_columna", .17, .05, (0, -.05, .30), "rol", giro, verts=16, bisel=.008)
    for lado, s in (("i", -1), ("d", 1)):
        caja("brazo_" + lado, (.05, .14, .34), (s * .31, .27, .45), "crema", giro, bisel=.018)
        cilindro("munon_" + lado, .07, .05, (s * .31, .27, .55), "acero", giro, eje="X", verts=12)
        cilindro("eje_" + lado, .035, .14, (s * .23, .27, .55), "grafito", giro, eje="X", verts=10)
    caja("puente", (.67, .14, .06), (0, .27, .30), "crema", giro, bisel=.02)
    caja("pie_puente", (.14, .34, .06), (0, .11, .30), "crema", giro, bisel=.02)
    # Los muñones agarran la banda del tubo, por delante del radiador: el pivote está ahí.
    elev = vacio("elevacion", giro, (0, .27, .55))
    elev = vacio("optica", elev, (0, -.32, 0))
    # Cuerpo óptico
    cilindro("tubo", .16, .92, (0, .06, 0), "crema", elev, eje="Y", verts=20, bisel=.01)
    cilindro("banda", .165, .10, (0, .32, 0), "rol", elev, eje="Y", verts=20, bisel=.006)
    # Radiador: once aletas en la mitad trasera
    for i in range(11):
        cilindro(f"aleta_{i}", .25 if i % 2 == 0 else .23, .016, (0, -.36 + i * .05, 0), "acero", elev, eje="Y",
                 verts=8, giro=math.pi / 8, bisel=.002, segs=1)
    # Cámara del cristal: vidrio con el rubí dentro
    cilindro("tapa_trasera", .15, .05, (0, -.43, 0), "grafito", elev, eje="Y", verts=16, bisel=.01)
    cilindro("camara", .12, .22, (0, -.57, 0), "vidrio", elev, eje="Y", verts=16, bisel=0)
    cilindro("culata", .14, .06, (0, -.71, 0), "grafito", elev, eje="Y", verts=16, bisel=.01)
    cristal = vacio("cristal", elev, (0, -.57, 0))
    torno("rubi", [(0, -.1), (.07, 0), (0, .1)], (0, 0, 0), "firma_laser", cristal, eje="Y", verts=6)
    for k in range(3):
        a = 2 * math.pi * k / 3 + math.pi / 2
        cilindro(f"varilla_{k}", .012, .22, (.135 * math.cos(a), -.57, .135 * math.sin(a)), "acero", elev,
                 eje="Y", verts=6, bisel=0)
    # Óptica delantera: anillos de enfoque decrecientes
    cilindro("anillo_0", .19, .07, (0, .55, 0), "grafito", elev, eje="Y", verts=20, bisel=.01)
    franja_municion("franja", .165, .06, (0, .62, 0), elev, MUNICION)
    cilindro("anillo_1", .15, .06, (0, .68, 0), "acero", elev, eje="Y", verts=20, bisel=.008)
    cilindro("anillo_2", .12, .06, (0, .74, 0), "grafito", elev, eje="Y", verts=20, bisel=.008)
    aro("parasol", .085, .11, .05, (0, .795, 0), "grafito", elev, eje="Y", verts=20)
    foco = vacio("foco", elev, (0, .78, 0))
    cilindro("lente", .09, .02, (0, 0, 0), "vidrio_rubi", foco, eje="Y", verts=20, bisel=0)
    cilindro("punto_focal", .03, .024, (0, .002, 0), "firma_laser", foco, eje="Y", verts=12, bisel=0)
    vacio("boca", elev, (0, .84, 0))
    # Telémetro lateral y conductos de refrigeración
    caja("telemetro", (.08, .26, .09), (-.22, .30, .07), "grafito", elev, bisel=.02)
    cilindro("telemetro_lente", .03, .02, (-.22, .435, .07), "lente", elev, eje="Y", verts=10, bisel=0)
    insignia("insignia_tubo", (.165, .12, 0), elev, MUNICION, r=.055, eje="X")
    for lado, s in (("i", -1), ("d", 1)):
        manguera("refrigerante_" + lado, [(s * .14, -.3, -.12), (s * .22, -.25, -.30), (s * .30, -.1, -.48),
                                          (s * .32, .05, -.52)], .018, "rol", elev)
    return raiz
