# Tareas de la Spec 302
## Parte A
- [x] Atajos de Entrenos como chips (CA-1)
- [x] Acción de Inicio como chip (CA-2)
- [x] Iconos en «Hoy te falta» (CA-3)
- [x] Opciones de ánimo y comprensión como chips (CA-4)
- [x] Día elegido en píldora (CA-5)
- [x] Lista de permitidas, test y gate
## Parte B
- [x] Macros con barras (CA-6)
- [x] Momentos vacíos sin texto (CA-7)
- [x] Entrenos vacío con «Elegir una rutina» (CA-8)
- [x] Un solo aviso de IA en Estudio (CA-9)
- [x] Test y gate
## Tests actualizados a propósito
### Parte A
- `__tests__/fixtures/cajasPermitidas.json`: tres claves nuevas con motivo «control» (CA-4, CA-5, CA-10): `src/components/inicio/TarjetaCheckin.jsx:animo`, `src/components/SesionEstudioModal.jsx:opcionComprension` y `src/components/SelectorSemanal.jsx:celdaSeleccionada`. Ningún estilo cambió de nombre, así que `spec296` no marca claves sobrantes.
- `__tests__/spec294InicioSinCajas.test.js`: CA-1 exigía dos `fantasma` y ningún `secundario` en `TarjetaSiguienteAccion`; ahora la acción es `secundario` y «Resumen del día» sigue `fantasma` (CA-2 de la 302). CA-4 prohibía `backgroundColor` en `TarjetaCheckin` y fijaba la raya de 2 px del ánimo; el ánimo pasa a chip (CA-4 de la 302), así que se excluye ese archivo de la regla del fondo y el test del ánimo queda en «cinco radios sin borde de caja» (lo demás lo fija `spec302Mezcla`).
- `__tests__/spec287CabeceraEncogible.test.js`: CA-7 exigía el día elegido sin fondo, número en `textPrimary`, raya salvia y que no existiera `celdaSeleccionada`; ahora es píldora `accentWhite` con raya transparente (CA-5 de la 302). Se conserva la raya de 2 px y la de «hoy» en `borderStrong`.
- `__tests__/spec292EntrenosSinCajas.test.js`: CA-3 exigía `fantasma` en Rutinas, Cardio y Catálogo; ahora `secundario` (CA-1 de la 302).
- Nota para la Parte B (del revisor del plan): `spec293NutricionSinCajas` (:126-150 y :254-265) y `spec166Vacios.test.js:70` (`vistaPrevia={2}`) fallarán con CA-6 a CA-8.
- Nota: con el chip `secundario`, «Elegir una rutina» (CA-8) repetirá lo que ya hace el chip «Rutinas» justo encima; es lo que pidió Ian, anotado por si lo dicen los testers.
### Parte B
- `spec.md` CA-6 unificado con el plan: sin meta no hay barra. Las barras de macros no llevan etiqueta propia; si alguien les pone una que empiece por «Grasas», rompe `spec293:135`.
- Las tres columnas van con `importantForAccessibility="no-hide-descendants"` y `accessibilityElementsHidden` (se leen con la etiqueta del contenedor), así que su texto queda oculto para RNTL. Por eso estos tests buscan las cifras con `includeHiddenElements: true` (CA-6): `spec293NutricionSinCajas` (CA-2), `datosSeguros` (`+30 g`), `spec289UnSoloAcento` (`+17 g`), `nutricionManualUI` (`40/150`), `spec160EstadosCero` (`40/150`) y `spec288TextoSinRelleno` (cifras y sus comprobaciones en negativo, para que sigan teniendo sentido).
- `spec293NutricionSinCajas` CA-5: exigía dos «Sin comidas aún»; ahora ninguno (CA-7).
- `spec166Vacios`: exigía `vistaPrevia={2}` en Entrenos; ahora Entrenos pasa a la lista de los que no usan vista previa (CA-8).
- `spec109Grupos` exige `accessibilityRole="header"` y `aria-level` en la misma línea: el título del momento se dejó en una línea.
- Sin cambios en `cajasPermitidas.json`: la Parte B no añade cajas.
- Nota: la cifra con exceso («95/78 +17 g») puede ocupar dos líneas en una columna de un tercio a 320 px o con letra grande; el texto se parte solo, sin cortar.
- Tras la revisión de código (Parte B): la barra de cada macro recibe `cumplida` desde `estadoMeta` (Spec 289: pasarse es neutro); caso nuevo en `spec302Mezcla` (grasa 95/78 sin salvia).
