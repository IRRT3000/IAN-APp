# Plan — Spec 056

## Pasos
1. Inventario con `grep -nE "(margin|padding|gap|rowGap|columnGap)[A-Za-z]*: (6|10|14|18|22|26|30)\b"` en los cinco archivos. En `PanelConfiguracionLateral.jsx` (más de 500 líneas), leer solo el rango de `StyleSheet.create`.
2. Sustituir cada valor según la tabla de RF-1 y usar el token si coincide (RF-2). Los archivos deben importar `TOKENS` (ya lo hacen todos; comprobarlo).
3. Nuevo test `__tests__/escala4pt.test.js`: lee los cinco archivos como texto y aplica la expresión del paso 1 (CA-1).
4. `npx jest -u` solo en las suites de caracterización afectadas. Revisar el diff: solo espaciado (CA-2).
5. `npm run gate` (CA-3).

## Cambios tras la revisión del plan (CAMBIOS_REQUERIDOS, Sonnet, 1 BLOQUEANTE)
- **B1 · Valores impares.** La regla y el test pasan a ser «solo se permiten 0, 1, 2 y múltiplos de 4». El 1 y el 2 quedan como ajuste óptico. El resto se convierte así:
  - 3 → 4
  - 5 → 4 (el múltiplo más cercano)
  - 7 → 8
  - 15 → 16
  - además, la tabla de RF-1 para 6–30
  Una tabla clave → valor aplica estos cambios y la usan el inventario y el test.
- **I1.** También se cubren los estilos en línea del JSX de `PanelConfiguracionLateral.jsx`: `marginRight: 6`, unas 605 líneas, y `marginLeft: 6`, unas 844. No basta con el rango de `StyleSheet.create`. Basta con un grep en todo el archivo, sin leerlo entero.
- **I2.** Las cifras de la spec eran aproximadas. El inventario real (pares e impares) se anota en `tasks.md` al empezar.
- **Alturas fijas.** Paso explícito antes de cambiar nada: localizar los estilos con `height` fijo (no `minHeight`), por ejemplo `height: 34` en `onboarding/estilosParte1` y `height: 30` en `estilosParte2`. Si uno de ellos tiene un padding vertical que crece, ese padding no se toca y se anota como excepción en el test, con motivo.
- **M1.** El test quita los comentarios `//` y `/* */` antes de aplicar la expresión.
- **M2.** No hay snapshot de Configuración: se verifica solo con el emulador (CA-4). Los snapshots que se regeneran son `caracterizacionOnboarding` y `caracterizacionCambioFisico`.

## Decisiones
- Una regla mecánica en lugar de decidir valor a valor. Es predecible, se puede revisar en el diff y no cambia el diseño.
- 20 y 28 quedan como número porque no hay token para ellos. Añadir tokens nuevos queda fuera de alcance.

## Riesgos
- Algún texto puede cortarse por el espacio extra (como mucho +2 por lado). Se vigila en el emulador a 130 % (CA-4).
- La Spec 055 en curso no toca estos archivos, así que no hay solapes.
