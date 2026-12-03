"""Torreta «Riel» · cañón electromagnético: dos rieles abiertos, bobinas de aceleración y condensadores.

La forma sale de la munición: el proyectil es un dardo de acero sin pólvora que empujan los imanes, así que no
hay tubo cerrado ni recámara de explosión. Los rieles dejan ver el canal cian por donde corre la carga, los
aros de bobina marcan las etapas de aceleración y los condensadores laterales enseñan que el disparo hay que
cargarlo. Los dardos esperan a la vista en su peine.
"""
import math
from base import (aro, caja, chapa, cilindro, insignia, manguera, torno, vacio, zocalo)

MUNICION = "electromagnetica"


def dardo(nombre, pos, padre):
    d = vacio(nombre, padre, pos)
    cilindro(nombre + "_cuerpo", .022, .2, (0, 0, 0), "acero", d, eje="Y", verts=8, bisel=.002, segs=1)
    torno(nombre + "_punta", [(.022, 0), (0, .05)], (0, .1, 0), "acero", d, eje="Y", verts=8)
    cilindro(nombre + "_banda", .024, .02, (0, -.06, 0), "firma_electromagnetica", d, eje="Y", verts=8, bisel=0)
    return d


def construir():
    raiz = vacio("TorretaRiel")
    giro = zocalo(raiz, MUNICION, radio=.66)
    cilindro("plato", .48, .07, (0, 0, .035), "grafito", giro, verts=20, bisel=.012)
    for lado, s in (("i", -1), ("d", 1)):
        caja("mejilla_" + lado, (.09, .46, .46), (s * .33, -.05, .28), "crema", giro, bisel=.03)
        caja("refuerzo_" + lado, (.10, .20, .06), (s * .33, -.05, .07), "rol", giro, bisel=.015)
        cilindro("munon_" + lado, .09, .06, (s * .33, -.05, .44), "grafito", giro, eje="X", verts=14)
    elev = vacio("elevacion", giro, (0, -.05, .44))
    # Recámara: bloque de control con los condensadores a los lados
    chapa("recamara", .46, .52, .08, -.15, .15, (0, -.18, 0), "crema", elev)
    caja("lomo", (.32, .40, .03), (0, -.2, .165), "rol", elev, bisel=.01)
    for lado, s in (("i", -1), ("d", 1)):
        for k in range(3):
            c = vacio(f"condensador_{lado}_{k}", elev, (s * .17, -.38 + k * .12, .25))
            cilindro("cuerpo", .05, .15, (0, 0, 0), "grafito", c, verts=12, bisel=.008)
            cilindro("carga", .052, .025, (0, 0, .03), "firma_electromagnetica", c, verts=12, bisel=0)
            cilindro("borne", .022, .03, (0, 0, .085), "cobre", c, verts=8, bisel=.004)
    insignia("insignia_recamara", (0, -.18, -.16), elev, MUNICION, r=.06, eje="Z")
    # Peine de dardos sobre la recámara
    caja("peine", (.22, .26, .04), (0, -.22, .2), "grafito", elev, bisel=.01)
    for k in range(4):
        dardo(f"dardo_{k}", (-.075 + k * .05, -.22, .245), elev)
    # Rieles: dos barras grafito con cara interior de cobre y el canal cian entre ellas
    for lado, s in (("i", -1), ("d", 1)):
        caja("riel_" + lado, (.07, 1.5, .12), (s * .075, .78, 0), "grafito", elev, bisel=.012)
        caja("conductor_" + lado, (.012, 1.46, .07), (s * .036, .78, 0), "cobre", elev, bisel=.002)
    caja("canal", (.03, 1.42, .012), (0, .78, -.03), "firma_electromagnetica", elev, bisel=0)
    caja("cuna", (.18, 1.4, .03), (0, .78, -.075), "crema", elev, bisel=.01)
    # Etapas de aceleración: aros de bobina alrededor de los rieles
    for i in range(5):
        y = .18 + i * .26
        aro(f"bobina_{i}", .16, .21, .07, (0, y, 0), "rol", elev, eje="Y", verts=8)
        aro(f"devanado_{i}", .14, .162, .05, (0, y, 0), "cobre", elev, eje="Y", verts=8)
    # Guía de boca con la franja de munición (abierta: el canal se ve de punta a punta)
    aro("guia", .1, .17, .06, (0, 1.52, 0), "crema", elev, eje="Y", verts=8)
    aro("franja", .17, .18, .05, (0, 1.52, 0), "firma_electromagnetica", elev, eje="Y", verts=8)
    vacio("boca", elev, (0, 1.58, 0))
    # Cables gruesos de los condensadores a la primera bobina
    for lado, s in (("i", -1), ("d", 1)):
        manguera("cable_" + lado, [(s * .17, -.14, .34), (s * .2, -.02, .36), (s * .19, .1, .22), (s * .17, .18, .12)],
                 .02, "goma", elev, verts=8)
    return raiz
