"""Blender -b --factory-startup --python exportar.py -- <destino> [unidad ...]."""
import json
import math
import re
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Vector

AQUI = Path(__file__).resolve().parent
sys.path[:0] = [str(AQUI), str(AQUI.parent)]
import robots

UNIDADES = ("transporte", "arana", "whl", "oruga", "dron", "tanque")
COLOR_ATAQUE = "#BC4635"


def importar(archivo, coleccion):
    with bpy.data.libraries.load(str(AQUI.parent / (archivo + ".blend"))) as (_, datos):
        datos.collections = [coleccion]
    col = datos.collections[0]
    bpy.context.scene.collection.children.link(col)
    raiz = next(o for o in col.objects if not o.parent)
    raiz.location = (0, 0, 0)
    raiz.rotation_euler.z = 0
    for o in col.objects:
        o.name = re.sub(r"\.\d{3}$", "", o.name)
        for m in o.modifiers:
            if m.type == "BEVEL":
                m.segments = 1
    # Los ciclos giran también algunas mallas (ruedas). Se conserva la jerarquía.
    dg = bpy.context.evaluated_depsgraph_get()
    mallas = [o for o in col.objects if o.type == "MESH"]
    coste = sum(sum(len(f.vertices)-2 for f in o.evaluated_get(dg).data.polygons) for o in mallas)
    for o in mallas:
        if coste > 7550:
            o.modifiers.new("Presupuesto de la maqueta", "DECIMATE").ratio = 7350 / coste
    return raiz


def limites():
    dg = bpy.context.evaluated_depsgraph_get()
    puntos = []
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            ev = obj.evaluated_get(dg)
            puntos.extend(ev.matrix_world @ v.co for v in ev.data.vertices)
    return [Vector(f(p[i] for p in puntos) for i in range(3)) for f in (min, max)]


def previa(nombre, carpeta):
    sc = bpy.context.scene
    minimo, maximo = limites()
    centro = (minimo + maximo) * .5
    tam = (maximo - minimo).length
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    cam.location = centro + Vector((1.1, 1.5, .94)).normalized() * tam * 2
    cam.rotation_euler = (centro - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = tam * 1.06
    sc.camera = cam
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, minimo.z - .001))
    suelo = bpy.data.materials.new("Cartulina gris")
    suelo.diffuse_color = (.105, .12, .146, 1)
    bpy.context.object.data.materials.append(suelo)
    for pos, energia, color in [((1, 1.4, 2.5), 85, (1, .86, .73)), ((-1, -.8, 1.6), 65, (.67, .8, 1))]:
        bpy.ops.object.light_add(type="AREA", location=centro + Vector(pos) * tam)
        luz = bpy.context.object
        luz.rotation_euler = (centro - luz.location).to_track_quat('-Z', 'Y').to_euler()
        luz.data.energy = energia * tam**2
        luz.data.shape = 'DISK'
        luz.data.size = 1.6 * tam
        luz.data.color = color
    sc.world = bpy.data.worlds.new("Estudio")
    sc.world.color = (.38, .38, .38)
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 12
    sc.render.resolution_x, sc.render.resolution_y = 640, 480
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = str(carpeta / (nombre + ".png"))
    bpy.ops.render.render(write_still=True)


def exportar(nombre, destino, constructor):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.name = "ciclo"
    sc.frame_start, sc.frame_end = 0, 48
    sc.render.fps = 24
    robots.COL = sc.collection
    robots._mats.clear()
    if nombre in {"oruga", "dron", "tanque"}:
        robots.PALETA["rol"] = (COLOR_ATAQUE, .05, .43)
    raiz = constructor()
    if nombre in {"arana", "oruga", "dron", "tanque"}:
        rol = bpy.data.materials["rol"]
        pigmento = robots._lin(COLOR_ATAQUE)
        bsdf = next(n for n in rol.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        bsdf.inputs["Base Color"].default_value = pigmento
        rol.diffuse_color = pigmento
    sc.frame_set(0)
    raiz.location.z -= limites()[0].z
    pivotes = sorted(o.name for o in sc.objects if o.type == 'EMPTY')
    for o in sc.objects:
        if o.type == 'EMPTY':
            o["pivote"] = o.name
    destino.mkdir(parents=True, exist_ok=True)
    ruta = destino / (nombre + ".glb")
    bpy.ops.export_scene.gltf(filepath=str(ruta), export_format="GLB", export_yup=True,
                              export_apply=True, export_extras=True, export_animations=nombre in ("arana", "transporte"),
                              export_animation_mode="SCENE", export_anim_scene_split_object=False,
                              export_nla_strips_merged_animation_name="ciclo", export_frame_range=True)
    with ruta.open("rb") as f:
        f.seek(12)
        largo = struct.unpack("<I", f.read(4))[0]
        f.read(4)
        gltf = json.loads(f.read(largo))
    tri = sum(gltf["accessors"][p["indices"]]["count"] // 3 for n in gltf["nodes"] if "mesh" in n
              for p in gltf["meshes"][n["mesh"]]["primitives"])
    if tri > (2000 if nombre == "dron" else 8000):
        raise ValueError(f"{nombre}: {tri} triángulos")
    carpeta = AQUI / "previas"
    carpeta.mkdir(exist_ok=True)
    (carpeta / (nombre + ".json")).write_text(json.dumps(dict(triangulos=tri, pivotes=pivotes,
        clips=[a.get("name") for a in gltf.get("animations", [])]), indent=2) + "\n")
    previa(nombre, carpeta)


def ejecutar_unidad(nombre, construir):
    exportar(nombre, Path(sys.argv[sys.argv.index("--") + 1]).resolve(), construir)


if __name__ == "__main__":
    from importlib import import_module
    args = sys.argv[sys.argv.index("--") + 1:]
    for nombre in args[1:] or UNIDADES:
        exportar(nombre, Path(args[0]).resolve(), import_module(nombre).construir)
