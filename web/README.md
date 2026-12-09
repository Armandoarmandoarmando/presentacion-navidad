# Presentación web — Fiesta de Navidad

## Cómo abrirla
Doble clic en `index.html` (se abre en el navegador).

## Controles
| Acción | Cómo |
|---|---|
| Empezar | Clic en "Comenzar" |
| Avanzar de escena | Clic / `Espacio` / `→` / `AvPág` / mando |
| Volver de escena | `←` / `RePág` / `Borrar` |
| Pantalla completa | `F11` del navegador |

En móvil/tablet: desliza a los lados.

La nieve aparece automáticamente en las escenas de Atisa TV (1, 4, 5, 8, 10 y 11), y solo en esas.

## Archivos
- `index.html` → toda la presentación (configuración al principio del `<script>`).
- `assets/` → imágenes de fondo y audios:
  - `musica.mp3` (Last Christmas), `llamada.mp3`, `baile.mp3`, `its-time.mp3` (audios)
  - `aplausos.mp3`, `redobles.mp3`, `notificacion.mp3`, `colgar.mp3` (efectos)
  - `atisa-tv-principal.png`, `llamada-teams.png`, `familia-atisa.png`, `fondo-baile.png` (fondos)
- `lib/gsap.min.js` → librería de animaciones (local, funciona sin internet).

## Cómo cambiar una imagen o un audio
Solo sustituye el archivo dentro de `assets/` **manteniendo el mismo nombre**, o edita la lista `ESCENAS` al principio de `index.html` para apuntar a otro archivo.

## Cómo añadir una escena
Copia un bloque del array `ESCENAS` y cambia:
- `bg`: ruta de la imagen de fondo.
- `sonido`: clave de un audio (añádelo también en `AUDIOS`).
- `fade`: duración del fundido (0.25 = brusco, 1.8 = suave).
- `action`: `"play"` (reanuda) o `"restart"` (empieza de cero).
