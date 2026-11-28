# Spec 056: Escala de 4 pt en Configuración, onboarding y Físico

> Redactada por Claude Code el 2026-11-28 como extra de la ronda 3. Continúa la Spec 054, que dejó fuera unos 110 valores de espaciado fuera de escala en estos archivos:
> - `PanelConfiguracionLateral.jsx` (39);
> - `onboarding/estilosParte1.js` (25), `estilosParte2.js` (18) y `estilosParte3.js` (10);
> - `cambioFisico/estilosParte2.js` (19).

## 1. Problema
Estas pantallas usan márgenes, rellenos y huecos de 6, 10, 14, 18, 22, 26 y 30. El resto de la app usa la escala de 4 pt de `TOKENS.spacing`. El ritmo vertical se nota distinto al pasar de Inicio a Configuración o al onboarding.

## 2. Requerimientos Funcionales
- **RF-1 (Regla).** Solo cambian las propiedades de espaciado: `margin*`, `padding*`, `gap`, `rowGap` y `columnGap`. Cada valor fuera de escala se redondea al múltiplo de 4 más cercano; los empates suben:
  - 6 → 8
  - 10 → 12
  - 14 → 16
  - 18 → 20
  - 22 → 24
  - 26 → 28
  - 30 → 32

  Excepción: `1` y `2` se mantienen como ajuste óptico. Los impares también se redondean: 3 → 4, 5 → 4, 7 → 8 y 15 → 16. Al terminar, solo quedan 0, 1, 2 y múltiplos de 4.
- **RF-2 (Tokens).** Cuando el valor resultante coincide con un token, se usa el token: 4 `xs`, 8 `sm`, 12 `ms`, 16 `md`, 24 `lg`, 32 `xl`. Si no coincide (20 y 28), queda el número.
- **RF-3 (Alcance cerrado).** No cambian:
  - anchos, altos, radios, tamaños de letra ni `lineHeight`;
  - valores calculados a partir de otros (por ejemplo, `insets.top + 12`);
  - ningún archivo fuera de los cinco citados.

## 3. Fuera de alcance
Otros archivos con valores fuera de escala, y cualquier cambio de diseño o de estructura.

## 4. Criterios de Aceptación
- **CA-1:** Test estático (`__tests__/escala4pt.test.js`): en los cinco archivos toda propiedad de espaciado numérica vale 0, 1, 2 o un múltiplo de 4 (sin contar los comentarios ni las excepciones justificadas por altura fija).
- **CA-2:** Los snapshots de caracterización (Onboarding, CambioFisico y Configuración si existe) se regeneran a propósito. El diff solo contiene valores de espaciado.
- **CA-3:** `npm run gate` en verde.
- **CA-4:** Emulador a 100 % y 130 %: Configuración (arriba y abajo), los pasos 1, 3 y 6 del onboarding (abierto desde «Editar perfil», sin guardar) y Físico. Ningún texto queda cortado ni solapado. Capturas en `specs/037-rediseno-ui/capturas/fase17/`.
