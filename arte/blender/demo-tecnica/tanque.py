"""Tanque a distancia. Recámara basculante y tubo telescópico de tres cuerpos."""
from pathlib import Path
import sys
from math import radians
sys.path.insert(0, str(Path(__file__).resolve().parent))
from exportar import ejecutar_unidad
from piezas import chapa, rodaje
from robots import caja, cilindro, vacio


def construir():
    raiz = vacio("Tanque")
    chapa("batea",1.50,2.55,.27,.31,.69,(0,0,0),"grafito",raiz)
    chapa("cubierta",1.66,2.58,.36,.61,.82,(0,0,0),"crema",raiz)
    for lado,s in (("i",-1),("d",1)):
        rodaje(raiz,lado,.85,2.68,.30,.33,6)
        caja("branquia_"+lado,(.28,.54,.10),(s*.53,-.85,.84),"grafito",raiz,bisel=.03)
        for i in range(4):
            caja(f"lamina_{lado}_{i}",(.25,.044,.026),(s*.53,-1.03+i*.12,.898),"acero",raiz,bisel=.007)
    torreta = vacio("torreta",raiz,(0,-.23,.82))
    cilindro("gualdera",.56,.13,(0,0,.065),"grafito",torreta,verts=20)
    chapa("caparazon",1.19,1.22,.27,.12,.54,(0,-.03,0),"rol",torreta)
    cilindro("escotilla",.24,.06,(-.17,-.23,.55),"crema",torreta,verts=12)
    caja("periscopio",(.26,.18,.13),(.28,-.06,.57),"grafito",torreta,bisel=.03)
    caja("cristal",(.19,.018,.061),(.28,.032,.58),"ambar_luz",torreta,bisel=.007)
    elev = vacio("elevacion",torreta,(0,.40,.38))
    elev.rotation_euler.x = radians(12)
    caja("recamara",(.48,.56,.36),(0,.10,0),"grafito",elev,bisel=.075,segs=2)
    for nombre,r,largo,y,mat in [("camisa",.155,.78,.62,"crema"),("anillo",.17,.09,.96,"rol"),
            ("tubo",.092,1.26,1.56,"acero"),("freno",.148,.32,2.18,"grafito"),
            ("anima",.095,.013,2.34,"lente")]:
        cilindro(nombre,r,largo,(0,y,0),mat,elev,eje="Y",verts=14,bisel=.01,segs=1)
    vacio("boca",elev,(0,2.35,0))
    return raiz


if __name__ == "__main__":
    ejecutar_unidad("tanque", construir)
