"""Oruga blindada. Los ocho componentes conservan los id del reglamento."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from exportar import ejecutar_unidad
from piezas import chapa, rodaje
from robots import caja, cilindro, vacio


def construir():
    raiz = vacio("Oruga")
    chapa("centro", .96,.91,.10,.23,.68,(0,0,0),"grafito",raiz)
    proa = chapa("proa", .99,.54,.14,.29,.67,(0,.68,0),"rol",raiz)
    popa = chapa("popa", .95,.50,.09,.28,.65,(0,-.70,0),"rol",raiz)
    motor = caja("motor", (.59,.38,.21),(0,-.66,.74),"crema",raiz,bisel=.05,segs=2)
    for i in range(5):
        caja(f"aleta_{i}",(.39,.031,.04),(0,-.12+i*.06,.108),"grafito",motor,bisel=.009,segs=1)
    visor = caja("electronica",(.4,.21,.13),(0,.72,.72),"grafito",raiz,bisel=.04,segs=2)
    caja("ranura",(.29,.015,.043),(0,.106,.008),"ambar_luz",visor,bisel=.006,segs=1)
    for lado,s in (("i",-1),("d",1)):
        grupo = vacio("oruga-izq" if s < 0 else "oruga-der",raiz)
        rodaje(grupo,lado,.59,1.90,.22,.22,5)
        caja("galon_"+lado,(.075,.21,.018),(s*.35,.01,.672),"crema",proa,bisel=.008)
        cilindro("escape_"+lado,.063,.22,(s*.34,-.19,.64),"acero",popa,verts=10)
    arma = vacio("arma",raiz,(0,.04,.68))
    cilindro("corona",.26,.09,(0,0,.04),"acero",arma,verts=16)
    chapa("casamata",.56,.58,.13,.08,.31,(0,0,0),"crema",arma)
    cilindro("lanzador",.088,.31,(0,.32,.19),"grafito",arma,eje="Y",verts=12)
    cilindro("collarin",.105,.085,(0,.45,.19),"rol",arma,eje="Y",verts=12)
    return raiz


if __name__ == "__main__":
    ejecutar_unidad("oruga", construir)
