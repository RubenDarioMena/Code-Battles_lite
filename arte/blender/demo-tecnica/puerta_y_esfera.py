"""Genera los dos GLB de la Pasada 2. Blender -b --python este.py -- <destino>."""
from pathlib import Path
from math import pi, sqrt
import sys

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import robots
from robots import caja, cilindro, esfera, prisma, vacio


def puerta():
    raiz = vacio("PuertaMetal")
    caja("hoja_plegada", (3.24, .20, 4.22), (0, 0, 2.11), "grafito", raiz, bisel=.036, segs=2)
    for lado in (-1, 1):
        cara = vacio("cara_exterior" if lado > 0 else "cara_interior", raiz, (0, lado * .10, 0))
        for x in (-1.48, 1.48):
            caja("riel", (.19, .055, 4.09), (x, lado*.025, 2.11), "acero", cara, bisel=.016, segs=1)
            for z in (.28, 1.27, 2.23, 3.16, 3.95):
                cilindro("remache", .047, .025, (x, lado*.057, z), "grafito", cara, eje="Y", verts=8, bisel=0)
        for fila in range(3):
            z = .96 + fila * 1.20
            for x in (-.685, .685):
                caja("panel_troquelado", (1.32, .065, 1.14), (x, lado*.022, z),
                     "acero" if fila % 2 else "acero_pintado", cara, bisel=.047, segs=2)
                caja("pliegue", (1.12, .025, .064), (x, lado*.057, z-.39),
                     "grafito", cara, bisel=.009, segs=1)
        for z in (.21, 3.99):
            caja("banda_aviso", (2.75, .063, .24), (0, lado*.028, z), "grafito", cara, bisel=.014, segs=1)
            for i in range(7):
                x = -1.25 + .37*i
                puntos = [(x, z-.102), (x+.19, z-.102), (x+.35, z+.102), (x+.16, z+.102)]
                prisma("diagonal_aviso", puntos, -.004, .004, "amarillo", cara,
                       pos=(0, lado*.061, 0), rot=(pi / 2, 0, 0), bisel=0)
        caja("placa_central", (.37, .058, .37), (0, lado*.064, 2.16),
             "grafito", cara, bisel=.038, segs=2)
        cilindro("piloto_cierre", .083, .039, (0, lado*.106, 2.16), "ambar_luz", cara, eje="Y", verts=12)


def acumulador():
    raiz = vacio("EsferaElectrica")
    esfera("casco_estampado", .69, (0, 0, .69), "acero_pintado", raiz)
    for z, h, mat in [(.20, .045, "grafito"), (.49, .036, "acero"), (.69, .076, "grafito"),
                      (.95, .041, "cobre"), (1.02, .037, "grafito"), (1.12, .032, "cobre"),
                      (1.19, .024, "cian_luz")]:
        radio = sqrt(.69**2 - (z-.69)**2) + .014
        cilindro("bobina", radio, h, (0, 0, z), mat, raiz, verts=32, bisel=.008, segs=1)
    cilindro("aislador", .226, .094, (0, 0, 1.31), "grafito", raiz, verts=16, r2=.157, segs=1)
    cilindro("aro_ceramico", .163, .042, (0, 0, 1.355), "crema", raiz, verts=16, r2=.133, segs=1)
    esfera("contacto", .078, (0, 0, 1.365), "cian_luz", raiz, escala=(1, 1, .60))
    vacio("emisor", raiz, (0, 0, 1.4118))


def compactar_mallas():
    por_material = {}
    for objeto in list(bpy.context.scene.objects):
        if objeto.type != "MESH":
            continue
        bpy.context.view_layer.objects.active = objeto
        for modificador in list(objeto.modifiers):
            bpy.ops.object.modifier_apply(modifier=modificador.name)
        por_material.setdefault(objeto.data.materials[0].name, []).append(objeto)
    for nombre, objetos in por_material.items():
        bpy.ops.object.select_all(action="DESELECT")
        for objeto in objetos:
            objeto.select_set(True)
        bpy.context.view_layer.objects.active = objetos[0]
        if len(objetos) > 1:
            bpy.ops.object.join()
        objetos[0].name = nombre


def exportar(destino, nombre, construir):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    robots.COL = bpy.context.scene.collection
    robots._mats.clear()
    robots.PALETA.update(acero_pintado=("#717F8C", .28, .53), cobre=("#C17B50", .36, .43))
    construir()
    compactar_mallas()
    bpy.ops.export_scene.gltf(filepath=str(destino / (nombre + ".glb")), export_format="GLB",
                              export_yup=True, export_apply=True, export_animations=False)


if __name__ == "__main__":
    destino = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    exportar(destino, "puerta-metal", puerta)
    exportar(destino, "esfera-electrica", acumulador)
