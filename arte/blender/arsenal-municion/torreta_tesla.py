"""Torreta «Tesla» · rayos: una bobina con aisladores que descarga en arco al blanco más cercano.

La forma sale de la munición: el rayo no se apunta, salta, así que no hay cañón ni elevación. Todo es vertical
y simétrico: condensadores que acumulan en la base, aisladores de cerámica que separan la carga del suelo,
bobina de cobre que la eleva y un toroide con púas donde nace el arco. Hermana de la esfera eléctrica.
"""
import math
from base import (bobina, caja, cilindro, bola, esfera, franja_municion, manguera, toro, torno, vacio, zocalo)

MUNICION = "arco"


def construir():
    raiz = vacio("TorretaTesla")
    giro = zocalo(raiz, MUNICION)
    # Cuatro condensadores en las esquinas, unidos por cobre a la columna
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        x, y = .38 * math.cos(a), .38 * math.sin(a)
        c = vacio(f"condensador_{k}", giro, (x, y, 0))
        cilindro("cuerpo", .085, .26, (0, 0, .13), "crema", c, verts=14, bisel=.012)
        cilindro("carga", .088, .04, (0, 0, .2), "firma_arco", c, verts=14, bisel=0)
        cilindro("borne", .045, .04, (0, 0, .28), "cobre", c, verts=10, bisel=.006)
        manguera(f"puente_{k}", [(x, y, .30), (x * .7, y * .7, .36), (x * .35, y * .35, .30), (x * .2, y * .2, .25)],
                 .012, "cobre", giro, verts=6, suavizar=1)
    # Columna de aisladores: platos de cerámica con alma grafito
    cilindro("alma", .07, .55, (0, 0, .275), "grafito", giro, verts=12, bisel=.006)
    for i in range(6):
        torno(f"aislador_{i}", [(.05, 0), (.17, .02), (.16, .04), (.07, .07)], (0, 0, .05 + i * .075), "ceramica",
              giro, verts=16)
    # Bobina de cobre sobre núcleo
    nucleo = vacio("bobinado", giro, (0, 0, .78))
    franja_municion("franja", .15, .05, (0, 0, -.2), nucleo, MUNICION, eje="Z")
    cilindro("nucleo", .11, .42, (0, 0, .02), "grafito", nucleo, verts=16, bisel=.008)
    bobina("bobina", .125, .011, .36, 11, (0, 0, .02), "cobre", nucleo, pasos_vuelta=12, verts=6)
    cilindro("tapa_bobina", .15, .04, (0, 0, .25), "crema", nucleo, verts=16, bisel=.01)
    # Toroide y electrodo: donde nace el arco
    cabeza = vacio("electrodo", giro, (0, 0, 1.12))
    cilindro("cuello", .05, .12, (0, 0, -.06), "acero", cabeza, verts=10)
    toro("toroide", .23, .065, (0, 0, 0), "acero", cabeza, verts=28, verts_tubo=10)
    toro("halo", .23, .032, (0, 0, .055), "firma_arco", cabeza, verts=28, verts_tubo=6)
    esfera("esfera", .085, (0, 0, .1), "acero", cabeza)
    esfera("chispa", .04, (0, 0, .2), "firma_arco", cabeza)
    for k in range(6):
        a = 2 * math.pi * k / 6
        x, y = .31 * math.cos(a), .31 * math.sin(a)
        torno(f"pua_{k}", [(.022, 0), (.0, .14)], (x, y, 0), "acero", cabeza, eje="X", verts=6,
              rot=(0, 0, a))
        bola(f"punta_{k}", .018, (.44 * math.cos(a), .44 * math.sin(a), 0), "firma_arco", cabeza)
    vacio("boca", cabeza, (0, 0, .2))
    # Toma de tierra trenzada hacia el suelo
    manguera("tierra", [(-.25, -.25, .05), (-.36, -.40, .06), (-.48, -.50, .0), (-.56, -.52, -.2),
                        (-.60, -.55, -.36)], .02, "cobre", giro, verts=6)
    caja("placa_peligro", (.24, .02, .1), (0, -.578, -.29), "peligro", giro, bisel=.006)
    return raiz
