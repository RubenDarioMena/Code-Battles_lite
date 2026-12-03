"""Piezas comunes del arsenal por munición.

Reutiliza las primitivas de `arte/blender/robots.py` (las mismas del transporte, la araña y las unidades de la
demo técnica) para que el set comparta biseles, paleta y escala de juguete. Añade lo que esas unidades no
necesitaban: tornos (sólidos de revolución), mangueras y bobinas barridas, vidrio, franjas de peligro, la
«franja de munición» y el zócalo común de las torretas.

Convenciones (las de `robots.py`): metros, Z arriba, el frente mira a +Y de Blender (−Z en glTF/Three).
"""
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

AQUI = Path(__file__).resolve().parent
sys.path[:0] = [str(AQUI), str(AQUI.parent)]
import robots  # noqa: E402
from robots import _objeto, cilindro, esfera, prisma, vacio, poligono  # noqa: E402,F401


def caja(nombre, tam, pos, mat, padre, bisel=0.012, rot=(0, 0, 0), segs=2):
    """robots.caja con dos segmentos de bisel por defecto (el set cuida el presupuesto de triángulos)."""
    return robots.caja(nombre, tam, pos, mat, padre, bisel=bisel, rot=rot, segs=segs)

# ---------------------------------------------------------------- paleta

# Colores de bando. «rol» es el acento que el juego recolorea (defensa por defecto).
DEFENSA = "#247E88"
ATAQUE = "#BC4635"

# Cada munición tiene un color de firma que aparece SIEMPRE en el mismo sitio: la franja de munición
# (collarín del arma) y la chapa hexagonal del costado. El resto del modelo sigue la paleta común.
FIRMAS = {
    "balistica": ("latón", "#D6A645"),
    "laser": ("rubí", "#FF2E4D"),
    "arco": ("azul eléctrico", "#6FB6FF"),
    "electromagnetica": ("cian", "#38F2FF"),
    "acido": ("verde ácido", "#8DFF2A"),
    "fuego": ("naranja llama", "#FF7A1A"),
    "misil": ("amarillo ojiva", "#FFC21A"),
    "criogenica": ("hielo", "#AEEBFF"),
}

PALETA_EXTRA = {
    "laton": ("#C9963A", 0.85, 0.30),
    "cobre": ("#B8673A", 0.85, 0.32),
    "ceramica": ("#F4F1EA", 0.0, 0.30),
    "negro_mate": ("#1B1D21", 0.0, 0.65),
    "peligro": ("#E9B42C", 0.0, 0.45),
    "escarcha": ("#E3F4F8", 0.0, 0.85),
    "ojiva": ("#F2EDE2", 0.0, 0.35),
}
EMISIVOS_EXTRA = {
    "firma_balistica": ("#FFB341", 1.6),
    "firma_laser": ("#FF2E4D", 9.0),
    "firma_arco": ("#6FB6FF", 10.0),
    "firma_electromagnetica": ("#38F2FF", 10.0),
    "firma_acido": ("#8DFF2A", 6.0),
    "firma_fuego": ("#FF7A1A", 10.0),
    "firma_misil": ("#FFC21A", 6.0),
    "firma_criogenica": ("#AEEBFF", 5.0),
}
# Vidrio: (color sRGB, alfa, rugosidad).
VIDRIOS = {
    "vidrio": ("#CFE7EE", 0.28, 0.05),
    "vidrio_rubi": ("#FF5A6E", 0.45, 0.05),
}


_material_base = robots.material


def preparar():
    """Registra la paleta extra en robots.py (idempotente) y le enseña los vidrios."""
    robots.PALETA.update(PALETA_EXTRA)
    robots.PALETA["rol"] = (DEFENSA, 0.0, 0.40)
    robots.EMISIVOS.update(EMISIVOS_EXTRA)
    robots.material = material  # robots._objeto busca `material` en su módulo al llamarse


def material(nombre):
    """Como robots.material, más los vidrios con mezcla alfa."""
    if nombre not in VIDRIOS:
        return _material_base(nombre)
    if nombre in robots._mats:
        return robots._mats[nombre]
    hexa, alfa, rug = VIDRIOS[nombre]
    m = bpy.data.materials.new(nombre)
    m["cbl"] = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    color = robots._lin(hexa)
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Alpha"].default_value = alfa
    bsdf.inputs["Roughness"].default_value = rug
    bsdf.inputs["Metallic"].default_value = 0.0
    m.diffuse_color = color[:3] + (alfa,)
    for attr, valor in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
        try:
            setattr(m, attr, valor)
        except (AttributeError, TypeError):
            pass
    m.use_backface_culling = False
    robots._mats[nombre] = m
    return m


def con_material(obj, nombre):
    obj.data.materials.clear()
    obj.data.materials.append(material(nombre))
    return obj


# ---------------------------------------------------------------- geometría nueva


def _malla(nombre, bm, mats, padre, pos, rot, bisel=0.0, segs=1, liso=True):
    """Como robots._objeto pero con varias ranuras de material (índices por cara ya puestos)."""
    bm.normal_update()
    me = bpy.data.meshes.new(nombre)
    me["cbl"] = True
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set("use_smooth", [liso] * len(me.polygons))
    o = bpy.data.objects.new(nombre, me)
    robots.COL.objects.link(o)
    o.parent = padre
    o.location = pos
    o.rotation_euler = rot
    for m in mats:
        me.materials.append(material(m))
    if bisel:
        md = o.modifiers.new("bisel", "BEVEL")
        md.width = bisel
        md.segments = segs
        md.limit_method = "ANGLE"
        md.angle_limit = math.radians(30)
        md.harden_normals = True
    return o


def _eje_matriz(eje):
    if eje == "X":
        return Matrix.Rotation(math.pi / 2, 4, "Y")
    if eje == "Y":
        return Matrix.Rotation(-math.pi / 2, 4, "X")
    return Matrix.Identity(4)


def torno(nombre, perfil, pos, mat, padre, eje="Z", verts=24, bisel=0.0, rot=(0, 0, 0), cerrado=False):
    """Sólido de revolución. `perfil` = [(radio, z), ...] de abajo arriba; radios 0 cierran con polo."""
    bm = bmesh.new()
    anillos = []
    for r, z in perfil:
        if r <= 1e-6:
            anillos.append([bm.verts.new((0, 0, z))])
        else:
            anillos.append([bm.verts.new((r * math.cos(2 * math.pi * k / verts),
                                          r * math.sin(2 * math.pi * k / verts), z)) for k in range(verts)])
    pares = list(zip(anillos, anillos[1:]))
    if cerrado:
        pares.append((anillos[-1], anillos[0]))
    for a, b in pares:
        if len(a) == 1 and len(b) == 1:
            continue
        for k in range(verts):
            j = (k + 1) % verts
            if len(a) == 1:
                bm.faces.new((a[0], b[k], b[j]))
            elif len(b) == 1:
                bm.faces.new((a[k], b[0], a[j]))
            else:
                bm.faces.new((a[k], a[j], b[j], b[k]))
    if not cerrado:
        if len(anillos[0]) > 1:
            bm.faces.new(list(reversed(anillos[0])))
        if len(anillos[-1]) > 1:
            bm.faces.new(anillos[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.transform(bm, matrix=_eje_matriz(eje), verts=bm.verts)
    return _malla(nombre, bm, [mat], padre, pos, rot, bisel)


def aro(nombre, r_int, r_ext, alto, pos, mat, padre, eje="Z", verts=24, rot=(0, 0, 0)):
    """Arandela gruesa (aros de bobina, guías): deja el centro abierto."""
    perfil = [(r_int, -alto / 2), (r_ext, -alto / 2), (r_ext, alto / 2), (r_int, alto / 2)]
    return torno(nombre, perfil, pos, mat, padre, eje=eje, verts=verts, rot=rot, cerrado=True)


def barra(nombre, a, b, r, mat, padre, verts=10, r2=None, bisel=.004):
    """Cilindro de a hasta b (coordenadas del padre)."""
    a, b = Vector(a), Vector(b)
    eje = b - a
    o = cilindro(nombre, r, eje.length, (0, 0, 0), mat, padre, verts=verts, r2=r2, bisel=bisel, segs=1)
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = eje.to_track_quat('Z', 'Y')
    o.location = (a + b) / 2
    return o


def toro(nombre, R, r, pos, mat, padre, eje="Z", verts=32, verts_tubo=12, rot=(0, 0, 0)):
    perfil = [(R + r * math.cos(2 * math.pi * i / verts_tubo), r * math.sin(2 * math.pi * i / verts_tubo))
              for i in range(verts_tubo)]
    return torno(nombre, perfil, pos, mat, padre, eje=eje, verts=verts, rot=rot, cerrado=True)


def _marcos(puntos):
    """Marcos de transporte paralelo a lo largo de una polilínea."""
    tangentes = []
    for i in range(len(puntos)):
        a = puntos[max(i - 1, 0)]
        b = puntos[min(i + 1, len(puntos) - 1)]
        tangentes.append((b - a).normalized())
    ref = Vector((0, 0, 1)) if abs(tangentes[0].z) < .9 else Vector((1, 0, 0))
    n = tangentes[0].cross(ref).normalized()
    marcos = []
    for t in tangentes:
        n = (n - t * n.dot(t)).normalized()
        marcos.append((n, t.cross(n)))
    return marcos


def manguera(nombre, puntos, radio, mat, padre, pos=(0, 0, 0), verts=10, suavizar=2, tapas=True):
    """Tubo barrido por una polilínea (mangueras, cables, bobinas)."""
    pts = [Vector(p) for p in puntos]
    for _ in range(suavizar):  # Chaikin, conserva extremos
        nuevo = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            nuevo += [a.lerp(b, .25), a.lerp(b, .75)]
        nuevo.append(pts[-1])
        pts = nuevo
    bm = bmesh.new()
    anillos = []
    for p, (n, b) in zip(pts, _marcos(pts)):
        anillos.append([bm.verts.new(p + radio * (math.cos(2 * math.pi * k / verts) * n +
                                                  math.sin(2 * math.pi * k / verts) * b)) for k in range(verts)])
    for a, c in zip(anillos, anillos[1:]):
        for k in range(verts):
            j = (k + 1) % verts
            bm.faces.new((a[k], a[j], c[j], c[k]))
    if tapas:
        bm.faces.new(list(reversed(anillos[0])))
        bm.faces.new(anillos[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return _malla(nombre, bm, [mat], padre, pos, (0, 0, 0))


def bobina(nombre, radio, hilo, alto, vueltas, pos, mat, padre, eje="Z", pasos_vuelta=14, verts=6):
    """Hélice de hilo (bobina de cobre)."""
    total = int(vueltas * pasos_vuelta)
    m = _eje_matriz(eje)
    pts = [m @ Vector((radio * math.cos(2 * math.pi * i / pasos_vuelta),
                       radio * math.sin(2 * math.pi * i / pasos_vuelta),
                       -alto / 2 + alto * i / total)) for i in range(total + 1)]
    return manguera(nombre, pts, hilo, mat, padre, pos=pos, verts=verts, suavizar=0)


def anillo_rayado(nombre, r_ext, r_int, alto, franjas, mats, pos, padre, eje="Z", rot=(0, 0, 0)):
    """Aro con gajos de materiales alternos (franjas de peligro, marcas de carga)."""
    bm = bmesh.new()
    sub = 2
    n = franjas * sub
    pts = lambda r, z: [bm.verts.new((r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z))
                        for k in range(n)]
    ea, eb, ia, ib = pts(r_ext, -alto / 2), pts(r_ext, alto / 2), pts(r_int, -alto / 2), pts(r_int, alto / 2)
    for k in range(n):
        j = (k + 1) % n
        idx = (k // sub) % len(mats)
        for cara in ((ea[k], ea[j], eb[j], eb[k]), (ib[k], ib[j], ia[j], ia[k]),
                     (eb[k], eb[j], ib[j], ib[k]), (ia[k], ia[j], ea[j], ea[k])):
            bm.faces.new(cara).material_index = idx
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.transform(bm, matrix=_eje_matriz(eje), verts=bm.verts)
    return _malla(nombre, bm, mats, padre, pos, rot, liso=False)


def placa_rayada(nombre, ancho, alto, grosor, franjas, pos, padre, rot=(0, 0, 0), mats=("peligro", "negro_mate")):
    """Placa con franjas diagonales de peligro, en el plano XZ, mirando a +Y."""
    bm = bmesh.new()
    paso = ancho / franjas
    for i in range(franjas):
        x0 = -ancho / 2 + i * paso
        cuerpo = [(x0, -alto / 2), (x0 + paso, -alto / 2), (x0 + paso, alto / 2), (x0, alto / 2)]
        a = [bm.verts.new((x + (z + alto / 2) * .5 * paso / alto, 0, z)) for x, z in cuerpo]
        b = [bm.verts.new((v.co.x, grosor, v.co.z)) for v in a]
        caras = [bm.faces.new(list(reversed(a))), bm.faces.new(b)]
        for k in range(4):
            j = (k + 1) % 4
            caras.append(bm.faces.new((a[k], a[j], b[j], b[k])))
        for c in caras:
            c.material_index = i % 2
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.translate(bm, vec=(0, -grosor / 2, 0), verts=bm.verts)
    return _malla(nombre, bm, list(mats), padre, pos, rot, liso=False)


def bola(nombre, r, pos, mat, padre, escala=(1, 1, 1), u=10, v=6):
    """Esfera ligera (burbujas, gotas, hielo): menos caras que robots.esfera."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r, matrix=Matrix.Diagonal((*escala, 1.0)))
    return _malla(nombre, bm, [mat], padre, pos, (0, 0, 0))


def hexagono(nombre, r, grosor, pos, mat, padre, eje="Y", rot=(0, 0, 0)):
    """Chapa hexagonal (insignia de munición)."""
    bm = robots._prisma_bm(poligono(6, r, math.pi / 6), -grosor / 2, grosor / 2)
    bmesh.ops.transform(bm, matrix=_eje_matriz(eje), verts=bm.verts)
    return _malla(nombre, bm, [mat], padre, pos, rot, bisel=min(.006, grosor * .3), segs=1)


# ---------------------------------------------------------------- piezas de familia


def chapa(nombre, ancho, largo, corte, bajo, alto, pos, mat, padre, bisel=.014, segs=2):
    """Plancha octogonal con esquinas cortadas (la de la oruga y el tanque de la demo técnica)."""
    x, y = ancho / 2, largo / 2
    puntos = [(-x + corte, -y), (x - corte, -y), (x, -y + corte), (x, y - corte),
              (x - corte, y), (-x + corte, y), (-x, y - corte), (-x, -y + corte)]
    return prisma(nombre, puntos, bajo, alto, mat, padre, pos=pos, bisel=bisel, segs=segs)


def rodaje(padre, lado, x, largo, radio, ancho, ruedas, guardabarros="rol"):
    """Banda de goma en estadio con rodillos (igual que `demo-tecnica/piezas.py`)."""
    s = -1 if lado == 'i' else 1
    eje = vacio("oruga_" + lado, padre, (s * x, 0, radio))
    recta = largo / 2 - radio
    perfil = []
    for centro, inicio in [(recta, -math.pi / 2), (-recta, math.pi / 2)]:
        for i in range(9):
            a = inicio + math.pi * i / 8
            perfil.append((centro + radio * math.cos(a), radio * math.sin(a)))
    banda = prisma("banda_" + lado, perfil, -ancho / 2, ancho / 2, "goma", eje, bisel=.012, segs=1)
    banda.rotation_mode = 'AXIS_ANGLE'
    banda.rotation_axis_angle = (2 * math.pi / 3, 3 ** -.5, 3 ** -.5, 3 ** -.5)
    for i in range(ruedas):
        y = -recta + 2 * recta * i / (ruedas - 1)
        cilindro(f"rodillo_{lado}_{i}", radio * .82, .024, (s * (ancho / 2 + .004), y, 0),
                 "grafito", eje, eje="X", verts=14, bisel=.006, segs=1)
        cilindro(f"buje_{lado}_{i}", radio * .45, .036, (s * (ancho / 2 + .018), y, 0),
                 "acero" if i in (0, ruedas - 1) else "rol", eje, eje="X", verts=8, bisel=.006, segs=1)
    if guardabarros:
        caja("guardabarros_" + lado, (ancho + .045, largo * .8, .06), (0, 0, radio + .025),
             guardabarros, eje, bisel=.025, segs=2)
    return eje


def rueda(nombre, pos, r, ancho, padre, lado=1):
    """Rueda de juguete: goma facetada, llanta crema y buje con el color de bando."""
    giro = vacio(nombre, padre, pos)
    cilindro(nombre + "_goma", r, ancho, (0, 0, 0), "goma", giro, eje="X", verts=12, bisel=.02, segs=1)
    cilindro(nombre + "_llanta", r * .62, ancho + .02, (0, 0, 0), "crema", giro, eje="X", verts=12, bisel=.008)
    cilindro(nombre + "_buje", r * .3, ancho + .05, (0, 0, 0), "rol", giro, eje="X", verts=8, bisel=.006)
    return giro


def franja_municion(nombre, r, alto, pos, padre, municion, eje="Y"):
    """Collarín con el color de firma: el mismo sitio en todas las armas (junto a la boca o la toma)."""
    g = cilindro(nombre, r, alto, pos, "grafito", padre, eje=eje, verts=16, bisel=.004, segs=1)
    cilindro(nombre + "_firma", r * 1.04, alto * .45, pos, "firma_" + municion, padre, eje=eje, verts=16,
             bisel=0)
    return g


def insignia(nombre, pos, padre, municion, r=.07, eje="X", rot=(0, 0, 0)):
    """Chapa hexagonal de munición en el costado: marco grafito y centro con la firma."""
    marco = hexagono(nombre, r, .02, pos, "grafito", padre, eje=eje, rot=rot)
    d = .012
    off = {"X": (d, 0, 0), "Y": (0, d, 0), "Z": (0, 0, d)}[eje]
    signo = 1 if pos[{"X": 0, "Y": 1, "Z": 2}[eje]] >= 0 else -1
    hexagono(nombre + "_firma", r * .68, .012, tuple(p + o * signo for p, o in zip(pos, off)),
             "firma_" + municion, padre, eje=eje, rot=rot)
    return marco


def zocalo(raiz, municion, radio=.62, alto=.30):
    """Zócalo común de las torretas: octógono grafito, tapa crema, banda de bando y corona de giro.

    Devuelve el pivote `giro` (guiñada) colocado sobre la corona.
    """
    base = vacio("zocalo", raiz)
    puntos = poligono(8, radio, math.pi / 8)
    prisma("pedestal", puntos, 0, alto * .55, "grafito", base, bisel=.03, segs=2)
    prisma("banda", poligono(8, radio * .97, math.pi / 8), alto * .55, alto * .72, "rol", base, bisel=.01, segs=1)
    prisma("tapa", poligono(8, radio * .9, math.pi / 8), alto * .72, alto, "crema", base, bisel=.025, segs=2)
    for k in range(8):
        a = math.pi / 8 + 2 * math.pi * k / 8 + math.pi / 8
        cilindro(f"perno_{k}", .028, .03, (radio * .78 * math.cos(a), radio * .78 * math.sin(a), alto + .01),
                 "acero", base, verts=6, bisel=.004, segs=1)
    # Insignia frontal en una cara del octógono
    insignia("insignia", (0, radio * .93, alto * .3), base, municion, r=.075, eje="Y")
    cilindro("corona", radio * .62, .07, (0, 0, alto + .035), "acero", base, verts=24, bisel=.008)
    return vacio("giro", raiz, (0, 0, alto + .07))
