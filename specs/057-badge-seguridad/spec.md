# Spec 057: El badge de seguridad de Configuración se desborda

> Redactada por Claude Code el 2026-11-28. Se detectó en las capturas de la Spec 056 (`specs/037-rediseno-ui/capturas/fase17/`).

## 1. Problema
En la tarjeta «Almacenamiento seguro local» de Configuración (`PanelConfiguracionLateral.jsx`, unas 859–863 líneas), el título y el badge «HARDWARE-BACKED» comparten una fila sin salto de línea. Con un ancho de 411 dp, el badge se sale de la tarjeta y se corta, ya a letra 100 % y más a 130 %. Además:
- el texto está en inglés técnico, y el resto de la app evita la jerga (Specs 048 y 049);
- el badge usa `accent` (verde) y `accentSubtle`. Según `diseno.md`, el verde solo significa «meta cumplida».

## 2. Requerimientos Funcionales
- **RF-1.** La fila del título y el badge pasa a `flexWrap: 'wrap'` con `rowGap` y `columnGap` de `TOKENS.spacing.xs`. Si no caben, el badge baja a la línea siguiente y no se corta.
- **RF-2.** El texto del badge pasa a «CIFRADA».
- **RF-3.** El badge pasa a colores neutros:
  - fondo `surfaceInteractive`;
  - borde `borderStrong`;
  - texto `textSecondary`;
  - `borderRadius` `TOKENS.radii.xs`.

  El icono `shield` también pasa de `accent` a `textSecondary`.
- **RF-4.** Accesibilidad: el título y el badge siguen siendo texto legible.

## 3. Fuera de alcance
- Otros textos técnicos de esa pantalla («BYOK», «Gemini API Key», «análisis bromatológico»). Se anotan como propuesta para otra spec.

## 4. Criterios de Aceptación
- **CA-1:** Test: en Configuración aparece «CIFRADA» y no aparece «HARDWARE-BACKED».
- **CA-2:** Test: el estilo de la fila tiene `flexWrap: 'wrap'`.
- **CA-3:** `npm run gate` en verde. Si algún snapshot cambia, se justifica.
- **CA-4:** En el emulador, a 100 % y a 130 %, el badge se ve entero. Captura en `specs/037-rediseno-ui/capturas/fase19/`.
