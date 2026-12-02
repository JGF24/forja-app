"""Dibuja los iconos de la app a partir de la letra «F» de la tipografía de los títulos.

Uso (con un Python que tenga Pillow):
    python herramientas/crear-iconos.py

Genera en assets/images/:
    icon.png                     el icono de iPhone (cuadrado entero, sin esquinas: las recorta el sistema)
    android-icon-foreground.png  la letra sola; Android la recorta en círculo o cuadrado según el móvil
    android-icon-background.png  el fondo naranja
    android-icon-monochrome.png  la letra en un solo color, para los iconos «a juego con el fondo» de Android
    splash-icon.png              la letra naranja de la pantalla de arranque
    favicon.png                  el icono de la pestaña del navegador
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "assets" / "images"
FUENTE = RAIZ / "node_modules" / "@expo-google-fonts" / "oswald" / "700Bold" / "Oswald_700Bold.ttf"

NARANJA = (255, 90, 31)
NARANJA_OSCURO = (214, 62, 8)
OSCURO = (13, 13, 15)
BLANCO = (255, 255, 255)


def fondo(lado: int) -> Image.Image:
    """Naranja con un degradado suave de arriba a abajo."""
    imagen = Image.new("RGB", (lado, lado))
    dibujo = ImageDraw.Draw(imagen)
    for y in range(lado):
        t = y / (lado - 1)
        dibujo.line([(0, y), (lado, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(NARANJA, NARANJA_OSCURO)))
    return imagen


def letra(lado: int, alto: float, color: tuple[int, int, int]) -> Image.Image:
    """La «F» centrada sobre fondo transparente. «alto» es la parte del lado que ocupa."""
    imagen = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    dibujo = ImageDraw.Draw(imagen)
    # Se busca el tamaño de letra con el que la F mide justo lo pedido.
    tamano = lado
    fuente = ImageFont.truetype(str(FUENTE), tamano)
    x0, y0, x1, y1 = dibujo.textbbox((0, 0), "F", font=fuente)
    tamano = round(tamano * (lado * alto) / (y1 - y0))
    fuente = ImageFont.truetype(str(FUENTE), tamano)
    x0, y0, x1, y1 = dibujo.textbbox((0, 0), "F", font=fuente)
    # La F «pesa» hacia la izquierda: se desplaza un poco para que se vea centrada.
    x = (lado - (x1 - x0)) / 2 - x0 + lado * 0.012
    y = (lado - (y1 - y0)) / 2 - y0
    dibujo.text((x, y), "F", font=fuente, fill=color + (255,))
    return imagen


def guardar(imagen: Image.Image, nombre: str) -> None:
    imagen.save(SALIDA / nombre, optimize=True)
    print("ok", nombre, imagen.size)


# iPhone: el icono entero, sin transparencias.
icono = fondo(1024).convert("RGBA")
icono.alpha_composite(letra(1024, 0.56, OSCURO))
guardar(icono.convert("RGB"), "icon.png")

# Android: fondo y letra por separado. La letra va más pequeña porque el móvil
# recorta los bordes (solo es seguro el círculo central, dos tercios del lado).
guardar(fondo(512), "android-icon-background.png")
guardar(letra(512, 0.36, OSCURO), "android-icon-foreground.png")
guardar(letra(432, 0.36, BLANCO), "android-icon-monochrome.png")

# Pantalla de arranque: la letra naranja sobre el fondo oscuro que pone app.json.
arranque = letra(400, 0.86, NARANJA)
guardar(arranque.crop(arranque.getbbox()), "splash-icon.png")

# Pestaña del navegador: el icono en pequeño, con las esquinas redondeadas.
pequeno = icono.resize((96, 96), Image.LANCZOS)
mascara = Image.new("L", (96, 96), 0)
ImageDraw.Draw(mascara).rounded_rectangle([0, 0, 95, 95], radius=20, fill=255)
pequeno.putalpha(mascara)
guardar(pequeno, "favicon.png")
