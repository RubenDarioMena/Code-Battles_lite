"""Robot «Escarcha» · criogénico: aerodeslizador con termos de nitrógeno y un cañón que congela.

La forma sale de la munición: el frío se guarda en termos aislados (blancos, con visor de nivel) y escarcha
todo lo que toca, así que hay hielo acumulado en tapas, tubos y boca, con carámbanos colgando. El cañón lleva
un serpentín de refrigeración enroscado y el robot flota sobre un colchón de aire frío (bajo azulado), sin
ruedas que se peguen al hielo.
"""
import math
from base import (aro, barra, bobina, caja, chapa, cilindro, bola, esfera, franja_municion, insignia, manguera, torno,
                  vacio)

MUNICION = "criogenica"
VUELO = .16  # altura del faldón sobre el suelo


def carambano(nombre, pos, padre, largo=.09, r=.018):
    return torno(nombre, [(r, 0), (r * .6, -largo * .5), (0, -largo)], pos, "escarcha", padre, verts=6)


def hielo(nombre, pos, padre, r=.05, escala=(1.2, 1, .55)):
    return bola(nombre, r, pos, "escarcha", padre, escala=escala, u=7, v=5)


def termo(nombre, padre, pos):
    t = vacio(nombre, padre, pos)
    cilindro("cuerpo", .14, .46, (0, 0, .23), "crema", t, verts=16, bisel=.02)
    for z in (.08, .38):
        cilindro(f"aro_{z}", .145, .03, (0, 0, z), "rol", t, verts=16, bisel=.004)
    caja("visor_nivel", (.05, .02, .24), (0, .138, .22), "vidrio", t, bisel=.004)
    caja("nivel", (.03, .012, .15), (0, .133, .18), "firma_criogenica", t, bisel=0)
    torno("tapa", [(.14, 0), (.13, .05), (.07, .1), (0, .11)], (0, 0, .46), "escarcha", t, verts=16)
    for k in range(5):
        a = k * 2 * math.pi / 5 + .3
        hielo(f"hielo_{k}", (.1 * math.cos(a), .1 * math.sin(a), .53), t, r=.04 + .01 * (k % 2))
    for k in range(3):
        a = .9 + k * 2.1
        carambano(f"carambano_{k}", (.142 * math.cos(a), .142 * math.sin(a), .47), t, largo=.07 + .03 * (k % 2))
    cilindro("purga", .02, .08, (.06, -.04, .6), "acero", t, verts=8)
    return t


def ventilador(nombre, padre, pos):
    v = vacio(nombre, padre, pos)
    aro("conducto", .16, .2, .12, (0, 0, 0), "grafito", v, verts=20)
    rotor = vacio("rotor_" + nombre, v, (0, 0, 0))
    cilindro("cubo", .05, .06, (0, 0, 0), "acero", rotor, verts=10)
    for k in range(5):
        a = 2 * math.pi * k / 5
        caja(f"pala_{k}", (.13, .045, .01), (.09 * math.cos(a), .09 * math.sin(a), 0), "crema", rotor, bisel=.003,
             rot=(.35, 0, a))
    for k in range(4):
        a = 2 * math.pi * k / 4
        caja(f"rejilla_{k}", (.33, .012, .012), (0, 0, .05), "acero", v, bisel=0, rot=(0, 0, a / 2))
    return v


def construir():
    raiz = vacio("RobotEscarcha")
    chapa("faldon", 1.04, 1.34, .32, 0, .16, (0, 0, 0), "goma", raiz, bisel=.04)
    chapa("colchon", .9, 1.2, .28, -.006, .004, (0, 0, 0), "firma_criogenica", raiz, bisel=0)
    chapa("casco", .96, 1.26, .3, .16, .4, (0, 0, 0), "crema", raiz, bisel=.03)
    chapa("cubierta", .7, .9, .2, .4, .44, (0, -.05, 0), "rol", raiz, bisel=.01)
    for lado, s in (("i", -1), ("d", 1)):
        insignia("insignia_" + lado, (s * .48, .12, .28), raiz, MUNICION, r=.06, eje="X")
        caja("brazo_" + lado, (.28, .12, .06), (s * .58, -.1, .3), "rol", raiz, bisel=.02)
        ventilador("ventilador_" + lado, raiz, (s * .76, -.1, .3))
    caja("visor", (.36, .05, .08), (0, .62, .3), "grafito", raiz, bisel=.02)
    caja("visor_luz", (.26, .012, .028), (0, .647, .305), "ambar_luz", raiz, bisel=.004)
    # Termos de nitrógeno
    for lado, s in (("i", -1), ("d", 1)):
        termo("termo_" + lado, raiz, (s * .2, -.36, .44))
    for k, (x, y) in enumerate(((-.05, -.12), (.12, -.2), (.3, .05))):
        hielo(f"escarcha_{k}", (x, y, .445), raiz, r=.06, escala=(1.4, 1, .35))
    # Cañón criogénico
    giro = vacio("giro", raiz, (0, .25, .44))
    cilindro("corona", .2, .06, (0, 0, .03), "acero", giro, verts=18, bisel=.008)
    elev = vacio("elevacion", giro, (0, 0, .17))
    caja("cuerpo", (.28, .3, .2), (0, -.02, 0), "crema", elev, bisel=.05)
    caja("lomo", (.16, .22, .02), (0, -.03, .105), "rol", elev, bisel=.006)
    franja_municion("franja", .09, .05, (0, .15, 0), elev, MUNICION)
    cilindro("anima", .065, .44, (0, .38, 0), "grafito", elev, eje="Y", verts=14, bisel=.006)
    bobina("serpentin", .082, .012, .3, 7, (0, .36, 0), "acero", elev, eje="Y", pasos_vuelta=10, verts=6)
    torno("boca_hielo", [(.065, 0), (.1, .05), (.095, .07), (.05, .04)], (0, .58, 0), "escarcha", elev, eje="Y",
          verts=14, cerrado=True)
    cilindro("emisor", .05, .01, (0, .62, 0), "firma_criogenica", elev, eje="Y", verts=12, bisel=0)
    for k, x in enumerate((-.04, .01, .05)):
        carambano(f"carambano_boca_{k}", (x, .6 + .01 * k, -.06), elev, largo=.06 + .025 * (k % 2), r=.014)
    hielo("hielo_boca", (.05, .6, .07), elev, r=.04)
    vacio("boca", elev, (0, .66, 0))
    # Mangueras aisladas de los termos al cañón
    for lado, s in (("i", -1), ("d", 1)):
        manguera("manguera_" + lado, [(s * .2, -.24, .78), (s * .2, -.05, .82), (s * .14, .12, .7),
                                      (s * .08, .2, .6)], .028, "crema", raiz, verts=8)
    return raiz
