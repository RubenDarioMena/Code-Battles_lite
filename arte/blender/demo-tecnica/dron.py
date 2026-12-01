"""Dron de enjambre. Cuatro rotores sobre alas cortas y un ojo ámbar."""
from pathlib import Path
import sys
from math import atan2, hypot
sys.path.insert(0, str(Path(__file__).resolve().parent))
from exportar import ejecutar_unidad
from robots import caja, cilindro, prisma, vacio


def construir():
    raiz = vacio("Dron")
    prisma("quilla", [(-.064,-.10),(.064,-.10),(.085,.045),(0,.14),(-.085,.045)],
           .032,.11,"rol",raiz,bisel=.012,segs=2)
    cilindro("caperuza",.057,.043,(0,.01,.118),"crema",raiz,verts=8,r2=.039)
    caja("ojo",(.081,.026,.029),(0,.105,.084),"ambar_luz",raiz,bisel=.006,segs=1)
    for i,(x,y) in enumerate([(-.18,.11),(.18,.11),(-.18,-.11),(.18,-.11)],1):
        caja(f"brazo_{i}",(hypot(x,y),.037,.038),(x/2,y/2,.066),"crema",raiz,
             rot=(0,0,atan2(y,x)),bisel=.008,segs=1)
        cilindro(f"patin_{i}",.029,.095,(x,y,.0475),"grafito",raiz,verts=8,bisel=.004,segs=1)
        rotor = vacio(f"rotor_{i}",raiz,(x,y,.108))
        prisma(f"helice_{i}",[(-.096,-.015),(-.036,-.022),(.027,-.005),(.094,.002),
               (.096,.016),(.031,.020),(-.038,.004),(-.091,-.003)],0,.009,"grafito",rotor,bisel=.001,segs=1)
        cilindro(f"cojinete_{i}",.021,.013,(0,0,.013),"rol",rotor,verts=8,bisel=0)
    return raiz


if __name__ == "__main__":
    ejecutar_unidad("dron", construir)
