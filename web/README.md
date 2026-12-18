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

En pantallas táctiles que muestran la presentación, también puedes deslizar a los lados.

## Mando móvil

1. Abre la presentación en el ordenador y escanea el QR de la pantalla inicial con el teléfono. El enlace vincula el mando automáticamente y el QR desaparece.
2. Pulsa «Comenzar» en el ordenador.
3. Usa los botones de navegación, toca una diapositiva para ir a ella o lanza un efecto desde el teléfono. «Silenciar» usa el mismo fundido de 0,5 s que la tecla M.

El mando usa botones redondos y un carrete inferior. Aplausos, himno y sonido del bombo son acciones; la notificación de Outlook y el tono de Teams se reproducen en sus diapositivas. El audio suena en el ordenador. La sesión termina al cerrar la presentación o caduca a las cuatro horas.

Para activar el mando en Vercel, vincula una base de Upstash Redis al proyecto y despliega desde la raíz del repositorio. La función `/api/mando` utiliza `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` en producción. También admite los nombres `KV_REST_API_URL` y `KV_REST_API_TOKEN` de la integración anterior. Guarda el token únicamente en las variables de entorno de Vercel.

La nieve aparece automáticamente en las escenas de Atisa TV (1, 4, 5, 8, 10 y 11), y solo en esas.

## Archivos
- `index.html` → toda la presentación (configuración al principio del `<script>`).
- `assets/` → imágenes de fondo y audios:
  - `musica.mp3` (Last Christmas), `llamada.mp3`, `baile.mp3`, `its-time.mp3` (audios)
  - `aplausos.mp3`, `bolas-bombo.mp3`, `notificacion.mp3`, `colgar.mp3` (efectos)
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

## Pasador USB o Bluetooth

Haz clic en la presentación para darle el foco. Las teclas AvPág/RePág, flechas, espacio y Enter permiten navegar. También se aceptan siguiente/anterior multimedia cuando el navegador recibe esas teclas.

Si tu pasador utiliza otras teclas, abre «Ajustes del pasador» en el mando móvil y pulsa «Configurar pasador» y pulsa primero avanzar y luego retroceder. La asignación se guarda en ese navegador. Escape cancela; «Usar teclas habituales» elimina la asignación. Si no se detecta ningún botón, comprueba la conexión o el modo del dispositivo (teclado/presentación); algunos controles de volumen quedan reservados al sistema.

El botón del himno reproduce un máximo de 10 segundos, con desvanecido durante los últimos 2. Una segunda pulsación lo detiene; mientras suena indica «Detener himno».

Entre Outlook y la lotería hay un vídeo sin bucle. Durante los últimos 3 segundos desvanece imagen y sonido y avanza automáticamente al sorteo, que aparece con un fundido de 1,5 segundos. Si se salta manualmente, aplica la misma salida suave (o el tiempo restante si el vídeo está a punto de terminar).
