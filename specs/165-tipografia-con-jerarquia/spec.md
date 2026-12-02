# Spec 165 — Tipografía con jerarquía

Origen: auditoría anti «AI slop» (reglas 4 y 5 del reel). Aprobada por Ian (grill-me: las 9 specs).

## Problema
Hay una escala tipográfica en `tokens.js`, pero 37 archivos de `src/components` escriben 315 tamaños de letra a mano (17 tamaños distintos, de 11 a 34 px). Los pesos son casi todos fuertes: 277 entre 600 y 900 frente a 18 en 400–500. Resultado: no hay contraste entre dato, título y texto, todo «grita».

## Criterios de aceptación
- **CA-1:** Nuevo `TOKENS.fontSize` con 8 pasos: `xs 12`, `sm 13`, `md 14`, `base 16`, `lg 17`, `xl 22`, `xxl 28`, `display 34`. Los pasos coinciden con la escala `typography` existente.
- **CA-2:** Cero `fontSize: <número>` en `src/components` (todo desde `TOKENS.fontSize` o `TOKENS.typography`). Mapeo: 11 y 12 → `xs`; 13 → `sm`; 14 y 15 → `md`; 16 → `base`; 17 y 18 → `lg`; 20 a 24 → `xl`; 26 a 32 → `xxl`; 34 → `display`. Excepción: tamaños dentro de un cálculo (p. ej. `fontSize: tamano * 0.4`) se dejan.
- **CA-3:** Solo 3 pesos en `src/components` y en `typography`: 400, 600 y 700. Mapeo: 500 → 400; 800 y 900 → 700. `fontWeight: 'bold'` → '700'.
- **CA-4:** Si un texto tenía `lineHeight` menor que su nuevo tamaño, se sube a tamaño + 4.
- **CA-5:** Test estático que falle si aparece un `fontSize` numérico literal o un peso fuera de 400/600/700 en `src/components` y `src/theme`. Snapshots regenerados con diff solo de tamaño, peso y alto de línea. Suite completa en verde.
