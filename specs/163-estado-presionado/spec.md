# Spec 163 — Mismo estado presionado y foco en todo lo tocable

Origen: regla 8 del reel (estados de interacción) y auditoría anti «AI slop». Aprobada por Ian.

## Problema
Los componentes base (`Boton`, `Tarjeta`, `Chip`, `Pulsable`) ya tienen presión cuidada, pero unos 260 `TouchableOpacity` sueltos usan 6 opacidades distintas (0.2 por defecto en ~210, y 0.7, 0.75, 0.8, 0.85, 0.92). En la web, el foco con teclado usa el contorno del navegador, distinto en cada sitio.

## Criterios de aceptación
- **CA-1:** Nuevo `base/Tocable.jsx`: `TouchableOpacity` con `activeOpacity` 0.72 por defecto (mismo valor que `enlacePulsado` de `EncabezadoSeccion`). Exportado en `base/index.js`.
- **CA-2:** Todos los `TouchableOpacity` de `src/components` pasan a `Tocable` y se quitan sus `activeOpacity` sueltos (una sola opacidad en toda la app). Ninguna otra prop cambia.
- **CA-3:** Web: anillo de foco común solo con teclado (`:focus-visible`) de 2 px `#EDEBE6` (`borderFocus`) con 2 px de separación, en `public/index.html`, para `[role="button"]`, `[role="link"]`, `[role="tab"]`, `[role="switch"]`, `[role="checkbox"]`, `[role="radio"]`, `a`, `button`, `input`, `textarea`. El estilo existente de títulos enfocados (Spec 137) no cambia.
- **CA-4:** Desactivado: `Tocable` con `disabled` baja a opacidad 0.4 si quien lo usa no pone su propio estilo de desactivado (prop `estiloDesactivado` opcional `false` para no aplicarlo).
- **CA-5:** La suite completa pasa (los tests que buscan `TouchableOpacity` por tipo se actualizan a `Tocable`).
