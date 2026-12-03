"""Robot «Brasa» · fuego: orugas, dos bombonas de combustible a presión y un lanzallamas con llama piloto.

La forma sale de la munición: el fuego es combustible a presión, así que las bombonas dominan la silueta y
llevan franjas de peligro; un regulador con manómetro las une. El arma es corta (el fuego no llega lejos) y va
forrada con una camisa de calor; en la punta, la llama piloto siempre encendida dice qué dispara aunque esté
quieto. Hollín en la boca y escudo térmico delante.
"""
import math
from base import (anillo_rayado, aro, barra, caja, chapa, cilindro, franja_municion, insignia, manguera,
                  placa_rayada, rodaje, toro, torno, vacio)

MUNICION = "fuego"


def bombona(nombre, padre, pos):
    b = vacio(nombre, padre, pos)
    r, alto = .16, .58
    perfil = [(0, 0)] + [(r * math.sin(math.pi / 2 * i / 4), r - r * math.cos(math.pi / 2 * i / 4)) for i in range(1, 5)]
    perfil += [(r, alto - r)] + [(r * math.cos(math.pi / 2 * i / 4), alto - r + r * math.sin(math.pi / 2 * i / 4))
                                 for i in range(1, 4)] + [(0, alto)]
    torno("cuerpo", perfil, (0, 0, 0), "naranja_oscuro", b, verts=18)
    anillo_rayado("peligro", r + .006, r - .02, .09, 10, ("peligro", "negro_mate"), (0, 0, .3), b)
    cilindro("cuello", .05, .06, (0, 0, alto + .02), "crema", b, verts=10, bisel=.006)
    cilindro("grifo", .03, .05, (0, 0, alto + .07), "acero", b, verts=8)
    return b


def construir():
    raiz = vacio("RobotBrasa")
    for lado in ("i", "d"):
        rodaje(raiz, lado, .5, 1.6, .2, .2, 5)
    chapa("batea", .78, 1.5, .15, .18, .42, (0, 0, 0), "grafito", raiz)
    chapa("cubierta", .98, 1.46, .2, .42, .58, (0, 0, 0), "crema", raiz)
    for lado, s in (("i", -1), ("d", 1)):
        insignia("insignia_" + lado, (s * .49, .2, .5), raiz, MUNICION, r=.06, eje="X")
        cilindro("escape_" + lado, .045, .3, (s * .38, -.62, .7), "acero", raiz, verts=10, bisel=.006)
        cilindro("escape_boca_" + lado, .05, .03, (s * .38, -.62, .86), "negro_mate", raiz, verts=10, bisel=0)
    # Escudo térmico delantero con franjas
    caja("escudo", (.86, .07, .2), (0, .74, .44), "grafito", raiz, bisel=.03, rot=(-.35, 0, 0))
    placa_rayada("peligro_frente", .6, .07, .015, 9, (0, .785, .43), raiz, rot=(-.35, 0, 0))
    caja("visor", (.3, .05, .08), (0, .7, .62), "grafito", raiz, bisel=.02)
    caja("visor_luz", (.22, .012, .028), (0, .727, .625), "ambar_luz", raiz, bisel=.004)
    # Bombonas de combustible a presión y regulador
    for lado, s in (("i", -1), ("d", 1)):
        bombona("bombona_" + lado, raiz, (s * .21, -.38, .58))
    barra("colector", (-.21, -.38, 1.25), (.21, -.38, 1.25), .022, "acero", raiz, verts=8)
    for s in (-1, 1):
        barra(f"bajante_{s}", (s * .21, -.38, 1.21), (s * .21, -.38, 1.25), .022, "acero", raiz, verts=8)
    caja("regulador", (.12, .1, .1), (0, -.38, 1.25), "grafito", raiz, bisel=.02)
    cilindro("manometro", .05, .02, (0, -.32, 1.27), "ceramica", raiz, eje="Y", verts=14, bisel=.004)
    caja("aguja", (.005, .004, .04), (.01, -.309, 1.28), "negro_mate", raiz, bisel=0, rot=(0, .7, 0))
    toro("volante", .05, .01, (0, -.38, 1.33), "peligro", raiz, verts=12, verts_tubo=6)
    # Lanzallamas
    giro = vacio("giro", raiz, (0, .22, .58))
    cilindro("corona", .24, .07, (0, 0, .035), "acero", giro, verts=18, bisel=.01)
    chapa("casamata", .44, .44, .1, .07, .27, (0, 0, 0), "crema", giro)
    caja("lomo", (.2, .3, .02), (0, -.02, .28), "rol", giro, bisel=.006)
    elev = vacio("elevacion", giro, (0, .12, .17))
    cilindro("cuna", .09, .14, (0, .05, 0), "grafito", elev, eje="Y", verts=14, bisel=.01)
    cilindro("camisa", .075, .32, (0, .26, 0), "crema", elev, eje="Y", verts=14, bisel=.008)
    for k in range(3):
        aro(f"ranura_{k}", .07, .078, .03, (0, .16 + k * .09, 0), "grafito", elev, eje="Y", verts=14)
    franja_municion("franja", .085, .05, (0, .44, 0), elev, MUNICION)
    cilindro("tobera", .045, .14, (0, .52, 0), "acero", elev, eje="Y", verts=12, bisel=.004)
    torno("labio", [(.045, 0), (.07, .04), (.065, .05), (.04, .02)], (0, .585, 0), "negro_mate", elev, eje="Y",
          verts=14, cerrado=True)
    # Llama piloto bajo la boca: siempre encendida
    barra("encendedor", (0, .3, -.07), (0, .6, -.07), .014, "acero", elev, verts=6)
    piloto = vacio("piloto", elev, (0, .615, -.07))
    torno("llama", [(0, -.015), (.022, .0), (.018, .025), (.0, .07)], (0, 0, 0), "llama", piloto, eje="Y",
          verts=8, rot=(.5, 0, 0))
    torno("nucleo", [(0, -.008), (.011, .0), (.0, .035)], (0, .004, 0), "firma_fuego", piloto, eje="Y", verts=6,
          rot=(.5, 0, 0))
    vacio("boca", elev, (0, .64, 0))
    # Línea de combustible de las bombonas al arma
    manguera("linea", [(.1, -.38, 1.25), (.18, -.15, 1.05), (.16, .05, .85), (.08, .2, .82)], .024, "goma",
             raiz, verts=8)
    return raiz
