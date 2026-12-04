# Tareas de la Spec 302
## Parte A
- [x] Atajos de Entrenos como chips (CA-1)
- [x] Acción de Inicio como chip (CA-2)
- [x] Iconos en «Hoy te falta» (CA-3)
- [x] Opciones de ánimo y comprensión como chips (CA-4)
- [x] Día elegido en píldora (CA-5)
- [x] Lista de permitidas, test y gate
## Parte B
- [ ] Macros con barras (CA-6)
- [ ] Momentos vacíos sin texto (CA-7)
- [ ] Entrenos vacío con «Elegir una rutina» (CA-8)
- [ ] Un solo aviso de IA en Estudio (CA-9)
- [ ] Test y gate
## Tests actualizados a propósito
### Parte A
- `__tests__/fixtures/cajasPermitidas.json`: tres claves nuevas con motivo «control» (CA-4, CA-5, CA-10): `src/components/inicio/TarjetaCheckin.jsx:animo`, `src/components/SesionEstudioModal.jsx:opcionComprension` y `src/components/SelectorSemanal.jsx:celdaSeleccionada`. Ningún estilo cambió de nombre, así que `spec296` no marca claves sobrantes.
- `__tests__/spec294InicioSinCajas.test.js`: CA-1 exigía dos `fantasma` y ningún `secundario` en `TarjetaSiguienteAccion`; ahora la acción es `secundario` y «Resumen del día» sigue `fantasma` (CA-2 de la 302). CA-4 prohibía `backgroundColor` en `TarjetaCheckin` y fijaba la raya de 2 px del ánimo; el ánimo pasa a chip (CA-4 de la 302), así que se excluye ese archivo de la regla del fondo y el test del ánimo queda en «cinco radios sin borde de caja» (lo demás lo fija `spec302Mezcla`).
- `__tests__/spec287CabeceraEncogible.test.js`: CA-7 exigía el día elegido sin fondo, número en `textPrimary`, raya salvia y que no existiera `celdaSeleccionada`; ahora es píldora `accentWhite` con raya transparente (CA-5 de la 302). Se conserva la raya de 2 px y la de «hoy» en `borderStrong`.
- `__tests__/spec292EntrenosSinCajas.test.js`: CA-3 exigía `fantasma` en Rutinas, Cardio y Catálogo; ahora `secundario` (CA-1 de la 302).
- Nota para la Parte B (del revisor del plan): `spec293NutricionSinCajas` (:126-150 y :254-265) y `spec166Vacios.test.js:70` (`vistaPrevia={2}`) fallarán con CA-6 a CA-8.
- Nota: con el chip `secundario`, «Elegir una rutina» (CA-8) repetirá lo que ya hace el chip «Rutinas» justo encima; es lo que pidió Ian, anotado por si lo dicen los testers.
