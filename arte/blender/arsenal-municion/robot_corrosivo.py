"""Robot «Corrosivo» · ácido: cuadrúpedo que carga el ácido a la vista y lo rocía en abanico.

La forma sale de la munición: el ácido es un líquido que pesa y se derrama, así que el robot es bajo y ancho,
sobre cuatro patas que reparten la carga. Los depósitos son de vidrio para que se vea el nivel (la munición que
queda), la bomba con su manómetro empuja el líquido por mangueras hasta una boquilla plana de abanico, y la
boquilla gotea. Franjas de peligro en el parachoques.
"""
import math
from base import (barra, caja, chapa, cilindro, bola, esfera, franja_municion, insignia, manguera, placa_rayada, toro,
                  torno, vacio)

MUNICION = "acido"


def pata(nombre, raiz, sx, sy):
    ang = math.atan2(sy * .75, sx)
    p = vacio("pata_" + nombre, raiz, (sx * .36, sy * .36, .56), (0, 0, ang))
    cilindro("cadera", .075, .14, (0, 0, 0), "grafito", p, eje="Z", verts=12, bisel=.01)
    barra("femur", (.02, 0, .02), (.30, 0, .2), .055, "crema", p, verts=10)
    cilindro("femur_banda", .06, .05, (.17, 0, .115), "rol", p, eje="X", verts=10, bisel=.004,
             rot=(0, -math.atan2(.18, .28), 0))
    r = vacio("rodilla_" + nombre, p, (.31, 0, .21))
    cilindro("rodilla", .06, .13, (0, 0, 0), "grafito", r, eje="Y", verts=12, bisel=.008)
    cilindro("rodilla_tapa", .032, .145, (0, 0, 0), "acero", r, eje="Y", verts=8, bisel=.004)
    barra("tibia", (0, 0, 0), (.14, 0, -.70), .045, "grafito", r, verts=10, r2=.032)
    cilindro("pie", .075, .045, (.14, 0, -.72), "goma", r, verts=12, bisel=.012)
    return p


def deposito(nombre, padre, pos):
    d = vacio(nombre, padre, pos)
    cilindro("asiento", .155, .05, (0, 0, .025), "grafito", d, verts=16, bisel=.01)
    cilindro("vidrio", .13, .42, (0, 0, .26), "vidrio", d, verts=18, bisel=0)
    cilindro("liquido", .115, .27, (0, 0, .19), "firma_acido", d, verts=18, bisel=0)
    torno("menisco", [(.115, 0), (.08, .012), (0, .016)], (0, 0, .325), "firma_acido", d, verts=18)
    for k, (z, r) in enumerate(((.37, .018), (.41, .012), (.355, .01))):
        bola(f"burbuja_{k}", r, (.04 * math.cos(k * 2.1), .04 * math.sin(k * 2.1), z), "firma_acido", d)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        cilindro(f"barrote_{k}", .012, .42, (.145 * math.cos(a), .145 * math.sin(a), .26), "acero", d, verts=6,
                 bisel=0)
    cilindro("tapa", .155, .06, (0, 0, .5), "crema", d, verts=16, bisel=.015)
    cilindro("valvula", .025, .06, (0, 0, .56), "acero", d, verts=8)
    toro("volante", .05, .011, (0, 0, .59), "peligro", d, verts=12, verts_tubo=6)
    return d


def construir():
    raiz = vacio("RobotCorrosivo")
    chapa("vientre", .62, .82, .12, .42, .52, (0, 0, 0), "grafito", raiz)
    chapa("chasis", .82, 1.02, .16, .52, .72, (0, 0, 0), "crema", raiz)
    for lado, s in (("i", -1), ("d", 1)):
        caja("galon_" + lado, (.04, .6, .03), (s * .33, 0, .735), "rol", raiz, bisel=.01)
        insignia("insignia_" + lado, (s * .41, -.12, .62), raiz, MUNICION, r=.065, eje="X")
    for nombre, sx, sy in (("dd", 1, 1), ("di", -1, 1), ("td", 1, -1), ("ti", -1, -1)):
        pata(nombre, raiz, sx, sy)
    # Parachoques con franjas de peligro y visor
    caja("parachoques", (.62, .08, .12), (0, .52, .5), "grafito", raiz, bisel=.025)
    placa_rayada("peligro", .5, .07, .015, 8, (0, .565, .5), raiz)
    caja("visor", (.34, .06, .09), (0, .49, .66), "grafito", raiz, bisel=.02)
    caja("visor_luz", (.24, .012, .03), (0, .523, .665), "ambar_luz", raiz, bisel=.004)
    # Depósitos de vidrio con el ácido a la vista
    for lado, s in (("i", -1), ("d", 1)):
        deposito("deposito_" + lado, raiz, (s * .19, -.22, .72))
    # Bomba con manómetro entre los depósitos
    caja("bomba", (.16, .2, .2), (0, -.2, .82), "grafito", raiz, bisel=.03)
    cilindro("manometro", .06, .02, (0, -.09, .86), "ceramica", raiz, eje="Y", verts=14, bisel=.004)
    caja("aguja", (.006, .004, .05), (.012, -.078, .87), "negro_mate", raiz, bisel=0, rot=(0, -.6, 0))
    toro("aro_manometro", .06, .01, (0, -.088, .86), "acero", raiz, eje="Y", verts=14, verts_tubo=5)
    # Rociador: giro y elevación delante
    giro = vacio("giro", raiz, (0, .27, .72))
    cilindro("corona", .17, .06, (0, 0, .03), "acero", giro, verts=16, bisel=.008)
    elev = vacio("elevacion", giro, (0, 0, .15))
    caja("cuerpo", (.2, .26, .15), (0, 0, 0), "crema", elev, bisel=.04)
    caja("lomo", (.12, .2, .02), (0, -.01, .08), "rol", elev, bisel=.006)
    barra("lanza", (0, .1, 0), (0, .42, 0), .032, "grafito", elev, verts=10)
    franja_municion("franja", .045, .05, (0, .28, 0), elev, MUNICION)
    boquilla = torno("boquilla", [(.035, 0), (.05, .05), (.085, .1), (.08, .11), (.03, .05)], (0, .41, 0), "acero",
                     elev, eje="Y", verts=12, cerrado=True)
    boquilla.scale = (1.7, 1, .45)  # abanico plano
    caja("ranura", (.24, .01, .02), (0, .515, 0), "firma_acido", elev, bisel=0)
    vacio("boca", elev, (0, .53, 0))
    for k, (x, z, r) in enumerate(((-.05, -.05, .016), (.03, -.07, .02), (.06, -.115, .013))):
        bola(f"gota_{k}", r, (x, .49, z), "firma_acido", elev, escala=(1, 1, 1.6))
    # Mangueras de los depósitos a la lanza
    for lado, s in (("i", -1), ("d", 1)):
        manguera("manguera_" + lado, [(s * .19, -.08, .80), (s * .2, .05, .86), (s * .12, .2, .9), (s * .06, .3, .9)],
                 .022, "goma", raiz, verts=8)
    return raiz
