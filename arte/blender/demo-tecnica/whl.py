"""Exporta rueda_rodando desde unidades_batalla.blend con sus pivotes originales."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from exportar import ejecutar_unidad, importar


def construir():
    return importar("unidades_batalla", "rueda_rodando")


if __name__ == "__main__":
    ejecutar_unidad("whl", construir)
