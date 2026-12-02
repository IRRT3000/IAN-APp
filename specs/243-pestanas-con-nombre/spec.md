# Spec 243: las pestañas siempre muestran su nombre

Decisión de Ian (2026-12-02): con «Más grande», el nombre se ve con un tamaño tope que sí cabe, en vez de dejar solo el icono. Cambia la D1 de la Spec 110.

## Criterios
- CA-1: `escalaEtiquetaPestanas({ anchoVentana, escala, etiquetas })` da la mayor escala, entre 1 y `compacta` y en pasos de 0,05, con la que caben todas las etiquetas. Si ni con 1 caben, da 1.
- CA-2: la barra siempre pinta la etiqueta, con `maxFontSizeMultiplier` igual a esa escala. Ya no existe el estilo `botonSoloIcono` ni el modo solo icono.
- CA-3: a 320 px con «Más grande» se ven los 5 nombres en una línea.
