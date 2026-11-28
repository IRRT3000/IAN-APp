# Spec 067: Deuda menor que dejaron las revisiones (058, 060 y 066)

> Redactada por Claude Code el 2026-11-28. Reúne tres hallazgos MENOR de las revisiones de código de la ronda 3 que no afectan a la conducta, pero sí a la solidez.

## 1. Problema
- **066:** `TarjetaAgua` (Nutrición) importa `HIT_SLOP_META` de `TarjetaMotivacion` (Inicio), así que una tarjeta depende de otra solo por una constante de estilo.
- **058:** los textos de la clave en la web («ALMACENAMIENTO LOCAL», «EN ESTE NAVEGADOR», «se guarda solo en este navegador») no tienen ningún test. Solo se comprobaron a mano.
- **060:** los textos nuevos del análisis por foto («Analizando la foto con Gemini…», «MACROS ESTIMADOS (PUEDES CORREGIRLOS)») no tienen ningún test.

## 2. Requerimientos Funcionales
- **RF-1.** Nuevo token `TOKENS.hitSlop.textoCompacto = { top: 12, bottom: 12, left: 12, right: 12 }`, (el valor de `spacing.ms`). Lo usan `TarjetaMotivacion` y `TarjetaAgua`. Se elimina la exportación `HIT_SLOP_META`.
- **RF-2.** Test de `PanelConfiguracionLateral` con `Platform.OS = 'web'`. Debe mostrar:
  - «ALMACENAMIENTO LOCAL»;
  - el badge «EN ESTE NAVEGADOR»;
  - el texto «Tu clave se guarda solo en este navegador…».

  No debe aparecer «CIFRADA».
- **RF-3.** Test de `ModalAnalisisComida`:
  - al empezar el análisis se ve «Analizando la foto con Gemini…»;
  - en la revisión aparece «MACROS ESTIMADOS (PUEDES CORREGIRLOS)».

  El servicio de Gemini se simula.

## 3. Fuera de alcance
Cambios visibles: esta spec no cambia nada de lo que se ve ni de cómo se comporta la app.

## 4. Criterios de Aceptación
- **CA-1:** `grep HIT_SLOP_META src` no devuelve nada. `tokensV2` sigue en verde.
- **CA-2:** El test web de RF-2 pasa y restaura `Platform.OS` al terminar.
- **CA-3:** El test de RF-3 pasa.
- **CA-4:** `npm run gate` está en verde y ningún snapshot cambia.
