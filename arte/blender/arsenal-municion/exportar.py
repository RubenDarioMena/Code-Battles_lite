"""Exporta el arsenal por munición: un GLB y una previa por modelo.

    blender -b --factory-startup --python-exit-code 1 --python arte/blender/arsenal-municion/exportar.py \
        -- [--sin-previas] [modelo ...]

Escribe `glb/<modelo>.glb`, `previas/<modelo>.jpg` y `previas/<modelo>.json` junto a este script.
"""
import json
import struct
import sys
from importlib import import_module
from pathlib import Path

import bpy
from mathutils import Vector

AQUI = Path(__file__).resolve().parent
sys.path[:0] = [str(AQUI), str(AQUI.parent)]
import base  # noqa: E402
import robots  # noqa: E402

MODELOS = ("torreta_metralla", "torreta_prisma", "torreta_tesla", "torreta_riel",
           "robot_corrosivo", "robot_brasa", "robot_salva", "robot_escarcha")
TOPE_TRIANGULOS = 12000


def limites():
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in bpy.context.scene.objects:
        if o.type == "MESH":
            ev = o.evaluated_get(dg)
            pts.extend(ev.matrix_world @ v.co for v in ev.data.vertices)
    return [Vector(f(p[i] for p in pts) for i in range(3)) for f in (min, max)]


def previa(nombre, carpeta, vuelo=0.0):
    sc = bpy.context.scene
    minimo, maximo = limites()
    centro = (minimo + maximo) * .5
    tam = (maximo - minimo).length
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    cam.location = centro + Vector((1.25, 1.55, .95)).normalized() * tam * 2.2
    cam.rotation_euler = (centro - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = tam * 1.02
    sc.camera = cam
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.001))
    suelo = bpy.data.materials.new("Cartulina gris")
    suelo.diffuse_color = (.105, .12, .146, 1)
    bsdf = next(n for n in suelo.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (.34, .35, .37, 1)
    bsdf.inputs["Roughness"].default_value = .9
    bpy.context.object.data.materials.append(suelo)
    for pos, energia, color in [((1, 1.4, 2.5), 85, (1, .86, .73)), ((-1, -.8, 1.6), 65, (.67, .8, 1)),
                                ((-.4, 1.6, .5), 30, (1, 1, 1))]:
        bpy.ops.object.light_add(type="AREA", location=centro + Vector(pos) * tam)
        luz = bpy.context.object
        luz.rotation_euler = (centro - luz.location).to_track_quat('-Z', 'Y').to_euler()
        luz.data.energy = energia * tam ** 2
        luz.data.shape = 'DISK'
        luz.data.size = 1.6 * tam
        luz.data.color = color
    sc.world = bpy.data.worlds.new("Estudio")
    sc.world.color = (.36, .37, .39)
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = 900, 700
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'AgX'
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 88
    sc.render.filepath = str(carpeta / (nombre + ".jpg"))
    bpy.ops.render.render(write_still=True)
    # Miniatura para las fichas del visor
    (carpeta / "mini").mkdir(exist_ok=True)
    img = bpy.data.images.load(sc.render.filepath)
    img.scale(288, 224)
    img.filepath_raw = str(carpeta / "mini" / (nombre + ".jpg"))
    img.file_format = 'JPEG'
    img.save(quality=82)


def triangulos(ruta):
    with ruta.open("rb") as f:
        f.seek(12)
        largo = struct.unpack("<I", f.read(4))[0]
        f.read(4)
        gltf = json.loads(f.read(largo))
    tri = sum(gltf["accessors"][p["indices"]]["count"] // 3 for n in gltf["nodes"] if "mesh" in n
              for p in gltf["meshes"][n["mesh"]]["primitives"])
    alfa = sorted({m["name"] for m in gltf["materials"] if m.get("alphaMode") == "BLEND"})
    return tri, alfa


def exportar(nombre, con_previa=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    robots.COL = sc.collection
    robots._mats.clear()
    base.preparar()
    modulo = import_module(nombre)
    raiz = modulo.construir()
    bpy.context.view_layer.update()
    vuelo = getattr(modulo, "VUELO", 0.0)
    raiz.location.z += vuelo - limites()[0].z
    bpy.context.view_layer.update()
    pivotes = sorted(o.name for o in sc.objects if o.type == 'EMPTY')
    faltan = {"giro", "boca"} - set(pivotes) | ({"elevacion"} - set(pivotes) if modulo.MUNICION != "arco" else set())
    if faltan:
        raise ValueError(f"{nombre}: faltan los pivotes {sorted(faltan)}")
    for o in sc.objects:
        if o.type == 'EMPTY':
            o["pivote"] = o.name
    raiz["municion"] = modulo.MUNICION
    raiz["ficha"] = modulo.__doc__.strip().splitlines()[0]
    destino = AQUI / "glb"
    destino.mkdir(exist_ok=True)
    ruta = destino / (nombre + ".glb")
    bpy.ops.export_scene.gltf(filepath=str(ruta), export_format="GLB", export_yup=True, export_apply=True,
                              export_extras=True, export_animations=False)
    tri, alfa = triangulos(ruta)
    if tri > TOPE_TRIANGULOS:
        raise ValueError(f"{nombre}: {tri} triángulos (tope {TOPE_TRIANGULOS})")
    minimo, maximo = limites()
    carpeta = AQUI / "previas"
    carpeta.mkdir(exist_ok=True)
    ficha = dict(modelo=nombre, municion=modulo.MUNICION, firma=base.FIRMAS[modulo.MUNICION][1],
                 triangulos=tri, medidas_m=[round(maximo[i] - minimo[i], 2) for i in range(3)],
                 pivotes=pivotes, vidrio=alfa)
    (carpeta / (nombre + ".json")).write_text(json.dumps(ficha, indent=2, ensure_ascii=False) + "\n")
    print(f"[arsenal] {nombre}: {tri} triángulos, {len(pivotes)} pivotes, medidas {ficha['medidas_m']}")
    if con_previa:
        previa(nombre, carpeta, vuelo)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    con_previa = "--sin-previas" not in args
    nombres = [a for a in args if not a.startswith("--")] or MODELOS
    for n in nombres:
        exportar(n, con_previa)
