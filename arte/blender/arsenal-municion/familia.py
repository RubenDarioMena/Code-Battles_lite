"""Foto de familia: el arsenal completo en una escena, con unidades existentes al lado para comparar.

    blender -b --factory-startup --python-exit-code 1 --python arte/blender/arsenal-municion/familia.py \
        -- [--referencias <carpeta con GLB existentes>] [--ataque]

Fila trasera: las cuatro torretas. Fila delantera: los cuatro robots. Con `--referencias`, a la derecha se colocan
los GLB que encuentre de la demo técnica (oruga, tanque, transporte) para juzgar escala y paleta. `--ataque` pinta
el acento de bando con el bermellón del ataque. Escribe `previas/familia[-ataque].jpg`.
"""
import sys
from importlib import import_module
from pathlib import Path

import bpy
from mathutils import Vector

AQUI = Path(__file__).resolve().parent
sys.path[:0] = [str(AQUI), str(AQUI.parent)]
import base  # noqa: E402
import robots  # noqa: E402
from exportar import MODELOS  # noqa: E402

GIRO = .45
TRASERA = [(-3.0, -1.2), (-1.0, -1.2), (.9, -1.2), (2.9, -1.2)]
DELANTERA = [(-3.2, 1.3), (-1.1, 1.3), (1.0, 1.3), (3.1, 1.3)]
REFERENCIAS = [("transporte", (5.0, -1.3)), ("oruga", (5.2, 1.3))]


def limites(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in objs:
        if o.type == "MESH":
            ev = o.evaluated_get(dg)
            pts.extend(ev.matrix_world @ v.co for v in ev.data.vertices)
    return [Vector(f(p[i] for p in pts) for i in range(3)) for f in (min, max)]


def descendientes(o):
    return [o] + [d for h in o.children for d in descendientes(h)]


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ataque = "--ataque" in args
    ref = Path(args[args.index("--referencias") + 1]) if "--referencias" in args else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    robots._mats.clear()
    base.preparar()
    if ataque:
        robots.PALETA["rol"] = (base.ATAQUE, 0.0, 0.40)
    for nombre, (x, y) in zip(MODELOS, TRASERA + DELANTERA):
        col = bpy.data.collections.new(nombre)
        sc.collection.children.link(col)
        robots.COL = col
        mod = import_module(nombre)
        raiz = mod.construir()
        bpy.context.view_layer.update()
        raiz.location = (x, y, 0)
        raiz.rotation_euler.z = GIRO
        bpy.context.view_layer.update()
        raiz.location.z += getattr(mod, "VUELO", 0.0) - limites(descendientes(raiz))[0].z
    if ref:
        for nombre, (x, y) in REFERENCIAS:
            ruta = ref / (nombre + ".glb")
            if not ruta.exists():
                continue
            antes = set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=str(ruta))
            nuevos = [o for o in bpy.data.objects if o not in antes]
            raices = [o for o in nuevos if o.parent is None]
            for r in raices:
                r.location = (x, y, 0)
                r.rotation_mode = 'XYZ'
                r.rotation_euler.z += GIRO
            bpy.context.view_layer.update()
            dz = limites(nuevos)[0].z
            for r in raices:
                r.location.z -= dz
    bpy.context.view_layer.update()
    todos = [o for o in sc.objects if o.type == "MESH"]
    minimo, maximo = limites(todos)
    centro = (minimo + maximo) * .5
    tam = (maximo - minimo).length
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    cam.location = centro + Vector((.45, 1.6, 1.15)).normalized() * tam * 1.6
    cam.rotation_euler = (centro - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.type = 'ORTHO'
    bpy.context.view_layer.update()
    # Encuadre: proyecta todos los vértices al plano de la cámara y ajusta centro y escala.
    inv = cam.matrix_world.inverted()
    dg = bpy.context.evaluated_depsgraph_get()
    loc = [inv @ (o.evaluated_get(dg).matrix_world @ v.co) for o in todos for v in o.evaluated_get(dg).data.vertices]
    x0, x1 = min(p.x for p in loc), max(p.x for p in loc)
    y0, y1 = min(p.y for p in loc), max(p.y for p in loc)
    cam.location = cam.matrix_world @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0))
    aspecto = 1800 / 900
    cam.data.ortho_scale = max(x1 - x0, (y1 - y0) * aspecto) * 1.06
    sc.camera = cam
    bpy.ops.mesh.primitive_plane_add(size=300, location=(0, 0, -.001))
    suelo = bpy.data.materials.new("Cartulina")
    bsdf = next(n for n in suelo.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (.34, .35, .37, 1)
    bsdf.inputs["Roughness"].default_value = .9
    bpy.context.object.data.materials.append(suelo)
    for pos, energia, color in [((.6, -1.2, 2.2), 30, (1, .88, .76)), ((-1.2, .6, 1.4), 22, (.7, .82, 1)),
                                ((0, -2, .6), 10, (1, 1, 1))]:
        bpy.ops.object.light_add(type="AREA", location=centro + Vector(pos) * tam * .6)
        luz = bpy.context.object
        luz.rotation_euler = (centro - luz.location).to_track_quat('-Z', 'Y').to_euler()
        luz.data.energy = energia * tam ** 2
        luz.data.shape = 'DISK'
        luz.data.size = .8 * tam
        luz.data.color = color
    sc.world = bpy.data.worlds.new("Estudio")
    sc.world.color = (.36, .37, .39)
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 64
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = 'AgX'
    sc.render.resolution_x, sc.render.resolution_y = 1800, 900
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 88
    sc.render.filepath = str(AQUI / "previas" / ("familia-ataque.jpg" if ataque else "familia.jpg"))
    bpy.ops.render.render(write_still=True)


main()
