"""Perfiles de caucho continuo y chapa troquelada de los dos vehículos de asedio."""
from math import cos, sin, pi
from robots import caja, cilindro, prisma, vacio


def chapa(nombre, ancho, largo, corte, bajo, alto, pos, mat, padre):
    x, y = ancho/2, largo/2
    puntos = [(-x+corte,-y), (x-corte,-y), (x,-y+corte), (x,y-corte),
              (x-corte,y), (-x+corte,y), (-x,y-corte), (-x,-y+corte)]
    return prisma(nombre, puntos, bajo, alto, mat, padre, pos=pos, bisel=.014, segs=2)


def rodaje(padre, lado, x, largo, radio, ancho, ruedas):
    s = -1 if lado == 'i' else 1
    eje = vacio("oruga_" + lado, padre, (s*x, 0, radio))
    # El perfil se dibuja en YZ y se extruye en X. Los rodillos quedan dentro de la banda.
    recta = largo/2 - radio
    perfil = []
    for centro, inicio in [(recta, -pi/2), (-recta, pi/2)]:
        for i in range(9):
            angulo = inicio + pi*i/8
            perfil.append((centro + radio*cos(angulo), radio*sin(angulo)))
    # Rotación cíclica de ejes (x,y,z) -> (y,z,x).
    banda = prisma("banda_"+lado, perfil, -ancho/2, ancho/2, "goma", eje, bisel=.012, segs=1)
    banda.rotation_mode = 'AXIS_ANGLE'
    banda.rotation_axis_angle = (2*pi/3, 3**-.5, 3**-.5, 3**-.5)
    for i in range(ruedas):
        y = -recta + 2*recta*i/(ruedas-1)
        cilindro(f"rodillo_{lado}_{i}", radio*.82, .024, (s*(ancho/2+.004),y,0),
                 "grafito", eje, eje="X", verts=14, bisel=.006, segs=1)
        cilindro(f"buje_{lado}_{i}", radio*.45, .036, (s*(ancho/2+.018),y,0),
                 "acero" if i in (0, ruedas-1) else "rol", eje, eje="X", verts=8, bisel=.006, segs=1)
    caja("guardabarros_"+lado, (ancho+.045, largo*.8, .06), (0,0,radio+.025),
         "rol", eje, bisel=.025, segs=2)
