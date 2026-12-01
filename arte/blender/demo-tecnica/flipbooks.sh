#!/bin/bash
# Ejecutar desde cualquier carpeta. La caché de Mantaflow queda fuera del repositorio.
set -eu
cd "$(dirname "$0")/../../.."
blender=/Applications/Blender.app/Contents/MacOS/Blender
trabajo=$(mktemp -d "${TMPDIR:-/tmp}/maqueta-vfx.XXXXXXXX")
echo "Caché: $trabajo"
for receta in tierra:explosion-tierra aerea:explosion-aerea incendio:incendio bocanada:estela; do
    variante=${receta%:*}
    nombre=${receta#*:}
    echo "Horneando $nombre"
    "$blender" -b -t 4 --factory-startup --python-exit-code 1 --python arte/blender/vfx/explosion.py -- --variante "$variante" --calidad media --salida "$trabajo/$nombre"
    fundido=14
    if [ "$variante" = bocanada ]; then fundido=5; fi
    "$blender" -b -t 4 --factory-startup --python-exit-code 1 --python arte/blender/vfx/empaquetar.py -- --entrada "$trabajo/$nombre" --nombre "$nombre" --desvanecer "$fundido" --destino Prototypes/Demo-Tecnica/vfx
    mv "Prototypes/Demo-Tecnica/vfx/${nombre}_hoja.jpg" arte/blender/demo-tecnica/previas/
done
