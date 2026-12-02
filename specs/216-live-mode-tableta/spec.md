# Spec 216: Live Mode centrado en tableta
Origen: ronda 8 (Marco, tableta 768 px). La app está limitada a 540 px y centrada, pero el Live Mode se estira a todo el ancho.
## Criterios
- CA-1: en una ventana de 768 px el contenido del Live Mode mide 540 px como mucho y queda centrado, con fondo `canvas` a los lados.
- CA-2: a 412 px no cambia nada.
- CA-3: el ancho máximo vive en `TOKENS.layout.anchoMaxApp` (540) y lo usan App, la barra de pestañas (`ANCHO_MAX_APP`) y el Live Mode.
- CA-4: el cálculo de «Listo» solo icono en la barra del teclado usa el ancho real del contenido (mínimo entre ventana y máximo).
