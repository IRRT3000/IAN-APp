# Spec 242: el aviso con «Deshacer» va arriba

Decisión de Ian (2026-12-02), tras la 207 aplazada: el aviso tapaba el último botón de la lista y la barra de pestañas.

## Criterios
- CA-1: `AvisoDeshacer` se coloca con `top` = inset superior + alto de la cabecera común (`spacing.ms` + `touchTarget.iconButtonSize` + `spacing.md`) y ya no usa `bottom`.
- CA-2: el icono, el texto, la duración, la pausa y el foco no cambian.
- CA-3: App le pasa `insetsTop`.
