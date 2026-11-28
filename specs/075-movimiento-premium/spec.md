# Spec 075: Movimiento sobrio y premium

> Redactada por Claude Code el 2026-11-28. Decisión del dueño en el grill-me (Q3): movimiento sobrio y premium (resorte con háptico suave, contadores, barras que se llenan y check animado), celebración solo en hitos, siempre respetando «reducir movimiento». Base: `specs/072-ui-premium/investigacion-movimiento.md` (mejoras 1, 3, 4 y 6). Los anillos llegan con el Inicio nuevo (Spec 076).

## 1. Problema
La app ya tiene un resorte de pulsación (`Pulsable`, escala 0,97, Spec 038), una entrada suave de tarjetas (`EntradaSuave`, Spec 045) y una barra que se anima (Spec 045). Pero:
- la pulsación no tiene háptico, así que el toque se siente plano;
- las cifras grandes (calorías, agua, volumen) saltan de golpe al cambiar;
- al guardar una comida o un peso solo hay un anuncio y una vibración; no se ve nada que confirme el guardado.

## 2. Requerimientos Funcionales
- **RF-1. Háptico suave al pulsar.**
  - `Pulsable` suma la prop `haptico` (`'ligero'` | `false`; por defecto `false`).
  - `Boton` la activa en la variante `primario` y `Tarjeta` tocable en su acción.
  - Usa `Haptics.selectionAsync` con un límite de un háptico cada 80 ms.
  - Sin háptico en la web.
  - Interruptor «Vibraciones» en Configuración, junto a «Sonidos» (los hápticos no los cubre «reducir movimiento»).
- **RF-2. `ContadorAnimado`.** Componente base nuevo que muestra un entero que sube o baja hasta el valor nuevo en 400 ms con desaceleración.
  - La primera vez, cuenta desde 0.
  - Con «reducir movimiento», muestra el valor final sin animar.
  - La etiqueta accesible lleva siempre el valor final (el lector no lee los intermedios).
  - Se usa en la cifra de calorías de Nutrición y en las 4 métricas de «Hoy» de Inicio. `Metrica` acepta `animar`.
- **RF-3. `ConfirmacionGuardado`.** Una cápsula pequeña que aparece abajo, encima de la barra de pestañas: icono de check en salvia, texto («Comida guardada», «Peso guardado») y entrada con resorte.
  - Desaparece sola a los 1,6 s y no bloquea los toques.
  - Va junto al `vibrarExito` y al anuncio que ya existen, sin duplicarlos: el anuncio lo sigue haciendo quien guarda.
  - Con «reducir movimiento», aparece con un fundido de 150 ms.
  - Se usa al guardar una comida (foto, manual y reciente) y un peso (Físico).
- **RF-4. Barra que se llena.**
  - Al cumplir la meta, la barra (Spec 045) hace un pulso de luz (opacidad 1 → 0,7 → 1, 400 ms) una sola vez y se vuelve salvia (Spec 074).
  - Con «reducir movimiento», sin pulso.
- **RF-5. Presupuesto.**
  - No se anima el scroll ni nada en bucle (salvo el anillo del onboarding, que ya respeta la preferencia).
  - Solo hay una celebración por sesión, y sigue siendo la de la meta semanal y el récord (Specs 053 y 059).
  - Todo corre en el hilo de UI (Reanimated). El `ContadorAnimado` actualiza el texto con `useAnimatedReaction` y `runOnJS` como mucho una vez por fotograma.

## 3. Fuera de alcance
- Anillos y estructura de Inicio (Spec 076).
- Transiciones compartidas entre pantallas.
- Confeti.

## 4. Criterios de Aceptación
- **CA-1:** Test de `Pulsable`: con `haptico="ligero"` se llama a `selectionAsync` una vez por toque, nunca dos en menos de 80 ms. Con el interruptor de vibraciones apagado o en la web, no se llama.
- **CA-2:** Test de `ContadorAnimado`: la etiqueta accesible es el valor final. Con «reducir movimiento», el texto final aparece de inmediato. Sin él, el texto llega al final después de avanzar los temporizadores.
- **CA-3:** Test de `ConfirmacionGuardado`: aparece con el texto, se va a los 1,6 s y tiene `pointerEvents="none"`. Al guardar una comida manual en Nutrición, aparece «Comida guardada».
- **CA-4:** Test de que la barra al cumplir la meta pulsa una vez y no repite si sigue cumplida.
- **CA-5:** `npm run gate` en verde. En el emulador, al 100 % y al 130 %, se ven el contador y la confirmación de guardado. Probado también con la animación del sistema desactivada.
