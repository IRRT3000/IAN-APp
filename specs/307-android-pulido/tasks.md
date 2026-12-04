# Tareas de la Spec 307
- [x] CA-1 a CA-6
- [x] Test y gate

## Notas de la implementación
- CA-2: la causa común no era `tabular-nums` (la etiqueta «Sesiones de hoy» no lo usa), sino la estrategia de corte de Android con la fuente propia. Arreglo único en `base/Texto.jsx`: `textBreakStrategy="simple"` solo en Android. Queda por confirmar en el emulador.
- CA-3: el aviso usa el mismo `Text` de nota de la sección (con `role="alert"` y `accessibilityLiveRegion`), no `Alert` ni `AvisoError` (este es de error, en rojo).
- CA-4: diagnóstico: las secciones de arriba (Recordatorios) cargan después y empujan Gemini hacia abajo; el único `scrollTo` se quedaba en Recordatorios. Ahora la lista sigue la Y de Gemini durante 1,5 s tras el primer scroll, salvo que la persona arrastre (`onScrollBeginDrag`).
- CA-5: diagnóstico: Entrenos sí se remonta (`key` con `versionDatos`), pero el resumen «Rutina terminada» vive en AsyncStorage (`CLAVE_RESUMEN_RUTINA`), no entra en el respaldo y no se borraba al restaurar, así que Entrenos lo releía. `restaurarRespaldo` lo borra (no hizo falta contador nuevo).
- CA-6(c): la cuenta va en `EstudioView` con `Math.floor`; `minutosDeCronometro` no se toca (su import en `EstudioView` quedó sin uso y se quitó).
- CA-6(d): `fraseRitmo` recibe los días del ritmo (`diasDelRitmo`, que comparte la elección del punto con `ritmoSemanal`) y dice «… kg por semana en los últimos N días.».
- CA-6(f): no había margen negativo; se ata el campo al ancho de la tarjeta (`alignSelf: 'stretch'`, `maxWidth: '100%'`). Queda por confirmar en el emulador.
- CA-6(h): `Metrica` admite `lineasEtiqueta`; solo «Kilos movidos» lo usa (1). No se cambió la alineación de la fila: con la etiqueta en una línea ya no se desalinea.
- CA-6(i): «Crear y Seleccionar» conserva su texto (no lo pedía el plan).

## Tests actualizados a propósito
- `caracterizacionCambioFisico` (snapshot): botones fuera del `ScrollView`, `maxHeight` de la ventana, chips que envuelven, diferencia centrada en 2 líneas y «Continuar a báscula y hora».
- `caracterizacionCambioFisico.test.js:132` y `spec115Apartados.test.js:153`: «Continuar a báscula y hora».
- `caracterizacionOnboarding` (snapshot): «— años».
- `onboardingTecleable.test.js:114,126` y `altaRespeta.test.js:232,233,241`: «— años» y «26 años» (raya larga en vez de «--»).
- `configuracionPantalla.test.js` (CA-7 de la Spec 103): antes exigía un solo `scrollTo`; ahora la lista sigue a Gemini si su Y cambia al poco (640 → 650).
- `spec290FisicoSinCajas.test.js:158` y `graficaPesoMeta.test.js:45,53`: la frase de ritmo nombra el periodo («en los últimos N días»).
- `cronometroEstudioUI.test.js:241` («5 min») sigue valiendo sin cambios.
