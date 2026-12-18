# 🎄 Presentación Fiesta de Navidad — Atisa TV

Presentación web interactiva (sustituto de PowerPoint) para la fiesta de Navidad. Se abre en cualquier navegador, a pantalla completa, y se avanza con un clic, tecla o mando.

## Cómo verla

Abre `web/index.html` con doble clic. No necesita internet: GSAP está incluido en `web/lib/`.

- **Avanzar:** clic / `Espacio` / `→` / `AvPág` / mando
- **Volver:** `←` / `RePág` / `Borrar`
- **Pantalla completa:** `F11`
- En móvil/tablet: desliza a los lados.

## Escenas

1. Atisa TV (Last Christmas)
2. Llamada de Teams
3. La sala (videollamada)
4. Atisa TV (la música continúa)
5. Notificación de Outlook
6. Vídeo antes del sorteo (avanza al terminar, con desvanecido)
7. Lotería en vivo
8. Atisa TV (aplausos)
9. Baile (vídeo)
10. Atisa TV + aplausos (cierre)
11. It's Time (Mariah Carey)

## Estructura

- `web/` → la presentación (HTML, assets y GSAP local). **Es lo único necesario para usarla.**
- `web/assets/` → imágenes, audios y el vídeo del baile.
- `web/README.md` → notas de uso y cómo añadir escenas.
- `mejorador-imagenes.html` + `imagenes-mejoradas/` → herramienta y resultados de mejora de imágenes.
- Los PPTX originales se quedan fuera del repo (superan el límite de 100 MB de GitHub y no son necesarios).

## Usarla en otro dispositivo

Opción 1 — con Git instalado:

```bash
git clone https://github.com/TU_USUARIO/TU_REPO.git
```

y abre `web/index.html`.

Opción 2 — sin instalar nada (si el repo es público): activa GitHub Pages en Settings → Pages → Deploy from a branch → `main` → `/ (root)`. La presentación quedará en:

```
https://TU_USUARIO.github.io/TU_REPO/web/
```
