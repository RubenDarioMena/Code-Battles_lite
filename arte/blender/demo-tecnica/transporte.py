"""Exporta robot_transporte desde robots.blend con sus pivotes originales."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from exportar import ejecutar_unidad, importar


def construir():
    return importar("robots", "robot_transporte")


if __name__ == "__main__":
    ejecutar_unidad("transporte", construir)
